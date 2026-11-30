"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiController = exports.AiController = void 0;
const ai_repository_1 = require("../repositories/ai.repository");
class AiController {
    analyzeDocument = async (req, res, next) => {
        try {
            // Mocking AI Document Analysis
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
                    name: 'Sarah Chen',
                    role: 'Senior Project Manager',
                    matchScore: 95,
                    availability: 'Immediate'
                },
                autoScheduledMeeting: {
                    date: new Date(Date.now() + 86400000).toISOString(),
                    link: 'https://meet.google.com/mock-link'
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
