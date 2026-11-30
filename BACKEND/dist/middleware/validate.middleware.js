"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const error_middleware_1 = require("./error.middleware");
const validate = (schema) => {
    return async (req, res, next) => {
        try {
            await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            next();
        }
        catch (error) {
            next(new error_middleware_1.AppError('Validation Error', 400, error.issues || error.errors));
        }
    };
};
exports.validate = validate;
