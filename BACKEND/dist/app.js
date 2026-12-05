"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const error_middleware_1 = require("./middleware/error.middleware");
const logger_1 = require("./utils/logger");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const crm_routes_1 = __importDefault(require("./routes/crm.routes"));
const work_routes_1 = __importDefault(require("./routes/work.routes"));
const ai_routes_1 = __importDefault(require("./routes/ai.routes"));
const finance_routes_1 = __importDefault(require("./routes/finance.routes"));
const admin_routes_1 = __importDefault(require("./routes/admin.routes"));
const crmModules_routes_1 = __importDefault(require("./routes/crmModules.routes"));
const settings_routes_1 = __importDefault(require("./routes/settings.routes"));
const app = (0, express_1.default)();
const path_1 = __importDefault(require("path"));
app.use('/uploads', express_1.default.static(path_1.default.join(process.cwd(), 'public', 'uploads')));
// Security Middlewares
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: false,
    xFrameOptions: false,
}));
const rawCorsOrigin = process.env.CORS_ORIGIN || '*';
const allowedOrigins = rawCorsOrigin === '*'
    ? null
    : rawCorsOrigin.split(',').map((o) => o.trim()).filter(Boolean);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin || !allowedOrigins || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));
// Rate Limiter
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // generous limit for dashboard polling/tabs
});
app.use(limiter);
// Body Parsers
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Logging
app.use((0, morgan_1.default)('combined', {
    stream: {
        write: (message) => logger_1.logger.info(message.trim())
    }
}));
// API Routes
app.use('/api/v1/auth', auth_routes_1.default);
app.use('/api/v1/crm', crm_routes_1.default);
app.use('/api/v1/work', work_routes_1.default);
app.use('/api/v1/ai', ai_routes_1.default);
app.use('/api/v1/finance', finance_routes_1.default);
app.use('/api/v1/admin', admin_routes_1.default);
app.use('/api/v1/modules', crmModules_routes_1.default);
app.use('/api/v1/settings', settings_routes_1.default);
// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ success: true, message: 'Server is healthy' });
});
// Centralized Error Handling
app.use(error_middleware_1.errorMiddleware);
exports.default = app;
