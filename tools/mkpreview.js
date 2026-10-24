const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const startMark = '/* ============ 球场渲染引擎：2D 俯视 / 3D 转播 ============ */';
const endMark = '/* ============ 视图切换 ============ */';
const i0 = html.indexOf(startMark);
const i1 = html.indexOf(endMark);
if (i0 < 0 || i1 < 0) throw new Error('marker not found');
let mod = html.slice(i0, i1);
if(process.argv[2]) mod = mod.replace(/const CAMH = [0-9.]+, CAMD = [0-9.]+, CAMTZ = [0-9.]+,/, 'const CAMH = '+process.argv[2]+', CAMD = '+process.argv[3]+', CAMTZ = '+process.argv[4]+',');

const players = (prefix, n) => Array.from({ length: n }, (_, i) => ({
  name: prefix + (i + 1), num: i + 1,
  pos: i === 0 ? 'GK' : i <= 4 ? 'DEF' : i <= 8 ? 'MID' : 'FWD',
  atk: 70, def: 70, gk: 70, sta: 80
}));

const home = { name: '三班火箭队', players: players('主', 11) };
const away = { name: '皇家马德里', players: players('客', 11) };
const res = {
  he: 80, ae: 82,
  events: [
    { min: 12, side: 'home', text: '李昊（助攻：王凯）' },
    { min: 41, side: 'away', text: '本泽马（助攻：维尼修斯）' }
  ],
  hxi: home.players, axi: away.players
};

const harness = '<!DOCTYPE html>\n<html><head><meta charset="utf-8"><style>\n'
  + 'html,body{margin:0;background:#101820}\ncanvas{display:block}\n'
  + '</style></head><body>\n<canvas id="pitchCanvas"></canvas>\n'
  + '<div id="hudHome"></div><div id="hudAway"></div><div id="hudScore"></div><div id="hudClock"></div>\n'
  + '<div id="matchEvents"></div><button id="speedBtn"></button><button id="skipBtn"></button>\n'
  + '<button id="closeMatch"></button><button id="viewBtn"></button>\n'
  + '<script>\nfunction $(s){ return document.querySelector(s); }\n'
  + 'function pickStartingXI(ps){ return (ps||[]).slice(0,11); }\n</' + 'script>\n'
  + '<script>\n' + mod + '\n</' + 'script>\n'
  + '<script>\n'
  + 'const home = ' + JSON.stringify(home) + ';\n'
  + 'const away = ' + JSON.stringify(away) + ';\n'
  + 'const res = ' + JSON.stringify(res) + ';\n'
  + 'window.__PITCH_DEBUG = 1; PITCH.start(home, away, res);\n'
  + 'setTimeout(function(){ var c=document.getElementById("pitchCanvas"); var g=c.getContext("2d"); function px(x,y){var d=g.getImageData(x,y,1,1).data; return "#"+[d[0],d[1],d[2]].map(function(v){return ("0"+v.toString(16)).slice(-2)}).join("");} var o=document.createElement("pre"); o.id="__dbg"; o.textContent=["y20="+px(360,20),"y45="+px(360,45),"y60="+px(360,60),"y72="+px(360,72),"y90="+px(360,90),"y200="+px(360,200)].join(" "); document.body.appendChild(o); }, 1700);\n'
  + '</' + 'script>\n</body></html>';

fs.writeFileSync(path.join(dir, process.argv[5] || '_preview3d.html'), harness);
console.log('written, module chars =', mod.length);
