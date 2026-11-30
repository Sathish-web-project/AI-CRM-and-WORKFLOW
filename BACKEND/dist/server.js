"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const logger_1 = require("./utils/logger");
const socket_io_1 = require("socket.io");
const database_1 = require("./config/database");
// Connect to Database
(0, database_1.connectDB)();
const PORT = process.env.PORT || 5000;
const server = http_1.default.createServer(app_1.default);
// Initialize Socket.IO
const io = new socket_io_1.Server(server, {
    cors: {
        origin: process.env.CORS_ORIGIN || '*',
        methods: ['GET', 'POST']
    }
});
io.on('connection', (socket) => {
    logger_1.logger.info(`Socket connected: ${socket.id}`);
    socket.on('disconnect', () => {
        logger_1.logger.info(`Socket disconnected: ${socket.id}`);
    });
});
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        logger_1.logger.error(`Port ${PORT} is already in use. Stop the existing server process before starting a new one.`);
    }
    else {
        logger_1.logger.error('Server error:', err);
    }
    process.exit(1);
});
const shutdown = () => {
    io.close();
    server.close(() => {
        process.exit(0);
    });
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
server.listen(PORT, () => {
    logger_1.logger.info(`🚀 Server running on port ${PORT}`);
});
