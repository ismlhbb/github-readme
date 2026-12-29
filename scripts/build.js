const fs = require('fs');

fs.mkdirSync('dist', { recursive: true });
fs.copyFileSync('src/worker.js', 'dist/_worker.js');
