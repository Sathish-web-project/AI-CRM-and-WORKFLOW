import { Request, Response, NextFunction } from 'express';
import { workRepository } from '../repositories/work.repository';
import { automationRepository } from '../repositories/automation.repository';
import { notificationRepository } from '../repositories/notification.repository';
import { AuthRequest } from '../middleware/auth.middleware';

export class WorkController {
  // Tasks
  async getTasks(req: Request, res: Response, next: NextFunction) {
    try {
      const tasks = await workRepository.getTasks();
      res.json({ success: true, data: tasks });
    } catch (error) {
      next(error);
    }
  }

  async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      const task = await workRepository.createTask(req.body);
      res.status(201).json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  }

  // Meetings
  async getMeetings(req: Request, res: Response, next: NextFunction) {
    try {
      const meetings = await workRepository.getMeetings();
      res.json({ success: true, data: meetings });
    } catch (error) {
      next(error);
    }
  }

  async createMeeting(req: Request, res: Response, next: NextFunction) {
    try {
      const meeting = await workRepository.createMeeting(req.body);
      res.status(201).json({ success: true, data: meeting });
    } catch (error) {
      next(error);
    }
  }

  // Projects
  async getProjects(req: Request, res: Response, next: NextFunction) {
    try {
      const projects = await workRepository.getProjects();
      res.json({ success: true, data: projects });
    } catch (error) {
      next(error);
    }
  }

  async createProject(req: Request, res: Response, next: NextFunction) {
    try {
      const project = await workRepository.createProject(req.body);
      res.status(201).json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  }

  async updateProjectPhase(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id);
      const { phase } = req.body;
      const project = await workRepository.updateProjectPhase(id, phase);
      res.status(200).json({ success: true, data: project, message: 'Project phase updated successfully' });
    } catch (error) {
      next(error);
    }
  }
  // Automations
  async getAutomations(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const orgId = req.user!.organizationId;
      const data = await automationRepository.getAutomations(orgId);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async createAutomation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const orgId = req.user!.organizationId;
      const data = await automationRepository.createAutomation({ ...req.body, organizationId: orgId });
      res.status(201).json({ success: true, data });
    } catch (error) { next(error); }
  }

  // Notifications
  async getNotifications(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const orgId = req.user!.organizationId;
      const data = await notificationRepository.getNotifications(orgId);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async markNotificationRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const orgId = req.user!.organizationId;
      await notificationRepository.markAsRead(req.params.id as string, orgId);
      res.json({ success: true });
    } catch (error) { next(error); }
  }
}
export const workController = new WorkController();
