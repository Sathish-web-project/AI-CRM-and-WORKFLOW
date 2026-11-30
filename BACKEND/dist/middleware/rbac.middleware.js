"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeRole = void 0;
const error_middleware_1 = require("./error.middleware");
const authorizeRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return next(new error_middleware_1.AppError('Forbidden: Access denied', 403));
        }
        if (!allowedRoles.includes(req.user.role)) {
            return next(new error_middleware_1.AppError('Forbidden: You do not have permission to perform this action', 403));
        }
        next();
    };
};
exports.authorizeRole = authorizeRole;
