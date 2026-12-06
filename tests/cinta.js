// node tests/cinta.js — la marca de la barra de zonas del HUD es continua y cae en el color de su zona
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const get = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i > 0 && j > i, a); return src.slice(i, j); };
const code = get('const HR_ZONAS = [', 'const COLOR_ZONA') + get('const HR_ZONAS_7 = [', 'const PACE_ZONAS_7') + get('const PACE_ZONAS_7 = [', 'const COLORES_HEX_ZONA7') +
  get('const CINTA_DESDE', '// barra de colores del HUD: 5 o 7');
const L = new Function(code + '; return {HR_ZONAS, HR_ZONAS_7, PACE_ZONAS_7, geometriaCinta, posCintaPulso, posCintaRitmo, pctCinta};')();
const U = 150, lista7 = L.HR_ZONAS_7, t7 = L.geometriaCinta(lista7);
const tramoDe = (pos, t) => t.slice().reverse().find((x) => pos >= x.desde - 1e-9 && pos <= x.hasta + 1e-9);   // en el borde exacto gana la zona de arriba
// los tramos cubren toda la barra, sin huecos ni solapes, y suman 100 %
assert.strictEqual(t7[0].desde, 0); assert.ok(Math.abs(t7[t7.length - 1].hasta - 100) < 1e-9);
t7.forEach((x, i) => { if (i) assert.ok(Math.abs(x.desde - t7[i - 1].hasta) < 1e-9); });
// el ancho es el real: Z1 más ancha que 5a, y 5a = 5b (3 puntos cada una)
const w = (id) => { const x = t7.find((y) => y.id === id); return x.hasta - x.desde; };
assert.ok(w('1') > w('2') && w('5a') > 0 && Math.abs(w('5a') - w('5b')) < 1e-9);
// la marca es monótona en el pulso y siempre cae en el tramo de su zona
let prev = -1;
for (let p = 100; p <= 175; p++) {
  const pos = L.posCintaPulso(p, U); assert.ok(pos >= prev, 'monótona en ' + p); prev = pos;
  const z = lista7.find((d) => p / U >= d.min && p / U < d.max), t = t7.find((x) => x.id === z.id);
  assert.ok(pos >= t.desde - 1e-9 && pos <= t.hasta + 1e-9, p + ' lpm fuera del tramo de ' + z.id);
}
// 140 y 147 ya no caen en el mismo lugar, y 149 / 150 están a cada lado del borde de la Z5a
assert.ok(L.posCintaPulso(147, U) - L.posCintaPulso(140, U) > 3);
assert.strictEqual(tramoDe(L.posCintaPulso(149, U), t7).id, '4'); assert.strictEqual(tramoDe(L.posCintaPulso(150, U), t7).id, '5a');
// 5 zonas: la Z5 es un solo tramo
const t5 = L.geometriaCinta(L.HR_ZONAS.map((d) => ({ ...d, id: String(d.z) })));
assert.strictEqual(t5.length, 5); assert.ok(Math.abs(t5[4].desde - t7.find((x) => x.id === '5a').desde) < 1e-9);
// ritmo: más lento = más a la izquierda; dentro del tramo de su zona
const pr = (r) => L.posCintaRitmo(r, L.PACE_ZONAS_7, t7);
assert.ok(pr(1.35) < pr(1.2) && pr(1.2) < pr(1.1) && pr(1.1) < pr(1.03) && pr(1.03) < pr(0.98) && pr(0.98) < pr(0.93) && pr(0.93) < pr(0.85));
assert.strictEqual(tramoDe(pr(1.03), t7).id, '4'); assert.strictEqual(tramoDe(pr(0.98), t7).id, '5a');
console.log('barra de zonas OK');
