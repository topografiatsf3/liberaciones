// Entregar a Calidad «solo como ubicación»: las liberaciones sin superficie (replanteos, ubicación de un pedestal o de una caseta) se entregan sin XML.
//  · Una sola: «Solo ubicación (sin XML)» en su fila → «✓ Solo ubicación · sin superficie XML»; lo que se guarda (estado EC, xmlEntrega exacto, sin superficie, historial)
//  · Desmarcar vuelve a «Falta XML» y no deja entregar
//  · Grupo de 3: una con XML, una solo ubicación y una sin nada → se entregan 2 y la tercera sigue «En proceso»; con XML aceptado la opción no aparece
//  · «Marcar las N que faltan como solo ubicación» y «Desmarcar las N»; al volver a abrir empieza limpio
//  · La ficha dice «Solo ubicación (sin XML)» sin ofrecer «Ver en el modelo»; celular 375×812 sin desbordes y con objetivos de 44 px
// Uso: PUERTO=8771 node pruebas/prueba70.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { supXml } = require('./xml');
const { URL, quieto } = require('./ayuda');
const OUT = path.join(__dirname, 'capturas', 'prueba70'); fs.mkdirSync(OUT, { recursive: true });
const D = f => path.join(__dirname, 'datos', f);
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const GAB = { uid: 'g1', email: 'gabinete@gmail.com', displayName: 'Gabinete Prueba' };
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const store = p => p.evaluate(() => window.__fakeStore());
const lib = (id, numero, extra) => ({ actividad: 'LIB', estado: 'EP', numero, creadoPor: 'operario@gmail.com', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 11', topografoId: 'GN', pkInicio: 2220, pkFin: 2260, descripcion: 'Replanteo ' + id, nombreLiberacion: 'Replanteo ' + id, fechaCampo: { __ts: Date.now() - 864e5 }, creadoEn: { __ts: Date.now() - 864e5 }, fechaLiberacion: { __ts: Date.now() - 3600e3 }, archivos: [], ...extra });
async function entrarComo(p, u) { await p.click('#btnSalir'); await p.waitForSelector('#gEntrar'); await p.evaluate(u => { window.__fakeLogin = u; }, u); await p.click('#gEntrar'); await p.waitForSelector('#nav button'); await quieto(p, 400); }
const errXml = p => p.$eval('.dlg.on #dXmlE', e => e.textContent);
const filas = p => p.$$eval('.dlg.on #dXmlL li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
const fila = async (p, i = 0) => (await filas(p))[i] || '';
const boton = p => p.$eval('.dlg.on [type=submit]', e => e.textContent.trim());
const todas = p => p.$eval('.dlg.on #dXmlT', e => e.textContent.trim());
async function subir(p, archivos) {
  await p.evaluate(() => { document.querySelector('.dlg.on #dXmlE').innerHTML = '<p>__esperando</p>'; });
  await p.setInputFiles('.dlg.on #dXml', archivos);
  await p.waitForFunction(() => { const t = document.querySelector('.dlg.on #dXmlE')?.textContent || ''; return !/__esperando|Leyendo/.test(t); }, null, { timeout: 15000 }).catch(() => {});
}
const esperarEstado = (p, ids, est) => p.waitForFunction(([ids, est]) => ids.every(id => window.__fakeStore()['liberaciones/' + id]?.estado === est), [ids, est], { timeout: 15000 }).catch(() => {});
const esperarToast = (p, re, ms = 10000) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#toast')?.textContent || ''), re.source, { timeout: ms }).then(() => true).catch(() => false);
async function abrir(p, id) {
  await p.click('[data-bt="EP"]'); await p.waitForSelector(`#blist tr[data-rid="${id}"]`);
  await p.click(`#blist tr[data-rid="${id}"] [data-a="entregar"]`); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' }); await quieto(p, 200);
}
async function abrirGrupo(p, ids) {
  await p.click('[data-bt="EP"]'); await p.waitForSelector(`#blist tr[data-rid="${ids.at(-1)}"]`);
  for (const id of ids) await p.click(`#blist tr[data-rid="${id}"] [data-sel]`);
  await p.click('[data-bk="entregar"]'); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' }); await quieto(p, 200);
}
async function cerrar(p) { await p.click('.dlg.on .dlg-a [data-x]'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 5000 }).catch(() => {}); await quieto(p, 200); }
// Tras una entrega en grupo se abre solo «Entregado hoy»: se cierra
async function sinEntregadoHoy(p) { await p.waitForSelector('#dEnt', { timeout: 8000 }).catch(() => {}); if (await p.$('#dEnt')) { await p.click('.dlg.on [data-x]:not(.dlg-x)'); await quieto(p, 300); } }
const supsDe = (st, rid) => Object.entries(st).filter(([k, v]) => k.startsWith('superficies/') && v && v.liberacionId === rid);
const histDe = (st, rid) => Object.values(st).filter(h => h && h.liberacionId === rid && h.a === 'EC');
const marcar = (p, id) => p.click(`.dlg.on #dXmlL [data-u="${id}"]`);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::|Failed to load resource|Fallo simulado|insufficient permissions/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.goto(URL);
  const regs = { u1: 'SKT-TOP-03001', g1: 'SKT-TOP-03002', g2: 'SKT-TOP-03003', g3: 'SKT-TOP-03004', t1: 'SKT-TOP-03005', t2: 'SKT-TOP-03006' };
  const datos = Object.fromEntries(Object.entries(regs).map(([id, n]) => ['liberaciones/' + id, lib(id, n)]));
  await p.evaluate(([A, d]) => {
    localStorage.clear();
    localStorage.setItem('__fakeDB', JSON.stringify({ 'capas/pp-oeste': { tipos: { filtro1: { capas: [{ nombre: 'Capa 11' }], noAplica: [] } } },
      'usuarios/gabinete@gmail.com': { nombre: 'Gabinete Prueba', rol: 'gabinete', activo: true }, ...d }));
    localStorage.setItem('__fakeUser', JSON.stringify(A)); localStorage.setItem('lib.panelSub', JSON.stringify('pp-oeste')); localStorage.setItem('lib.panelVista', JSON.stringify('modelo'));
  }, [ADMIN, datos]);
  await p.reload(); await p.waitForSelector('#nav button');
  // El eje del frente, para que la superficie del XML tenga dónde ir
  await p.click('[data-v="panel"]'); await p.waitForSelector('#mBody');
  await p.setInputFiles('#mFile', D('eje-prueba.xml')); await p.waitForSelector('.dlg.on [type=submit]'); await quieto(p, 250); await p.click('.dlg.on [type=submit]');
  await p.waitForFunction(() => window.__fakeStore()['secciones/pp-oeste']);
  await entrarComo(p, GAB);
  await p.click('[data-v="bandeja"]');

  // 1. Una sola liberación solo de ubicación
  await abrir(p, 'u1');
  ok(/solo de ubicación .*«Solo ubicación \(sin XML\)».*se entrega sin XML/.test(await p.textContent('.dlg.on .xml-ent')), 'la ayuda dice que una liberación solo de ubicación se entrega sin XML con esa opción');
  ok(/^SKT-TOP-03001\s*Falta XML\s*Solo ubicación \(sin XML\)$/.test(await fila(p)) && !!(await p.$('.dlg.on #dXmlL [data-u="u1"]')) && (await todas(p)) === '', `la fila sin XML ofrece «Solo ubicación (sin XML)» junto a «Falta XML»: «${await fila(p)}»`);
  await marcar(p, 'u1');
  let t = await fila(p);
  ok(/✓ Solo ubicación · sin superficie XML/.test(t) && /no irá al Modelo 2D/.test(t) && /Desmarcar/.test(t) && !/Falta XML/.test(t) && await boton(p) === 'Entregar', `al marcarla, la fila queda aceptada como solo ubicación: «${t}»`);
  const col = await p.evaluate(() => { const l = document.querySelector('.dlg.on #dXmlL'), c = k => { const s = document.createElement('span'); s.className = k; l.appendChild(s); const v = getComputedStyle(s).color; s.remove(); return v; }; return { ubi: getComputedStyle(l.querySelector('.xml-ubi')).color, ok: c('xml-ok'), falta: c('xml-falta') }; });
  ok(col.ubi === col.ok && col.ubi !== col.falta, 'con el estilo de una superficie aceptada, no el de «Falta XML» ' + JSON.stringify(col));
  ok(await p.evaluate(() => document.activeElement?.dataset?.u === 'u1' && /Desmarcar/.test(document.activeElement.textContent)), 'el foco queda en «Desmarcar» de esa fila');
  await p.screenshot({ path: path.join(OUT, '1-una-marcada.png') });
  // 1b. Desmarcar: vuelve a «Falta XML» y no deja entregar
  await p.click('.dlg.on #dXmlL [data-u="u1"]');
  ok(/^SKT-TOP-03001\s*Falta XML\s*Solo ubicación \(sin XML\)$/.test(await fila(p)), 'al desmarcar vuelve a «Falta XML»');
  await p.click('.dlg.on [type=submit]');
  ok(await esperarToast(p, /Falta el XML de la superficie SKT-TOP-03001\. Súbelo con «Subir XML»\. Si es solo de ubicación, márcala con «Solo ubicación \(sin XML\)»\./), 'sin XML ni marca no deja entregar y el aviso dice cómo');
  ok(!!(await p.$('.dlg.on #dXml')) && (await store(p))['liberaciones/u1'].estado === 'EP', 'el diálogo sigue abierto y el registro En proceso');
  // 1c. Marcada otra vez, se entrega
  const st0 = await store(p), nSup0 = Object.keys(st0).filter(k => k.startsWith('superficies/')).length, res0 = JSON.stringify(st0['superficiesRes/pp-oeste'] || null);
  await marcar(p, 'u1');
  await p.fill('.dlg.on #dCargo', 'C-70');
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['u1'], 'EC');
  ok(await esperarToast(p, /Entregada a Calidad|1 entregada a Calidad/), 'el aviso dice que se entregó');
  await p.waitForSelector('.dlg.on #dXml', { state: 'detached', timeout: 10000 }).catch(() => {});
  let st = await store(p); const u1 = st['liberaciones/u1'];
  ok(u1.estado === 'EC' && JSON.stringify(u1.xmlEntrega) === JSON.stringify([{ ubicacion: true, codigo: 'SKT-TOP-03001' }]), 'se guarda estado EC y xmlEntrega exacto del contrato: ' + JSON.stringify(u1.xmlEntrega));
  ok(u1.fechaEntrega && u1.numeroCargo === 'C-70' && u1.entregadoPor === 'gabinete@gmail.com' && u1.entregadoNombre === 'Gabinete Prueba' && u1.entregadoEn, 'con la fecha de entrega, el cargo y quién entregó, como siempre');
  ok(supsDe(st, 'u1').length === 0 && Object.keys(st).filter(k => k.startsWith('superficies/')).length === nSup0 && JSON.stringify(st['superficiesRes/pp-oeste'] || null) === res0, 'no se guarda ninguna superficie ni cambia el resumen del Modelo 2D');
  const h1 = histDe(st, 'u1');
  ok(h1.length === 1 && h1[0].nota === 'Cargo C-70 · Solo ubicación (sin XML)' && h1[0].de === 'EP', 'el historial lo dice: «' + (h1[0] || {}).nota + '»');

  // 2. Grupo de 3: g1 con XML, g2 solo ubicación, g3 sin nada
  await abrirGrupo(p, ['g1', 'g2', 'g3']);
  ok((await filas(p)).length === 3 && (await p.$$('.dlg.on #dXmlL [data-u]')).length === 3 && (await todas(p)) === 'Marcar las 3 que faltan como solo ubicación', 'el grupo lista las 3, cada una con su opción, y ofrece marcar las 3 de una vez');
  // Con XML aceptado la opción no aparece; si estaba marcada, manda el XML
  await marcar(p, 'g1');
  await subir(p, supXml('SKT-TOP-03002', 'g1.xml')); await p.waitForSelector('.dlg.on .xml-ok:not(.xml-ubi)');
  let fs3 = await filas(p);
  ok(/^SKT-TOP-03002\s*✓ 2\+220_2\+260_STN F1_SKT-TOP-03002\s*Quitar\s*g1\.xml/.test(fs3[0]) && !(await p.$('.dlg.on #dXmlL [data-u="g1"]')) && !/Solo ubicación/.test(fs3[0]), `con XML aceptado la fila no ofrece «Solo ubicación»: «${fs3[0]}»`);
  ok(/Falta XML/.test(fs3[1]) && /No se entrega: sigue «En proceso» hasta que subas su XML\./.test(fs3[1]) && /Solo ubicación \(sin XML\)/.test(fs3[1]) && await boton(p) === 'Entregar solo la que tiene XML', 'las otras siguen con su opción y el botón respeta la entrega parcial («' + await boton(p) + '»)');
  // El botón de la fila va en la línea de «Falta XML», no debajo de la nota
  const lin = await p.evaluate(() => { const li = document.querySelectorAll('.dlg.on #dXmlL li')[1], f = li.querySelector('.xml-falta').getBoundingClientRect(), u = li.querySelector('[data-u]').getBoundingClientRect(), n = li.querySelector('small').getBoundingClientRect(); return { mismo: Math.abs((f.top + f.bottom) / 2 - (u.top + u.bottom) / 2) < 12, notaDebajo: n.top >= u.bottom - 1 }; });
  ok(lin.mismo && lin.notaDebajo, 'en escritorio el botón queda en la línea de «Falta XML» y la nota debajo ' + JSON.stringify(lin));
  await marcar(p, 'g2');
  fs3 = await filas(p);
  ok(/✓ Solo ubicación · sin superficie XML/.test(fs3[1]) && /Falta XML/.test(fs3[2]) && await boton(p) === 'Entregar las 2 listas' && (await todas(p)) === '', `con una solo ubicación el botón dice «${await boton(p)}» (una sola sin nada: sin «Marcar las …»)`);
  await p.screenshot({ path: path.join(OUT, '2-grupo.png') });
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['g1', 'g2'], 'EC');
  ok(await esperarToast(p, /2 entregadas a Calidad · 1 sin XML sigue en proceso/), 'el aviso dice que se entregaron 2 y una sigue en proceso');
  await sinEntregadoHoy(p);
  st = await store(p);
  const xg1 = st['liberaciones/g1'].xmlEntrega, xg2 = st['liberaciones/g2'].xmlEntrega;
  ok(st['liberaciones/g3'].estado === 'EP' && !st['liberaciones/g3'].xmlEntrega && histDe(st, 'g3').length === 0, 'la tercera sigue «En proceso», sin xmlEntrega ni historial de entrega');
  ok(xg1.length === 1 && xg1[0].archivo === 'g1.xml' && xg1[0].codigo === 'SKT-TOP-03002' && xg1[0].supId && !xg1[0].ubicacion && supsDe(st, 'g1').length === 1, 'la del XML guarda lo de siempre y su superficie');
  ok(JSON.stringify(xg2) === JSON.stringify([{ ubicacion: true, codigo: 'SKT-TOP-03003' }]) && supsDe(st, 'g2').length === 0, 'la de solo ubicación guarda el contrato y ninguna superficie');
  ok(histDe(st, 'g1')[0]?.nota === 'XML: g1.xml' && histDe(st, 'g2')[0]?.nota === 'Solo ubicación (sin XML)', `cada historial dice lo suyo: «${histDe(st, 'g1')[0]?.nota}» y «${histDe(st, 'g2')[0]?.nota}»`);

  // 3. «Marcar las N que faltan» y «Desmarcar las N»; al volver a abrir empieza limpio
  await abrirGrupo(p, ['g3', 't1', 't2']);
  await p.click('.dlg.on #dXmlT [data-ut]');
  fs3 = await filas(p);
  ok(fs3.every(x => /✓ Solo ubicación/.test(x)) && await boton(p) === 'Entregar' && (await todas(p)) === 'Desmarcar las 3 de solo ubicación', '«Marcar las 3 …» las marca todas y el mismo botón pasa a «Desmarcar las 3 …»');
  await p.click('.dlg.on #dXmlT [data-ut]');
  fs3 = await filas(p);
  ok(fs3.every(x => /Falta XML/.test(x)) && (await todas(p)) === 'Marcar las 3 que faltan como solo ubicación', '«Desmarcar las 3 …» las deja como estaban');
  await marcar(p, 't1'); await cerrar(p);
  await abrirGrupo(p, ['g3', 't1', 't2']);
  ok((await filas(p)).every(x => /Falta XML/.test(x)), 'al volver a abrir el diálogo no queda nada marcado');

  // 4. Celular: filas marcadas y sin marcar, sin desbordes y con objetivos de 44 px
  await marcar(p, 't1');
  await p.setViewportSize({ width: 375, height: 812 }); await quieto(p, 300);
  const m = await p.evaluate(() => { const d = document.querySelector('.dlg.on'), dl = d.querySelector('.dlg-box').getBoundingClientRect(); const bs = [...d.querySelectorAll('.xml-q, .xml-todas')].map(b => b.getBoundingClientRect());
    const sale = [...d.querySelectorAll('.xml-l *, #dXmlT *, .xml-ent .hint')].filter(e => e.getBoundingClientRect().right > dl.right + 1).length;
    return { doc: document.documentElement.scrollWidth, sw: d.querySelector('.dlg-c').scrollWidth, cw: d.querySelector('.dlg-c').clientWidth, sale, b: bs.length, bMin: Math.min(...bs.map(r => Math.min(r.height, r.width))), ok: Math.round(d.querySelector('[type=submit]').getBoundingClientRect().height) }; });
  ok(m.doc <= 375 && m.sw <= m.cw + 1 && m.sale === 0 && m.b === 4 && m.bMin >= 44 && m.ok >= 44, 'celular 375×812: sin desbordes y con objetivos de 44 px ' + JSON.stringify(m));
  await p.$eval('.dlg.on #dXmlT', e => e.scrollIntoView({ block: 'center' })); await quieto(p, 200);
  await p.screenshot({ path: path.join(OUT, '3-celular.png') });
  await p.setViewportSize({ width: 1440, height: 900 }); await quieto(p, 300);
  await cerrar(p);

  // 5. La ficha (administrador: es quien ve «Ver en el modelo»)
  await entrarComo(p, ADMIN);
  await p.evaluate(() => { localStorage.setItem('lib.panelVista', JSON.stringify('perfil')); });
  await p.click('[data-v="todos"]'); await p.waitForSelector('#lista tr[data-id="u1"]');
  await p.click('#lista tr[data-id="u1"] .tdesc'); await p.waitForSelector('#sheet.on');
  const fx = await p.textContent('#sheet');
  ok(/Superficie \(XML\)\s*Solo ubicación \(sin XML\)/.test(fx) && !/undefined/.test(fx) && !(await p.$('#fVerSup')), 'la ficha dice «Solo ubicación (sin XML)», sin «undefined» y sin «Ver en el modelo»');
  await p.screenshot({ path: path.join(OUT, '4-ficha.png') });
  await p.keyboard.press('Escape'); await p.waitForSelector('#sheet', { state: 'hidden', timeout: 5000 }).catch(() => {}); await quieto(p, 200);
  await p.click('#lista tr[data-id="g1"] .tdesc'); await p.waitForSelector('#sheet.on');
  ok(!!(await p.$('#fVerSup')) && /g1\.xml/.test(await p.textContent('#sheet')), 'la de XML sí ofrece «Ver en el modelo» (control)');

  ok(errores.length === 0, 'sin errores de consola ni de la página: ' + errores.join(' | '));
  await b.close();
})();
