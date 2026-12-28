const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { JWT_SECRET } = require('../config/env');
const playerService = require('../services/playerService');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const socketAuthMiddleware = async (socket, next) => {
    try {
        const { token, playerId: clientPlayerId, playerName } = socket.handshake.auth || {};

        if (token) {
            const decoded = jwt.verify(token, JWT_SECRET);
            socket.user = decoded;
        } else if (typeof clientPlayerId === 'string' && UUID_REGEX.test(clientPlayerId)) {
            socket.user = {
                playerId: clientPlayerId,
                username: (typeof playerName === 'string' && playerName.trim())
                    ? playerName.trim().slice(0, 20)
                    : 'Guest_' + Math.floor(Math.random() * 1000)
            };
        } else {
            socket.user = {
                playerId: uuidv4(),
                username: (typeof playerName === 'string' && playerName.trim())
                    ? playerName.trim().slice(0, 20)
                    : 'Guest_' + Math.floor(Math.random() * 1000)
            };
        }

        // Resume session if exists
        const session = await playerService.getPlayerSession(socket.user.playerId);
        if (session) {
            if (session.roomCode) {
                socket.roomCode = session.roomCode;
            }
            if (session.username && !socket.handshake.auth?.playerName) {
                socket.user.username = session.username;
            }
        }

        socket.data.user = socket.user;
        socket.data.roomCode = socket.roomCode || null;
        next();
    } catch (error) {
        const fallbackId = (typeof socket.handshake.auth?.playerId === 'string' && UUID_REGEX.test(socket.handshake.auth.playerId))
            ? socket.handshake.auth.playerId
            : uuidv4();
        socket.user = {
            playerId: fallbackId,
            username: 'Guest_' + Math.floor(Math.random() * 1000)
        };
        socket.data.user = socket.user;
        socket.data.roomCode = null;
        next();
    }
};

module.exports = socketAuthMiddleware;
