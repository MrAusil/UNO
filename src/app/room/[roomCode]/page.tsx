'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import { usePlayerStore } from '@/store/playerStore';
import { useSocketStore } from '@/store/socketStore';
import { getSocket } from '@/lib/socket';
import { normalizeRoomState } from '@/lib/normalizers';
import { PLAYER_AVATAR_KEY, PLAYER_NAME_KEY } from '@/lib/constants';
import { useSocket } from '@/hooks/useSocket';
import { useVoiceChat } from '@/hooks/useVoiceChat';
import { Lobby } from '@/components/lobby/Lobby';
import { GameBoard } from '@/components/game/GameBoard';
import { ConnectionError } from '@/components/ui/ConnectionError';
import { AVATARS } from '@/types/player';

type PageState = 'loading' | 'lobby' | 'game' | 'error';

export default function RoomPage() {
  const params = useParams<{ roomCode: string }>();
  const router = useRouter();
  const roomCode = params.roomCode?.toUpperCase();

  useSocket();
  useVoiceChat();

  const { room, gameState } = useGameStore();
  const { isConnected, error: socketError } = useSocketStore();

  const [pageState, setPageState] = useState<PageState>('loading');
  const [joinError, setJoinError] = useState<string | null>(null);
  const hadRoomRef = useRef(false);

  // Auto-join room if we have a roomCode that doesn't match the current room
  useEffect(() => {
    if (!isConnected || !roomCode) return;

    if (room?.code === roomCode) {
      hadRoomRef.current = true;
      setPageState(gameState.status === 'playing' || gameState.status === 'finished' ? 'game' : 'lobby');
      return;
    }

    if (room && room.code !== roomCode) {
      const socket = getSocket();
      socket.emit('leave_room', { roomCode: room.code });
      useGameStore.getState().resetAll();
      usePlayerStore.getState().clearHand();
      hadRoomRef.current = false;
      return;
    }

    // If the player was previously in the room and was removed (e.g. kicked)
    if (hadRoomRef.current && !room) {
      setJoinError(socketError || 'You were removed from this room.');
      setPageState('error');
      return;
    }

    const storedName = localStorage.getItem(PLAYER_NAME_KEY) || 'Player';
    const storedAvatar = localStorage.getItem(PLAYER_AVATAR_KEY) || AVATARS[0];

    const socket = getSocket();
    socket.emit(
      'join_room',
      { roomCode, playerName: storedName, avatar: storedAvatar },
      (response) => {
        if (response.success && response.room) {
          const normalized = normalizeRoomState(response.room as never);
          const localPlayer = normalized.players.find((player) => player.id === response.playerId);
          useGameStore.getState().setRoom(normalized.room);
          useGameStore.getState().setGameState(normalized.gameState);
          if (localPlayer) {
            usePlayerStore.getState().setLocalPlayer(localPlayer);
            usePlayerStore.getState().setHand(localPlayer.hand || []);
          }
          hadRoomRef.current = true;
          setPageState(
            normalized.gameState.status === 'playing' || normalized.gameState.status === 'finished'
              ? 'game'
              : 'lobby'
          );
        } else {
          setJoinError(response.error || 'Could not join this room');
          setPageState('error');
        }
      }
    );
  }, [isConnected, roomCode, room, gameState.status, socketError]);

  if (socketError && !isConnected && pageState !== 'error') {
    return <ConnectionError message={socketError} />;
  }

  if (pageState === 'loading') {
    return (
      <div className="min-h-screen bg-uno-dark flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-10 h-10 border-2 border-white/20 border-t-white rounded-full"
          />
          <p className="text-white/40 text-sm font-body">
            {isConnected ? 'Joining room…' : 'Connecting to server…'}
          </p>
        </div>
      </div>
    );
  }

  if (pageState === 'error') {
    return (
      <div className="min-h-screen bg-uno-dark flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <div className="text-5xl mb-4">🎴</div>
          <h2 className="font-display text-2xl text-white mb-2">Room Unavailable</h2>
          <p className="text-white/40 text-sm font-body mb-6">
            {joinError || `Room "${roomCode}" doesn't exist or is full.`}
          </p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-uno-red text-white rounded-xl font-body font-semibold hover:bg-red-500 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (pageState === 'game') {
    return <GameBoard />;
  }

  return <Lobby />;
}
