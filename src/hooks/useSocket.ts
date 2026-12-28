'use client';

import { useEffect, useCallback, useRef } from 'react';
import { connectSocket, getSocket } from '@/lib/socket';
import { makeSystemMessage, normalizeRoomState } from '@/lib/normalizers';
import { useSocketStore } from '@/store/socketStore';
import { useGameStore } from '@/store/gameStore';
import { usePlayerStore } from '@/store/playerStore';
import { soundManager } from '@/utils/soundManager';
import type { GameSocket } from '@/lib/socket';

const boundSockets = new WeakSet<GameSocket>();

function bindSocketListeners(socket: GameSocket) {
  if (boundSockets.has(socket)) return;
  boundSockets.add(socket);

  const syncRoomState = (roomState?: unknown) => {
    if (!roomState) return;

    const normalized = normalizeRoomState(roomState as never);
    const localPlayerId = usePlayerStore.getState().localPlayer?.id;
    const localPlayer = normalized.players.find((player) => player.id === localPlayerId);

    const gameStore = useGameStore.getState();
    gameStore.setRoom(normalized.room);
    gameStore.setGameState(normalized.gameState);

    if (localPlayer) {
      const playerStore = usePlayerStore.getState();
      playerStore.setLocalPlayer(localPlayer);
      playerStore.setHand(localPlayer.hand || []);
    }
  };

  socket.on('connect', () => {
    useSocketStore.getState().setConnected(socket.id ?? '');
  });

  socket.on('disconnect', () => {
    useSocketStore.getState().setDisconnected();
  });

  socket.on('connect_error', (err) => {
    const socketStore = useSocketStore.getState();
    socketStore.setError(err.message);
    socketStore.setDisconnected();
  });

  socket.on('room_update', ({ roomState }) => {
    syncRoomState(roomState);
  });

  socket.on('player_joined', ({ playerName, roomState }) => {
    syncRoomState(roomState);
    soundManager.play('player_join');
    useGameStore.getState().addChatMessage(makeSystemMessage(`${playerName} joined the room`));
  });

  socket.on('player_disconnected', ({ playerId, roomState }) => {
    const currentRoom = useGameStore.getState().room;
    const player = currentRoom?.players.find((entry) => entry.id === playerId);
    syncRoomState(roomState);
    useGameStore
      .getState()
      .addChatMessage(makeSystemMessage(`${player?.name || 'A player'} disconnected`));
  });

  socket.on('player_left', ({ playerId, roomState }) => {
    const currentRoom = useGameStore.getState().room;
    const player = currentRoom?.players.find((entry) => entry.id === playerId);
    syncRoomState(roomState);
    useGameStore
      .getState()
      .addChatMessage(makeSystemMessage(`${player?.name || 'A player'} left the room`));
  });

  socket.on('game_started', ({ roomState }) => {
    const gameStore = useGameStore.getState();
    gameStore.setShowWinScreen(false);
    gameStore.setShowColorPicker(false);
    syncRoomState(roomState);
    soundManager.play('player_join');
  });

  socket.on('card_played', ({ roomState, chosenColor }) => {
    syncRoomState(roomState);
    if (chosenColor) {
      useGameStore.getState().setGameState({ currentColor: chosenColor });
    }
    soundManager.play('card_play');
  });

  socket.on('cards_drawn', ({ roomState }) => {
    syncRoomState(roomState);
    soundManager.play('card_draw');
  });

  socket.on('turn_changed', ({ currentPlayerId, timer, roomState }) => {
    syncRoomState(roomState);
    useGameStore.getState().setGameState({ currentPlayerId, turnTimer: timer });

    const localPlayerId = usePlayerStore.getState().localPlayer?.id;
    if (currentPlayerId === localPlayerId) {
      soundManager.play('turn_start');
    }
  });

  socket.on('turn_timer_expired', ({ playerId }) => {
    const currentRoom = useGameStore.getState().room;
    const player = currentRoom?.players.find((entry) => entry.id === playerId);
    useGameStore
      .getState()
      .addChatMessage(makeSystemMessage(`${player?.name || 'Player'} ran out of time and drew a card`, 'game-event'));
  });

  socket.on('uno_called', ({ playerName, roomState }) => {
    syncRoomState(roomState);
    soundManager.play('uno_call');
    useGameStore.getState().addChatMessage(makeSystemMessage(`${playerName} called UNO!`, 'game-event'));
  });

  socket.on('uno_challenge', ({ success, targetId, roomState }) => {
    syncRoomState(roomState);
    const targetPlayer = useGameStore.getState().room?.players.find((player) => player.id === targetId);
    useGameStore.getState().addChatMessage(
      makeSystemMessage(
        success
          ? `${targetPlayer?.name || 'A player'} was penalized for missing UNO`
          : 'UNO challenge failed',
        'game-event'
      )
    );
  });

  socket.on('game_over', ({ roomState }) => {
    syncRoomState(roomState);
    const gameStore = useGameStore.getState();
    gameStore.setGameState({ status: 'finished' });
    gameStore.setShowWinScreen(true);
    soundManager.play('game_win');
  });

  socket.on('chat_message', (message) => {
    useGameStore.getState().addChatMessage(message);
    soundManager.play('chat');
  });

  socket.on('timer_update', ({ timeLeft }) => {
    useGameStore.getState().setGameState({ turnTimer: timeLeft });
    if (timeLeft <= 5 && timeLeft > 0) {
      soundManager.play('timer_low');
    }
  });

  socket.on('error', ({ message }) => {
    useSocketStore.getState().setError(message);
    soundManager.play('error');
  });

  socket.on('settings_updated', ({ settings, roomState }) => {
    syncRoomState(roomState);
    useGameStore.getState().updateRoom({ settings });
  });

  socket.on('player_ready', ({ roomState }) => {
    syncRoomState(roomState);
  });

  socket.on('color_selected', ({ color }) => {
    const gameStore = useGameStore.getState();
    gameStore.setGameState({ currentColor: color });
    gameStore.setShowColorPicker(false);
  });

  socket.on('player_kicked', ({ playerId, roomState }) => {
    const localPlayerId = usePlayerStore.getState().localPlayer?.id;
    if (playerId === localPlayerId) {
      useGameStore.getState().resetAll();
      usePlayerStore.getState().clearHand();
      useSocketStore.getState().setError('You were kicked from the room');
      return;
    }
    syncRoomState(roomState);
  });
}

export function useSocket() {
  const socketRef = useRef<GameSocket | null>(null);
  const isConnected = useSocketStore((state) => state.isConnected);
  const { setConnected, setConnecting } = useSocketStore();

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;
    bindSocketListeners(socket);

    if (socket.connected) {
      setConnected(socket.id ?? '');
    } else {
      setConnecting(true);
    }
  }, [setConnected, setConnecting]);

  const emit = useCallback((event: string, ...args: unknown[]) => {
    const socket = socketRef.current || getSocket();
    if (socket?.connected) {
      (socket as unknown as { emit: (...a: unknown[]) => void }).emit(event, ...args);
    }
  }, []);

  return {
    socket: socketRef.current || (typeof window !== 'undefined' ? getSocket() : null),
    emit,
    isConnected,
  };
}
