// node tests/parciales.js — ritmo por kilómetro (v170)
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const i = src.indexOf('function parcialesKm('), j = src.indexOf('function htmlParcialesKm');
const parcialesKm = new Function(src.slice(i, j) + '; return parcialesKm;')();
// 2,5 km: 1.º km a 5:00, 2.º a 6:00, 500 m a 5:30 (cada 1 s)
const t = [], d = [], hr = [];
let dist = 0;
for (let s = 0; s <= 300 + 360 + 165; s++) { t.push(s); d.push(dist); hr.push(s < 300 ? 140 : 150); dist += s < 300 ? 1000 / 300 : (s < 660 ? 1000 / 360 : 500 / 165); }
const p = parcialesKm(t, d, hr, null, null);
assert.strictEqual(p.length, 3);
assert(Math.abs(p[0].seg - 300) < 1.01 && Math.abs(p[1].seg - 360) < 1.01, JSON.stringify(p));
assert(Math.abs(p[2].ritmo - 330) < 3 && p[2].parcial && Math.abs(p[2].distM - 500) < 4);
assert.strictEqual(p[0].hr, 140); assert.strictEqual(p[1].hr, 150);
// sin distancia: se integra la velocidad (3,333 m/s = 5:00/km)
const t2 = [...Array(601).keys()], v2 = t2.map(() => 1000 / 300);
const p2 = parcialesKm(t2, null, null, null, v2);
assert.strictEqual(p2.length, 2); assert(Math.abs(p2[0].ritmo - 300) < 1 && Math.abs(p2[1].ritmo - 300) < 1);
// distancia con huecos (null) y desnivel
const p3 = parcialesKm([0, 100, 200, 300, 400], [0, null, 600, 1000, 1200], null, [10, 12, 11, 15, 15], null);
assert.strictEqual(p3[0].seg, 300); assert.strictEqual(p3[0].sube, 6); assert.strictEqual(p3[1].distM, 200);
// menos de 50 m al final no cuenta
assert.strictEqual(parcialesKm([0, 300, 310], [0, 1000, 1030], null, null, null).length, 1);
console.log('ritmo por kilómetro OK');
