"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateJWT = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const error_middleware_1 = require("./error.middleware");
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-change-in-prod';
const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new error_middleware_1.AppError('Unauthorized: No token provided', 401));
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.user = {
            id: decoded.id,
            role: decoded.role,
            organizationId: decoded.organizationId
        };
        next();
    }
    catch (err) {
        return next(new error_middleware_1.AppError('Unauthorized: Invalid or expired token', 401));
    }
};
exports.authenticateJWT = authenticateJWT;
