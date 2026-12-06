// node tests/zonas.js — zonas de pulso de Correr = tabla de Friel para correr (cortes 85/90/95/100, 5b 103, 5c 106)
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const a = src.indexOf('const HR_ZONAS = ['), b = src.indexOf('const COLOR_ZONA');
const c = src.indexOf('const HR_ZONAS_7 = ['), d = src.indexOf('const PACE_ZONAS_7');
assert(a > 0 && b > a && c > b && d > c, 'no están los bloques');
const { HR_ZONAS, HR_ZONAS_7 } = new Function(src.slice(a, b) + src.slice(c, d) + '; return {HR_ZONAS, HR_ZONAS_7};')();
const z = (tabla, p, u) => tabla.find((x) => p / u >= x.min && p / u < x.max);
assert.deepStrictEqual(HR_ZONAS.map((x) => x.min), [0, 0.85, 0.90, 0.95, 1.00]);
assert.deepStrictEqual(HR_ZONAS_7.map((x) => x.min), [0, 0.85, 0.90, 0.95, 1.00, 1.03, 1.06]);
// umbral 150: 149 sigue en Subumbral, 150 ya es Umbral (como en Friel y en las zonas por % de LTHR del reloj)
assert.strictEqual(z(HR_ZONAS_7, 149, 150).id, '4'); assert.strictEqual(z(HR_ZONAS_7, 150, 150).id, '5a');
assert.strictEqual(z(HR_ZONAS_7, 155, 150).id, '5b'); assert.strictEqual(z(HR_ZONAS_7, 159, 150).id, '5c');
assert.strictEqual(z(HR_ZONAS, 142, 150).z, 3); assert.strictEqual(z(HR_ZONAS, 143, 150).z, 4);
// nombres: ni la Z4 ni la Z5 de 5 zonas se llaman como no son
assert.strictEqual(HR_ZONAS[3].label, 'Subumbral'); assert.strictEqual(HR_ZONAS[4].label, 'Umbral y superior');
assert.strictEqual(HR_ZONAS_7[3].label, 'Subumbral'); assert.strictEqual(HR_ZONAS_7[4].label, 'Umbral');
// las dos vistas coinciden en los cortes de Z1–Z4 y en el inicio de la Z5
HR_ZONAS.forEach((x, i) => assert.strictEqual(x.min, HR_ZONAS_7[i].min));
console.log('zonas de Correr OK');
