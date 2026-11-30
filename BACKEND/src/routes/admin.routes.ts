import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { authenticateJWT } from '../middleware/auth.middleware';
import { authorizePermission } from '../middleware/rbac.middleware';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

const uploadDir = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

router.use(authenticateJWT);

// Team Management (Employees)
router.get('/employees', authorizePermission('Team Management', 'view'), adminController.getEmployees);
router.post('/employees', authorizePermission('Team Management', 'create'), adminController.createEmployee);
router.put('/employees/:id', authorizePermission('Team Management', 'edit'), adminController.updateEmployee);
router.delete('/employees/:id', authorizePermission('Team Management', 'delete'), adminController.deleteEmployee);
router.post('/employees/:id/photo', authorizePermission('Team Management', 'edit'), upload.single('photo'), adminController.uploadEmployeePhoto);
router.post('/employees/:id/documents', authorizePermission('Team Management', 'edit'), upload.array('files', 10), adminController.uploadEmployeeDocuments);

// Designations
router.get('/designations', authorizePermission('Designation', 'view'), adminController.getDesignations);
router.post('/designations', authorizePermission('Designation', 'create'), adminController.createDesignation);
router.put('/designations/:id', authorizePermission('Designation', 'edit'), adminController.updateDesignation);
router.delete('/designations/:id', authorizePermission('Designation', 'delete'), adminController.deleteDesignation);

// Roles & Permissions
router.get('/roles/my-permissions', adminController.getMyPermissions);
router.get('/roles', authorizePermission('Roles & Permission', 'view'), adminController.getRoles);
router.post('/roles', authorizePermission('Roles & Permission', 'create'), adminController.createRole);
router.put('/roles/:id', authorizePermission('Roles & Permission', 'edit'), adminController.updateRole);
router.delete('/roles/:id', authorizePermission('Roles & Permission', 'delete'), adminController.deleteRole);
router.get('/access-logs', authorizePermission('Roles & Permission', 'view'), adminController.getAccessLogs);
router.post('/access-logs', adminController.createAccessLog);

// Users
router.get('/users', authorizePermission('Users', 'view'), adminController.getUsers);
router.post('/users', authorizePermission('Users', 'create'), adminController.createUser);
router.put('/users/:id', authorizePermission('Users', 'edit'), adminController.updateUser);
router.post('/users/:id/reset-password', authorizePermission('Users', 'edit'), adminController.resetUserPassword);
router.post('/users/:id/invite', authorizePermission('Users', 'edit'), adminController.inviteUser);
router.get('/users/:id/login-history', authorizePermission('Users', 'view'), adminController.getUserLoginHistory);
router.delete('/users/:id', authorizePermission('Users', 'delete'), adminController.deleteUser);

export default router;
