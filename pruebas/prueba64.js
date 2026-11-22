// Modelo 2D: color de las liberaciones por tipo (como en Civil 3D) o por estado.
//  · Sin elección, cada tipo sale de una paleta fija por su id (no cambia al reordenar la lista de tipos)
//  · Ajustes → Tipos: selector de color por tipo (se guarda en listas/tipos) y «↺» para volver al color por defecto
//  · Modelo 2D con «Color por: Tipo» (planta real, planta desarrollada, sección, panel «Liberaciones (XML)» y lista) y con «Estado»
//    (planta y sección idénticas a antes; desde la 1.48 la leyenda de tipos es el panel y los cruces son solo del mismo tipo y capa)
//  · El conmutador se recuerda; «Observado» se conserva como rayado (planta) y línea cortada (sección)
//  · Celular: el conmutador y el selector de color caben y miden 44 px o más
// Uso: PUERTO=8772 node pruebas/prueba64.js
//      ANTES=<index.html anterior> (por defecto el de la versión base, ad6916f, ya con el estado «Validado por CQA») para comparar el dibujo con «Estado»
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { URL, quieto, hasta } = require('./ayuda');
const D = f => path.join(__dirname, 'datos', f);
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const FS = 'https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js';
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const ANTES = process.env.ANTES ? fs.readFileSync(process.env.ANTES, 'utf8') : execFileSync('git', ['show', 'ad6916f:index.html'], { cwd: path.join(__dirname, '..'), maxBuffer: 64e6 }).toString('utf8')
  // la muestra del «Eje» en la leyenda salía sin color (comillas simples): se arregló en la misma versión, así que la base se compara ya arreglada
  .replace(`'<span><i style="background:\${TOK.ink};height:2px"></i>Eje</span>'`, '`<span><i style="background:${TOK.ink};height:2px"></i>Eje</span>`')
  // desde la 1.48 los cruces de la planta real solo se calculan entre liberaciones del mismo tipo y capa: la base se compara con eso ya aplicado
  .replace('const a = bb[i], b = bb[j]; if (a[0][1]', 'if (libs[i].x.grupo !== libs[j].x.grupo) continue; const a = bb[i], b = bb[j]; if (a[0][1]');
const PALETA = ['#2f6fb5', '#d9731a', '#2e8b57', '#8e5bb5', '#c2415d', '#1a9aa8', '#a8892b', '#7a4f2c', '#5a6fd0', '#6aa12a', '#d1479f', '#5a6b73', '#b5382a'];
// Lo mismo que hace la app: FNV-1a del id del tipo, módulo el largo de la paleta; si ese color ya lo tiene otro tipo, el siguiente libre (por orden de id)
const hashTipo = id => { let h = 2166136261; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % PALETA.length; };
const defDe = ids => { const m = {}, usados = new Set(); for (const k of [...ids].sort()) { let i = hashTipo(k), v = 0; while (usados.has(i) && v < PALETA.length) { i = (i + 1) % PALETA.length; v++; } usados.add(i); m[k] = PALETA[i]; } return m; };
const defTipo = (id, ids = ['filtro1', 'filtro2', 'geotextil', 'transicion']) => defDe(ids)[id];
const ahora = Date.now();
const reg = extra => ({ actividad: 'LIB', estado: 'PT', creadoPor: 'operario@gmail.com', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 11', topografoId: 'GN', equipo: 'ET', pkInicio: 0, pkFin: 15, descripcion: 'Registro de prueba', fechaCampo: { __ts: ahora - 36e5 }, creadoEn: { __ts: ahora - 36e5 }, editadoEn: { __ts: ahora - 36e5 }, archivos: [], ...extra });
const TIPOS = [['filtro1', 'Relleno de filtro 1'], ['filtro2', 'Relleno de filtro 2'], ['geotextil', 'Geotextil'], ['transicion', 'Transición']];
const DB = (orden = TIPOS) => ({
  'listas/estructuras': { items: [{ id: 'pp', nombre: 'Presa Principal', subs: [{ id: 'pp-oeste', nombre: 'Presa Principal Oeste', pkMin: 0, pkMax: 2700 }] }] },
  'listas/elementos': { items: [{ id: 'mt', nombre: 'Movimiento de tierras', orden: 1 }] },
  'listas/tipos': { items: orden.map(([id, nombre], i) => ({ id, nombre, elementoId: 'mt', orden: i + 1, enGrafico: true })) },
  'capas/pp-oeste': { tipos: {} },
  'liberaciones/r1': reg({ numero: 'SKT-TOP-02360', estado: 'EC' }),
  'liberaciones/r2': reg({ numero: 'SKT-TOP-90002', estado: 'OB', tipoId: 'filtro2' }),
  'liberaciones/r3': reg({ numero: 'SKT-TOP-90003', estado: 'PT', tipoId: 'geotextil' })
});
// Superficies que se agregan tras subir el XML de prueba: copias de la que ya salió, con otro tipo y código (la 4.ª sin registro)
const EXTRA = [['SKT-TOP-90002', 'filtro2'], ['SKT-TOP-90003', 'geotextil'], ['SKT-TOP-90004', 'filtro1']];

async function abrir(b, html, { ancho = 1366, alto = 900, db = DB(), ls = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, serviceWorkers: 'block' });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  if (html) await ctx.route(u => u.pathname === '/' || u.pathname === '/index.html', r => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }));
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::|Failed to load resource/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.addInitScript(() => { window.__avisos = []; const ver = () => { const t = document.getElementById('toast'); if (t && t.textContent && window.__avisos[window.__avisos.length - 1] !== t.textContent) window.__avisos.push(t.textContent); }; new MutationObserver(ver).observe(document, { subtree: true, childList: true, characterData: true }); });
  await p.goto(URL);
  await p.evaluate(([d, u, x]) => { localStorage.clear(); localStorage.setItem('__fakeDB', JSON.stringify(d)); localStorage.setItem('__fakeUser', JSON.stringify(u)); localStorage.setItem('lib.panelSub', JSON.stringify('pp-oeste')); localStorage.setItem('lib.panelVista', JSON.stringify('modelo')); for (const k in x) localStorage.setItem(k, JSON.stringify(x[k])); }, [db, ADMIN, ls]);
  await p.reload(); await p.waitForSelector('#nav button');
  return { ctx, p };
}
const ir = async (p, v) => { await p.evaluate(v => (document.querySelector(`#nav [data-v="${v}"]`) || document.querySelector(`#btn${v[0].toUpperCase() + v.slice(1)}`)).click(), v); await quieto(p); };
// Sube el XML de prueba (eje + secciones + una liberación) y le suma las superficies EXTRA
async function montarModelo(p) {
  await ir(p, 'panel'); await p.waitForSelector('#mBody');
  await p.setInputFiles('#mFile', D('eje-prueba.xml')); await p.waitForSelector('.dlg.on .mprev-r');
  await p.click('.dlg.on [type=submit]');
  await hasta(p, () => window.__fakeStore()['superficies/pp-oeste~0-000-0-015-stn-f1-skt-top-02360'], null, 15000);
  await p.evaluate(async ([FS, extra]) => {
    const m = await import(FS), st = window.__fakeStore(), base = 'superficies/pp-oeste~0-000-0-015-stn-f1-skt-top-02360', su = JSON.parse(JSON.stringify(st[base]));
    const res = { r: {} }, cmp = x => [x.nombre, x.codigo || '', x.tipoId || '', (x.capa || '').trim(), x.pk0 ?? null, x.pk1 ?? null, x.oMin ?? null, x.oMax ?? null, x.zMed, x.dzMed ?? null, x.area ?? null, x.supRef || '', x.v || 0, x.fecha || 0];
    su.tipoId = 'filtro1'; su.capa = 'Capa 11'; res.r['pp-oeste~0-000-0-015-stn-f1-skt-top-02360'] = cmp(su);
    await m.setDoc(m.doc({}, 'superficies', 'pp-oeste~0-000-0-015-stn-f1-skt-top-02360'), su);
    for (const [cod, tipo] of extra) { const id = 'pp-oeste~' + cod.toLowerCase(), x = { ...su, nombre: '0+000_0+015_STN_' + cod, codigo: cod, tipoId: tipo, capa: 'Capa 11' }; res.r[id] = cmp(x); await m.setDoc(m.doc({}, 'superficies', id), x); }
    await m.setDoc(m.doc({}, 'superficiesRes', 'pp-oeste'), res);
  }, [FS, EXTRA]);
  await hasta(p, () => document.querySelectorAll('#mLista tbody tr').length === 4, null, 15000); await quieto(p, 300);
}
// Lo que se dibuja ahora: los trozos de HTML que dependen del color
const foto = p => p.evaluate(() => { const g = s => document.querySelector(s)?.innerHTML || ''; return { plan: g('#mPlan'), sec: g('#mSec'), leg: g('#mLeg'), legend: g('.legend'), lista: g('#mLista'), tabSec: g('#mSecTab') }; });
const modo = async (p, m) => { await p.click(`#mBody [data-modo="${m}"]`); await quieto(p, 300); };
const colPor = async (p, c) => { await p.click(`#mBody [data-colpor="${c}"]`); await quieto(p, 300); };
const fills = p => p.$$eval('#mPlan [data-sid]', gs => gs.map(g => { const f = g.querySelector('path,rect') || g; return { sid: g.dataset.sid, fill: f.getAttribute('fill'), stroke: f.getAttribute('stroke') }; }).filter((x, i, a) => a.findIndex(y => y.sid === x.sid) === i));
const cortes = p => p.$$eval('#sSvg .mcut', ps => ps.map(x => ({ sid: x.dataset.sid, stroke: x.getAttribute('stroke'), dash: x.getAttribute('stroke-dasharray') })));
const SID = c => 'pp-oeste~' + c.toLowerCase();
const S1 = 'pp-oeste~0-000-0-015-stn-f1-skt-top-02360';

(async () => {
  const b = await chromium.launch();

  // ===== 1. Sesión con la versión nueva: por defecto «Tipo» =====
  let { ctx, p } = await abrir(b, null);
  await montarModelo(p);
  ok(await p.$eval('#mBody [data-colpor="tipo"]', e => e.getAttribute('aria-pressed') === 'true') && await p.$eval('#mBody [data-colpor="estado"]', e => e.getAttribute('aria-pressed') === 'false'), 'por defecto el conmutador «Color por» está en «Tipo»');
  const esp = { [S1]: defTipo('filtro1'), [SID('SKT-TOP-90002')]: defTipo('filtro2'), [SID('SKT-TOP-90003')]: defTipo('geotextil'), [SID('SKT-TOP-90004')]: defTipo('filtro1') };
  const tipoDe = { [S1]: 'Relleno de filtro 1', [SID('SKT-TOP-90002')]: 'Relleno de filtro 2', [SID('SKT-TOP-90003')]: 'Geotextil', [SID('SKT-TOP-90004')]: 'Relleno de filtro 1' };
  const obs = SID('SKT-TOP-90002'); // r2 es «Observado»
  ok(new Set(['filtro1', 'filtro2', 'geotextil', 'transicion'].map(x => defTipo(x))).size === 4, `los colores por defecto salen de la paleta fija y no se repiten (${['filtro1', 'filtro2', 'geotextil', 'transicion'].map(x => defTipo(x)).join(' ')})`);

  // Planta real
  await modo(p, 'real'); await p.waitForSelector('#mPlan .rlib');
  let f = await fills(p);
  const colorFill = x => x.fill.startsWith('url(#obs-') ? '#' + x.fill.slice(9, -1) : x.fill;
  ok(f.length === 4 && f.every(x => colorFill(x).toLowerCase() === esp[x.sid]), `planta real: cada liberación con el color de su tipo (${f.map(x => x.fill).join(' ')})`);
  ok(f.filter(x => x.fill.startsWith('url(#obs-')).map(x => x.sid).join() === obs && !!(await p.$(`#mPlan pattern#obs-${esp[obs].slice(1)}`)), 'planta real: solo la «Observado» va rayada, con el color de su tipo (patrón propio en el SVG)');
  ok(/Relleno de filtro 2 · Observado/.test(await p.$eval(`#mPlan [data-sid="${obs}"] title`, t => t.textContent)), 'planta real: el cursor muestra el tipo y el estado (el color no es la única señal)');
  // Leyenda: los tipos con su cuenta están en el panel «Liberaciones (XML)»; la leyenda guarda el rayado de Observado
  const ley = await p.$eval('#mXml', e => e.textContent.replace(/\s+/g, ' ')), leyS = await p.$eval('.legend', e => e.textContent);
  ok(/Relleno de filtro 1 2\/2/.test(ley) && /Relleno de filtro 2 1\/1/.test(ley) && /Geotextil 1\/1/.test(ley) && /Observado \(rayado\)/.test(leyS) && !/Entregado a Calidad|Pendiente topografía/.test(leyS), `el panel nombra los tipos presentes con su cuenta y la leyenda el rayado de Observado: «${ley.trim().slice(0, 160)}»`);
  ok(await p.$eval('#mXml [data-xct="filtro1"]', i => i.value) === esp[S1], 'la muestra del tipo en el panel lleva su color');
  // Planta desarrollada
  await modo(p, 'des'); await p.waitForSelector('#mPlan .msup');
  f = await fills(p);
  ok(f.length === 4 && f.every(x => colorFill(x).toLowerCase() === esp[x.sid]) && f.find(x => x.sid === obs).fill.startsWith('url(#obs-'), `planta desarrollada: color del tipo y la «Observado» rayada (${f.map(x => x.fill).join(' ')})`);
  ok(f.every(x => x.stroke === TOKink() || x.stroke.toLowerCase() === esp[x.sid]), 'planta desarrollada: el borde de cada una también usa el color del tipo');
  // Sección
  await p.waitForSelector('#sSvg .mcut', { timeout: 10000 });
  let c = await cortes(p);
  ok(c.length >= 4 && c.every(x => x.stroke.toLowerCase() === esp[x.sid]), `sección: cada corte con el color de su tipo (${[...new Set(c.map(x => x.stroke))].join(' ')})`);
  ok(c.filter(x => x.dash).map(x => x.sid).every(s => s === obs) && c.some(x => x.sid === obs && x.dash), 'sección: «Observado» con línea cortada y las demás continuas');
  const legSec = await p.$eval('#mLeg', e => e.textContent);
  ok(/Relleno de filtro 1/.test(legSec) && /Geotextil/.test(legSec) && /Observado: línea cortada/.test(legSec) && !/color de su estado/.test(legSec), `la leyenda de la sección nombra los tipos: «${legSec.replace(/\s+/g, ' ').trim().slice(0, 140)}»`);
  // Lista (y tabla de la sección)
  const sw = await p.$$eval('#mLista tbody tr', trs => trs.map(t => ({ sid: t.dataset.sid, bg: t.querySelector('.tsw')?.style.backgroundColor, tipo: t.querySelector('.mn')?.textContent })));
  ok(sw.length === 4 && sw.every(x => x.bg === hexARgb(esp[x.sid]) && x.tipo.startsWith(tipoDe[x.sid])), `la lista lleva la muestra del color y el nombre del tipo en cada fila (${sw.map(x => x.bg).join(' ')})`);
  const nuevo = await foto(p); // para comparar luego con «Estado»

  // ===== 2. Conmutador «Estado»: recordado y sin color por tipo =====
  await colPor(p, 'estado');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('lib.mColor'))) === 'estado' && await p.$eval('#mBody [data-colpor="estado"]', e => e.getAttribute('aria-pressed') === 'true'), '«Estado» queda marcado y se guarda en localStorage (lib.mColor)');
  ok(await p.evaluate(() => document.activeElement?.dataset?.colpor) === 'estado', 'tras cambiar, el foco sigue en el conmutador');
  f = await fills(p); const colEst = await p.evaluate(() => { const cs = getComputedStyle(document.documentElement); return ['g-ec', 'g-pt'].map(n => cs.getPropertyValue('--' + n).trim()); });
  ok(f.find(x => x.sid === S1).fill.toLowerCase() === colEst[0].toLowerCase() && f.find(x => x.sid === obs).fill === 'url(#obs)' && f.find(x => x.sid === SID('SKT-TOP-90003')).fill.toLowerCase() === colEst[1].toLowerCase(), 'con «Estado» la planta vuelve a los colores de estado (verde entregado, rayado observado, gris pendiente)');
  const leyE = await p.$eval('.legend', e => e.textContent);
  ok(/Entregado a Calidad \(1\)/.test(leyE) && /Observado \(1\)/.test(leyE) && /Sin registro \(1\)/.test(leyE) && !/Geotextil/.test(leyE), 'con «Estado» la leyenda vuelve a los estados');
  const estNuevo = await foto(p);
  await p.reload(); await p.waitForSelector('#mBody [data-colpor]'); await quieto(p, 300);
  ok(await p.$eval('#mBody [data-colpor="estado"]', e => e.getAttribute('aria-pressed') === 'true'), 'al recargar la página sigue en «Estado» (recordado)');
  await colPor(p, 'tipo');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('lib.mColor'))) === 'tipo', 'volver a «Tipo» también se recuerda');
  // Sin localStorage (bloqueado) no debe romper
  await ctx.close();

  // ===== 3. «Estado» dibuja idéntico a la versión anterior =====
  {
    const a = await abrir(b, ANTES); await montarModelo(a.p);
    const n = await abrir(b, null, { ls: { 'lib.mColor': 'estado' } }); await montarModelo(n.p);
    for (const m of ['real', 'des']) {
      await modo(a.p, m); await modo(n.p, m);
      const fa = await foto(a.p), fn = await foto(n.p);
      for (const k of ['plan', 'sec']) { const igual = fa[k] === fn[k]; ok(igual, `con «Estado», ${k} de la planta ${m === 'real' ? 'real' : 'desarrollada'} es idéntico al de antes (${fa[k].length} caracteres)`); if (!igual) { let i = 0; while (fa[k][i] === fn[k][i]) i++; console.log('   antes  …' + fa[k].slice(Math.max(0, i - 60), i + 80)); console.log('   ahora  …' + fn[k].slice(Math.max(0, i - 60), i + 80)); } }
    }
    await a.ctx.close(); await n.ctx.close();
  }

  // ===== 4. Ajustes → Tipos: cambiar el color, usarlo en el Modelo 2D y volver al de la paleta =====
  ({ ctx, p } = await abrir(b, null)); await montarModelo(p);
  await ir(p, 'ajustes'); await p.click('[data-tab="tipos"]'); await p.waitForSelector('#tyList .elgrp');
  const fila = id => `#tyList .tyrow[data-id="${id}"]`;
  await hasta(p, id => !!document.querySelector(`#tyList [data-id="${id}"] [data-k="col"]`), 'filtro1');
  if (!await p.isVisible(fila('filtro1'))) await p.evaluate(() => document.querySelector('[data-md=""],[data-md="mt"]')?.click());
  ok(await p.$eval(`${fila('filtro1')} [data-k="col"]`, e => e.value) === defTipo('filtro1') && !await p.isVisible(`${fila('filtro1')} [data-k="colx"]`), `cada tipo muestra su color por defecto en el selector (filtro1: ${defTipo('filtro1')}) y sin «↺»`);
  ok(/Color de Relleno de filtro 1/.test(await p.getAttribute(`${fila('filtro1')} [data-k="col"]`, 'aria-label')), 'el selector tiene aria-label con el nombre del tipo');
  await p.fill(`${fila('filtro1')} [data-k="col"]`, '#ff00aa');
  ok(await hasta(p, () => (window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'filtro1') || {}).color === '#ff00aa'), 'el color elegido se guarda en el ítem del tipo (listas/tipos → color «#ff00aa»)');
  let st = await p.evaluate(() => window.__fakeStore()['listas/tipos'].items);
  ok(st.length === 4 && st.filter(t => t.color).length === 1 && st.every(t => t.nombre && t.elementoId === 'mt' && t.orden), 'solo ese tipo cambió; los demás campos y tipos siguen igual');
  ok(await p.isVisible(`${fila('filtro1')} [data-k="colx"]`), 'aparece «↺» para volver al color por defecto');
  // Renombrar no pierde el color
  await p.fill(`${fila('filtro1')} [data-k="nom"]`, 'Relleno de filtro uno'); await p.press(`${fila('filtro1')} [data-k="nom"]`, 'Enter');
  ok(await hasta(p, () => window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'filtro1').nombre === 'Relleno de filtro uno') && (await p.evaluate(() => window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'filtro1').color)) === '#ff00aa', 'renombrar el tipo conserva su color');
  // Modelo 2D con el color nuevo
  await ir(p, 'panel'); await p.waitForSelector('#mBody [data-colpor]'); await quieto(p, 400);
  await modo(p, 'real'); await p.waitForSelector('#mPlan .rlib');
  f = await fills(p);
  ok(f.filter(x => [S1, SID('SKT-TOP-90004')].includes(x.sid)).every(x => x.fill.toLowerCase() === '#ff00aa') && f.find(x => x.sid === SID('SKT-TOP-90003')).fill.toLowerCase() === defTipo('geotextil'), 'planta real: las liberaciones de ese tipo usan el color nuevo y las demás no cambian');
  ok(await p.$eval('#mXml [data-xct="filtro1"]', i => i.value) === '#ff00aa' && /Relleno de filtro uno 2\/2/.test(await p.$eval('#mXml', e => e.textContent.replace(/\s+/g, ' '))), 'el panel muestra el color nuevo con el nombre nuevo');
  await modo(p, 'des'); f = await fills(p);
  ok(f.filter(x => [S1, SID('SKT-TOP-90004')].includes(x.sid)).every(x => x.fill.toLowerCase() === '#ff00aa'), 'planta desarrollada: color nuevo');
  await p.waitForSelector('#sSvg .mcut'); c = await cortes(p);
  ok(c.filter(x => [S1, SID('SKT-TOP-90004')].includes(x.sid)).length >= 2 && c.filter(x => [S1, SID('SKT-TOP-90004')].includes(x.sid)).every(x => x.stroke.toLowerCase() === '#ff00aa'), 'sección: color nuevo');
  ok(await p.$$eval('#mLista .tsw', is => is.filter(i => i.style.backgroundColor === 'rgb(255, 0, 170)').length) === 2, 'lista: las dos filas del tipo llevan la muestra nueva');
  // Volver al color por defecto
  await ir(p, 'ajustes'); await p.click('[data-tab="tipos"]'); await p.waitForSelector('#tyList .elgrp');
  if (!await p.isVisible(fila('filtro1'))) await p.evaluate(() => document.querySelector('[data-md="mt"]')?.click());
  ok(await p.$eval(`${fila('filtro1')} [data-k="col"]`, e => e.value) === '#ff00aa', 'al volver a Ajustes el selector sigue con el color guardado');
  await p.click(`${fila('filtro1')} [data-k="colx"]`);
  ok(await hasta(p, () => !('color' in window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'filtro1'))), '«↺» quita el color propio del tipo (vuelve a la paleta)');
  ok(await p.$eval(`${fila('filtro1')} [data-k="col"]`, e => e.value) === defTipo('filtro1') && !await p.isVisible(`${fila('filtro1')} [data-k="colx"]`), 'el selector vuelve al color por defecto y «↺» se oculta');
  // Elegir justo el color de la paleta tampoco guarda nada
  await p.fill(`${fila('filtro2')} [data-k="col"]`, defTipo('filtro2')); await p.waitForTimeout(400);
  ok(!(await p.evaluate(() => window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'filtro2'))).color, 'elegir justo el color de la paleta no deja un color propio guardado');
  // Unir: el tipo que queda conserva el suyo; «Deshacer» devuelve el color del que se quitó
  await p.fill(`${fila('geotextil')} [data-k="col"]`, '#123456'); await hasta(p, () => window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'geotextil').color === '#123456');
  await p.fill(`${fila('transicion')} [data-k="col"]`, '#654321'); await hasta(p, () => window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'transicion').color === '#654321');
  await p.click(`${fila('transicion')} [data-k="mas"]`); await p.waitForSelector('#ctx .ctx-i'); await p.click('#ctx .ctx-i:has-text("Unir con otro tipo")');
  await p.waitForSelector('.dlg.on [data-dest]'); await p.click('.dlg.on [data-dest="geotextil"]');
  ok(await hasta(p, () => { const it = window.__fakeStore()['listas/tipos'].items; return !it.some(t => t.id === 'transicion') && it.find(t => t.id === 'geotextil').color === '#123456'; }, null, 15000), 'unir tipos: el que queda conserva su color');
  await p.waitForSelector('#toast .toast-btn'); await p.click('#toast .toast-btn');
  ok(await hasta(p, () => { const t = window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'transicion'); return t && t.color === '#654321'; }, null, 15000), '«Deshacer» la unión devuelve el tipo quitado con su color');
  await ctx.close();

  // ===== 5. Orden de la lista: los colores por defecto no cambian =====
  {
    const inv = await abrir(b, null, { db: DB([...TIPOS].reverse()) }); await montarModelo(inv.p);
    await modo(inv.p, 'real'); await inv.p.waitForSelector('#mPlan .rlib'); const fi = await fills(inv.p);
    ok(fi.every(x => colorFill(x).toLowerCase() === esp[x.sid]), 'con la lista de tipos en otro orden, cada tipo conserva su color por defecto (depende del id, no de la posición)');
    await inv.ctx.close();
  }

  // ===== 6. Celular =====
  {
    const m = await abrir(b, null, { ancho: 390, alto: 800 }); await montarModelo(m.p);
    await m.p.waitForSelector('#mBody [data-colpor]');
    const bt = await m.p.$$eval('#mBody [data-colpor]', bs => bs.map(x => { const r = x.getBoundingClientRect(); return { h: r.height, w: r.width, l: r.left, r: r.right }; }));
    ok(bt.length === 3 && bt.every(x => x.h >= 44 && x.l >= 0 && x.r <= 390), `celular: el conmutador «Tipo | Estado | Cada una» mide ${bt.map(x => Math.round(x.h)).join('/')} px de alto y cabe en 390 px`);
    ok(await m.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'celular: el Modelo 2D no se sale de la pantalla a lo ancho');
    await m.p.click('#mXml [data-xabre]'); await quieto(m.p, 300);
    ok(/Relleno de filtro 1/.test(await m.p.$eval('#mXml', e => e.textContent)), 'celular: al abrir el panel se ven los tipos con su color');
    await ir(m.p, 'ajustes'); await m.p.click('[data-tab="tipos"]'); await m.p.waitForSelector('#tyList .tyrow');
    await m.p.fill('#tyList .tyrow[data-id="filtro1"] [data-k="col"]', '#ff00aa'); await hasta(m.p, () => (window.__fakeStore()['listas/tipos'].items.find(t => t.id === 'filtro1') || {}).color === '#ff00aa');
    const el = await m.p.$$eval('#tyList .tyrow[data-id="filtro1"] .tycol input, #tyList .tyrow[data-id="filtro1"] .tycol button, #tyList .tyrow[data-id="filtro1"] [data-k="mas"], #tyList .tyrow[data-id="filtro1"] .tog', es => es.map(x => { const r = x.getBoundingClientRect(); return { k: x.dataset.k || x.className, h: r.height, w: r.width, l: r.left, r: r.right, t: r.top }; }));
    ok(el.length === 4 && el.filter(x => x.k === 'col' || x.k === 'colx').every(x => x.h >= 44 && x.w >= 44), `celular: el selector de color y «↺» miden ${el.filter(x => x.k === 'col' || x.k === 'colx').map(x => Math.round(x.w) + '×' + Math.round(x.h)).join(' y ')} px (44 o más)`);
    ok(el.every(x => x.l >= 0 && x.r <= 390) && await m.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'celular: la fila del tipo (nombre, color, «En perfil», «⋯») cabe sin desbordar');
    await m.ctx.close();
  }

  ok(errores.length === 0, 'sin errores de la página ni de la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await b.close();
})().catch(e => { console.log('FALLA:', e.stack || e.message); process.exitCode = 1; });

function hexARgb(h) { return `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`; }
function TOKink() { return '#111c19'; }
