"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const user_repository_1 = require("../repositories/user.repository");
const token_repository_1 = require("../repositories/token.repository");
const error_middleware_1 = require("../middleware/error.middleware");
const auth_types_1 = require("../types/auth.types");
const logger_1 = require("../utils/logger");
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-change-in-prod';
const ACCESS_TOKEN_EXPIRATION = '15m';
const REFRESH_TOKEN_EXPIRATION_DAYS = 30;
async function safeRecordLoginHistory(entry) {
    try {
        await token_repository_1.tokenRepository.recordLoginHistory(entry);
    }
    catch (err) {
        logger_1.logger.warn(`Failed to record login history: ${err?.message || err}`);
    }
}
class AuthService {
    async register(data) {
        const normalizedEmail = data.email.trim().toLowerCase();
        const existing = await user_repository_1.userRepository.findByEmail(normalizedEmail);
        if (existing) {
            throw new error_middleware_1.AppError('An account with this email already exists', 409);
        }
        const passwordHash = await bcrypt_1.default.hash(data.password, 10);
        const nameParts = (data.name || '').trim().split(/\s+/).filter(Boolean);
        const firstName = data.firstName || nameParts[0] || normalizedEmail.split('@')[0];
        const lastName = data.lastName || nameParts.slice(1).join(' ') || '';
        const user = await user_repository_1.userRepository.create({
            email: normalizedEmail,
            passwordHash,
            firstName,
            lastName,
            role: auth_types_1.Role.SALESPERSON,
            isActive: true,
            organizationId: 'default_org',
            failedLoginAttempts: 0,
            lockedUntil: null
        });
        const accessToken = jsonwebtoken_1.default.sign({ id: user.id, role: user.role, organizationId: user.organizationId }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRATION });
        const refreshTokenString = crypto_1.default.randomBytes(40).toString('hex');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRATION_DAYS);
        await token_repository_1.tokenRepository.createRefreshToken({
            token: refreshTokenString,
            userId: user.id,
            expiresAt,
            revoked: false
        });
        return {
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone || '',
                timezone: user.timezone || 'Indian Standard Time (IST)',
                avatar: user.avatar,
                role: user.displayRole || user.role,
                organizationId: user.organizationId
            },
            accessToken,
            refreshToken: refreshTokenString,
            expiresIn: 15 * 60
        };
    }
    async login(email, passwordStr, ipAddress, userAgent) {
        const normalizedEmail = email.trim().toLowerCase();
        const user = await user_repository_1.userRepository.findByEmail(normalizedEmail);
        if (!user) {
            await safeRecordLoginHistory({ emailAttempt: normalizedEmail, success: false, reason: 'User not found', ipAddress, userAgent });
            throw new error_middleware_1.AppError('Invalid email or password', 401);
        }
        if (!user.isActive || user.status === 'Inactive') {
            await safeRecordLoginHistory({ userId: user.id, emailAttempt: normalizedEmail, success: false, reason: 'Account deactivated', ipAddress, userAgent });
            throw new error_middleware_1.AppError('Your account is deactivated. Please contact an admin.', 403);
        }
        if (user.status === 'Suspended') {
            await safeRecordLoginHistory({ userId: user.id, emailAttempt: normalizedEmail, success: false, reason: 'Account suspended', ipAddress, userAgent });
            throw new error_middleware_1.AppError('Your account is suspended. Contact your administrator.', 403);
        }
        if (user.loginAccess === false) {
            await safeRecordLoginHistory({ userId: user.id, emailAttempt: normalizedEmail, success: false, reason: 'Login access disabled', ipAddress, userAgent });
            throw new error_middleware_1.AppError('BMS login access is disabled for this account.', 403);
        }
        if (user.accountExpiresAt && new Date(user.accountExpiresAt) < new Date()) {
            await safeRecordLoginHistory({ userId: user.id, emailAttempt: normalizedEmail, success: false, reason: 'Account expired', ipAddress, userAgent });
            throw new error_middleware_1.AppError('Your user account has expired. Contact an administrator to renew access.', 403);
        }
        if (user.lockedUntil && new Date() < new Date(user.lockedUntil)) {
            await safeRecordLoginHistory({ userId: user.id, emailAttempt: normalizedEmail, success: false, reason: 'Account locked', ipAddress, userAgent });
            throw new error_middleware_1.AppError('Account is temporarily locked due to multiple failed login attempts.', 403);
        }
        const isValidPassword = user.passwordHash
            ? await bcrypt_1.default.compare(passwordStr, user.passwordHash).catch(() => false)
            : false;
        if (!isValidPassword) {
            const failedAttempts = (user.failedLoginAttempts || 0) + 1;
            let lockedUntil = user.lockedUntil;
            if (failedAttempts >= 5) {
                lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // Lock for 15 mins
            }
            await user_repository_1.userRepository.update(user.id, { failedLoginAttempts: failedAttempts, lockedUntil });
            await safeRecordLoginHistory({ userId: user.id, emailAttempt: normalizedEmail, success: false, reason: 'Invalid password', ipAddress, userAgent });
            throw new error_middleware_1.AppError('Invalid email or password', 401);
        }
        // Success login
        const nowIso = new Date().toISOString();
        await user_repository_1.userRepository.update(user.id, { failedLoginAttempts: 0, lockedUntil: null, lastLogin: nowIso });
        await safeRecordLoginHistory({ userId: user.id, emailAttempt: normalizedEmail, success: true, ipAddress, userAgent });
        const accessToken = jsonwebtoken_1.default.sign({ id: user.id, role: user.role, organizationId: user.organizationId }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRATION });
        const refreshTokenString = crypto_1.default.randomBytes(40).toString('hex');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRATION_DAYS);
        await token_repository_1.tokenRepository.createRefreshToken({
            token: refreshTokenString,
            userId: user.id,
            expiresAt,
            revoked: false
        });
        return {
            user: {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone || '',
                timezone: user.timezone || 'Indian Standard Time (IST)',
                avatar: user.avatar,
                role: user.displayRole || user.role,
                organizationId: user.organizationId
            },
            accessToken,
            refreshToken: refreshTokenString,
            expiresIn: 15 * 60 // 15 mins in seconds
        };
    }
    async logout(userId, refreshTokenStr) {
        if (refreshTokenStr) {
            await token_repository_1.tokenRepository.revokeRefreshToken(refreshTokenStr);
        }
        else {
            await token_repository_1.tokenRepository.revokeAllUserTokens(userId);
        }
    }
    async refreshToken(tokenStr) {
        const token = await token_repository_1.tokenRepository.findRefreshToken(tokenStr);
        if (!token || token.revoked || new Date() > new Date(token.expiresAt)) {
            throw new error_middleware_1.AppError('Invalid or expired refresh token', 403);
        }
        const user = await user_repository_1.userRepository.findById(token.userId);
        if (!user || !user.isActive) {
            throw new error_middleware_1.AppError('User not found or inactive', 403);
        }
        const newAccessToken = jsonwebtoken_1.default.sign({ id: user.id, role: user.role, organizationId: user.organizationId }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRATION });
        return { accessToken: newAccessToken, expiresIn: 15 * 60 };
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
