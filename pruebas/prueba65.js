// Modelo 2D: panel «Liberaciones (XML)», vista combinada, resaltar, colores editables y «Diseño del proyecto».
//  · Panel con recuentos; ojos de liberación, capa y tipo (con estado intermedio); «Mostrar todas», «Ocultar todas» y «Solo»
//  · Vista combinada con liberaciones de capas distintas en la planta y en la sección (justo esas, sin grises), recordada, y vuelta a la capa
//  · Resaltar desde el panel, la planta, la sección y la lista: atenuado del resto, barra, ✕, Esc, «No pasa por esta sección», «Sin cortes»
//  · «Color por: Cada una»: colores distintos, color propio recordado y aviso de paleta agotada; color del tipo editable para jefe y no para gabinete
//  · Frente sin superficies de diseño (sin «Editar», con la explicación) y con ellas; cruces solo dentro del mismo tipo y capa
//  · Lista de abajo con buscador y paginación; 300 liberaciones sin atascarse; celular
// Uso: PUERTO=8772 node pruebas/prueba65.js
const { chromium } = require('playwright'); const path = require('path');
const { URL, quieto, hasta } = require('./ayuda');
const D = f => path.join(__dirname, 'datos', f);
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const GAB = { uid: 'g1', email: 'gabinete@gmail.com', displayName: 'Gabinete Prueba' };
const FS = 'https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js';
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const ahora = Date.now();
const reg = extra => ({ actividad: 'LIB', estado: 'PT', creadoPor: 'operario@gmail.com', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 11', topografoId: 'GN', equipo: 'ET', pkInicio: 0, pkFin: 15, descripcion: 'Registro de prueba', fechaCampo: { __ts: ahora - 36e5 }, creadoEn: { __ts: ahora - 36e5 }, editadoEn: { __ts: ahora - 36e5 }, archivos: [], ...extra });
const TIPOS = [['filtro1', 'Relleno de filtro 1'], ['filtro2', 'Relleno de filtro 2'], ['geotextil', 'Geotextil'], ['stn', 'STN'], ['transicion', 'Transición']];
// Liberaciones sembradas: [letra, tipo, capa, pk0, pk1, oMin, oMax, estado, sin cortes]
const PLAN = [
  ['A', 'filtro1', 'Capa 8', 100, 200, -20, -5, 'EC'], ['B', 'filtro1', 'Capa 8', 150, 260, -20, -5, 'OB'], ['C', 'filtro1', 'Capa 9', 100, 200, -20, -5, 'PT'],
  ['D', 'geotextil', 'Capa 8', 120, 220, -10, 5, 'EP'], ['E', 'geotextil', 'Capa 9', 400, 500, -10, 5, 'VC'], ['F', 'filtro2', 'Capa 8', 600, 650, 0, 12, 'PT'],
  ['H', 'filtro2', 'Capa 9', 700, 760, 0, 12, 'EC'], ['I', 'stn', 'Capa 10', 800, 900, -30, -10, 'PT'], ['J', 'stn', 'Capa 10', 820, 880, -25, -15, 'EC'],
  ['K', 'transicion', 'Capa 8', 1000, 1060, 5, 20, null], ['L', 'filtro1', 'Capa 8', 1200, 1250, -20, -5, 'PT', true],
].map(([l, t, capa, pk0, pk1, oMin, oMax, est, sinCortes], i) => ({ l, t, capa, pk0, pk1, oMin, oMax, est, sinCortes, cod: 'SKT-TOP-' + (93001 + i) }));
const SIDL = l => 'pp-oeste~skt-top-' + (93001 + PLAN.findIndex(x => x.l === l));
const BASE = 'pp-oeste~0-000-0-015-stn-f1-skt-top-02360';
const DB = () => {
  const d = {
    'listas/estructuras': { items: [{ id: 'pp', nombre: 'Presa Principal', subs: [{ id: 'pp-oeste', nombre: 'Presa Principal Oeste', pkMin: 0, pkMax: 2700 }] }] },
    'listas/elementos': { items: [{ id: 'mt', nombre: 'Movimiento de tierras', orden: 1 }] },
    'listas/tipos': { items: TIPOS.map(([id, nombre], i) => ({ id, nombre, elementoId: 'mt', orden: i + 1, enGrafico: true })) },
    'capas/pp-oeste': { tipos: {} },
    'usuarios/gabinete@gmail.com': { nombre: 'Gabinete Prueba', rol: 'gabinete', topografoId: '', activo: true },
    'liberaciones/r1': reg({ numero: 'SKT-TOP-02360', estado: 'EC' }),
  };
  PLAN.forEach((x, i) => { if (x.est) d['liberaciones/p' + i] = reg({ numero: x.cod, estado: x.est, tipoId: x.t, capa: x.capa, pkInicio: x.pk0, pkFin: x.pk1 }); });
  return d;
};
// N liberaciones de relleno para la prueba de carga (5 tipos × 6 capas)
const MUCHAS = n => Array.from({ length: n }, (_, i) => { const t = TIPOS[i % 5][0], pk0 = (i * 37) % 2400, o0 = -40 + (i * 7) % 50; return { l: 'm' + i, t, capa: 'Capa ' + (8 + (i % 6)), pk0, pk1: pk0 + 40 + (i % 5) * 20, oMin: o0, oMax: o0 + 10, est: ['PT', 'EC', 'EP', 'OB', 'VC'][i % 5], cod: 'SKT-TOP-' + (60000 + i) }; });

async function abrir(b, { ancho = 1366, alto = 860, movil = false, user = ADMIN, db = DB(), ls = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block', ...(movil ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::|Failed to load resource/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.goto(URL);
  await p.evaluate(([d, u, x]) => { localStorage.clear(); localStorage.setItem('__fakeDB', JSON.stringify(d)); localStorage.setItem('__fakeUser', JSON.stringify(u)); localStorage.setItem('lib.panelSub', JSON.stringify('pp-oeste')); localStorage.setItem('lib.panelVista', JSON.stringify('modelo')); for (const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, [db, user, ls]);
  await p.reload(); await p.waitForSelector('#nav button');
  return { ctx, p };
}
const ir = async (p, v) => { await p.evaluate(v => (document.querySelector(`#nav [data-v="${v}"]`) || document.querySelector(`#btn${v[0].toUpperCase() + v.slice(1)}`)).click(), v); await quieto(p); };
// Sube el XML de prueba (eje, secciones y la 02360) y siembra las liberaciones del plan con sus cortes en las secciones
async function montar(p, plan = PLAN, { sinDiseno = false } = {}) {
  await ir(p, 'panel'); await p.waitForSelector('#mBody');
  await p.setInputFiles('#mFile', D('eje-prueba.xml')); await p.waitForSelector('.dlg.on .mprev-r');
  if (sinDiseno) await p.$$eval('.dlg.on .mprev-r select', ss => ss.forEach(s => { if (s.value === 'dis') { s.value = 'no'; s.dispatchEvent(new Event('change', { bubbles: true })); } }));
  await p.click('.dlg.on [type=submit]');
  await hasta(p, b => window.__fakeStore()['superficies/' + b], BASE, 20000);
  await p.evaluate(async ([FS, plan, BASE]) => {
    const m = await import(FS), st = window.__fakeStore(), est = st['secciones/pp-oeste'].est, base = st['superficies/' + BASE];
    const res = { r: {} }, cmp = x => [x.nombre, x.codigo || '', x.tipoId || '', (x.capa || '').trim(), x.pk0 ?? null, x.pk1 ?? null, x.oMin ?? null, x.oMax ?? null, x.zMed, x.dzMed ?? null, x.area ?? null, x.supRef || '', x.v || 0, x.fecha || 0];
    for (const [i, x] of plan.entries()) {
      const id = 'pp-oeste~' + x.cod.toLowerCase(), z = +(base.zMed + (i % 6) * 0.6).toFixed(3);
      const cs = x.sinCortes ? [] : est.filter(s => s >= x.pk0 && s <= x.pk1).map(s => `${s}|${x.oMin},${z} ${(x.oMin + x.oMax) / 2},${(z + 0.15).toFixed(3)} ${x.oMax},${z}`);
      const d = { subId: 'pp-oeste', nombre: `${x.pk0}_${x.pk1}_${x.t.toUpperCase()}_${x.cod}`, codigo: x.cod, tipoId: x.t, capa: x.capa, grupo: x.t + '|' + x.capa, pk0: x.pk0, pk1: x.pk1, oMin: x.oMin, oMax: x.oMax, zMed: z, zMin: z, zMax: z + 0.15, area: (x.pk1 - x.pk0) * (x.oMax - x.oMin), supRef: base.supRef || '', dzMed: 0.01, dzMin: null, dzMax: null,
        borde: [x.pk0, x.oMin, x.pk1, x.oMin, x.pk1, x.oMax, x.pk0, x.oMax], bordeEN: [], cs, origen: 'tin', puntos: 100, v: 1, fecha: Date.now() - i * 1000, archivo: 'gen.xml' };
      res.r[id] = cmp(d); await m.setDoc(m.doc({}, 'superficies', id), d);
    }
    await m.setDoc(m.doc({}, 'superficiesRes', 'pp-oeste'), res, { merge: true });
  }, [FS, plan, BASE]);
  await hasta(p, n => document.querySelector('#mXml .mxml-n b')?.textContent !== undefined && Object.keys(window.__fakeStore()['superficiesRes/pp-oeste'].r).length === n, plan.length + 1, 20000);
  await quieto(p, 400);
}
const cuenta = p => p.$eval('#mXml .mxml-n', e => e.textContent.replace(/\s+/g, ' ').trim());
const sids = (p, sel) => p.$$eval(sel, es => [...new Set(es.map(e => e.dataset.sid))].sort());
const pres = (p, sel) => p.$eval(sel, e => e.getAttribute('aria-pressed'));
const clic = async (p, sel, ms = 300) => { await p.click(sel); await quieto(p, ms); };
const abrirNodo = async (p, k) => { if (await p.$eval(`#mXml [data-xab="${k}"]`, e => e.getAttribute('aria-expanded')) !== 'true') await clic(p, `#mXml [data-xab="${k}"]`); };
const irSta = async (p, s) => { const k = await p.evaluate(s => window.__fakeStore()['secciones/pp-oeste'].est.indexOf(s), s); await p.$eval('#mSta', (e, k) => { e.value = k; e.dispatchEvent(new Event('input', { bubbles: true })); }, k); await quieto(p, 300); return k; };
const modo = async (p, m) => { await clic(p, `#mBody [data-modo="${m}"]`); };
const A = SIDL('A'), B = SIDL('B'), C = SIDL('C'), Dd = SIDL('D'), E = SIDL('E'), Ll = SIDL('L');

(async () => {
  const b = await chromium.launch();
  // ===== 1. Panel: recuentos, árbol y ojos =====
  let { ctx, p } = await abrir(b);
  await montar(p);
  await p.selectOption('#mGrupo', ''); await quieto(p, 300); await modo(p, 'real');
  // El XML de prueba trae además sus propias liberaciones (las de las secciones): se cuentan del resumen guardado
  const M = await p.evaluate(() => Object.keys(window.__fakeStore()['superficiesRes/pp-oeste'].r).length), nTipos = await p.evaluate(() => new Set(Object.values(window.__fakeStore()['superficiesRes/pp-oeste'].r).map(a => a[2] || '')).size);
  const nConTipo = await p.evaluate(() => new Set(Object.values(window.__fakeStore()['superficiesRes/pp-oeste'].r).map(a => a[2]).filter(Boolean)).size);
  ok(await cuenta(p) === `${M} visibles de ${M}`, `el panel dice cuántas se ven: «${await cuenta(p)}»`);
  ok(!(await p.$('#mBody .legend span i[style*="#2f6fb5"]')) && await p.$$eval('#mXml .mxt', x => x.length) === nTipos, `plegado: una ficha por tipo (${nTipos}) en el panel; la leyenda de abajo ya no repite los tipos`);
  ok(/Solo cambia tu vista/.test(await p.textContent('#mXml')), 'el panel dice que solo cambia la vista de quien lo usa');
  ok(await p.$('#mXq') !== null, 'con más de 8 liberaciones aparece el buscador del panel');
  await abrirNodo(p, 't:filtro1'); await abrirNodo(p, 'c:filtro1|Capa 8');
  ok(await p.$$eval('#mXml .mxl', x => x.length) === 3 && /3\/3/.test(await p.textContent('#mXml [data-xab="c:filtro1|Capa 8"]')), 'desplegar tipo y capa muestra sus liberaciones con el recuento (3/3)');
  const t0 = await p.evaluate(() => performance.now());
  await clic(p, `#mXml [data-xo="l"][data-k="${A}"]`);
  ok(await cuenta(p) === `${M - 1} visibles de ${M}` && /Vista combinada/.test(await p.textContent('#mBody h2.chart-t')), 'apagar el ojo de una liberación pasa a la vista combinada y la quita del recuento');
  ok(!(await sids(p, '#mReal [data-sid]')).includes(A) && (await sids(p, '#mReal [data-sid]')).length === M - 1, 'la planta deja de dibujarla');
  ok(await pres(p, `#mXml [data-xo="c"][data-k="filtro1|Capa 8"]`) === 'mixed' && await pres(p, `#mXml [data-xo="t"][data-k="filtro1"]`) === 'mixed', 'la capa y el tipo quedan en estado intermedio (aria-pressed="mixed")');
  ok(await p.evaluate(() => document.activeElement?.dataset?.f || '') === `o:l:${A}`, 'tras redibujar, el foco sigue en el mismo ojo');
  await clic(p, `#mXml [data-xo="c"][data-k="filtro1|Capa 8"]`);
  ok(await pres(p, `#mXml [data-xo="c"][data-k="filtro1|Capa 8"]`) === 'true' && await cuenta(p) === `${M} visibles de ${M}`, 'el ojo de una capa en estado intermedio muestra todo lo de dentro');
  await clic(p, `#mXml [data-xo="c"][data-k="filtro1|Capa 8"]`);
  ok(await pres(p, `#mXml [data-xo="c"][data-k="filtro1|Capa 8"]`) === 'false' && await cuenta(p) === `${M - 3} visibles de ${M}`, 'y otra vez las oculta todas (3)');
  await clic(p, `#mXml [data-xo="t"][data-k="filtro1"]`);
  ok(await pres(p, `#mXml [data-xo="t"][data-k="filtro1"]`) === 'true' && await cuenta(p) === `${M} visibles de ${M}`, 'el ojo del tipo enciende todo el tipo');
  await clic(p, '#mXml [data-xv="0"]');
  ok(await cuenta(p) === `0 visibles de ${M}` && (await sids(p, '#mReal [data-sid]')).length === 0 && /Todas están ocultas/.test(await p.textContent('#mXml')), '«Ocultar todas»: nada en la planta y el panel explica por qué');
  await clic(p, '#mXml [data-xv="1"]');
  ok(await cuenta(p) === `${M} visibles de ${M}` && (await sids(p, '#mReal [data-sid]')).length === M, '«Mostrar todas» las vuelve a dibujar');

  // ===== 2. Vista combinada: «Solo» + otra de otra capa, en planta y en sección =====
  await abrirNodo(p, 't:geotextil'); await abrirNodo(p, 'c:geotextil|Capa 8');
  await clic(p, `#mXml [data-xsolo="l:${Dd}"]`);
  ok(await cuenta(p) === `1 visibles de ${M}` && JSON.stringify(await sids(p, '#mReal [data-sid]')) === JSON.stringify([Dd]), '«Solo» deja ver solo esa liberación');
  await abrirNodo(p, 'c:filtro1|Capa 9');
  await clic(p, `#mXml [data-xo="l"][data-k="${C}"]`);
  ok(JSON.stringify(await sids(p, '#mReal [data-sid]')) === JSON.stringify([C, Dd].sort()), 'vista combinada: la planta dibuja dos liberaciones de tipo y capa distintos (filtro 1 · Capa 9 y Geotextil · Capa 8)');
  ok(/2 liberaciones de 2 capas/.test(await p.textContent('#mBody .mcomb')) && /Volver a/.test(await p.textContent('#mBody [data-xvolver]')) && /avance y los cruces se calculan por capa/.test(await p.textContent('#mBody')), 'la cabecera dice «Vista combinada · 2 liberaciones de 2 capas», ofrece volver y explica que no hay avance');
  ok(await p.$eval('#mGrupo', s => s.selectedOptions[0].textContent) === 'Vista combinada (2)', 'el desplegable de capa también lo dice');
  ok(!(await p.$('#mReal path[fill="url(#hCru)"]')), 'en la vista combinada no hay cruces');
  await irSta(p, 140);
  const cs = await p.$$eval('#sSvg .mcut', ps => ps.map(x => ({ sid: x.dataset.sid, stroke: x.getAttribute('stroke') })));
  const gris = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--line-strong').trim().toLowerCase());
  ok(JSON.stringify([...new Set(cs.map(c => c.sid))].sort()) === JSON.stringify([C, Dd].sort()) && cs.every(c => c.stroke.toLowerCase() !== gris), `sección: se dibujan justo esas dos, con su color y sin grises (${[...new Set(cs.map(c => c.stroke))].join(' ')})`);
  ok(await p.$$eval('#mSecTab tbody tr', t => t.length) === 2 && !(await p.$('#mSecTab tr.mfuera')), 'la tabla de la sección lista solo esas dos');
  await modo(p, 'des');
  ok(JSON.stringify(await sids(p, '#mPlan .msup')) === JSON.stringify([C, Dd].sort()), 'la planta desarrollada también dibuja solo esas dos');
  ok(/Liberaciones visibles · 2/.test((await p.textContent('#mLista h2')).replace(/\s+/g, ' ')), 'la lista de abajo dice «Liberaciones visibles · 2»');
  // Se recuerda al recargar
  ok(JSON.stringify((await p.evaluate(() => JSON.parse(localStorage.getItem('lib.mVer'))))['pp-oeste'].sort()) === JSON.stringify([C, Dd].sort()), 'la vista combinada se guarda en este teléfono (lib.mVer, por frente)');
  await p.reload(); await p.waitForSelector('#mXml'); await quieto(p, 400);
  ok(await cuenta(p) === `2 visibles de ${M}`, 'tras recargar sigue la vista combinada');
  // Volver a la capa
  await clic(p, '#mBody [data-xvolver]');
  ok(!/Vista combinada/.test(await p.textContent('#mBody h2.chart-t')) && await cuenta(p) === `${M} visibles de ${M}` && !(await p.evaluate(() => JSON.parse(localStorage.getItem('lib.mVer'))))['pp-oeste'], '«Volver a todas las capas» deja la vista combinada (y la olvida)');
  // Con una capa: las de otras capas en gris en la sección (como antes)
  await p.selectOption('#mGrupo', 'filtro1|Capa 9'); await quieto(p, 300); await irSta(p, 140);
  const cs2 = await p.$$eval('#sSvg .mcut', ps => ps.map(x => ({ sid: x.dataset.sid, stroke: x.getAttribute('stroke') })));
  ok(cs2.some(c => c.sid === C && c.stroke.toLowerCase() !== gris) && cs2.some(c => c.sid !== C && c.stroke.toLowerCase() === gris), 'con una capa, la sección sigue mostrando en gris las de otras capas');
  await abrirNodo(p, 't:filtro1'); await abrirNodo(p, 'c:filtro1|Capa 9');
  await clic(p, `#mXml [data-xo="l"][data-k="${C}"]`);
  ok(/Volver a la capa Relleno de filtro 1 · Capa 9/.test(await p.textContent('#mBody [data-xvolver]')), 'desde una capa, el botón dice a qué capa vuelve');
  await p.selectOption('#mGrupo', 'geotextil|Capa 8'); await quieto(p, 300);
  ok(!/Vista combinada/.test(await p.textContent('#mBody h2.chart-t')) && await p.$eval('#mGrupo', s => s.value) === 'geotextil|Capa 8', 'elegir una capa en el desplegable sale de la vista combinada');
  ok(/Geotextil · Capa 8/.test(await p.$eval('#mGrupo', s => s.selectedOptions[0].textContent)), `el desplegable cerrado dice el tipo y la capa: «${await p.$eval('#mGrupo', s => s.selectedOptions[0].textContent)}»`);

  // ===== 3. Resaltar =====
  await p.selectOption('#mGrupo', ''); await quieto(p, 300); await modo(p, 'real'); await irSta(p, 140);
  await abrirNodo(p, 't:filtro1'); await abrirNodo(p, 'c:filtro1|Capa 8');
  await clic(p, `#mXml [data-xsel="${A}"]`);
  const op = await p.evaluate(a => { const s = document.querySelector('#mReal'), x = s.querySelector(`.rlib[data-sid="${a}"]`), o = [...s.querySelectorAll('.rlib')].find(e => e.dataset.sid !== a); return { cls: s.classList.contains('con-sel'), sel: x.classList.contains('rsel'), arriba: x === x.parentNode.lastElementChild, opO: +getComputedStyle(o).opacity, opX: +getComputedStyle(x).opacity }; }, A);
  ok(op.cls && op.sel && op.arriba && op.opO < 0.3 && op.opX === 1, `panel → resaltar: va encima, pleno, y el resto se atenúa (opacidad ${op.opO})`);
  ok(await p.$eval('#mRsel', e => !e.hidden && /SKT-TOP-93001/.test(e.textContent) && /Relleno de filtro 1/.test(e.textContent) && /Capa 8/.test(e.textContent) && /Entregado a Calidad/.test(e.textContent)), 'la barra de la resaltada dice código, tipo, capa y estado');
  ok(await p.$eval(`#mXml [data-xsel="${A}"]`, e => e.getAttribute('aria-pressed') === 'true' && e.closest('.mxl').classList.contains('sel')) && await p.$eval(`#mLista tr[data-sid="${A}"]`, t => t.classList.contains('msel')), 'su fila se marca en el panel y en la lista');
  ok(await p.$eval('#sSvg', s => s.classList.contains('con-sel')) && await p.$eval(`#sSvg .mcut[data-sid="${A}"]`, e => e.classList.contains('rsel')), 'en la sección también se resalta');
  await clic(p, '#mRsel [data-xx]');
  ok(!(await p.$eval('#mReal', s => s.classList.contains('con-sel'))) && !(await p.$eval('#mRsel', e => !e.hidden)), '«✕ Quitar resaltado» lo quita');
  await clic(p, `#mXml [data-xsel="${A}"]`); await p.focus('#mRsel [data-xsolo]'); await p.keyboard.press('Escape'); await quieto(p, 300);
  ok(!(await p.$eval('#mRsel', e => !e.hidden)) && await p.evaluate(() => !document.querySelector('.dlg.on')), 'Esc también lo quita');
  // Desde la planta
  const dPath = await p.$(`#mReal .rlib[data-sid="${E}"]`); await dPath.click({ force: true }); await quieto(p, 300);
  ok(/SKT-TOP-93005/.test(await p.textContent('#mRsel')) && /PK 0\+4[0-9]0/.test(await p.textContent('#mSecT')), 'planta → resaltar y su sección');
  await (await p.$(`#mReal .rlib[data-sid="${E}"]`)).click({ force: true }); await quieto(p, 300);
  ok(await p.evaluate(() => !document.querySelector('.dlg.on')), 'tocarla otra vez en la planta ya no abre el diálogo de edición');
  // «No pasa por esta sección» e «Ir a su sección»
  await irSta(p, 140);
  ok(/No pasa por esta sección/.test(await p.textContent('#mRsel')), 'si la resaltada no pasa por la sección elegida, la barra lo dice');
  await clic(p, '#mRsel [data-xir]');
  ok(/PK 0\+4[0-9]0/.test(await p.textContent('#mSecT')) && !/No pasa/.test(await p.textContent('#mRsel')), '«Ir a su sección» la lleva a una sección suya');
  // Desde la sección y la lista
  await irSta(p, 140);
  await p.click(`#sSvg .mcut[data-sid="${Dd}"]`, { force: true }); await quieto(p, 300);
  ok(/SKT-TOP-93004/.test(await p.textContent('#mRsel')) && await p.evaluate(() => !document.querySelector('.dlg.on')), 'sección → resaltar (sin abrir el diálogo)');
  await p.click(`#mLista tr[data-sid="${C}"] td`); await quieto(p, 300);
  ok(/SKT-TOP-93003/.test(await p.textContent('#mRsel')) && await p.evaluate(() => !document.querySelector('.dlg.on')), 'lista de abajo → resaltar (sin abrir el diálogo)');
  // «Sin cortes»
  await clic(p, `#mXml [data-xsel="${Ll}"]`);
  ok(/Sin cortes/.test(await p.textContent('#mRsel')) && await p.$eval('#mRsel [data-xir]', b => b.disabled), 'una liberación sin cortes calculados lo dice y no ofrece ir a su sección');
  // «Editar datos» abre el diálogo de siempre
  await clic(p, '#mRsel [data-sed]');
  ok(await p.$eval('.dlg.on', d => /Liberación en el modelo/.test(d.textContent) && !!d.querySelector('#eQuitar')), '«Editar datos» abre el diálogo de la liberación');
  await p.keyboard.press('Escape'); await quieto(p, 300);
  await clic(p, `#mLista tr[data-sid="${C}"] [data-sed]`);
  ok(await p.$eval('.dlg.on', d => /Liberación en el modelo/.test(d.textContent)), 'la lista también tiene «Editar datos» en cada fila');
  await p.keyboard.press('Escape'); await quieto(p, 300);
  // Una de otra capa, resaltada desde la sección: no cambia lo que se ve y se ofrece mostrarla
  await p.selectOption('#mGrupo', 'geotextil|Capa 8'); await quieto(p, 300); await irSta(p, 140);
  await p.click(`#sSvg .mcut[data-sid="${A}"]`, { force: true }); await quieto(p, 300);
  ok(/Es de otra capa/.test(await p.textContent('#mRsel')) && !!(await p.$('#mRsel [data-xmos]')) && !/Vista combinada/.test(await p.textContent('#mBody h2.chart-t')), 'una de otra capa: la barra explica que no se ve en la planta y ofrece «Mostrarla» (sin cambiar la vista sola)');
  ok(await p.$eval(`#sSvg .mcut[data-sid="${A}"]`, (e, g) => e.getAttribute('stroke').toLowerCase() !== g, gris), 'en la sección la resaltada lleva su color aunque sea de otra capa');
  await clic(p, '#mRsel [data-xmos]');
  ok(JSON.stringify(await sids(p, '#mReal [data-sid]')) === JSON.stringify([A, Dd].sort()), '«Mostrarla» la suma a lo que se ve (vista combinada)');
  await clic(p, '#mBody [data-xvolver]');

  // ===== 4. Color: «Cada una» =====
  await p.selectOption('#mGrupo', ''); await quieto(p, 300);
  await clic(p, '#mXml [data-xv="0"]');
  for (const l of ['A', 'C', 'D', 'E']) { const t = PLAN.find(x => x.l === l); await abrirNodo(p, 't:' + t.t); await abrirNodo(p, `c:${t.t}|${t.capa}`); await clic(p, `#mXml [data-xo="l"][data-k="${SIDL(l)}"]`); }
  await clic(p, '#mBody [data-colpor="cada"]');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('lib.mColor'))) === 'cada' && await pres(p, '#mBody [data-colpor="cada"]') === 'true', '«Color por: Cada una» queda marcado y se recuerda');
  let fills = await p.$$eval('#mReal > .rlib', ps => ps.map(x => x.getAttribute('fill')));
  ok(fills.length === 4 && new Set(fills).size === 4, `cada liberación visible con un color distinto (${fills.join(' ')})`);
  ok(await p.$$eval('#mXml [data-xcu]', x => x.length) === 4, 'cada fila visible tiene su muestra de color editable');
  await p.fill(`#mXml [data-xcu="${C}"]`, '#123abc'); await quieto(p, 300);
  ok(await p.$eval(`#mReal .rlib[data-sid="${C}"]`, e => e.getAttribute('fill')) === '#123abc', 'cambiar la muestra cambia su color en la planta');
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('lib.mColUna'))))['pp-oeste'][C] === '#123abc' && !JSON.stringify(await p.evaluate(() => window.__fakeStore())).includes('123abc'), 'el color propio se guarda solo en este teléfono (no en Firebase)');
  await irSta(p, 140);
  const legS = await p.textContent('#mLeg');
  ok(/Liberaciones en esta sección/.test(legS) && /SKT-TOP-93001/.test(legS) && /SKT-TOP-93003/.test(legS) && /SKT-TOP-93004/.test(legS), 'la leyenda de la sección lista cada código con su color');
  ok(await p.$eval(`#sSvg .mcut[data-sid="${C}"]`, e => e.getAttribute('stroke')) === '#123abc', 'y la sección usa el color propio');
  await p.reload(); await p.waitForSelector('#mXml'); await quieto(p, 400);
  ok(await p.$eval(`#mReal .rlib[data-sid="${C}"]`, e => e.getAttribute('fill')) === '#123abc', 'tras recargar se conserva el color propio');
  // Paleta agotada
  await clic(p, '#mXml [data-xv="1"]');
  ok((await p.textContent('#mXml')).includes(`más liberaciones visibles (${M}) que colores (10)`), 'con más visibles que colores el panel lo advierte');
  await clic(p, '#mXml [data-xauto]');
  ok(!(await p.evaluate(() => JSON.parse(localStorage.getItem('lib.mColUna'))))['pp-oeste'], '«Volver a los colores automáticos» borra los propios');

  // ===== 5. Color del tipo: jefe o administrador sí, gabinete no =====
  await clic(p, '#mBody [data-colpor="tipo"]');
  ok(await p.$$eval('#mXml [data-xct]', x => x.length) === nConTipo, 'administrador: la muestra de cada tipo es un selector de color');
  await p.fill('#mXml [data-xct="geotextil"]', '#ff00aa');
  ok(await hasta(p, () => (window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'geotextil') || {}).color === '#ff00aa') && await hasta(p, () => window.__avisos?.some?.(a => /para todos/.test(a)) || /para todos/.test(document.querySelector('#toast')?.textContent || '')), 'el color del tipo se guarda para todos y lo avisa');
  ok(await hasta(p, d => document.querySelector(`#mReal .rlib[data-sid="${d}"]`)?.getAttribute('fill') === '#ff00aa', Dd), 'y la planta lo usa');
  await ctx.close();
  ({ ctx, p } = await abrir(b, { user: GAB, db: await (async () => { const a = await abrir(b); await montar(a.p); const d = await a.p.evaluate(() => JSON.parse(localStorage.getItem('__fakeDB'))); await a.ctx.close(); return d; })() }));
  await ir(p, 'panel'); await p.waitForSelector('#mXml'); await quieto(p, 300);
  ok(await p.$$eval('#mXml [data-xct]', x => x.length) === 0 && await p.$$eval('#mXml .mxc-f', x => x.length) === nTipos, 'gabinete: la muestra del tipo no es editable');
  ok(/lo cambia el jefe o el administrador/.test(await p.getAttribute('#mXml .mxc-f', 'title')) && /Cada una/.test(await p.textContent('#mXml')), 'y su título y una línea explican quién lo cambia y que con «Cada una» pone los suyos');
  await clic(p, '#mBody [data-colpor="cada"]');
  ok(await p.$$eval('#mXml .mxt', x => x.length) === nTipos && await p.$$eval('#mReal > .rlib', ps => new Set(ps.map(x => x.getAttribute('fill'))).size) >= 10, 'gabinete sí puede usar «Cada una»');
  await ctx.close();

  // ===== 6. Diseño del proyecto: con y sin superficies de diseño; cruces del mismo grupo =====
  ({ ctx, p } = await abrir(b)); await montar(p);
  await p.selectOption('#mGrupo', ''); await quieto(p, 300); await modo(p, 'real');
  ok(/Diseño del proyecto \(Civil 3D\)/.test(await p.textContent('#mLeg')) && /para todo gabinete/.test(await p.textContent('#mLeg')) && !!(await p.$('#mLeg [data-supcfg]')), 'con diseño: bloque «Diseño del proyecto (Civil 3D) · para todo gabinete» con «Editar»');
  await clic(p, '#mLeg [data-supcfg]');
  ok(await p.$eval('.dlg.on', d => /Diseño del proyecto en las secciones/.test(d.textContent)) && await p.$$eval('.dlg.on .supf', x => x.length) > 0, 'el diálogo se titula «Diseño del proyecto en las secciones» y tiene sus filas');
  await p.click('.dlg.on [data-todas="0"]'); ok(await p.$$eval('.dlg.on .supf input[type=checkbox]', xs => xs.every(x => !x.checked)), '«Ocultar todas» del diálogo funciona');
  await p.keyboard.press('Escape'); await quieto(p, 300);
  // Cruces: solo pares del mismo tipo y capa
  const cru = await p.evaluate(() => { const st = window.__fakeStore()['superficiesRes/pp-oeste'].r, ord = [...document.querySelectorAll('#mReal > .rlib')].map(e => e.dataset.sid);
    return [...document.querySelectorAll('#mReal clipPath[id^="cL"]')].map(c => { const [i, j] = c.id.slice(2).split('_').map(Number), a = st[ord[i]], b = st[ord[j]]; return { a: ord[i], b: ord[j], igual: a[2] === b[2] && a[3] === b[3] }; }); });
  ok(cru.length >= 1 && cru.every(c => c.igual) && cru.some(c => [c.a, c.b].sort().join() === [A, B].sort().join()), `«Todas»: los cruces solo se calculan entre liberaciones del mismo tipo y capa (${cru.length}, entre ellos A y B)`);
  ok(!cru.some(c => [c.a, c.b].includes(C) && [c.a, c.b].includes(A)), 'A (filtro 1 · Capa 8) y C (filtro 1 · Capa 9) se superponen pero no cuentan como cruce');
  await ctx.close();
  ({ ctx, p } = await abrir(b)); await montar(p, PLAN, { sinDiseno: true });
  await modo(p, 'des'); await irSta(p, 140);
  ok(!(await p.$('#mLeg [data-supcfg]')) && /Este frente no tiene superficies de diseño en sus secciones/.test(await p.textContent('#mLeg')), 'sin diseño: no hay «Editar» (ni diálogo vacío) y una línea lo explica');
  ok(await p.$$eval('#sSvg .mcut', x => x.length) > 0, 'la sección igual dibuja las liberaciones');
  await ctx.close();

  // ===== 7. Lista de abajo, carga con 300 liberaciones =====
  ({ ctx, p } = await abrir(b)); await montar(p, MUCHAS(300));
  await p.selectOption('#mGrupo', ''); await quieto(p, 500); await modo(p, 'real');
  ok(await p.$$eval('#mLista tbody tr', t => t.length) === 60 && /Ver 60 más · quedan \d+/.test(await p.textContent('#mLista [data-lmas]')), 'la lista de abajo muestra 60 y ofrece «Ver 60 más»');
  await clic(p, '#mLista [data-lmas]');
  ok(await p.$$eval('#mLista tbody tr', t => t.length) === 120, '«Ver más» suma otras 60');
  await p.fill('#mLq', '6001'); await quieto(p, 300);
  const fl = await p.$$eval('#mLista tbody tr', t => t.map(x => x.textContent));
  ok(fl.length >= 10 && fl.length < 60 && fl.every(t => /6001/.test(t)) && await p.evaluate(() => document.activeElement?.id) === 'mLq', `el buscador de la lista filtra (${fl.length} filas) sin perder el foco`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sin desborde a lo ancho');
  const ms = async fn => p.evaluate(fn);
  const tAb = await ms(() => { const t = performance.now(); document.querySelector('#mXml [data-xab="t:filtro1"]').click(); return performance.now() - t; });
  await quieto(p, 200);
  const tOjo = await ms(() => { const t = performance.now(); document.querySelector('#mXml [data-xo="t"][data-k="filtro2"]').click(); return performance.now() - t; });
  await quieto(p, 200);
  const tCapa = await ms(() => { const t = performance.now(); document.querySelector('#mXml [data-xab^="c:filtro1|"]').click(); return performance.now() - t; });
  await quieto(p, 200);
  const tSel = await ms(() => { const t = performance.now(); document.querySelector('#mXml [data-xsel]').click(); return performance.now() - t; });
  ok(tAb < 150 && tCapa < 150 && tOjo < 900 && tSel < 400, `${await p.evaluate(() => Object.keys(window.__fakeStore()['superficiesRes/pp-oeste'].r).length)} liberaciones: desplegar un tipo ${tAb.toFixed(0)} ms, una capa ${tCapa.toFixed(0)} ms, ojo de un tipo ${tOjo.toFixed(0)} ms, resaltar ${tSel.toFixed(0)} ms`);
  const M3 = await p.evaluate(() => Object.keys(window.__fakeStore()['superficiesRes/pp-oeste'].r).length), n2 = await p.evaluate(() => Object.values(window.__fakeStore()['superficiesRes/pp-oeste'].r).filter(a => a[2] === 'filtro2').length);
  ok(await cuenta(p) === `${M3 - n2} visibles de ${M3}`, `el ojo del tipo quitó sus ${n2}`);
  await ctx.close();

  // ===== 8. Celular =====
  ({ ctx, p } = await abrir(b, { ancho: 375, alto: 812, movil: true })); await montar(p);
  await p.selectOption('#mGrupo', ''); await quieto(p, 300);
  ok(!(await p.$('#mXml .mxml-b')) && /Ver lista/.test(await p.textContent('#mXml [data-xabre]')) && /visibles de/.test(await p.textContent('#mXml')), 'celular: el panel arranca plegado (cabecera con el recuento y «Ver lista»)');
  await clic(p, '#mXml [data-xabre]'); await abrirNodo(p, 't:filtro1'); await abrirNodo(p, 'c:filtro1|Capa 8');
  const al = await p.$$eval('#mXml .mxl button, #mXml .mxl input, #mXml [data-xabre], #mXml [data-xv]', es => es.map(e => { const r = e.getBoundingClientRect(); return { h: r.height, w: r.width, l: r.left, r: r.right }; }));
  ok(al.length > 6 && al.every(x => x.h >= 44 && x.l >= 0 && x.r <= 375), `celular: lo que se toca en el panel mide 44 px o más y cabe (${Math.min(...al.map(x => Math.round(x.h)))} px)`);
  await clic(p, `#mXml [data-xsel="${A}"]`);
  ok(await p.$eval('#mRsel', e => !e.hidden) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'celular: resaltar muestra la barra y nada se sale de la pantalla');
  await ctx.close();

  // ===== 9. Subir un XML o cambiarle la capa: se queda en lo que se estaba mirando (1.48.1) =====
  ({ ctx, p } = await abrir(b)); await montar(p);
  const nRes = () => p.evaluate(() => Object.keys(window.__fakeStore()['superficiesRes/pp-oeste'].r).length);
  const subir = async (archivo, tipo, capa) => { const n = await nRes(); await p.setInputFiles('#mFile', D(archivo)); await p.waitForSelector('.dlg.on .mprev-c'); await p.selectOption('.dlg.on select[name=t0]', tipo); await p.fill('.dlg.on input[name=c0]', capa); await p.click('.dlg.on [type=submit]'); await hasta(p, n => Object.keys(window.__fakeStore()['superficiesRes/pp-oeste'].r).length > n, n, 20000); await quieto(p, 600); };
  // a) Mirando una capa, se sube una liberación de OTRA capa: no salta a esa capa ni mueve la sección; se suma (vista combinada) y queda resaltada
  await p.selectOption('#mGrupo', 'filtro1|Capa 8'); await quieto(p, 300); await irSta(p, 140);
  const antes9 = await sids(p, '#mReal [data-sid]'), sta9 = await p.$eval('#mSta', e => e.value);
  await subir('liberacion-prueba.xml', 'geotextil', 'Capa 9');
  const tras9 = await sids(p, '#mReal [data-sid]'), nueva9 = tras9.filter(x => !antes9.includes(x));
  ok(antes9.length >= 2 && antes9.every(x => tras9.includes(x)) && nueva9.length === 1, `tras subir un XML de otra capa sigo viendo lo que veía (${antes9.length}) más lo subido (${tras9.length} en la planta)`);
  ok(/liberaciones de 2 capas/.test(await p.textContent('#mBody .mcomb')) && /^Vista combinada/.test(await p.$eval('#mGrupo', s => s.selectedOptions[0].textContent)) && /Volver a la capa Relleno de filtro 1 · Capa 8/.test(await p.textContent('#mBody [data-xvolver]')) && /la sumé a lo que estabas viendo/.test(await p.textContent('#toast')), 'la cabecera y un aviso lo dicen: vista combinada de 2 capas, con el botón para volver a la capa que miraba');
  ok(await p.$eval('#mSta', e => e.value) === sta9, 'la sección no se mueve al subir');
  ok(await p.$eval('#mRsel', e => !e.hidden && /Geotextil · Capa 9/.test(e.textContent)), 'lo subido queda resaltado, con su barra (Geotextil · Capa 9)');
  // b) Mirando una capa, se sube una liberación de ESA capa: sigue en la capa (con su avance), sin vista combinada
  await clic(p, '#mBody [data-xvolver]'); await p.selectOption('#mGrupo', 'geotextil|Capa 9'); await quieto(p, 300);
  const antesB = await sids(p, '#mReal [data-sid]');
  await subir('liberacion-cruce.xml', 'geotextil', 'Capa 9');
  ok(!(await p.$('#mBody .mcomb')) && await p.$eval('#mGrupo', s => s.value) === 'geotextil|Capa 9' && (await sids(p, '#mReal [data-sid]')).length === antesB.length + 1, 'si lo subido es de la capa que miro, sigo en esa capa y aparece ahí');
  // c) Con «Todas»: sigue en «Todas»
  await p.selectOption('#mGrupo', ''); await quieto(p, 300); const antesC = (await sids(p, '#mReal [data-sid]')).length;
  await subir('liberacion-fuera.xml', 'stn', 'Capa 10');
  ok(!(await p.$('#mBody .mcomb')) && await p.$eval('#mGrupo', s => s.value) === '' && (await sids(p, '#mReal [data-sid]')).length === antesC + 1, 'con «Todas» sigo en «Todas» y lo subido aparece');
  // d) Cambiarle la capa a una desde «Editar datos» mirando su capa: no desaparece ni me lleva a la otra capa
  await p.keyboard.press('Escape'); await quieto(p, 200); await p.selectOption('#mGrupo', 'filtro1|Capa 8'); await quieto(p, 300);
  const antesD = await sids(p, '#mReal [data-sid]');
  await abrirNodo(p, 't:filtro1'); await abrirNodo(p, 'c:filtro1|Capa 8'); await clic(p, `#mXml [data-sed="${A}"]`); await p.waitForSelector('.dlg.on #eK');
  await p.fill('.dlg.on [name=c]', 'Capa 12'); await p.click('.dlg.on [type=submit]'); await quieto(p, 600);
  const trasD = await sids(p, '#mReal [data-sid]');
  ok(antesD.includes(A) && trasD.includes(A) && antesD.every(x => trasD.includes(x)) && /^Vista combinada/.test(await p.$eval('#mGrupo', s => s.selectedOptions[0].textContent)), 'al cambiarle la capa a una liberación sigo viéndola junto a las demás (vista combinada), no salto a su capa nueva');
  await ctx.close();

  ok(errores.length === 0, 'sin errores de la página ni de la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await b.close();
})().catch(e => { console.log('FALLA:', e.stack || e.message); process.exitCode = 1; });
