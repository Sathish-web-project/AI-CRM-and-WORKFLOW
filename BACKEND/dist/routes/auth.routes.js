"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validate_middleware_1 = require("../middleware/validate.middleware");
const auth_validation_1 = require("../validations/auth.validation");
const router = (0, express_1.Router)();
router.post('/register', (0, validate_middleware_1.validate)(auth_validation_1.registerSchema), auth_controller_1.authController.register);
router.post('/login', (0, validate_middleware_1.validate)(auth_validation_1.loginSchema), auth_controller_1.authController.login);
router.post('/refresh-token', auth_controller_1.authController.refreshToken);
router.post('/forgot-password', (0, validate_middleware_1.validate)(auth_validation_1.forgotPasswordSchema), auth_controller_1.authController.forgotPassword);
router.post('/reset-password', (0, validate_middleware_1.validate)(auth_validation_1.resetPasswordSchema), auth_controller_1.authController.resetPassword);
// Protected routes
router.use(auth_middleware_1.authenticateJWT);
router.post('/logout', auth_controller_1.authController.logout);
router.post('/change-password', (0, validate_middleware_1.validate)(auth_validation_1.changePasswordSchema), auth_controller_1.authController.changePassword);
router.get('/me', auth_controller_1.authController.getMe);
exports.default = router;
