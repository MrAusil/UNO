const logger = require('../utils/logger');
const roomService = require('../services/roomService');
const playerService = require('../services/playerService');
const gameLogic = require('../game/gameLogic');
const { saveGameToDb } = require('../services/gameService');
const isValidPlay = require('../utils/cardValidator');
const UnoEngine = require('../game/unoEngine');
const setupVoiceHandlers = require('./voiceHandlers');

// Active turn intervals keyed by roomCode
const timers = new Map();
// Active disconnect removal timers keyed by `${roomCode}:${playerId}`
const disconnectTimers = new Map();

const clamp = (val, min, max, fallback) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, Math.round(num)));
};

const sanitizeSettings = (incoming = {}, existing = {}) => {
    const merged = {
        maxPlayers: 8,
        turnTimer: 30,
        maxRounds: 1,
        gameSpeed: 'normal',
        stackDrawCards: false,
        forcePlay: false,
        ...existing,
        ...incoming
    };

    const validSpeeds = ['slow', 'normal', 'fast'];
    return {
        maxPlayers: clamp(merged.maxPlayers, 2, 8, 8),
        turnTimer: clamp(merged.turnTimer, 10, 90, 30),
        maxRounds: clamp(merged.maxRounds, 1, 10, 1),
        gameSpeed: validSpeeds.includes(merged.gameSpeed) ? merged.gameSpeed : 'normal',
        stackDrawCards: Boolean(merged.stackDrawCards),
        forcePlay: Boolean(merged.forcePlay)
    };
};

const clearRoomTimer = (roomCode) => {
    const existing = timers.get(roomCode);
    if (existing) {
        clearInterval(existing.interval);
        timers.delete(roomCode);
    }
};

const clearDisconnectTimer = (roomCode, playerId) => {
    const key = `${roomCode}:${playerId}`;
    const existing = disconnectTimers.get(key);
    if (existing) {
        clearTimeout(existing);
        disconnectTimers.delete(key);
    }
};

const clearAllTimers = () => {
    for (const [, entry] of timers) {
        clearInterval(entry.interval);
    }
    timers.clear();

    for (const [, timer] of disconnectTimers) {
        clearTimeout(timer);
    }
    disconnectTimers.clear();
};

const emitPersonalizedToRoom = async (io, roomCode, eventName, roomState, extraFn = () => ({})) => {
    const sockets = await io.in(roomCode).fetchSockets();
    for (const targetSocket of sockets) {
        const viewerId = targetSocket.data?.user?.playerId || targetSocket.user?.playerId;
        const safeState = roomService.sanitizeRoomStateForPlayer(roomState, viewerId);
        const extra = extraFn(viewerId) || {};
        targetSocket.emit(eventName, { ...extra, roomState: safeState });
    }
};

const setTurnTimer = (io, roomCode, durationSeconds = 30) => {
    clearRoomTimer(roomCode);

    const turnDuration = clamp(durationSeconds, 10, 90, 30);
    let timeLeft = turnDuration;
    let handlingExpiry = false;

    const interval = setInterval(async () => {
        if (handlingExpiry) return;
        timeLeft -= 1;

        if (timeLeft > 0) {
            io.to(roomCode).emit('timer_update', { timeLeft });
            return;
        }

        handlingExpiry = true;
        clearRoomTimer(roomCode);

        try {
            logger.info(`Turn timer expired for room ${roomCode}`);
            const roomState = await roomService.getRoomState(roomCode);
            if (!roomState || roomState.status !== 'In Game' || !roomState.players.length) {
                return;
            }

            const currentPlayer = roomState.players[roomState.gameState.currentPlayerIndex];
            if (!currentPlayer) return;

            const result = await gameLogic.drawCard(roomCode, currentPlayer.playerId);

            io.to(roomCode).emit('turn_timer_expired', { playerId: currentPlayer.playerId });
            await emitPersonalizedToRoom(io, roomCode, 'cards_drawn', result.roomState, (viewerId) => ({
                playerId: currentPlayer.playerId,
                numCards: result.drawnCards.length,
                drawnCards: viewerId === currentPlayer.playerId ? result.drawnCards : []
            }));

            const nextPlayer = result.roomState.players[result.roomState.gameState.currentPlayerIndex];
            const nextTimer = clamp(result.roomState.settings?.turnTimer, 10, 90, 30);
            if (nextPlayer) {
                await emitPersonalizedToRoom(io, roomCode, 'turn_changed', result.roomState, () => ({
                    currentPlayerId: nextPlayer.playerId,
                    timer: nextTimer
                }));
                setTurnTimer(io, roomCode, nextTimer);
            }
        } catch (err) {
            logger.error('Error in turn timer:', err.message);
        }
    }, 1000);

    timers.set(roomCode, { interval });
};

const resolveRoomCode = (socket, payload) => {
    const raw =
        typeof payload === 'string'
            ? payload
            : payload?.roomCode || socket.roomCode || socket.data?.roomCode;
    return roomService.normalizeRoomCode(raw);
};

const removePlayerFromRoom = async (io, roomCode, targetPlayerId, eventType = 'player_left') => {
    clearDisconnectTimer(roomCode, targetPlayerId);

    const roomState = await roomService.getRoomState(roomCode);
    if (!roomState) return null;

    const removedIndex = roomState.players.findIndex(p => p.playerId === targetPlayerId);
    if (removedIndex === -1) return roomState;

    const wasInGame = roomState.status === 'In Game' && roomState.gameState;
    const prevIndex = wasInGame ? (roomState.gameState.currentPlayerIndex || 0) : 0;
    const wasCurrentTurn = wasInGame && prevIndex === removedIndex;

    roomState.players.splice(removedIndex, 1);

    if (roomState.players.length === 0) {
        clearRoomTimer(roomCode);
        await roomService.deleteRoom(roomCode);
        await playerService.removePlayerSession(targetPlayerId);
        return null;
    }

    if (roomState.hostId === targetPlayerId) {
        roomState.hostId = roomState.players[0].playerId;
        roomState.players[0].isReady = true;
    }

    let endedByWalkover = false;

    if (wasInGame) {
        if (roomState.players.length < 2) {
            clearRoomTimer(roomCode);
            const lastPlayer = roomState.players[0];
            roomState.status = 'Finished';
            roomState.gameState.winner = {
                playerId: lastPlayer.playerId,
                username: lastPlayer.username,
                avatar: lastPlayer.avatar
            };
            roomState.gameState.endTime = Date.now();
            roomState.gameState.currentPlayerIndex = 0;
            endedByWalkover = true;
        } else {
            let nextIndex = prevIndex;
            if (removedIndex < prevIndex) {
                nextIndex = prevIndex - 1;
            }
            if (nextIndex >= roomState.players.length) {
                nextIndex = 0;
            }
            roomState.gameState.currentPlayerIndex = nextIndex;
        }
    }

    await roomService.updateRoomState(roomCode, roomState);
    await playerService.removePlayerSession(targetPlayerId);

    if (eventType === 'player_kicked') {
        await emitPersonalizedToRoom(io, roomCode, 'player_kicked', roomState, () => ({
            playerId: targetPlayerId
        }));
    } else {
        await emitPersonalizedToRoom(io, roomCode, 'player_left', roomState, () => ({
            playerId: targetPlayerId
        }));
    }
    await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);

    if (endedByWalkover) {
        await saveGameToDb(roomState);
        await emitPersonalizedToRoom(io, roomCode, 'game_over', roomState, () => ({
            winner: roomState.gameState.winner.playerId
        }));
    } else if (wasInGame && wasCurrentTurn) {
        const nextPlayer = roomState.players[roomState.gameState.currentPlayerIndex];
        const nextTimer = clamp(roomState.settings?.turnTimer, 10, 90, 30);
        if (nextPlayer) {
            await emitPersonalizedToRoom(io, roomCode, 'turn_changed', roomState, () => ({
                currentPlayerId: nextPlayer.playerId,
                timer: nextTimer
            }));
            setTurnTimer(io, roomCode, nextTimer);
        }
    }

    return roomState;
};

const setupSocketEvents = (io, socket) => {
    const { playerId } = socket.user;
    const getUsername = () => socket.user.username;

    socket.on('disconnect', async () => {
        logger.info(`Player ${getUsername()} (${playerId}) disconnected`);

        const session = await playerService.getPlayerSession(playerId);
        const roomCode = roomService.normalizeRoomCode(session?.roomCode || socket.roomCode);
        if (roomCode) {
            const roomState = await gameLogic.handleDisconnect(roomCode, playerId);

            if (roomState) {
                await emitPersonalizedToRoom(io, roomCode, 'player_disconnected', roomState, () => ({
                    playerId
                }));

                clearDisconnectTimer(roomCode, playerId);
                const key = `${roomCode}:${playerId}`;
                const timeout = setTimeout(async () => {
                    disconnectTimers.delete(key);
                    try {
                        const rs = await roomService.getRoomState(roomCode);
                        if (rs) {
                            const p = rs.players.find(x => x.playerId === playerId);
                            if (p && !p.connected) {
                                await removePlayerFromRoom(io, roomCode, playerId, 'player_left');
                            }
                        }
                    } catch (err) {
                        logger.error('Error in disconnect cleanup:', err.message);
                    }
                }, 60000);
                disconnectTimers.set(key, timeout);
            }
        }
    });

    socket.on('create_room', async (data, callback) => {
        try {
            if (typeof data === 'function') {
                callback = data;
                data = {};
            }
            const payload = data || {};

            let roomCode = roomService.generateRoomCode();
            while (await roomService.getRoomState(roomCode)) {
                roomCode = roomService.generateRoomCode();
            }

            const roomState = await roomService.createRoom(roomCode, playerId);
            if (payload.settings) {
                roomState.settings = sanitizeSettings(payload.settings, roomState.settings);
                roomState.maxPlayers = roomState.settings.maxPlayers;
            }

            const chosenName = (typeof payload.playerName === 'string' && payload.playerName.trim())
                ? payload.playerName.trim().slice(0, 20)
                : getUsername();
            socket.user.username = chosenName;
            socket.data.user = socket.user;

            roomState.players.push({
                playerId,
                username: chosenName,
                avatar: payload.avatar || socket.user.avatar || '🦊',
                hand: [],
                calledUNO: false,
                connected: true,
                isReady: true,
                score: 0
            });
            await roomService.updateRoomState(roomCode, roomState);

            socket.join(roomCode);
            socket.roomCode = roomCode;
            socket.data.roomCode = roomCode;
            await playerService.savePlayerSession(playerId, {
                socketId: socket.id,
                roomCode,
                username: chosenName
            });

            const safeRoom = roomService.sanitizeRoomStateForPlayer(roomState, playerId);
            await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);
            if (typeof callback === 'function') {
                callback({ success: true, room: safeRoom, roomCode, playerId });
            }
        } catch (err) {
            logger.error('Error creating room:', err.message);
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('join_room', async (data, callback) => {
        try {
            if (typeof data === 'function') {
                callback = data;
                data = {};
            }
            const { roomCode: rawRoomCode, playerName, avatar } = data || {};
            const roomCode = roomService.normalizeRoomCode(rawRoomCode);

            if (!roomCode) {
                if (typeof callback === 'function') callback({ success: false, error: 'Room code is required' });
                return;
            }

            const roomState = await roomService.getRoomState(roomCode);
            if (!roomState) {
                if (typeof callback === 'function') callback({ success: false, error: 'Room not found' });
                return;
            }

            const existingPlayer = roomState.players.find(p => p.playerId === playerId);
            if (roomState.status !== 'Lobby' && !existingPlayer) {
                if (typeof callback === 'function') callback({ success: false, error: 'Game already started' });
                return;
            }

            if (!existingPlayer && roomState.players.length >= roomState.maxPlayers) {
                if (typeof callback === 'function') callback({ success: false, error: 'Room is full' });
                return;
            }

            clearDisconnectTimer(roomCode, playerId);

            const chosenName = (typeof playerName === 'string' && playerName.trim())
                ? playerName.trim().slice(0, 20)
                : getUsername();
            socket.user.username = chosenName;
            socket.data.user = socket.user;

            socket.join(roomCode);
            socket.roomCode = roomCode;
            socket.data.roomCode = roomCode;

            if (!existingPlayer) {
                const newPlayer = {
                    playerId,
                    username: chosenName,
                    avatar: avatar || socket.user.avatar || '🦊',
                    hand: [],
                    calledUNO: false,
                    connected: true,
                    isReady: false,
                    score: 0
                };
                roomState.players.push(newPlayer);
                await roomService.updateRoomState(roomCode, roomState);
            } else {
                existingPlayer.connected = true;
                if (roomState.status === 'Lobby') {
                    if (typeof playerName === 'string' && playerName.trim()) {
                        existingPlayer.username = chosenName;
                    }
                    if (avatar) {
                        existingPlayer.avatar = avatar;
                    }
                }
                await roomService.updateRoomState(roomCode, roomState);
            }

            await playerService.savePlayerSession(playerId, {
                socketId: socket.id,
                roomCode,
                username: chosenName
            });

            await emitPersonalizedToRoom(io, roomCode, 'player_joined', roomState, () => ({
                playerId,
                playerName: chosenName
            }));
            await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);

            const safeRoom = roomService.sanitizeRoomStateForPlayer(roomState, playerId);
            if (typeof callback === 'function') callback({ success: true, room: safeRoom, playerId });
        } catch (err) {
            logger.error('Error joining room:', err.message);
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('leave_room', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = undefined;
            }
            const roomCode = resolveRoomCode(socket, payload);
            if (!roomCode) {
                if (typeof callback === 'function') callback({ success: false, error: 'Room code is required' });
                return;
            }

            socket.leave(roomCode);
            if (socket.voiceRoom) {
                socket.to(socket.voiceRoom).emit('voice_user_left', { playerId, socketId: socket.id });
                socket.leave(socket.voiceRoom);
                socket.voiceRoom = null;
            } else {
                socket.leave(`${roomCode}_voice`);
            }

            socket.roomCode = null;
            socket.data.roomCode = null;

            await removePlayerFromRoom(io, roomCode, playerId, 'player_left');

            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('start_game', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = undefined;
            }
            const roomCode = resolveRoomCode(socket, payload);
            const currentRoom = await roomService.getRoomState(roomCode);
            if (!currentRoom) throw new Error('Room not found');
            if (currentRoom.hostId !== playerId) throw new Error('Only the host can start the game');
            if (currentRoom.status === 'In Game') throw new Error('Game is already in progress');
            if (currentRoom.players.length < 2) throw new Error('Not enough players to start');

            const allReady = currentRoom.players.every(
                p => p.playerId === currentRoom.hostId || p.isReady
            );
            if (!allReady) throw new Error('All players must be ready to start');

            const roomState = await gameLogic.startGame(roomCode);
            await emitPersonalizedToRoom(io, roomCode, 'game_started', roomState);
            await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);

            const currentPlayer = roomState.players[roomState.gameState.currentPlayerIndex];
            const turnDuration = clamp(roomState.settings?.turnTimer, 10, 90, 30);
            if (currentPlayer) {
                await emitPersonalizedToRoom(io, roomCode, 'turn_changed', roomState, () => ({
                    currentPlayerId: currentPlayer.playerId,
                    timer: turnDuration
                }));
                setTurnTimer(io, roomCode, turnDuration);
            }

            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('play_card', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { roomCode, card, cardId, chosenColor } = payload || {};
            const resolvedRoomCode = resolveRoomCode(socket, { roomCode });
            if (!resolvedRoomCode) throw new Error('Room code is required');

            const targetCardId = cardId || card?.id;
            if (!targetCardId) {
                throw new Error('Card not found');
            }

            const { roomState, result } = await gameLogic.playCard(
                resolvedRoomCode,
                playerId,
                targetCardId,
                chosenColor
            );

            await emitPersonalizedToRoom(io, resolvedRoomCode, 'card_played', roomState, () => ({
                playerId,
                card: result.cardPlayed,
                chosenColor: roomState.gameState.currentColor
            }));

            if (result.penalizedPlayerId && result.penaltyCards?.length) {
                await emitPersonalizedToRoom(io, resolvedRoomCode, 'cards_drawn', roomState, (viewerId) => ({
                    playerId: result.penalizedPlayerId,
                    numCards: result.penaltyCards.length,
                    drawnCards: viewerId === result.penalizedPlayerId ? result.penaltyCards : []
                }));
            }

            await emitPersonalizedToRoom(io, resolvedRoomCode, 'room_update', roomState);

            if (result.gameOver) {
                clearRoomTimer(resolvedRoomCode);
                await emitPersonalizedToRoom(io, resolvedRoomCode, 'game_over', roomState, () => ({
                    winner: playerId
                }));
            } else {
                const nextPlayer = roomState.players[roomState.gameState.currentPlayerIndex];
                const turnDuration = clamp(roomState.settings?.turnTimer, 10, 90, 30);
                if (nextPlayer) {
                    await emitPersonalizedToRoom(io, resolvedRoomCode, 'turn_changed', roomState, () => ({
                        currentPlayerId: nextPlayer.playerId,
                        timer: turnDuration
                    }));
                    setTurnTimer(io, resolvedRoomCode, turnDuration);
                }
            }
            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('choose_color', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { color, roomCode } = payload || {};
            const resolvedRoomCode = resolveRoomCode(socket, { roomCode });
            if (!resolvedRoomCode) throw new Error('Room code is required');
            if (!isValidPlay.VALID_WILD_COLORS.includes(color)) {
                throw new Error('Invalid color selection');
            }

            const roomState = await roomService.getRoomState(resolvedRoomCode);
            if (!roomState || roomState.status !== 'In Game') throw new Error('Game is not active');

            roomState.gameState.currentColor = color;
            await roomService.updateRoomState(resolvedRoomCode, roomState);

            io.to(resolvedRoomCode).emit('color_selected', { color, playerId });
            await emitPersonalizedToRoom(io, resolvedRoomCode, 'room_update', roomState);
            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('draw_card', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = undefined;
            }
            const roomCode = resolveRoomCode(socket, payload);
            if (!roomCode) throw new Error('Room code is required');

            const { roomState, drawnCards } = await gameLogic.drawCard(roomCode, playerId);
            await emitPersonalizedToRoom(io, roomCode, 'cards_drawn', roomState, (viewerId) => ({
                playerId,
                numCards: drawnCards.length,
                drawnCards: viewerId === playerId ? drawnCards : []
            }));
            await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);

            const nextPlayer = roomState.players[roomState.gameState.currentPlayerIndex];
            const turnDuration = clamp(roomState.settings?.turnTimer, 10, 90, 30);
            if (nextPlayer) {
                await emitPersonalizedToRoom(io, roomCode, 'turn_changed', roomState, () => ({
                    currentPlayerId: nextPlayer.playerId,
                    timer: turnDuration
                }));
                setTurnTimer(io, roomCode, turnDuration);
            }

            if (typeof callback === 'function') callback({ success: true, cards: drawnCards });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('call_uno', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = undefined;
            }
            const roomCode = resolveRoomCode(socket, payload);
            const roomState = await gameLogic.callUno(roomCode, playerId);
            const player = roomState.players.find(p => p.playerId === playerId);
            const displayName = player?.username || getUsername();

            await emitPersonalizedToRoom(io, roomCode, 'uno_called', roomState, () => ({
                playerId,
                playerName: displayName
            }));
            await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);
            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('send_chat', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { roomCode, message } = payload || {};
            const resolvedRoomCode = resolveRoomCode(socket, { roomCode });
            if (!resolvedRoomCode) {
                if (typeof callback === 'function') callback({ success: false, error: 'Room code is required' });
                return;
            }
            if (typeof message !== 'string' || !message.trim()) {
                if (typeof callback === 'function') callback({ success: false, error: 'Message cannot be empty' });
                return;
            }

            const roomState = await roomService.getRoomState(resolvedRoomCode);
            const player = roomState?.players.find(p => p.playerId === playerId);
            const displayName = player?.username || getUsername();

            io.to(resolvedRoomCode).emit('chat_message', {
                playerId,
                playerName: displayName,
                message: message.trim().slice(0, 500),
                timestamp: Date.now(),
                type: 'chat',
                id: `${playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
            });
            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('set_ready', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { isReady, roomCode: rawRoomCode } = payload || {};
            const roomCode = resolveRoomCode(socket, { roomCode: rawRoomCode });
            const roomState = await roomService.getRoomState(roomCode);
            if (!roomState) throw new Error('Room not found');

            const player = roomState.players.find(p => p.playerId === playerId);
            if (!player) throw new Error('Player not found');

            player.isReady = !!isReady;
            await roomService.updateRoomState(roomCode, roomState);

            await emitPersonalizedToRoom(io, roomCode, 'player_ready', roomState, () => ({
                playerId,
                isReady: player.isReady
            }));
            await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);
            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('update_settings', async (settings, callback) => {
        try {
            if (typeof settings === 'function') {
                callback = settings;
                settings = {};
            }
            const payload = settings || {};
            const roomCode = resolveRoomCode(socket, payload);
            const roomState = await roomService.getRoomState(roomCode);
            if (!roomState) throw new Error('Room not found');
            if (roomState.hostId !== playerId) throw new Error('Only the host can update settings');

            const nextSettings = sanitizeSettings(payload, roomState.settings);
            if (nextSettings.maxPlayers < roomState.players.length) {
                nextSettings.maxPlayers = Math.min(8, roomState.players.length);
            }

            roomState.settings = nextSettings;
            roomState.maxPlayers = nextSettings.maxPlayers;
            await roomService.updateRoomState(roomCode, roomState);

            await emitPersonalizedToRoom(io, roomCode, 'settings_updated', roomState, () => ({
                settings: roomState.settings
            }));
            await emitPersonalizedToRoom(io, roomCode, 'room_update', roomState);
            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('kick_player', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { playerId: targetPlayerId, roomCode: rawRoomCode } = payload || {};
            const roomCode = resolveRoomCode(socket, { roomCode: rawRoomCode });
            const roomState = await roomService.getRoomState(roomCode);
            if (!roomState) throw new Error('Room not found');
            if (roomState.hostId !== playerId) throw new Error('Only the host can kick players');
            if (!targetPlayerId || targetPlayerId === playerId) {
                throw new Error('Cannot kick yourself');
            }

            await removePlayerFromRoom(io, roomCode, targetPlayerId, 'player_kicked');

            // Disconnect kicked player's socket(s) from the room
            const sockets = await io.in(roomCode).fetchSockets();
            for (const s of sockets) {
                const sPlayerId = s.data?.user?.playerId || s.user?.playerId;
                if (sPlayerId === targetPlayerId) {
                    s.leave(roomCode);
                    s.leave(`${roomCode}_voice`);
                    if (s.data) s.data.roomCode = null;
                    if ('roomCode' in s) s.roomCode = null;
                }
            }

            if (typeof callback === 'function') callback({ success: true });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('challenge_uno', async (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { targetPlayerId, roomCode: rawRoomCode } = payload || {};
            const roomCode = resolveRoomCode(socket, { roomCode: rawRoomCode });
            const roomState = await roomService.getRoomState(roomCode);
            if (!roomState) throw new Error('Room not found');
            if (roomState.status !== 'In Game') throw new Error('Game is not active');

            const targetPlayer = roomState.players.find(player => player.playerId === targetPlayerId);
            if (!targetPlayer) throw new Error('Target player not found');

            const success = targetPlayer.hand.length === 1 && !targetPlayer.calledUNO;
            let penaltyCards = [];
            if (success) {
                const engine = new UnoEngine(roomState);
                penaltyCards = engine.applyPenalty(targetPlayerId);
                await roomService.updateRoomState(roomCode, engine.roomState);
            }

            const updatedRoomState = await roomService.getRoomState(roomCode);
            if (success && penaltyCards.length > 0) {
                await emitPersonalizedToRoom(io, roomCode, 'cards_drawn', updatedRoomState, (viewerId) => ({
                    playerId: targetPlayerId,
                    numCards: penaltyCards.length,
                    drawnCards: viewerId === targetPlayerId ? penaltyCards : []
                }));
            }
            await emitPersonalizedToRoom(io, roomCode, 'uno_challenge', updatedRoomState, () => ({
                challengerId: playerId,
                targetId: targetPlayerId,
                success
            }));
            await emitPersonalizedToRoom(io, roomCode, 'room_update', updatedRoomState);
            if (typeof callback === 'function') callback({ success: true, successChallenge: success });
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    setupVoiceHandlers(io, socket);
};

module.exports = setupSocketEvents;
module.exports.clearAllTimers = clearAllTimers;
