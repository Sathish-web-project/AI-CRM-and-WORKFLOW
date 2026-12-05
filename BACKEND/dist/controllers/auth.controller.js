"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = exports.AuthController = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const auth_service_1 = require("../services/auth.service");
const user_repository_1 = require("../repositories/user.repository");
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const getCookieOptions = (req, maxAgeMs) => ({
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' || req.secure,
    maxAge: maxAgeMs,
    path: '/',
});
const parseCookieToken = (cookieHeader, key) => {
    if (!cookieHeader)
        return undefined;
    for (const part of cookieHeader.split(';')) {
        const idx = part.indexOf('=');
        if (idx === -1)
            continue;
        if (part.slice(0, idx).trim() === key) {
            return decodeURIComponent(part.slice(idx + 1).trim());
        }
    }
    return undefined;
};
class AuthController {
    async register(req, res, next) {
        try {
            const result = await auth_service_1.authService.register(req.body);
            res.cookie('accessToken', result.accessToken, getCookieOptions(req, 15 * 60 * 1000));
            res.cookie('refreshToken', result.refreshToken, getCookieOptions(req, 30 * 24 * 60 * 60 * 1000));
            res.status(201).json({
                success: true,
                message: 'Registration successful',
                data: result
            });
        }
        catch (error) {
            next(error);
        }
    }
    async login(req, res, next) {
        try {
            const { email, password } = req.body;
            const ipAddress = req.ip || req.socket?.remoteAddress;
            const userAgent = req.headers['user-agent'];
            const result = await auth_service_1.authService.login(email, password, ipAddress, userAgent);
            res.cookie('accessToken', result.accessToken, getCookieOptions(req, 15 * 60 * 1000));
            res.cookie('refreshToken', result.refreshToken, getCookieOptions(req, 30 * 24 * 60 * 60 * 1000));
            res.status(200).json({
                success: true,
                message: 'Login successful',
                data: result
            });
        }
        catch (error) {
            next(error);
        }
    }
    async logout(req, res, next) {
        try {
            const refreshToken = req.body?.refreshToken || parseCookieToken(req.headers.cookie, 'refreshToken');
            const userId = req.user?.id;
            if (userId) {
                await auth_service_1.authService.logout(userId, refreshToken);
            }
            res.clearCookie('accessToken', { path: '/' });
            res.clearCookie('refreshToken', { path: '/' });
            res.status(200).json({
                success: true,
                message: 'Logged out successfully'
            });
        }
        catch (error) {
            next(error);
        }
    }
    async refreshToken(req, res, next) {
        try {
            const refreshToken = req.body?.refreshToken || parseCookieToken(req.headers.cookie, 'refreshToken');
            if (!refreshToken) {
                return res.status(400).json({ success: false, message: 'Refresh token is required' });
            }
            const result = await auth_service_1.authService.refreshToken(refreshToken);
            res.cookie('accessToken', result.accessToken, getCookieOptions(req, 15 * 60 * 1000));
            res.status(200).json({
                success: true,
                message: 'Token refreshed successfully',
                data: result
            });
        }
        catch (error) {
            next(error);
        }
    }
    async getMe(req, res, next) {
        try {
            const userId = req.user?.id;
            const fullUser = userId ? await user_repository_1.userRepository.findById(userId) : null;
            const source = fullUser || req.user || {};
            res.status(200).json({
                success: true,
                message: 'User profile retrieved',
                data: {
                    id: source.id,
                    firstName: source.firstName || 'User',
                    lastName: source.lastName || '',
                    email: source.email || '',
                    phone: source.phone || '',
                    role: source.displayRole || source.role || 'Staff',
                    timezone: source.timezone || 'Indian Standard Time (IST)',
                    avatar: source.avatar || null,
                    organizationId: source.organizationId || 'default_org'
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    async updateMe(req, res, next) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(401).json({ success: false, message: 'Unauthorized' });
            }
            const body = req.body || {};
            let avatarUrl = body.avatar;
            // Persist base64 image uploads to /public/uploads so image survives reloads and stays compact in DB
            if (typeof avatarUrl === 'string' && avatarUrl.startsWith('data:image/')) {
                const match = avatarUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
                if (match) {
                    const ext = match[1] === 'jpeg' ? 'jpg' : match[1].replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg';
                    const buffer = Buffer.from(match[2], 'base64');
                    const uploadDir = path_1.default.join(process.cwd(), 'public', 'uploads');
                    if (!fs_1.default.existsSync(uploadDir))
                        fs_1.default.mkdirSync(uploadDir, { recursive: true });
                    const fileName = `avatar-${userId}-${Date.now()}.${ext}`;
                    fs_1.default.writeFileSync(path_1.default.join(uploadDir, fileName), buffer);
                    avatarUrl = `/uploads/${fileName}`;
                }
            }
            const updatePayload = {};
            if (typeof body.firstName === 'string')
                updatePayload.firstName = body.firstName.trim();
            if (typeof body.lastName === 'string')
                updatePayload.lastName = body.lastName.trim();
            if (typeof body.email === 'string' && body.email.trim())
                updatePayload.email = body.email.trim().toLowerCase();
            if (typeof body.phone === 'string')
                updatePayload.phone = body.phone.trim();
            if (typeof body.timezone === 'string')
                updatePayload.timezone = body.timezone.trim();
            if (typeof body.role === 'string' && body.role.trim())
                updatePayload.displayRole = body.role.trim();
            if (avatarUrl !== undefined)
                updatePayload.avatar = avatarUrl;
            await user_repository_1.userRepository.update(userId, updatePayload);
            const updatedUser = await user_repository_1.userRepository.findById(userId);
            res.status(200).json({
                success: true,
                message: 'Profile updated successfully',
                data: {
                    id: updatedUser?.id || userId,
                    firstName: updatedUser?.firstName || body.firstName || '',
                    lastName: updatedUser?.lastName ?? body.lastName ?? '',
                    email: updatedUser?.email || body.email || '',
                    phone: updatedUser?.phone ?? body.phone ?? '',
                    role: updatedUser?.displayRole || body.role || updatedUser?.role || 'Super Admin',
                    timezone: updatedUser?.timezone || body.timezone || 'Indian Standard Time (IST)',
                    avatar: updatedUser?.avatar ?? avatarUrl ?? null,
                    organizationId: updatedUser?.organizationId || req.user?.organizationId || 'default_org'
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    async forgotPassword(req, res, next) {
        try {
            // Logic would go here. We mock it for now since we don't have an email provider.
            res.status(200).json({
                success: true,
                message: 'If an account exists, a reset email has been sent.'
            });
        }
        catch (error) {
            next(error);
        }
    }
    async resetPassword(req, res, next) {
        try {
            // Mock logic
            res.status(200).json({
                success: true,
                message: 'Password reset successfully'
            });
        }
        catch (error) {
            next(error);
        }
    }
    async changePassword(req, res, next) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(401).json({ success: false, message: 'Unauthorized' });
            }
            const { currentPassword, newPassword } = req.body;
            const user = await user_repository_1.userRepository.findById(userId);
            if (!user || !user.passwordHash) {
                return res.status(404).json({ success: false, message: 'User account not found' });
            }
            const valid = await bcrypt_1.default.compare(String(currentPassword || ''), user.passwordHash);
            if (!valid) {
                return res.status(400).json({ success: false, message: 'Current password is incorrect' });
            }
            const passwordHash = await bcrypt_1.default.hash(String(newPassword), 10);
            await user_repository_1.userRepository.update(userId, { passwordHash });
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: userId,
                role: req.user?.role,
                module: 'Security',
                action: 'edit',
                target: user.email,
                details: 'Changed account password',
                organizationId: req.user?.organizationId
            });
            res.status(200).json({
                success: true,
                message: 'Password changed successfully'
            });
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AuthController = AuthController;
exports.authController = new AuthController();
