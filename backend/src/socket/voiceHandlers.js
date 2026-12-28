const logger = require('../utils/logger');

const setupVoiceHandlers = (io, socket) => {
    const getUser = () => socket.user || socket.data.user || {};

    socket.on('join_voice', (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { roomCode } = payload || {};
            const resolvedRoomCode = (roomCode || socket.roomCode || '').trim().toUpperCase();
            if (!resolvedRoomCode) {
                if (typeof callback === 'function') callback({ success: false, error: 'Room code is required' });
                return;
            }

            const { playerId, username } = getUser();
            const voiceRoom = `${resolvedRoomCode}_voice`;
            socket.join(voiceRoom);
            socket.voiceRoom = voiceRoom;

            logger.info(`Player ${username} (${playerId}) joined voice in room ${resolvedRoomCode}`);

            socket.to(voiceRoom).emit('voice_user_joined', {
                playerId,
                socketId: socket.id
            });

            if (typeof callback === 'function') callback({ success: true });
        } catch (error) {
            logger.error(`Error joining voice: ${error.message}`);
            if (typeof callback === 'function') callback({ success: false, error: error.message });
        }
    });

    socket.on('leave_voice', (payload, callback) => {
        try {
            if (typeof payload === 'function') {
                callback = payload;
                payload = {};
            }
            const { roomCode } = payload || {};
            const resolvedRoomCode = (roomCode || socket.roomCode || '').trim().toUpperCase();
            const voiceRoom = resolvedRoomCode ? `${resolvedRoomCode}_voice` : socket.voiceRoom;
            if (!voiceRoom) {
                if (typeof callback === 'function') callback({ success: true });
                return;
            }

            const { playerId, username } = getUser();
            socket.leave(voiceRoom);
            if (socket.voiceRoom === voiceRoom) {
                socket.voiceRoom = null;
            }

            logger.info(`Player ${username} (${playerId}) left voice in room ${resolvedRoomCode || voiceRoom}`);

            socket.to(voiceRoom).emit('voice_user_left', {
                playerId,
                socketId: socket.id
            });

            if (typeof callback === 'function') callback({ success: true });
        } catch (error) {
            logger.error(`Error leaving voice: ${error.message}`);
            if (typeof callback === 'function') callback({ success: false, error: error.message });
        }
    });

    socket.on('webrtc_offer', (payload) => {
        const { targetSocketId, offer, roomCode } = payload || {};
        const resolvedRoomCode = (roomCode || socket.roomCode || '').trim().toUpperCase();
        if (!resolvedRoomCode || !targetSocketId || !offer) return;

        const { playerId } = getUser();
        io.to(targetSocketId).emit('webrtc_offer', {
            senderId: playerId,
            senderSocketId: socket.id,
            offer
        });
    });

    socket.on('webrtc_answer', (payload) => {
        const { targetSocketId, answer, roomCode } = payload || {};
        const resolvedRoomCode = (roomCode || socket.roomCode || '').trim().toUpperCase();
        if (!resolvedRoomCode || !targetSocketId || !answer) return;

        const { playerId } = getUser();
        io.to(targetSocketId).emit('webrtc_answer', {
            senderId: playerId,
            senderSocketId: socket.id,
            answer
        });
    });

    socket.on('webrtc_ice_candidate', (payload) => {
        const { targetSocketId, candidate, roomCode } = payload || {};
        const resolvedRoomCode = (roomCode || socket.roomCode || '').trim().toUpperCase();
        if (!resolvedRoomCode || !targetSocketId || !candidate) return;

        const { playerId } = getUser();
        io.to(targetSocketId).emit('webrtc_ice_candidate', {
            senderId: playerId,
            senderSocketId: socket.id,
            candidate
        });
    });

    socket.on('disconnect', () => {
        if (socket.voiceRoom) {
            const { playerId } = getUser();
            socket.to(socket.voiceRoom).emit('voice_user_left', {
                playerId,
                socketId: socket.id
            });
            socket.voiceRoom = null;
        }
    });
};

module.exports = setupVoiceHandlers;
