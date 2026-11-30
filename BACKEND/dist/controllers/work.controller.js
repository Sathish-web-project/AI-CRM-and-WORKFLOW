"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.workController = exports.WorkController = void 0;
const work_repository_1 = require("../repositories/work.repository");
const automation_repository_1 = require("../repositories/automation.repository");
const notification_repository_1 = require("../repositories/notification.repository");
class WorkController {
    // Tasks
    async getTasks(req, res, next) {
        try {
            const tasks = await work_repository_1.workRepository.getTasks();
            res.json({ success: true, data: tasks });
        }
        catch (error) {
            next(error);
        }
    }
    async createTask(req, res, next) {
        try {
            const task = await work_repository_1.workRepository.createTask(req.body);
            res.status(201).json({ success: true, data: task });
        }
        catch (error) {
            next(error);
        }
    }
    // Meetings
    async getMeetings(req, res, next) {
        try {
            const meetings = await work_repository_1.workRepository.getMeetings();
            res.json({ success: true, data: meetings });
        }
        catch (error) {
            next(error);
        }
    }
    async createMeeting(req, res, next) {
        try {
            const meeting = await work_repository_1.workRepository.createMeeting(req.body);
            res.status(201).json({ success: true, data: meeting });
        }
        catch (error) {
            next(error);
        }
    }
    // Projects
    async getProjects(req, res, next) {
        try {
            const projects = await work_repository_1.workRepository.getProjects();
            res.json({ success: true, data: projects });
        }
        catch (error) {
            next(error);
        }
    }
    async createProject(req, res, next) {
        try {
            const project = await work_repository_1.workRepository.createProject(req.body);
            res.status(201).json({ success: true, data: project });
        }
        catch (error) {
            next(error);
        }
    }
    async updateProjectPhase(req, res, next) {
        try {
            const id = String(req.params.id);
            const { phase } = req.body;
            const project = await work_repository_1.workRepository.updateProjectPhase(id, phase);
            res.status(200).json({ success: true, data: project, message: 'Project phase updated successfully' });
        }
        catch (error) {
            next(error);
        }
    }
    // Automations
    async getAutomations(req, res, next) {
        try {
            const orgId = req.user.organizationId;
            const data = await automation_repository_1.automationRepository.getAutomations(orgId);
            res.json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    }
    async createAutomation(req, res, next) {
        try {
            const orgId = req.user.organizationId;
            const data = await automation_repository_1.automationRepository.createAutomation({ ...req.body, organizationId: orgId });
            res.status(201).json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    }
    // Notifications
    async getNotifications(req, res, next) {
        try {
            const orgId = req.user.organizationId;
            const data = await notification_repository_1.notificationRepository.getNotifications(orgId);
            res.json({ success: true, data });
        }
        catch (error) {
            next(error);
        }
    }
    async markNotificationRead(req, res, next) {
        try {
            const orgId = req.user.organizationId;
            await notification_repository_1.notificationRepository.markAsRead(req.params.id, orgId);
            res.json({ success: true });
        }
        catch (error) {
            next(error);
        }
    }
}
exports.WorkController = WorkController;
exports.workController = new WorkController();
