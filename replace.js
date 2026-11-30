const fs = require('fs');
const path = require('path');
const dir = './FRONTEND/src/pages';
fs.readdirSync(dir).forEach(file => {
  if (file.endsWith('.tsx')) {
    const fullPath = path.join(dir, file);
    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Replace $ followed by a digit with ₹
    content = content.replace(/\$([0-9])/g, '₹$1');
    
    // Replace $ followed by ${ with ₹${ (e.g. $${value})
    content = content.replace(/\$\$\{/g, '₹${');
    
    // Some lines might be like >$1.33M<
    content = content.replace(/>\$([0-9])/g, '>₹$1');

    // Pipeline.tsx has cases like `              ${(s.value / 1000).toFixed(0)}k` 
    // Actually the line from grep is `              ${(s.value / 1000).toFixed(0)}k` 
    // Let's replace `> \${` with `> ₹\${`? Or just `\$\{(.+?)\}` if it's meant to be a currency in the UI.
    // In Pipeline.tsx: `              ${(s.value / 1000).toFixed(0)}k`
    // Let's explicitly replace `              \${` with `              ₹\${` if it's right before a number.
    // We can just manually replace the remaining ones in Pipeline.tsx if needed.
    
    fs.writeFileSync(fullPath, content);
  }
});
console.log('Replaced $ with ₹');
