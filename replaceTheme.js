const fs = require('fs');
const path = require('path');

const dirs = [
  './FRONTEND/src/pages',
  './FRONTEND/src/components'
];

const replacements = [
  { regex: /'#FFFFFF'/gi, replace: "'var(--bg-card)'" },
  { regex: /"white"/gi, replace: '"var(--bg-card)"' },
  { regex: /'white'/gi, replace: "'var(--bg-card)'" },
  { regex: /'#0F172A'/gi, replace: "'var(--text-primary)'" },
  { regex: /'#334155'/gi, replace: "'var(--text-primary)'" },
  { regex: /'#64748B'/gi, replace: "'var(--text-secondary)'" },
  { regex: /'#94A3B8'/gi, replace: "'var(--text-tertiary)'" },
  { regex: /'#E2E8F0'/gi, replace: "'var(--border-color)'" },
  { regex: /'#CBD5E1'/gi, replace: "'var(--border-color)'" },
  { regex: /'#F8FAFC'/gi, replace: "'var(--bg-main)'" },
  { regex: /'#F1F5F9'/gi, replace: "'var(--hover-bg)'" },
  { regex: /'#F8FAFF'/gi, replace: "'var(--bg-main)'" },
  { regex: /'#FDF4FF'/gi, replace: "'var(--bg-main)'" },
  { regex: /'#EEF2FF'/gi, replace: "'var(--hover-bg)'" },
  { regex: /'#F0FDF4'/gi, replace: "'var(--hover-bg)'" },
  { regex: /'#FFFBEB'/gi, replace: "'var(--hover-bg)'" },
  { regex: /'#ECFEFF'/gi, replace: "'var(--hover-bg)'" },
  { regex: /'#F5F3FF'/gi, replace: "'var(--hover-bg)'" },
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
console.log('Replaced more colors with CSS variables');
