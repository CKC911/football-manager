// 把 _pitch_new.js 合成进 index.html 的渲染引擎区块
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');

const L = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').split('\n');
const a = L.findIndex(x => x.includes('/* ============ 球场渲染引擎'));
const b = L.findIndex(x => x.includes('/* ============ 视图切换'));
if (a < 0 || b < 0 || b < a) throw new Error('markers not found: ' + a + ',' + b);
const neo = fs.readFileSync(path.join(dir, '_pitch_new.js'), 'utf8').replace(/\n$/, '').split('\n');
fs.writeFileSync(path.join(dir, 'index.html'), [...L.slice(0, a), ...neo, ...L.slice(b)].join('\n'));
console.log('spliced lines', a + 1, '-', b, '->', neo.length);
