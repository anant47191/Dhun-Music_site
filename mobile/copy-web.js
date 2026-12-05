// Copies the website (../static) into www/ so the app ships the same UI.
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'static');
const dst = path.join(__dirname, 'www');
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('Copied static/ -> www/');
