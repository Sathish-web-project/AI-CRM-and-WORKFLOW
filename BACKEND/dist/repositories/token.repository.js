"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenRepository = exports.TokenRepository = void 0;
const database_1 = require("../config/database");
class TokenRepository {
    async createRefreshToken(data) {
        const tokenPayload = {
            ...data,
            createdAt: new Date().toISOString(),
        };
        const { data: newRecord, error } = await database_1.supabase
            .from('refresh_tokens')
            .insert([tokenPayload])
            .select()
            .single();
        if (error)
            throw error;
        return newRecord;
    }
    async findRefreshToken(tokenStr) {
        const { data, error } = await database_1.supabase
            .from('refresh_tokens')
            .select('*')
            .eq('token', tokenStr)
            .limit(1)
            .maybeSingle();
        if (error)
            return null;
        return data;
    }
    async revokeRefreshToken(tokenStr) {
        const { error } = await database_1.supabase
            .from('refresh_tokens')
            .update({ revoked: true })
            .eq('token', tokenStr);
        if (error)
            throw error;
    }
    async revokeAllUserTokens(userId) {
        const { error } = await database_1.supabase
            .from('refresh_tokens')
            .update({ revoked: true })
            .eq('userId', userId)
            .eq('revoked', false);
        if (error)
            throw error;
    }
    async recordLoginHistory(data) {
        const historyPayload = {
            ...data,
            createdAt: new Date().toISOString()
        };
        const { error } = await database_1.supabase
            .from('login_history')
            .insert([historyPayload]);
        if (error)
            throw error;
    }
}
exports.TokenRepository = TokenRepository;
exports.tokenRepository = new TokenRepository();
