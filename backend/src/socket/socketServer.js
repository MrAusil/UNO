const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const redisConfig = require('../config/redis');
const socketAuthMiddleware = require('./socketMiddleware');
const setupSocketEvents = require('./socketEvents');
const { CLIENT_URL } = require('../config/env');
const logger = require('../utils/logger');

const parseOrigins = (clientUrl) => {
    const origins = String(clientUrl || 'http://localhost:3000')
        .split(',')
        .map(o => o.trim())
        .filter(Boolean);
    return origins.length === 1 ? origins[0] : origins;
};

const initializeSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: parseOrigins(CLIENT_URL),
            methods: ['GET', 'POST'],
            credentials: true
        }
    });

    // Redis adapter for horizontal scaling
    if (redisConfig.redisClient) {
        const subClient = redisConfig.redisClient.duplicate();
        subClient.on('error', (err) => logger.error('Redis SubClient Error', err));
        Promise.all([subClient.connect()]).then(() => {
            io.adapter(createAdapter(redisConfig.redisClient, subClient));
            logger.info('Socket.IO Redis adapter initialized');
        }).catch(err => {
            logger.warn('Failed to initialize Socket.IO Redis adapter', err);
        });
    } else {
        logger.warn('Running without Socket.IO Redis adapter');
    }

    io.use(socketAuthMiddleware);

    io.on('connection', (socket) => {
        logger.info(`Socket connected: ${socket.id} (User: ${socket.user.username})`);

        setupSocketEvents(io, socket);
    });

    return io;
};

module.exports = initializeSocket;
