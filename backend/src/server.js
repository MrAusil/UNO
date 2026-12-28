const http = require('http');
const mongoose = require('mongoose');
const app = require('./app');
const initializeSocket = require('./socket/socketServer');
const setupSocketEvents = require('./socket/socketEvents');
const connectDB = require('./config/db');
const redisConfig = require('./config/redis');
const { PORT } = require('./config/env');
const logger = require('./utils/logger');

const server = http.createServer(app);

const startServer = async () => {
    try {
        await connectDB();
        await redisConfig.connectRedis();

        initializeSocket(server);

        server.listen(PORT, () => {
            logger.info(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
        });
    } catch (error) {
        logger.error(`Error starting server: ${error.message}`);
        process.exit(1);
    }
};

startServer();

const shutdown = async (signal) => {
    logger.info(`${signal} received, shutting down gracefully`);
    setupSocketEvents.clearAllTimers();

    server.close(async () => {
        try {
            if (redisConfig.redisClient) {
                await redisConfig.redisClient.quit();
            }
            if (mongoose.connection.readyState !== 0) {
                await mongoose.connection.close();
            }
        } catch (err) {
            logger.error(`Error during shutdown: ${err.message}`);
        } finally {
            logger.info('Process terminated');
            process.exit(0);
        }
    });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
