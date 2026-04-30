const fs = require('fs');
const path = require('path');

const DIRECTORIES = [
  path.join(__dirname, 'client', 'src'),
  path.join(__dirname, 'server')
];

const IGNORED_DIRS = ['node_modules', '.git', 'dist', 'build', 'uploads'];

function replaceInString(str) {
  let modified = str;
  modified = modified.replace(/Produce/g, 'Product');
  modified = modified.replace(/produce/g, 'product');
  modified = modified.replace(/PRODUCE/g, 'PRODUCT');
  return modified;
}

function traverseAndReplace(dir) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      if (!IGNORED_DIRS.includes(file)) {
        traverseAndReplace(fullPath);
      }
    } else if (stat.isFile()) {
      // Only process JS, JSX, CSS, HTML, JSON, etc. but skip images and binaries
      if (!['.js', '.jsx', '.json', '.html', '.css', '.md'].includes(path.extname(fullPath))) continue;

      let content = fs.readFileSync(fullPath, 'utf8');
      const modifiedContent = replaceInString(content);

      if (content !== modifiedContent) {
        fs.writeFileSync(fullPath, modifiedContent, 'utf8');
        console.log(`Updated content: ${fullPath}`);
      }

      // Rename file if its name contains Produce or produce
      if (file.includes('Produce') || file.includes('produce')) {
        const newFileName = replaceInString(file);
        const newFullPath = path.join(dir, newFileName);
        fs.renameSync(fullPath, newFullPath);
        console.log(`Renamed file: ${file} -> ${newFileName}`);
      }
    }
  }
}

console.log('Starting refactor...');
DIRECTORIES.forEach(dir => {
  if (fs.existsSync(dir)) {
    traverseAndReplace(dir);
  }
});
console.log('Refactor complete!');
