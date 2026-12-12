// node tests/fit.js — exportar el plan por bloques al reloj Garmin (.FIT de entrenamiento): CRC, mensajes y pasos
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i > 0 && j > i, 'no está ' + a); return src.slice(i, j); };
const codigo = cut('const HR_ZONAS_7 = [', 'const PACE_ZONAS_7') +
  cut('function rangoZonaBloque(b)', 'function nombreNivelBorde') +
  cut('function escalonesDeBloque', 'function duracionTotalPlan') +
  cut('function segSostenerZona', 'function progresoInicial') +
  cut('const FIT_CRC_T', 'function generarWorkoutFIT') + cut('// usa fitCrc', 'function nombrePlanReloj') +
  cut('const HR_ZONAS = [', 'const COLOR_ZONA') + cut('function segAMMSS(', '\n}\n') + '\n}\n' + cut('function nombreDist(', '\n') +
  cut('function pasosRelojDePasadas', 'async function exportarPasadasReloj') +
  'function psObjetivo(b, j) { return b.fuente === "seq" ? 300 + 5 * j : b.ritmoManual; }\n';
const F = new Function(codigo + '; return {fitEntrenamiento, pasosRelojDePlan, fitCrc, pasosRelojDePasadas};')();

// decodificador mínimo, independiente del de la app
function leerFit(u) {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  assert.strictEqual(u[0], 14); assert.strictEqual(String.fromCharCode(...u.slice(8, 12)), '.FIT');
  const largo = dv.getUint32(4, true);
  assert.strictEqual(u.length, 14 + largo + 2, 'largo de datos');
  assert.strictEqual(dv.getUint16(12, true), F.fitCrc(u.subarray(0, 12)), 'CRC de cabecera');
  assert.strictEqual(F.fitCrc(u), 0, 'CRC del archivo (todo con el CRC final da 0)');
  const defs = {}, msgs = []; let p = 14;
  while (p < 14 + largo) {
    const h = u[p++], loc = h & 0xF;
    if (h & 0x40) { p += 2; const g = dv.getUint16(p, true); p += 2; const n = u[p++], c = []; for (let i = 0; i < n; i++) { c.push([u[p], u[p + 1], u[p + 2]]); p += 3; } defs[loc] = { g, c }; continue; }
    const d = defs[loc], m = { g: d.g };
    d.c.forEach(([num, sz, bt]) => {
      if (bt === 0x07) m[num] = new TextDecoder().decode(u.slice(p, p + sz)).replace(/\0.*$/s, '');
      else m[num] = sz === 1 ? u[p] : sz === 2 ? dv.getUint16(p, true) : dv.getUint32(p, true);
      p += sz;
    });
    msgs.push(m);
  }
  return msgs;
}
// CRC de referencia del FIT SDK: "123456789" → 0xBB3D
assert.strictEqual(F.fitCrc(new TextEncoder().encode('123456789')), 0xBB3D);

const plan = { totalSeg: 1800, repeticiones: 1, bloques: [
  { tipo: 'constante', velocidadKmh: 7, duracionSeg: 300 },
  { tipo: 'constante', velocidadKmh: 14, duracionSeg: 60, repetir: 4, recupSeg: 90, recupKmh: 6 },
  { tipo: 'zona', zonaObjetivo: 3, duracionSeg: 600 },
  { tipo: 'incremental', finPor: 'zona', zonaObjetivo: 4, velInicialKmh: 8, velFinalKmh: 13, incrementoKmh: 0.1, duracionEscalonSeg: 0.3 },
  { tipo: 'libre', resto: true, duracionSeg: 0 },
] };
const { pasos, avisos } = F.pasosRelojDePlan(plan, { umbral: 150 });
const m = leerFit(F.fitEntrenamiento('Pasadas ñandú', pasos, Date.UTC(2026, 11, 12)));
assert.strictEqual(m[0].g, 0); assert.strictEqual(m[0][0], 5, 'file_id tipo entrenamiento');
assert.strictEqual(m[1].g, 26); assert.strictEqual(m[1][4], 1, 'deporte: correr'); assert.strictEqual(m[1][8], 'Pasadas ñandú');
const st = m.filter(x => x.g === 27);
assert.strictEqual(m[1][6], st.length);
st.forEach((s, i) => assert.strictEqual(s[254], i));
// 0: 7 km/h 5 min con ritmo 6,7–7,3
assert.strictEqual(st[0][1], 0); assert.strictEqual(st[0][2], 300000); assert.strictEqual(st[0][3], 0);
assert.strictEqual(st[0][5], Math.round(6.7 / 3.6 * 1000)); assert.strictEqual(st[0][6], Math.round(7.3 / 3.6 * 1000));
// 1: 14 km/h, 2: recup 90 s, 3: 14 km/h, 4: repetir desde 2, 3 veces más  → 4 pasadas y 3 recuperaciones
assert.strictEqual(st[1][2], 60000); assert.strictEqual(st[2][2], 90000); assert.strictEqual(st[2][7], 4);
assert.strictEqual(st[4][1], 6); assert.strictEqual(st[4][2], 2); assert.strictEqual(st[4][4], 3);
// 5: Z3 10 min, pulso 135–142 (umbral 150: ceil(150·0,90)=135 a ceil(150·0,95)−1=142)
assert.strictEqual(st[5][3], 1); assert.strictEqual(st[5][5], 235); assert.strictEqual(st[5][6], 242);
// 6: incremental hasta Z4: termina con pulso > 143 (piso de Z4)
assert.strictEqual(st[6][1], 3); assert.strictEqual(st[6][2], 243);
// 7: libre hasta completar: 1800 − (300 + 4·60 + 3·90 + 600) = 390 s, sin objetivo
assert.strictEqual(st[7][2], 390000); assert.strictEqual(st[7][3], 2);
assert.strictEqual(avisos.length, 0);

// repetir el plan sin repeticiones adentro → un paso de repetición al final
const p2 = F.pasosRelojDePlan({ totalSeg: 600, repeticiones: 3, bloques: [plan.bloques[0], plan.bloques[2]] }, { umbral: 150 }).pasos;
assert.strictEqual(p2.length, 3); assert.strictEqual(p2[2].durTipo, 'repetir'); assert.strictEqual(p2[2].veces, 3); assert.strictEqual(p2[2].durValor, 0);
// con repeticiones adentro → se despliega, con los índices corridos
const p3 = F.pasosRelojDePlan({ totalSeg: 600, repeticiones: 2, bloques: [plan.bloques[1]] }, { umbral: 150 }).pasos;
assert.strictEqual(p3.length, 8); assert.strictEqual(p3[3].durValor, 1); assert.strictEqual(p3[7].durValor, 5);
// sin umbral: zona del reloj; sin ritmo: sin objetivo
const p4 = F.pasosRelojDePlan({ totalSeg: 600, repeticiones: 1, bloques: [plan.bloques[0], { tipo: 'zona', zonaObjetivo: 5, subZona: 'b', duracionSeg: 60 }] }, { umbral: null, ritmo: false });
assert.strictEqual(p4.pasos[0].objetivo, null); assert.deepStrictEqual(p4.pasos[1].objetivo, { tipo: 'zonaReloj', z: 5 }); assert.strictEqual(p4.avisos.length, 1);
const m4 = leerFit(F.fitEntrenamiento('x', p4.pasos)).filter(x => x.g === 27);
assert.strictEqual(m4[1][3], 1); assert.strictEqual(m4[1][4], 5);
// incremental fijo con escalones largos → un paso por escalón
const p5 = F.pasosRelojDePlan({ totalSeg: 600, repeticiones: 1, bloques: [{ tipo: 'incremental', velInicialKmh: 8, velFinalKmh: 10, incrementoKmh: 0.5, duracionEscalonSeg: 60 }] }, {}).pasos;
assert.deepStrictEqual(p5.map(p => p.nombre), ['8,0 km/h', '8,5 km/h', '9,0 km/h', '9,5 km/h', '10,0 km/h']);
// demasiados pasos → aviso
const p6 = F.pasosRelojDePlan({ totalSeg: 600, repeticiones: 20, bloques: [plan.bloques[1]] }, {});
assert(p6.pasos.length > 50 && p6.avisos.some(a => a.includes('hasta 50')));
// v168: pasadas
const cfg = { calentMin: 10, tolSeg: 8, bloques: [
  { n: 5, dist: 400, fuente: 'manual', ritmoManual: 240, recup: 'z2' },
  { n: 3, dist: 1000, fuente: 'seq', recup: 'tiempo', recupSeg: 120 } ] };
const pp = F.pasosRelojDePasadas(cfg, { umbral: 150 });
assert.strictEqual(pp.avisos.length, 0);
assert.deepStrictEqual(pp.pasos.map(p => p.durTipo), ['tiempo', 'distancia', 'pulsoMenor', 'distancia', 'repetir', 'pulsoMenor', 'distancia', 'tiempo', 'distancia', 'tiempo', 'distancia']);
const mp = leerFit(F.fitEntrenamiento('Pasadas', pp.pasos)).filter(x => x.g === 27);
assert.strictEqual(mp[0][7], 2); // calentamiento
assert.strictEqual(mp[1][1], 1); assert.strictEqual(mp[1][2], 40000); // 400 m en cm
// 4:00/km ± 8 s → 3,996–4,310 m/s
assert.strictEqual(mp[1][5], Math.round(1000 / 248 * 1000)); assert.strictEqual(mp[1][6], Math.round(1000 / 232 * 1000));
// recuperación hasta Z2: termina con pulso < 135 (techo de Z2 con umbral 150 = 134)
assert.strictEqual(mp[2][1], 2); assert.strictEqual(mp[2][2], 235); assert.strictEqual(mp[2][7], 4);
assert.strictEqual(mp[4][1], 6); assert.strictEqual(mp[4][2], 2); assert.strictEqual(mp[4][4], 4);
assert.strictEqual(mp[6][2], 100000); assert.strictEqual(mp[7][2], 120000); // "en orden": cada una con su ritmo
assert.notStrictEqual(mp[6][5], mp[8][5]);
// sin umbral: recuperación por zona = 90 s, con aviso
const ps = F.pasosRelojDePasadas({ calentMin: 0, tolSeg: 8, bloques: [cfg.bloques[0]] }, {});
assert.strictEqual(ps.pasos[1].durTipo, 'tiempo'); assert.strictEqual(ps.pasos[1].durValor, 90); assert.strictEqual(ps.avisos.length, 1);
console.log('exportar al reloj (.FIT) OK');
