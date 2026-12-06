"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_controller_1 = require("../controllers/admin.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
const uploadDir = path_1.default.join(process.cwd(), 'public', 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path_1.default.extname(file.originalname));
    }
});
const upload = (0, multer_1.default)({ storage });
router.use(auth_middleware_1.authenticateJWT);
// Team Management (Employees)
router.get('/employees', (0, rbac_middleware_1.authorizePermission)('Team Management', 'view'), admin_controller_1.adminController.getEmployees);
router.post('/employees', (0, rbac_middleware_1.authorizePermission)('Team Management', 'create'), admin_controller_1.adminController.createEmployee);
router.put('/employees/:id', (0, rbac_middleware_1.authorizePermission)('Team Management', 'edit'), admin_controller_1.adminController.updateEmployee);
router.delete('/employees/:id', (0, rbac_middleware_1.authorizePermission)('Team Management', 'delete'), admin_controller_1.adminController.deleteEmployee);
router.post('/employees/:id/photo', (0, rbac_middleware_1.authorizePermission)('Team Management', 'edit'), upload.single('photo'), admin_controller_1.adminController.uploadEmployeePhoto);
router.post('/employees/:id/documents', (0, rbac_middleware_1.authorizePermission)('Team Management', 'edit'), upload.array('files', 10), admin_controller_1.adminController.uploadEmployeeDocuments);
// Departments
router.get('/departments', (0, rbac_middleware_1.authorizePermission)('Team Management', 'view'), admin_controller_1.adminController.getDepartments);
router.post('/departments', (0, rbac_middleware_1.authorizePermission)('Team Management', 'create'), admin_controller_1.adminController.createDepartment);
router.put('/departments/:id', (0, rbac_middleware_1.authorizePermission)('Team Management', 'edit'), admin_controller_1.adminController.updateDepartment);
router.delete('/departments/:id', (0, rbac_middleware_1.authorizePermission)('Team Management', 'delete'), admin_controller_1.adminController.deleteDepartment);
// Designations
router.get('/designations', (0, rbac_middleware_1.authorizePermission)('Designation', 'view'), admin_controller_1.adminController.getDesignations);
router.post('/designations', (0, rbac_middleware_1.authorizePermission)('Designation', 'create'), admin_controller_1.adminController.createDesignation);
router.post('/designations/bulk-import', (0, rbac_middleware_1.authorizePermission)('Designation', 'create'), admin_controller_1.adminController.bulkImportDesignations);
router.put('/designations/:id', (0, rbac_middleware_1.authorizePermission)('Designation', 'edit'), admin_controller_1.adminController.updateDesignation);
router.delete('/designations/:id', (0, rbac_middleware_1.authorizePermission)('Designation', 'delete'), admin_controller_1.adminController.deleteDesignation);
router.get('/designation-categories', (0, rbac_middleware_1.authorizePermission)('Designation', 'view'), admin_controller_1.adminController.getDesignationCategories);
router.post('/designation-categories', (0, rbac_middleware_1.authorizePermission)('Designation', 'create'), admin_controller_1.adminController.createDesignationCategory);
// Roles & Permissions
router.get('/roles/my-permissions', admin_controller_1.adminController.getMyPermissions);
router.get('/roles/templates', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'view'), admin_controller_1.adminController.getRoleTemplates);
router.get('/roles', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'view'), admin_controller_1.adminController.getRoles);
router.post('/roles', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'create'), admin_controller_1.adminController.createRole);
router.post('/roles/bulk-assign', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'assign'), admin_controller_1.adminController.bulkAssignRole);
router.post('/roles/remove-assignment', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'assign'), admin_controller_1.adminController.removeRoleAssignment);
router.post('/roles/:id/duplicate', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'create'), admin_controller_1.adminController.duplicateRole);
router.put('/roles/:id', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'edit'), admin_controller_1.adminController.updateRole);
router.delete('/roles/:id', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'delete'), admin_controller_1.adminController.deleteRole);
router.get('/access-logs', (0, rbac_middleware_1.authorizePermission)('Roles & Permission', 'view'), admin_controller_1.adminController.getAccessLogs);
router.post('/access-logs', admin_controller_1.adminController.createAccessLog);
// Users
router.get('/users', (0, rbac_middleware_1.authorizePermission)('Users', 'view'), admin_controller_1.adminController.getUsers);
router.post('/users', (0, rbac_middleware_1.authorizePermission)('Users', 'create'), admin_controller_1.adminController.createUser);
router.post('/users/bulk-action', (0, rbac_middleware_1.authorizePermission)('Users', 'edit'), admin_controller_1.adminController.bulkUserAction);
router.put('/users/:id', (0, rbac_middleware_1.authorizePermission)('Users', 'edit'), admin_controller_1.adminController.updateUser);
router.post('/users/:id/avatar', (0, rbac_middleware_1.authorizePermission)('Users', 'edit'), upload.single('avatar'), admin_controller_1.adminController.uploadUserAvatar);
router.post('/users/:id/unlock', (0, rbac_middleware_1.authorizePermission)('Users', 'edit'), admin_controller_1.adminController.unlockUser);
router.post('/users/:id/reset-password', (0, rbac_middleware_1.authorizePermission)('Users', 'edit'), admin_controller_1.adminController.resetUserPassword);
router.post('/users/:id/invite', (0, rbac_middleware_1.authorizePermission)('Users', 'edit'), admin_controller_1.adminController.inviteUser);
router.get('/users/:id/login-history', (0, rbac_middleware_1.authorizePermission)('Users', 'view'), admin_controller_1.adminController.getUserLoginHistory);
router.post('/users/:id/revoke-sessions', (0, rbac_middleware_1.authorizePermission)('Users', 'edit'), admin_controller_1.adminController.revokeUserSessions);
router.delete('/users/:id', (0, rbac_middleware_1.authorizePermission)('Users', 'delete'), admin_controller_1.adminController.deleteUser);
router.get('/login-activity', (0, rbac_middleware_1.authorizePermission)('Users', 'view'), admin_controller_1.adminController.getAllLoginActivity);
exports.default = router;
