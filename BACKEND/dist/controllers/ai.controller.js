"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiController = exports.AiController = void 0;
const ai_repository_1 = require("../repositories/ai.repository");
const nexoraAssistant_service_1 = require("../services/nexoraAssistant.service");
class AiController {
    chat = async (req, res, next) => {
        try {
            const { message, history } = req.body;
            if (!message || !String(message).trim()) {
                return res.status(400).json({ success: false, message: 'Message is required' });
            }
            const user = req.user;
            const result = await nexoraAssistant_service_1.nexoraAssistantService.chat(user, String(message), Array.isArray(history) ? history : []);
            res.status(200).json({ success: true, data: result });
        }
        catch (error) {
            next(error);
        }
    };
    executeAction = async (req, res, next) => {
        try {
            const { action } = req.body;
            if (!action || !action.actionType) {
                return res.status(400).json({ success: false, message: 'Valid proposed action is required' });
            }
            const user = req.user;
            const created = await nexoraAssistant_service_1.nexoraAssistantService.executeAuthorizedAction(user, action);
            res.status(201).json({
                success: true,
                data: created,
                message: `${action.title} completed and verified.`
            });
        }
        catch (error) {
            if (String(error?.message || '').startsWith('Forbidden')) {
                return res.status(403).json({ success: false, message: error.message });
            }
            next(error);
        }
    };
    analyzeDocument = async (req, res, next) => {
        try {
            const analysis = {
                projectType: 'Web Platform Development',
                estimatedBudget: '₹12,00,000 - ₹18,00,000',
                technologies: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
                estimatedDuration: '3 - 5 Months',
                features: [
                    'User Authentication (Role-based)',
                    'AI-driven Recommendations',
                    'Payment Gateway Integration',
                    'Admin Dashboard'
                ],
                complexity: 'High',
                requiredTeam: ['Project Manager', 'Frontend Developer', 'Backend Developer', 'QA Engineer'],
                leadScore: 92
            };
            res.status(200).json({ success: true, data: analysis });
        }
        catch (error) {
            next(error);
        }
    };
    recommendManager = async (req, res, next) => {
        try {
            const recommendations = {
                manager: {
                    name: 'Project Manager',
                    role: 'Senior Project Manager',
                    matchScore: 95,
                    availability: 'Immediate'
                },
                autoScheduledMeeting: {
                    date: new Date(Date.now() + 86400000).toISOString(),
                    link: ''
                }
            };
            res.status(200).json({ success: true, data: recommendations });
        }
        catch (error) {
            next(error);
        }
    };
    getChats = async (req, res, next) => {
        try {
            const orgId = req.user.organizationId;
            const data = await ai_repository_1.aiRepository.getMessages(orgId);
            res.status(200).json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    };
    saveMessage = async (req, res, next) => {
        try {
            const orgId = req.user.organizationId;
            const data = await ai_repository_1.aiRepository.saveMessage({ ...req.body, organizationId: orgId });
            res.status(201).json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.AiController = AiController;
exports.aiController = new AiController();
