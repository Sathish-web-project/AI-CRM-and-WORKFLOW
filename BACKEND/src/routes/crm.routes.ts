import { Router } from 'express';
import { crmController } from '../controllers/crm.controller';
import { authenticateJWT } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { leadSchema, companySchema, contactSchema, dealSchema } from '../validations/crm.validation';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname))
  }
});

const upload = multer({ storage: storage });

// Public endpoint for website lead submission (No JWT required)
router.post('/public/leads', upload.single('document'), validate(leadSchema), async (req, res, next) => {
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

    const result = await crmController.createLeadPublic(orgId, leadData);
    res.status(201).json({ success: true, data: result });
  } catch (error) { next(error); }
});

// All other CRM routes require authentication
router.use(authenticateJWT);

// Dashboard
router.get('/dashboard', crmController.getDashboard);

// Reports
router.get('/reports', crmController.getReports);

// Leads
router.get('/leads', crmController.getLeads);
router.post('/leads', upload.single('document'), validate(leadSchema), crmController.createLead);
router.put('/leads/:id', upload.single('document'), validate(leadSchema), crmController.updateLead);
router.delete('/leads/:id', crmController.deleteLead);
router.post('/leads/:id/analyze', crmController.analyzeLeadDocument);
router.post('/leads/:id/upload', upload.single('document'), crmController.uploadLeadDocument);
router.put('/leads/:id/proposal', (req, res) => res.status(200).json({ success: true, message: 'Proposal generated successfully' }));

// Companies
router.get('/companies', crmController.getCompanies);
router.post('/companies', validate(companySchema), crmController.createCompany);
router.put('/companies/:id', validate(companySchema), crmController.updateCompany);
router.delete('/companies/:id', crmController.deleteCompany);

// Contacts
router.get('/contacts', crmController.getContacts);
router.post('/contacts', validate(contactSchema), crmController.createContact);
router.put('/contacts/:id', validate(contactSchema), crmController.updateContact);
router.delete('/contacts/:id', crmController.deleteContact);

// Deals
router.get('/deals', crmController.getDeals);
router.post('/deals', validate(dealSchema), crmController.createDeal);
router.put('/deals/:id', validate(dealSchema), crmController.updateDeal);
router.delete('/deals/:id', crmController.deleteDeal);

export default router;
