const fs = require('fs');
const path = require('path');
const dir = './FRONTEND/src/pages';
fs.readdirSync(dir).forEach(file => {
  if (file.endsWith('.tsx')) {
    const fullPath = path.join(dir, file);
    let content = fs.readFileSync(fullPath, 'utf8');
    
    // In JSX, things like `${(s.value / 1000).toFixed(0)}k` are actually `$` followed by interpolation
    content = content.replace(/\$\{/g, '₹{');
    
    // Replace remaining static strings with dollar amounts e.g. '$48,000'
    content = content.replace(/\$([0-9])/g, '₹$1');

    // Revert template literal variables back (if we accidentally replaced `${var}` inside template strings like `... ${var} ...`)
    // Because JSX interpolation was \$\{...\} which is `₹{...}` but actual JS template literals are `\`...${var}...\``
    // In JSX strings: \`... \$\{var\} ... \` -> we want to keep `${var}` unless it's a currency
    // Actually, let's just do a safer manual replace for the files we found in grep_search.
  }
});
