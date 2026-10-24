// 逻辑回归测试：在 Node 里用 DOM 桩跑 index.html 的主脚本
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dir = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const m = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (m.length !== 1) throw new Error('expect 1 inline script, got ' + m.length);
const code = m[0][1];

/* ---------- DOM 桩 ---------- */
function el(id) {
  const o = {
    id, tagName: 'DIV', style: {}, dataset: {}, _html: '', textContent: '', value: '',
    className: '', scrollTop: 0, scrollHeight: 100, children: [],
    classList: { add() { }, remove() { }, toggle() { }, contains() { return false; } },
    appendChild(c) { this.children.push(c); return c; },
    insertAdjacentHTML(pos, s) { this._html += s; },
    addEventListener() { }, removeEventListener() { }, focus() { }, blur() { }, click() { },
    getContext() { return null; },
    setAttribute() { }, getAttribute() { return null; }, remove() { },
    querySelector() { return el('q'); }, querySelectorAll() { return []; }
  };
  Object.defineProperty(o, 'innerHTML', {
    get() { return o._html; },
    set(v) { o._html = String(v); }
  });
  return o;
}

const store = {};
const ctx = {
  console,
  Math, Date, JSON, parseInt, parseFloat, isNaN, String, Number, Array, Object, Boolean, RegExp,
  performance: { now: () => Date.now() },
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => { },
  setTimeout, clearTimeout,
  localStorage: {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  },
  document: {
    querySelector: () => el('x'),
    querySelectorAll: () => [],
    getElementById: id => el(id),
    createElement: () => el('new'),
    body: el('body'),
    addEventListener() { }
  },
  window: { devicePixelRatio: 1, addEventListener() { } },
  navigator: { userAgent: 'node' },
  devicePixelRatio: 1
};
ctx.globalThis = ctx;
ctx.window.document = ctx.document;

const sandbox = vm.createContext(ctx);

/* ---------- 断言 ---------- */
let pass = 0, fail = 0;
const ok = (cond, msg) => {
  if (cond) { pass++; }
  else { fail++; console.log('  ✗ ' + msg); }
};

vm.runInContext(code, sandbox, { filename: 'index.js' });
const E = expr => vm.runInContext(expr, sandbox);
const G = sandbox;
const PE = E('PRESET_TEAMS');

console.log('\n=== 引擎与数据 ===');
const P = E('PITCH');
ok(typeof P === 'object', 'PITCH 存在');
['start','stop','skip','cycleSpeed','toggleView'].forEach(fn =>
  ok(typeof P[fn] === 'function', 'PITCH.' + fn + ' 是函数'));
ok(Array.isArray(PE) && PE.length >= 18, '强队库 ≥18 支（实际 ' + PE.length + '）');
ok(PE.every(t => t.players.length === 11), '每支强队都有 11 人');
const leagues = [...new Set(PE.map(t => t.league))];
ok(leagues.length >= 3, '至少 3 个联赛/国家队分组（' + leagues.join('/') + '）');

console.log('\n=== 实力算法 ===');
const sts = PE.map(t => E('teamStrength')(t));
ok(sts.every(s => s.atk > 40 && s.atk < 100), '进攻值范围合理（' + Math.min(...sts.map(s=>s.atk)).toFixed(1) + '~' + Math.max(...sts.map(s=>s.atk)).toFixed(1) + '）');
ok(sts.every(s => s.def > 40 && s.def < 100), '防守值范围合理（' + Math.min(...sts.map(s=>s.def)).toFixed(1) + '~' + Math.max(...sts.map(s=>s.def)).toFixed(1) + '）');

console.log('\n=== 比赛模拟 200 场 ===');
const sim = E('simulateMatch');
const rma = PE.find(t => t.id === 'rma'), liv = PE.find(t => t.id === 'liv');
let totG = 0, zeroZero = 0, maxG = 0, evOK = true;
for (let i = 0; i < 200; i++) {
  const r = sim(rma, liv);
  const g = r.hs + r.as;
  totG += g; if (g === 0) zeroZero++; if (g > maxG) maxG = g;
  if (!Array.isArray(r.events)) evOK = false;
  if (r.hxi.length !== 11 || r.axi.length !== 11) evOK = false;
}
const avg = totG / 200;
ok(avg > 1.4 && avg < 5.5, '场均进球合理（' + avg.toFixed(2) + '）');
ok(zeroZero / 200 < 0.18, '0-0 占比 < 18%（' + (zeroZero / 200 * 100).toFixed(1) + '%）');
ok(maxG <= 14, '单场进球不超 14（' + maxG + '）');
ok(evOK, '比赛返回首发 11 人与事件数组');

console.log('\n=== 生涯模式 ===');
ok(E('startCareer')('p_mci', '英超') === true, 'startCareer 返回 true');
let rounds = 0;
for (let i = 0; i < 400 && E('S').career && !E('S').career.seasonOver; i++) { E('advanceCareer')(); rounds++; }
ok(!!E('S').career, '生涯可创建');
const tbl = E('careerTable')();
ok(tbl.length >= 7, '积分榜队伍数 ≥7（' + tbl.length + '）');
ok(tbl.every(r => r.pts === r.w * 3 + r.d), '积分 = 胜*3 + 平');
ok(tbl[0].pts >= tbl[tbl.length - 1].pts, '积分榜已排序');
ok(rounds > 0, '可推进赛季（' + rounds + ' 轮）');

console.log('\n=== 转会与工资 ===');
ok(E('typeof makeTransferList') === 'function', '转会名单生成函数存在');
const MT = E('S').career.teams.find(t => t.id === E('S').career.myId);
ok(MT && MT.players.length === 11, '生涯球队 11 人');
const tl = E('makeTransferList')();
const tlist = (tl && tl.list) || [];
ok(Array.isArray(tlist) && tlist.length >= 12, '转会名单非空（' + tlist.length + ' 人，含自由球员）');
ok(tlist.every(x => x.player && x.price > 0), '每条转会都有球员与身价');
const squad = MT ? MT.players : [];
const wage = E('squadWage')(MT);
ok(wage > 0, '球队工资总额 > 0（' + Math.round(wage) + ' 万）');
ok(E('S').career.money >= 0, '财政余额非负（' + Math.round(E('S').career.money) + ' 万）');
const p0 = squad[1] || squad[0];
if (p0) {
  const v = E('playerValue')(p0), ov = E('playerOverall')(p0), w = E('playerWage')(p0);
  ok(v > 0 && ov > 0 && w > 0, '身价/能力/工资可计算（' + Math.round(v) + '万/' + ov + '/' + Math.round(w) + '万）');
  ok(w / v > 0.05 && w / v < 0.2, '工资约为身价 11%（' + (w / v * 100).toFixed(1) + '%）');
}

console.log('\n--------------------------------');
console.log(fail === 0 ? ('全部通过：' + pass + ' 项断言') : ('通过 ' + pass + '，失败 ' + fail));
process.exit(fail === 0 ? 0 : 1);
