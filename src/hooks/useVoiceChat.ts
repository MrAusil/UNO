'use client';

import { useEffect, useRef, useCallback } from 'react';
import { getSocket } from '@/lib/socket';
import { useGameStore } from '@/store/gameStore';
import { usePlayerStore } from '@/store/playerStore';
import { useSocketStore } from '@/store/socketStore';
import { useVoiceStore } from '@/store/voiceStore';

interface PeerConnectionMap {
  [playerId: string]: RTCPeerConnection;
}

interface AudioElementMap {
  [playerId: string]: HTMLAudioElement;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useVoiceChat() {
  const isConnected = useSocketStore((state) => state.isConnected);
  const room = useGameStore((state) => state.room);
  const localPlayer = usePlayerStore((state) => state.localPlayer);

  const {
    isMicEnabled,
    setMicEnabled,
    setMicPermissionDenied,
    setSpeakingPlayers,
    setToggleMicAction,
  } = useVoiceStore();

  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<PeerConnectionMap>({});
  const peerSocketIdsRef = useRef<Record<string, string>>({});
  const pendingIceCandidatesRef = useRef<Record<string, RTCIceCandidateInit[]>>({});
  const audioElementsRef = useRef<AudioElementMap>({});
  const analyserNodesRef = useRef<Record<string, AnalyserNode>>({});
  const audioContextRef = useRef<AudioContext | null>(null);
  const speakingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const roomCode = room?.code;
  const localPlayerId = localPlayer?.id;

  const ensureAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioContextRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioContextRef.current = new AudioCtx();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume().catch(() => {});
    }
    if (!speakingIntervalRef.current) {
      speakingIntervalRef.current = setInterval(() => {
        const entries = Object.entries(analyserNodesRef.current);
        if (entries.length === 0) return;

        const newSpeakingState: Record<string, boolean> = {};
        entries.forEach(([playerId, analyser]) => {
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(dataArray);
          const sum = dataArray.reduce((a, b) => a + b, 0);
          const average = sum / dataArray.length;
          newSpeakingState[playerId] = average > 15;
        });

        setSpeakingPlayers(newSpeakingState);
      }, 100);
    }
    return audioContextRef.current;
  }, [setSpeakingPlayers]);

  const monitorSpeaking = useCallback(
    (playerId: string, stream: MediaStream) => {
      const ctx = ensureAudioContext();
      if (!ctx) return;

      try {
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserNodesRef.current[playerId] = analyser;
      } catch (e) {
        console.warn('Could not create analyser for stream', e);
      }
    },
    [ensureAudioContext]
  );

  const cleanupAudioForPlayer = useCallback(
    (playerId: string) => {
      if (peersRef.current[playerId]) {
        peersRef.current[playerId].close();
        delete peersRef.current[playerId];
      }
      delete peerSocketIdsRef.current[playerId];
      delete pendingIceCandidatesRef.current[playerId];
      delete analyserNodesRef.current[playerId];

      if (audioElementsRef.current[playerId]) {
        audioElementsRef.current[playerId].srcObject = null;
        audioElementsRef.current[playerId].remove();
        delete audioElementsRef.current[playerId];
      }

      const currentSpeaking = useVoiceStore.getState().speakingPlayers;
      if (playerId in currentSpeaking) {
        const next = { ...currentSpeaking };
        delete next[playerId];
        setSpeakingPlayers(next);
      }
    },
    [setSpeakingPlayers]
  );

  const cleanupAll = useCallback(() => {
    Object.keys(peersRef.current).forEach(cleanupAudioForPlayer);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (speakingIntervalRef.current) {
      clearInterval(speakingIntervalRef.current);
      speakingIntervalRef.current = null;
    }
    analyserNodesRef.current = {};
    setSpeakingPlayers({});
    setMicEnabled(false);
  }, [cleanupAudioForPlayer, setMicEnabled, setSpeakingPlayers]);

  const requestMicPermission = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicPermissionDenied(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setMicEnabled(true);
      setMicPermissionDenied(false);

      monitorSpeaking(localPlayerId || 'local', stream);

      const socket = getSocket();
      for (const [peerPlayerId, peer] of Object.entries(peersRef.current)) {
        let added = false;
        stream.getTracks().forEach((track) => {
          const sender = peer.getSenders().find((s) => s.track?.kind === track.kind);
          if (!sender) {
            peer.addTrack(track, stream);
            added = true;
          }
        });
        const targetSocketId = peerSocketIdsRef.current[peerPlayerId];
        if (added && targetSocketId && peer.signalingState === 'stable' && roomCode) {
          const offer = await peer.createOffer();
          await peer.setLocalDescription(offer);
          socket.emit('webrtc_offer', {
            targetSocketId,
            offer: peer.localDescription!,
            roomCode,
          });
        }
      }
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setMicPermissionDenied(true);
      setMicEnabled(false);
    }
  }, [localPlayerId, monitorSpeaking, roomCode, setMicEnabled, setMicPermissionDenied]);

  const toggleMic = useCallback(async () => {
    if (isMicEnabled && localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = false;
      });
      setMicEnabled(false);
    } else if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = true;
      });
      setMicEnabled(true);
    } else {
      await requestMicPermission();
    }
  }, [isMicEnabled, requestMicPermission, setMicEnabled]);

  useEffect(() => {
    setToggleMicAction(toggleMic);
    return () => setToggleMicAction(null);
  }, [toggleMic, setToggleMicAction]);

  const createPeerConnection = useCallback(
    (targetSocketId: string, playerId: string, initiator: boolean) => {
      peerSocketIdsRef.current[playerId] = targetSocketId;
      if (peersRef.current[playerId]) return peersRef.current[playerId];

      const socket = getSocket();
      const peer = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current[playerId] = peer;

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          peer.addTrack(track, localStreamRef.current!);
        });
      }

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc_ice_candidate', {
            targetSocketId,
            candidate: event.candidate.toJSON(),
            roomCode,
          });
        }
      };

      peer.ontrack = (event) => {
        const stream = event.streams[0];
        if (!stream) return;

        if (!audioElementsRef.current[playerId]) {
          const audio = new Audio();
          audio.autoplay = true;
          audio.srcObject = stream;
          audioElementsRef.current[playerId] = audio;
          monitorSpeaking(playerId, stream);
        }
      };

      peer.oniceconnectionstatechange = () => {
        if (
          peer.iceConnectionState === 'disconnected' ||
          peer.iceConnectionState === 'failed' ||
          peer.iceConnectionState === 'closed'
        ) {
          cleanupAudioForPlayer(playerId);
        }
      };

      if (initiator) {
        peer
          .createOffer()
          .then((offer) => peer.setLocalDescription(offer))
          .then(() => {
            if (peer.localDescription) {
              socket.emit('webrtc_offer', {
                targetSocketId,
                offer: peer.localDescription,
                roomCode,
              });
            }
          })
          .catch(console.error);
      }

      return peer;
    },
    [roomCode, cleanupAudioForPlayer, monitorSpeaking]
  );

  useEffect(() => {
    if (!isConnected || !roomCode || !localPlayerId) return;

    const socket = getSocket();

    const flushPendingCandidates = async (playerId: string, peer: RTCPeerConnection) => {
      const queued = pendingIceCandidatesRef.current[playerId];
      if (!queued?.length) return;
      delete pendingIceCandidatesRef.current[playerId];
      for (const candidate of queued) {
        try {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('Error flushing queued ice candidate', e);
        }
      }
    };

    const onVoiceUserJoined = ({ playerId, socketId }: { playerId: string; socketId: string }) => {
      createPeerConnection(socketId, playerId, true);
    };

    const onVoiceUserLeft = ({ playerId }: { playerId: string }) => {
      cleanupAudioForPlayer(playerId);
    };

    const onWebRtcOffer = async ({
      senderId,
      senderSocketId,
      offer,
    }: {
      senderId: string;
      senderSocketId: string;
      offer: RTCSessionDescriptionInit;
    }) => {
      try {
        const peer = createPeerConnection(senderSocketId, senderId, false);
        await peer.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingCandidates(senderId, peer);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit('webrtc_answer', {
          targetSocketId: senderSocketId,
          answer,
          roomCode,
        });
      } catch (e) {
        console.error('Error handling webrtc offer', e);
      }
    };

    const onWebRtcAnswer = async ({
      senderId,
      answer,
    }: {
      senderId: string;
      answer: RTCSessionDescriptionInit;
    }) => {
      const peer = peersRef.current[senderId];
      if (peer) {
        try {
          await peer.setRemoteDescription(new RTCSessionDescription(answer));
          await flushPendingCandidates(senderId, peer);
        } catch (e) {
          console.error('Error handling webrtc answer', e);
        }
      }
    };

    const onWebRtcIceCandidate = async ({
      senderId,
      candidate,
    }: {
      senderId: string;
      candidate: RTCIceCandidateInit;
    }) => {
      const peer = peersRef.current[senderId];
      if (!peer || !peer.remoteDescription) {
        if (!pendingIceCandidatesRef.current[senderId]) {
          pendingIceCandidatesRef.current[senderId] = [];
        }
        pendingIceCandidatesRef.current[senderId].push(candidate);
        return;
      }
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.error('Error adding ice candidate', e);
      }
    };

    socket.on('voice_user_joined', onVoiceUserJoined);
    socket.on('voice_user_left', onVoiceUserLeft);
    socket.on('webrtc_offer', onWebRtcOffer);
    socket.on('webrtc_answer', onWebRtcAnswer);
    socket.on('webrtc_ice_candidate', onWebRtcIceCandidate);

    let cancelled = false;
    requestMicPermission().finally(() => {
      if (!cancelled) {
        socket.emit('join_voice', { roomCode });
      }
    });

    return () => {
      cancelled = true;
      socket.emit('leave_voice', { roomCode });
      socket.off('voice_user_joined', onVoiceUserJoined);
      socket.off('voice_user_left', onVoiceUserLeft);
      socket.off('webrtc_offer', onWebRtcOffer);
      socket.off('webrtc_answer', onWebRtcAnswer);
      socket.off('webrtc_ice_candidate', onWebRtcIceCandidate);
      cleanupAll();
    };
  }, [
    isConnected,
    roomCode,
    localPlayerId,
    cleanupAll,
    cleanupAudioForPlayer,
    createPeerConnection,
    requestMicPermission,
  ]);

  return null;
}
