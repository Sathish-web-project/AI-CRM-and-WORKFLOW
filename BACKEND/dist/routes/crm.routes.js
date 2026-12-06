"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const crm_controller_1 = require("../controllers/crm.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
const validate_middleware_1 = require("../middleware/validate.middleware");
const crm_validation_1 = require("../validations/crm.validation");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
// Ensure uploads directory exists
const uploadDir = path_1.default.join(process.cwd(), 'public', 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path_1.default.extname(file.originalname));
    }
});
const upload = (0, multer_1.default)({ storage: storage });
// Public endpoint for website lead submission (No JWT required)
router.post('/public/leads', upload.single('document'), (0, validate_middleware_1.validate)(crm_validation_1.leadSchema), async (req, res, next) => {
    try {
        const orgId = req.body.organizationId || 'default_org';
        const leadData = { ...req.body };
        // Map 'type' from formData to 'projectType' and remove non-column 'type'
        if (leadData.type && !leadData.projectType) {
            leadData.projectType = leadData.type;
        }
        delete leadData.type;
        if (!leadData.source) {
            leadData.source = 'Website';
        }
        if (req.file) {
            leadData.documentAvailable = true;
            leadData.documentName = req.file.originalname;
            leadData.documentUrl = `/uploads/${req.file.filename}`;
        }
        const result = await crm_controller_1.crmController.createLeadPublic(orgId, leadData);
        res.status(201).json({ success: true, data: result });
    }
    catch (error) {
        next(error);
    }
});
// All other CRM routes require authentication
router.use(auth_middleware_1.authenticateJWT);
// Dashboard
router.get('/dashboard', crm_controller_1.crmController.getDashboard);
// Reports
router.get('/reports', (0, rbac_middleware_1.authorizeAnyPermission)(['Business Reports', 'Analytics Dashboard'], 'view'), crm_controller_1.crmController.getReports);
// Leads
router.get('/leads', (0, rbac_middleware_1.authorizePermission)('Leads', 'view'), crm_controller_1.crmController.getLeads);
router.post('/leads', (0, rbac_middleware_1.authorizePermission)('Leads', 'create'), upload.single('document'), (0, validate_middleware_1.validate)(crm_validation_1.leadSchema), crm_controller_1.crmController.createLead);
router.put('/leads/:id', (0, rbac_middleware_1.authorizePermission)('Leads', 'edit'), upload.single('document'), (0, validate_middleware_1.validate)(crm_validation_1.leadSchema), crm_controller_1.crmController.updateLead);
router.delete('/leads/:id', (0, rbac_middleware_1.authorizePermission)('Leads', 'delete'), crm_controller_1.crmController.deleteLead);
router.post('/leads/:id/analyze', (0, rbac_middleware_1.authorizePermission)('Leads', 'view'), crm_controller_1.crmController.analyzeLeadDocument);
router.post('/leads/:id/upload', (0, rbac_middleware_1.authorizePermission)('Leads', 'edit'), upload.single('document'), crm_controller_1.crmController.uploadLeadDocument);
router.put('/leads/:id/proposal', (0, rbac_middleware_1.authorizePermission)('Leads', 'edit'), (req, res) => res.status(200).json({ success: true, message: 'Proposal generated successfully' }));
// Companies
router.get('/companies', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts', 'Leads'], 'view'), crm_controller_1.crmController.getCompanies);
router.post('/companies', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'create'), (0, validate_middleware_1.validate)(crm_validation_1.companySchema), crm_controller_1.crmController.createCompany);
router.put('/companies/:id', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'edit'), (0, validate_middleware_1.validate)(crm_validation_1.companySchema), crm_controller_1.crmController.updateCompany);
router.delete('/companies/:id', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'delete'), crm_controller_1.crmController.deleteCompany);
// Contacts
router.get('/contacts', (0, rbac_middleware_1.authorizePermission)('Contacts', 'view'), crm_controller_1.crmController.getContacts);
router.post('/contacts', (0, rbac_middleware_1.authorizePermission)('Contacts', 'create'), (0, validate_middleware_1.validate)(crm_validation_1.contactSchema), crm_controller_1.crmController.createContact);
router.put('/contacts/:id', (0, rbac_middleware_1.authorizePermission)('Contacts', 'edit'), (0, validate_middleware_1.validate)(crm_validation_1.contactSchema), crm_controller_1.crmController.updateContact);
router.delete('/contacts/:id', (0, rbac_middleware_1.authorizePermission)('Contacts', 'delete'), crm_controller_1.crmController.deleteContact);
// Deals
router.get('/deals', (0, rbac_middleware_1.authorizePermission)('Leads', 'view'), crm_controller_1.crmController.getDeals);
router.post('/deals', (0, rbac_middleware_1.authorizePermission)('Leads', 'create'), (0, validate_middleware_1.validate)(crm_validation_1.dealSchema), crm_controller_1.crmController.createDeal);
router.put('/deals/:id', (0, rbac_middleware_1.authorizePermission)('Leads', 'edit'), (0, validate_middleware_1.validate)(crm_validation_1.dealSchema), crm_controller_1.crmController.updateDeal);
router.delete('/deals/:id', (0, rbac_middleware_1.authorizePermission)('Leads', 'delete'), crm_controller_1.crmController.deleteDeal);
exports.default = router;
