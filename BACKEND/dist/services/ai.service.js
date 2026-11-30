"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiService = exports.AiService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
function getOpenAIClient() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'missing-key') {
        return null;
    }
    const OpenAIClass = require('openai').default || require('openai');
    return new OpenAIClass({ apiKey });
}
function computeHeuristicLeadScore(leadData) {
    let score = 50; // base score
    const budgetStr = String(leadData.budget || leadData.value || '');
    const messageStr = String(leadData.message || leadData.description || '');
    if (budgetStr) {
        if (budgetStr.includes('50,000') || budgetStr.includes('1,00,000') || budgetStr.includes('50k'))
            score += 20;
        if (budgetStr.includes('5,00,000') || budgetStr === 'above_5lakh' || budgetStr.includes('Above'))
            score += 35;
    }
    if (messageStr.length > 50)
        score += 10;
    if (messageStr.length > 150)
        score += 15;
    if (leadData.documentAvailable)
        score += 10;
    score = Math.min(99, score);
    let priority = 'Medium';
    if (score >= 80)
        priority = 'High';
    else if (score < 50)
        priority = 'Low';
    return { score, priority };
}
class AiService {
    async analyzeLead(leadData) {
        try {
            const openai = getOpenAIClient();
            if (!openai) {
                console.warn('OPENAI_API_KEY is not set. Generating heuristic AI score.');
                return computeHeuristicLeadScore(leadData);
            }
            const prompt = `
You are an AI assistant for a CRM system. Your task is to evaluate a new lead and assign a score (0 to 100) and a priority (Low, Medium, High).
Analyze the following lead details:
- Message/Description: ${leadData.message || 'N/A'}
- Project Type: ${leadData.projectType || 'N/A'}
- Budget: ${leadData.value || leadData.budget || 'N/A'}
- Document Attached: ${leadData.documentAvailable ? 'Yes' : 'No'}
- Document Name: ${leadData.documentName || 'N/A'}

Criteria for Scoring (0-100):
- Higher budget indicates a higher score.
- Detailed message indicates a higher score.
- Document attached indicates higher intent and higher score.
- Specific project type indicates higher score.

Criteria for Priority:
- High: High score (> 75) or very urgent/lucrative project.
- Medium: Moderate score (40 - 75).
- Low: Low score (< 40) or spam/vague request.

Return ONLY a JSON object with two fields: "score" (number) and "priority" (string: "Low", "Medium", or "High"). Do not include any other text or markdown formatting.
      `;
            const response = await openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2,
                response_format: { type: 'json_object' },
            });
            const resultText = response.choices[0].message.content?.trim();
            if (!resultText)
                throw new Error('Empty response from OpenAI');
            const cleaned = resultText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
            const parsed = JSON.parse(cleaned);
            return {
                score: typeof parsed.score === 'number' ? parsed.score : 0,
                priority: parsed.priority || 'Medium',
            };
        }
        catch (error) {
            console.error('Failed to analyze lead with AI:', error);
            // Fallback to heuristic score if AI fails
            return computeHeuristicLeadScore(leadData);
        }
    }
    async analyzeDocument(filePath) {
        try {
            let text = '';
            const ext = path_1.default.extname(filePath).toLowerCase();
            try {
                if (ext === '.pdf') {
                    const { PDFParse } = require('pdf-parse');
                    const dataBuffer = fs_1.default.readFileSync(filePath);
                    const parser = new PDFParse({ data: dataBuffer });
                    try {
                        const data = await parser.getText();
                        text = data.text;
                    }
                    finally {
                        await parser.destroy();
                    }
                }
                else if (ext === '.docx' || ext === '.doc') {
                    const mammoth = require('mammoth');
                    const result = await mammoth.extractRawText({ path: filePath });
                    text = result.value;
                }
                else {
                    text = fs_1.default.readFileSync(filePath, 'utf8');
                }
            }
            catch (err) {
                throw new Error('Failed to extract text from document');
            }
            if (!text || text.trim().length === 0) {
                throw new Error('Document contains no readable text');
            }
            const openai = getOpenAIClient();
            if (!openai) {
                console.warn('OPENAI_API_KEY is not set. Using mock document analysis.');
                return {
                    projectType: { value: 'E-Commerce Website', confidence: 95, source: 'extracted' },
                    estimatedBudget: { value: '₹40,000 – ₹70,000', confidence: 80, source: 'ai-estimate' },
                    technologies: { value: ['React.js', 'Node.js', 'Supabase', 'Tailwind CSS'], source: 'ai-recommended' },
                    estimatedDuration: { value: '4–6 weeks', confidence: 85, source: 'ai-estimate' },
                    keyFeatures: ['User Authentication', 'Product Catalog', 'Shopping Cart', 'Online Payment', 'Order Tracking'],
                    leadIntent: { value: 'High', score: 92, confidence: 90 }
                };
            }
            const prompt = `
You are an AI Project Requirement Analyzer for a freelance web development marketplace.
Analyze the provided project requirement document.
Extract explicit requirements and intelligently predict missing project information.
Never present predictions as confirmed client information.

Return structured JSON exactly matching this schema:
{
  "projectType": {
    "value": "string (e.g. E-Commerce Website, SaaS Application)",
    "confidence": 0-100,
    "source": "extracted | predicted"
  },
  "estimatedBudget": {
    "value": "string (e.g. ₹40,000 – ₹70,000)",
    "confidence": 0-100,
    "source": "client-mentioned | ai-estimate"
  },
  "technologies": {
    "value": ["string array"],
    "source": "client-requested | ai-recommended | mixed"
  },
  "estimatedDuration": {
    "value": "string (e.g. 4–6 weeks)",
    "confidence": 0-100,
    "source": "extracted | predicted"
  },
  "keyFeatures": ["array of 4-8 strings"],
  "leadIntent": {
    "value": "High | Medium | Low",
    "score": 0-100,
    "confidence": 0-100
  }
}

Important Rules:
- Budget must be estimated using Indian freelance development market context (in INR/₹).
- Duration must be based on project complexity.
- Lead intent must be determined from requirement clarity, business intent, scope, budget, timeline, and technical specificity.
- Do NOT hallucinate specific client requirements.

Document Text:
${text.substring(0, 15000)}
      `;
            const response = await openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'system', content: prompt }],
                temperature: 0.1,
                response_format: { type: 'json_object' }
            });
            const resultText = response.choices[0].message.content?.trim();
            if (!resultText)
                throw new Error('Empty response from AI');
            const cleaned = resultText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
            return JSON.parse(cleaned);
        }
        catch (error) {
            console.error('Failed to analyze document with AI:', error);
            throw error;
        }
    }
}
exports.AiService = AiService;
exports.aiService = new AiService();
