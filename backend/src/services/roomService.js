const crypto = require('crypto');
const redisConfig = require('../config/redis');

const ROOM_PREFIX = 'room:';
const inMemoryRooms = new Map();

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const normalizeRoomCode = (code) =>
    typeof code === 'string' ? code.trim().toUpperCase() : '';

const generateRoomCode = (length = 6) => {
    const bytes = crypto.randomBytes(length);
    let code = '';
    for (let i = 0; i < length; i++) {
        code += ROOM_CODE_CHARS[bytes[i] % ROOM_CODE_CHARS.length];
    }
    return code;
};

const createRoom = async (roomCode, hostId) => {
    const normalizedCode = normalizeRoomCode(roomCode) || generateRoomCode();
    const roomState = {
        roomCode: normalizedCode,
        hostId,
        players: [],
        gameState: null,
        maxPlayers: 8,
        status: 'Lobby',
        settings: {
            maxPlayers: 8,
            turnTimer: 30,
            maxRounds: 1,
            gameSpeed: 'normal',
            stackDrawCards: false,
            forcePlay: false
        },
        createdAt: Date.now()
    };

    if (redisConfig.redisClient) {
        await redisConfig.redisClient.set(`${ROOM_PREFIX}${normalizedCode}`, JSON.stringify(roomState));
        await redisConfig.redisClient.expire(`${ROOM_PREFIX}${normalizedCode}`, 2 * 60 * 60);
    } else {
        inMemoryRooms.set(normalizedCode, roomState);
    }

    return roomState;
};

const getRoomState = async (roomCode) => {
    const normalizedCode = normalizeRoomCode(roomCode);
    if (!normalizedCode) return null;

    if (!redisConfig.redisClient) return inMemoryRooms.get(normalizedCode) || null;
    const data = await redisConfig.redisClient.get(`${ROOM_PREFIX}${normalizedCode}`);
    return data ? JSON.parse(data) : null;
};

const updateRoomState = async (roomCode, state) => {
    const normalizedCode = normalizeRoomCode(roomCode);
    if (!normalizedCode) return;

    if (redisConfig.redisClient) {
        await redisConfig.redisClient.set(`${ROOM_PREFIX}${normalizedCode}`, JSON.stringify(state));
        await redisConfig.redisClient.expire(`${ROOM_PREFIX}${normalizedCode}`, 2 * 60 * 60);
    } else {
        inMemoryRooms.set(normalizedCode, state);
    }
};

const deleteRoom = async (roomCode) => {
    const normalizedCode = normalizeRoomCode(roomCode);
    if (!normalizedCode) return;

    if (redisConfig.redisClient) {
        await redisConfig.redisClient.del(`${ROOM_PREFIX}${normalizedCode}`);
    } else {
        inMemoryRooms.delete(normalizedCode);
    }
};

const sanitizeRoomStateForPlayer = (roomState, viewerPlayerId) => {
    if (!roomState) return null;

    return {
        ...roomState,
        players: (roomState.players || []).map((player) => {
            const hand = Array.isArray(player.hand) ? player.hand : [];
            return {
                playerId: player.playerId,
                username: player.username,
                avatar: player.avatar,
                calledUNO: !!player.calledUNO,
                connected: player.connected !== false,
                isReady: !!player.isReady,
                score: typeof player.score === 'number' ? player.score : 0,
                cardCount: hand.length,
                hand: player.playerId === viewerPlayerId ? hand : []
            };
        }),
        gameState: roomState.gameState
            ? {
                ...roomState.gameState,
                deckCount: Array.isArray(roomState.gameState.deck) ? roomState.gameState.deck.length : 0,
                deck: []
            }
            : null
    };
};

module.exports = {
    normalizeRoomCode,
    generateRoomCode,
    createRoom,
    getRoomState,
    updateRoomState,
    deleteRoom,
    sanitizeRoomStateForPlayer
};
