"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = exports.supabase = void 0;
require("dotenv/config");
const supabase_js_1 = require("@supabase/supabase-js");
const logger_1 = require("../utils/logger");
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://mock-project.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';
exports.supabase = (0, supabase_js_1.createClient)(SUPABASE_URL, SUPABASE_KEY);
const connectDB = async () => {
    // Supabase connects over HTTP/REST on query execution, so no persistent connection is required.
    logger_1.logger.info('Supabase client initialized.');
};
exports.connectDB = connectDB;
