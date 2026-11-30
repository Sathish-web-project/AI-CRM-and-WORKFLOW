const fs = require('fs');
const path = require('path');

const dirs = [
  './FRONTEND/src/pages',
  './FRONTEND/src/components'
];

const replacements = [
  { regex: /#E2E8F0/gi, replace: "var(--border-color)" },
  { regex: /#F1F5F9/gi, replace: "var(--border-color)" },
  { regex: /#F8FAFC/gi, replace: "var(--border-color)" },
  { regex: /#CBD5E1/gi, replace: "var(--text-tertiary)" },
  { regex: /#334155/gi, replace: "var(--text-primary)" }
];

function processDir(directory) {
  const files = fs.readdirSync(directory);
  files.forEach(file => {
    const fullPath = path.join(directory, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (file.endsWith('.tsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      replacements.forEach(({ regex, replace }) => {
        content = content.replace(regex, replace);
      });
      
      fs.writeFileSync(fullPath, content);
    }
  });
}

dirs.forEach(processDir);
console.log('Fixed all remaining embedded hex colors');
