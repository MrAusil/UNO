const roomService = require('../services/roomService');

const createRoom = async (req, res, next) => {
    try {
        const { playerId } = req.body || {};
        if (!playerId) {
            return res.status(400).json({ message: 'playerId is required' });
        }

        let roomCode = roomService.generateRoomCode();
        while (await roomService.getRoomState(roomCode)) {
            roomCode = roomService.generateRoomCode();
        }

        await roomService.createRoom(roomCode, playerId);

        res.status(201).json({ roomCode, hostId: playerId });
    } catch (error) {
        next(error);
    }
};

const joinRoom = async (req, res, next) => {
    try {
        const { roomCode, playerId, playerName, avatar } = req.body || {};
        const normalizedCode = roomService.normalizeRoomCode(roomCode);
        if (!normalizedCode || !playerId) {
            return res.status(400).json({ message: 'roomCode and playerId are required' });
        }

        const room = await roomService.getRoomState(normalizedCode);
        if (!room) {
            return res.status(404).json({ message: 'Room not found' });
        }

        const existingPlayer = room.players.find(p => p.playerId === playerId);
        if (room.status !== 'Lobby' && !existingPlayer) {
            return res.status(403).json({ message: 'Game already started or finished' });
        }

        if (!existingPlayer) {
            if (room.players.length >= room.maxPlayers) {
                return res.status(403).json({ message: 'Room is full' });
            }
            room.players.push({
                playerId,
                username: (typeof playerName === 'string' && playerName.trim()) ? playerName.trim().slice(0, 20) : 'Player',
                avatar: avatar || '🦊',
                hand: [],
                calledUNO: false,
                connected: true,
                isReady: false,
                score: 0
            });
            await roomService.updateRoomState(normalizedCode, room);
        }

        res.status(200).json({
            roomCode: normalizedCode,
            room: roomService.sanitizeRoomStateForPlayer(room, playerId)
        });
    } catch (error) {
        next(error);
    }
};

const getRoom = async (req, res, next) => {
    try {
        const normalizedCode = roomService.normalizeRoomCode(req.params.code);
        const room = await roomService.getRoomState(normalizedCode);
        if (!room) {
            return res.status(404).json({ message: 'Room not found' });
        }
        res.status(200).json({
            exists: true,
            roomCode: normalizedCode,
            playerCount: room.players.length,
            maxPlayers: room.maxPlayers,
            status: room.status,
            room: roomService.sanitizeRoomStateForPlayer(room, null)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createRoom,
    joinRoom,
    getRoom
};
