const fs = require('fs');
const path = require('path');

const file = './FRONTEND/src/pages/AIAssistant.tsx';
let content = fs.readFileSync(file, 'utf8');

const replacements = [
  { regex: /#E2E8F0/gi, replace: "var(--border-color)" },
  { regex: /#F1F5F9/gi, replace: "var(--border-color)" },
  { regex: /#F8FAFC/gi, replace: "var(--border-color)" },
  { regex: /#CBD5E1/gi, replace: "var(--text-tertiary)" },
  { regex: /#334155/gi, replace: "var(--text-primary)" }
];

replacements.forEach(({ regex, replace }) => {
  content = content.replace(regex, replace);
});

fs.writeFileSync(file, content);
console.log('Fixed AIAssistant colors');
