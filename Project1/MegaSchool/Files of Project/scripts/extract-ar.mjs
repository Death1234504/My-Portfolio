import fs from 'node:fs';

const targets = ['index.html', 'js/app.js', 'js/cloud.js', 'js/data.js'];
const arLine = /[\u0600-\u06FF]/;
const out = [];

for (const file of targets) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!arLine.test(trimmed)) return;
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return;
    if (trimmed.startsWith('<!--')) return;
    out.push({ file, line: idx + 1, text: trimmed });
  });
}

fs.writeFileSync('extracted-ar.json', JSON.stringify(out, null, 2), 'utf8');
console.log(`Found ${out.length} lines with Arabic text.`);
