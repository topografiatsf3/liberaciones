// Versión 1.45.4: «Entregado hoy». Lo que esta persona (gabinete) entregó a Calidad hoy, para copiar o mandar por correo.
// (1) Al entregar se guardan entregadoPor, entregadoNombre y entregadoEn (hora del servidor)
// (2) Entrega en grupo: al cerrarse el diálogo se abre solo el resumen; de una en una no, y el aviso trae «Ver lo entregado hoy (N)»
// (3) Botón «Entregado hoy (N)» en la Bandeja: siempre a la vista (también con 0); N es lo entregado hoy por todos (lo de ayer no cuenta)
// (3b) En el resumen, «Mis entregas» o «De todos» (1.47.0): el correo del día lo manda una sola persona; la elección se recuerda
// (4) Texto exacto: agrupado por frente, por código, dron con todos sus códigos, sin capa se omite
// (5) Copiar, WhatsApp, «Enviar por correo» (mailto corto con asunto y cuerpo; largo: copia, solo asunto y aviso)
// (6) Lo entregado en esta sesión sale aunque no haya señal; lo que otra sesión entregó se suma al abrir
// (7) Celular (375×812): el botón y el diálogo caben y sus botones se alcanzan
// Uso: PUERTO=8790 node pruebas/prueba61.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { supXml } = require('./xml');
const OUT = path.join(__dirname, 'capturas', 'prueba61'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:' + (process.env.PUERTO || 8765) + '/';
const GAB = { uid: 'g1', email: 'gabinete@gmail.com', displayName: 'Gabinete Prueba' };
const JEFE = { uid: 'j1', email: 'jefe@gmail.com', displayName: 'Jefe Prueba' };
const FS = 'https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js';
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const ahora = Date.now(), dia = 864e5;
const hoy = new Date(); const dd = String(hoy.getDate()).padStart(2, '0'), mm = String(hoy.getMonth() + 1).padStart(2, '0'), FECHA = `${dd}/${mm}/${hoy.getFullYear()}`;
const reg = extra => ({ actividad: 'LIB', creadoPor: 'operario@gmail.com', creadoNombre: 'Pedro Operario', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 12', topografoId: 'GN', numero: '', equipo: 'GNSS', estado: 'EP', descripcion: 'Registro', observaciones: '', pkInicio: 2450, pkFin: 2470, fechaCampo: { __ts: ahora - dia }, creadoEn: { __ts: ahora - dia }, fechaLiberacion: { __ts: ahora - 36e5 }, archivos: [], ...extra });
const entre = (quien, extra) => ({ estado: 'EC', entregadoPor: quien, entregadoNombre: quien === 'gabinete@gmail.com' ? 'Gabinete Prueba' : 'Otra Gabinete', entregadoEn: { __ts: ahora }, fechaEntrega: { __ts: ahora }, xmlEntrega: [{ archivo: 'x.xml', codigo: 'x', supId: 's' }], ...extra });
const DB = () => ({
  'usuarios/operario@gmail.com': { nombre: 'Pedro Operario', rol: 'operario', topografoId: 'GN', activo: true },
  'usuarios/jefe@gmail.com': { nombre: 'Jefe Prueba', rol: 'jefe', topografoId: '', activo: true },
  'usuarios/gabinete@gmail.com': { nombre: 'Gabinete Prueba', rol: 'gabinete', topografoId: '', activo: true },
  'usuarios/gab2@gmail.com': { nombre: 'Otra Gabinete', rol: 'gabinete', topografoId: '', activo: true },
  'config/general': { obra: 'Prueba', prefijo: 'SKT-TOP-', digitos: 5, zona: 'America/Lima', resumenV: 2 },
  'contadores/skt': { ultimo: 3000 },
  'listas/tipos': { items: [['filtro1', 'Relleno filtro 1', 'mt'], ['zanja', 'Zanja de anclaje', 'mt']].map(([id, nombre, e], i) => ({ id, nombre, elementoId: e, orden: i + 1, enGrafico: true })) },
  'listas/elementos': { items: [{ id: 'mt', nombre: 'Movimiento de tierras' }] },
  'listas/topografos': { items: [{ id: 'GN', nombre: 'Gabriel Nuñez' }] },
  'listas/estructuras': { items: [{ id: 'pp', nombre: 'Presa Principal', subs: [{ id: 'pp-oeste', nombre: 'Presa Principal Oeste', pkMin: 0, pkMax: 2700 }, { id: 'pp-este', nombre: 'Presa Principal Este', pkMin: 0, pkMax: 1200 }] }] },
  'capas/pp-oeste': { tipos: { filtro1: { capas: ['Capa 12'].map(nombre => ({ nombre, cota: '' })), noAplica: [] } } },
  'capas/pp-este': { tipos: { filtro1: { capas: ['Capa 3'].map(nombre => ({ nombre, cota: '' })), noAplica: [] } } },
  // Por entregar (En proceso)
  'liberaciones/e1': reg({ numero: 'SKT-TOP-02745', descripcion: 'Uno' }),
  'liberaciones/e2': reg({ numero: 'SKT-TOP-02746', tipoId: 'zanja', capa: '', pkInicio: 2340, pkFin: 2380, descripcion: 'Dos' }),
  'liberaciones/e3': reg({ numero: 'SKT-TOP-02747', subestructuraId: 'pp-este', capa: 'Capa 3', pkInicio: 100, pkFin: 140, descripcion: 'Tres' }),
  'liberaciones/e4': reg({ numero: 'SKT-TOP-02748', subestructuraId: 'pp-este', capa: 'Capa 3', pkInicio: 200, pkFin: 240, descripcion: 'Cuatro' }),
  'liberaciones/e5': reg({ numero: 'SKT-TOP-02749', subestructuraId: 'pp-este', capa: 'Capa 3', pkInicio: 300, pkFin: 340, descripcion: 'Cinco' }),
  // Ya entregadas hoy por esta persona (un dron con dos códigos), por otra persona hoy y por esta persona ayer
  'liberaciones/dr1': reg({ ...entre('gabinete@gmail.com'), actividad: 'DRN', tipoId: '', capa: '', numero: 'SKT-TOP-02700', protocolos: [{ id: 'p1', numero: 'SKT-TOP-02700', nombre: 'Zona 1' }, { id: 'p2', numero: 'SKT-TOP-02701', nombre: 'Zona 2' }], pkInicio: 100, pkFin: 400, descripcion: 'Vuelo' }),
  'liberaciones/otra1': reg({ ...entre('gab2@gmail.com'), numero: 'SKT-TOP-02600', descripcion: 'De otra persona' }),
  'liberaciones/ayer1': reg({ ...entre('gabinete@gmail.com', { entregadoEn: { __ts: ahora - 30 * 36e5 } }), numero: 'SKT-TOP-02601', descripcion: 'De ayer' })
});
async function abrir(b, u, o = {}) {
  const ctx = await b.newContext({ viewport: o.vp || { width: 1366, height: 860 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'], hasTouch: !!o.touch });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|fonts|net::|Failed to load resource|Fallo simulado/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.addInitScript(() => {
    window.__avisos = []; window.__mails = []; window.__wsp = [];
    const ver = () => { const t = document.getElementById('toast'); if (t && t.textContent && window.__avisos[window.__avisos.length - 1] !== t.textContent) window.__avisos.push(t.textContent); };
    new MutationObserver(ver).observe(document, { subtree: true, childList: true, characterData: true });
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (a) { window.__mails.push(a.getAttribute('href')); e.preventDefault(); } }, true);
    window.open = u => { window.__wsp.push(String(u)); return null; };
  });
  await p.goto(URL);
  await p.evaluate(([d, u]) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('__fakeDB', JSON.stringify(d)); localStorage.setItem('__fakeUser', JSON.stringify(u)); }, [o.db || DB(), u]);
  await p.reload(); await p.waitForSelector('#nav button'); await p.waitForTimeout(700);
  return { ctx, p };
}
const esperar = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 15000 }).then(() => true).catch(() => false);
async function subirXml(p, archivos) {
  await p.evaluate(() => { document.querySelector('.dlg.on #dXmlE').innerHTML = '<p>__esperando</p>'; });
  await p.setInputFiles('.dlg.on #dXml', archivos);
  await esperar(p, () => !/__esperando|Leyendo/.test(document.querySelector('.dlg.on #dXmlE')?.textContent || ''));
}
const store = p => p.evaluate(() => window.__fakeStore());
const avisos = p => p.evaluate(() => window.__avisos);
const textoBoton = p => p.evaluate(() => document.getElementById('bEnt')?.textContent.trim() || '');
const cuadro = p => p.inputValue('#dEnt');
const cerrar = async p => { await p.click('.dlg.on [data-x]:not(.dlg-x)'); await p.waitForTimeout(350); };
const cambiarDoc = (p, ruta, datos) => p.evaluate(async ([FS, ruta, datos]) => { const m = await import(FS); const [c, id] = ruta.split('/'); await m.setDoc(m.doc({}, c, id), datos); }, [FS, ruta, datos]);
const verBandeja = async (p, tab) => { await p.evaluate(() => document.querySelector('#nav [data-v="bandeja"]').click()); await p.waitForSelector(`[data-bt="${tab}"]`); await p.click(`[data-bt="${tab}"]`); await p.waitForTimeout(500); };

(async () => {
  const b = await chromium.launch();
  // ===== Computadora: gabinete =====
  const { ctx, p } = await abrir(b, GAB);
  await verBandeja(p, 'EP');
  await esperar(p, () => !!document.getElementById('bEnt'));
  // (3) El botón cuenta lo entregado hoy por todos (el dron de esta persona y la de otra); lo de ayer no
  ok(await textoBoton(p) === 'Entregado hoy (2)', `Bandeja: «${await textoBoton(p)}» (lo de hoy de todos: 2; la de ayer no cuenta)`);
  ok(await p.$eval('#bEnt', b => !!b.querySelector('svg') && !b.classList.contains('wsp-btn') && b.getBoundingClientRect().height >= 36), 'el botón lleva su icono de correo y ya no se confunde con el de WhatsApp');
  await p.screenshot({ path: path.join(OUT, 'escritorio-bandeja.png') });
  // (2) Una sola: no se abre sola y el aviso trae el botón
  await p.click('#blist tr[data-rid="e1"] [data-a="entregar"]'); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' });
  await subirXml(p, supXml('SKT-TOP-02745', 'e1.xml'));
  await p.click('.dlg.on [type=submit]'); await esperar(p, () => window.__fakeStore()['liberaciones/e1']?.estado === 'EC'); await p.waitForTimeout(1200);
  ok(await p.locator('#dEnt').count() === 0, 'entrega de una sola: el resumen NO se abre solo');
  const av = (await avisos(p)).filter(a => /entregada/.test(a)).pop() || '';
  ok(/^1 entregada a Calidad/.test(av), `aviso de la entrega: «${av}»`);
  const btnAviso = p.locator('#toast .toast-btn');
  ok(await btnAviso.count() === 1 && (await btnAviso.textContent()) === 'Ver lo entregado hoy (2)', `el aviso lleva el botón «${await btnAviso.textContent().catch(() => '')}»`);
  ok(await textoBoton(p) === 'Entregado hoy (3)', 'el botón de la Bandeja sube a (3)');
  // (1) Los tres campos guardados
  let st = await store(p), e1 = st['liberaciones/e1'];
  ok(e1.entregadoPor === 'gabinete@gmail.com' && e1.entregadoNombre === 'Gabinete Prueba' && e1.entregadoEn && Math.abs(e1.entregadoEn.__ts - Date.now()) < 60000, `campos guardados: ${e1.entregadoPor} · ${e1.entregadoNombre} · hora ${e1.entregadoEn && new Date(e1.entregadoEn.__ts).toISOString()}`);
  ok(e1.fechaEntrega && e1.estado === 'EC' && /e1\.xml/.test(JSON.stringify(e1.xmlEntrega)), 'sigue guardando la fecha de entrega, el estado y el XML');
  await btnAviso.click(); await p.waitForSelector('#dEnt');
  ok((await cuadro(p)).includes('Gabinete Prueba · 2 liberaciones'), 'el botón del aviso abre «Entregado a Calidad hoy» con 2');
  ok(await p.textContent('.dlg.on .dlg-h h3') === 'Entregado a Calidad hoy', 'título del diálogo');
  ok(/· 2 liberaciones$/.test((await p.textContent('#dEntCab')).trim()), `arriba: «${(await p.textContent('#dEntCab')).trim()}»`);
  await cerrar(p);
  // (2) En grupo: se abre sola tras el visto verde
  await p.click('#blist tr[data-rid="e2"] [data-sel]'); await p.click('#blist tr[data-rid="e3"] [data-sel]'); await p.click('#blist tr[data-rid="e4"] [data-sel]');
  await p.click('[data-bk="entregar"]'); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' });
  await subirXml(p, [supXml('SKT-TOP-02746', 'e2.xml'), supXml('SKT-TOP-02747', 'e3.xml'), supXml('SKT-TOP-02748', 'e4.xml')]);
  await p.click('.dlg.on [type=submit]');
  const abierto = await esperar(p, () => !!document.getElementById('dEnt'));
  ok(abierto, 'entrega en grupo: se abre sola «Entregado hoy»');
  await p.waitForTimeout(500);
  ok(await p.locator('.dlg.on').count() === 1, 'solo queda un diálogo abierto (el de entrega ya se cerró)');
  const FRENTES = `Entregado a Calidad — ${FECHA}\nGabinete Prueba · 5 liberaciones\n\nPresa Principal Este (2)\n• SKT-TOP-02747 · Relleno filtro 1 · Capa 3 · 0+100 – 0+140\n• SKT-TOP-02748 · Relleno filtro 1 · Capa 3 · 0+200 – 0+240\n\nPresa Principal Oeste (3)\n• SKT-TOP-02700, SKT-TOP-02701 · Levantamiento con dron · 0+100 – 0+400\n• SKT-TOP-02745 · Relleno filtro 1 · Capa 12 · 2+450 – 2+470\n• SKT-TOP-02746 · Zanja de anclaje · 2+340 – 2+380`;
  const texto = await cuadro(p);
  ok(texto === FRENTES, 'texto exacto del resumen');
  if (texto !== FRENTES) console.log('---- obtenido:\n' + texto + '\n---- esperado:\n' + FRENTES);
  ok(!texto.includes('02600') && !texto.includes('02601') && !texto.includes('02749'), 'no salen lo de otra persona, lo de ayer ni lo que sigue en proceso');
  console.log('---- texto generado:\n' + texto + '\n----');
  // (3b) «Mis entregas» o «De todos»
  const seg = () => p.$$eval('.dlg.on [data-ent]', bs => bs.map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')).join(' | '));
  ok(await seg() === 'Mis entregas (5) * | De todos (6)', `el resumen abre en «Mis entregas» y cuenta las dos listas (${await seg()})`);
  await p.click('.dlg.on [data-ent="todas"]'); await p.waitForTimeout(200);
  const tTodos = await cuadro(p);
  ok(tTodos.startsWith(`Entregado a Calidad — ${FECHA}\n6 liberaciones · Gabinete Prueba (5), Otra Gabinete (1)\n`) && tTodos.includes('SKT-TOP-02600') && !tTodos.includes('02601'), 'con «De todos» sale lo de todo el equipo, con cuántas entregó cada persona (y no lo de ayer)');
  if (!tTodos.includes('Otra Gabinete (1)')) console.log('---- de todos:\n' + tTodos + '\n----');
  ok(await seg() === 'Mis entregas (5) | De todos (6) *' && await p.evaluate(() => localStorage.getItem('lib.entTodos')) === 'true', 'la elección queda marcada y se recuerda');
  await p.evaluate(() => { window.__mails = []; }); await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__mails.length === 1 && decodeURIComponent(window.__mails[0]).includes('6 liberaciones') && decodeURIComponent(window.__mails[0]).includes('SKT-TOP-02600')), 'el correo lleva lo de todos (asunto con 6 y la entrega de la otra persona)');
  await p.evaluate(() => { window.__mails = []; }); await p.click('.dlg.on [data-ent="mias"]'); await p.waitForTimeout(200);
  ok(await cuadro(p) === FRENTES && await p.evaluate(() => localStorage.getItem('lib.entTodos')) === 'false', 'de vuelta en «Mis entregas» el texto es el de antes');
  await p.screenshot({ path: path.join(OUT, 'escritorio-dialogo.png') });
  // (5) Copiar
  await p.click('#dEntCopiar'); await p.waitForTimeout(300);
  { const cp = (await p.evaluate(() => navigator.clipboard.readText())).split('\r\n').join('\n'); /* Windows guarda los saltos como CRLF */ ok(cp === texto, 'Copiar deja el texto en el portapapeles'); }
  ok((await avisos(p)).includes('Resumen copiado'), 'aviso «Resumen copiado»');
  // Copiar con el respaldo de selección (sin portapapeles moderno)
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); window.__cop = 0; document.execCommand = c => { if (c === 'copy') window.__cop++; return true; }; });
  await p.click('#dEntCopiar'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__cop) === 1 && await p.evaluate(() => { const t = document.getElementById('dEnt'); return t.selectionStart === 0 && t.selectionEnd === t.value.length; }), 'sin portapapeles moderno: selecciona todo el texto y usa el respaldo de copiar');
  // WhatsApp
  await p.click('#dEntWsp');
  ok(await p.evaluate(() => window.__wsp.length === 1 && window.__wsp[0] === 'https://wa.me/?text=' + encodeURIComponent(document.getElementById('dEnt').value)), 'WhatsApp abre wa.me con el texto');
  // Correo corto
  const asunto = `Entregado a Calidad — ${FECHA} — 5 liberaciones`;
  await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(200);
  let mails = await p.evaluate(() => window.__mails);
  ok(mails.length === 1 && mails[0] === `mailto:?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto.replace(/\n/g, '\r\n'))}`, 'correo corto: mailto con asunto y el texto como cuerpo, sin destinatario');
  ok(mails[0].length <= 1800, `el mailto mide ${mails[0].length} caracteres (tope 1800)`);
  ok(mails[0].startsWith('mailto:?subject='), 'sin destinatario');
  ok(await p.locator('#dEnt').count() === 1, 'el diálogo sigue abierto tras abrir el correo');
  // Un texto corregido a mano sale como se dejó
  await p.fill('#dEnt', 'Texto corregido'); await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(200);
  mails = await p.evaluate(() => window.__mails);
  ok(mails[1] === `mailto:?subject=${encodeURIComponent(asunto)}&body=Texto%20corregido`, 'lo corregido a mano es lo que sale en el correo');
  // Correo largo
  await p.evaluate(() => { navigator.clipboard.writeText = t => { window.__copiado = t; return Promise.resolve(); }; });
  const largo = Array.from({ length: 60 }, (_, i) => `• SKT-TOP-0${3000 + i} · Relleno filtro 1 · Capa 12 · 2+450 – 2+470`).join('\n');
  await p.fill('#dEnt', largo); await p.evaluate(() => { window.__avisos = []; }); await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(300);
  mails = await p.evaluate(() => window.__mails);
  ok(mails.length === 3 && mails[2] === `mailto:?subject=${encodeURIComponent(asunto)}`, 'correo largo: se abre solo con el asunto');
  ok(await p.evaluate(() => window.__copiado) === largo, 'correo largo: el texto queda copiado');
  ok((await avisos(p)).includes('El texto es largo: ya está copiado, pégalo en el correo'), 'correo largo: aviso «El texto es largo: ya está copiado, pégalo en el correo»');
  await cerrar(p);
  // (6) Sin señal: lo entregado en esta sesión sale igual (de memoria); no se lee nada
  await p.click('#blist tr[data-rid="e5"] [data-a="entregar"]'); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' });
  await subirXml(p, supXml('SKT-TOP-02749', 'e5.xml'));
  await p.click('.dlg.on [type=submit]'); await esperar(p, () => window.__fakeStore()['liberaciones/e5']?.estado === 'EC'); await p.waitForTimeout(800);
  await ctx.setOffline(true); await p.evaluate(() => window.dispatchEvent(new Event('offline')));
  await p.evaluate(() => { window.__fakeLecturas = []; });
  await p.click('#bEnt'); await p.waitForSelector('#dEnt');
  ok((await cuadro(p)).includes('Gabinete Prueba · 6 liberaciones') && (await cuadro(p)).includes('SKT-TOP-02749'), 'sin señal: el resumen muestra las 6 (también la recién entregada)');
  ok(await p.evaluate(() => !(window.__fakeLecturas || []).some(l => l.col === 'liberaciones')), 'sin señal no se intenta leer');
  await cerrar(p); await ctx.setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event('online')));
  // (6) Lo que otra sesión de la misma persona entregó se suma al abrir (una sola lectura de la colección, con rango sobre entregadoEn)
  await cambiarDoc(p, 'liberaciones/otra-sesion', reg({ ...entre('gabinete@gmail.com'), numero: 'SKT-TOP-02800', subestructuraId: 'pp-este', capa: 'Capa 3', pkInicio: 500, pkFin: 520, descripcion: 'Entregada desde otro equipo' }));
  await p.evaluate(() => { window.__fakeLecturas = []; });
  await p.click('#bEnt'); await p.waitForSelector('#dEnt'); await esperar(p, () => document.getElementById('dEnt').value.includes('02800'));
  ok((await cuadro(p)).includes('Gabinete Prueba · 7 liberaciones') && (await cuadro(p)).includes('• SKT-TOP-02800 · Relleno filtro 1 · Capa 3 · 0+500 – 0+520'), 'al abrir se suma lo entregado desde otro equipo (7)');
  const lect = await p.evaluate(() => (window.__fakeLecturas || []).filter(l => l.col === 'liberaciones'));
  ok(lect.length === 1 && lect[0].w.join() === 'entregadoEn,entregadoEn', `una lectura de liberaciones con rango solo sobre entregadoEn (${JSON.stringify(lect.map(l => l.w))})`);
  const esc = await p.evaluate(() => window.__fakeEscuchas().filter(e => /entregad/.test(JSON.stringify(e))));
  ok(!esc.length, 'sin escucha permanente de lo entregado');
  // Si lo corrigieron a mano, la lectura no lo pisa
  await cerrar(p);
  await p.click('#bEnt'); await p.waitForSelector('#dEnt'); await p.fill('#dEnt', 'Mi texto'); await p.waitForTimeout(500);
  ok(await cuadro(p) === 'Mi texto', 'un texto corregido a mano no se pisa al llegar la lectura');
  await cerrar(p);
  await ctx.close();

  // ===== Computadora: sin entregas hoy el botón no se ve; el jefe no lo ve =====
  {
    const db = DB(); delete db['liberaciones/dr1'];
    const { ctx: c2, p: q } = await abrir(b, GAB, { db });
    await verBandeja(q, 'EP'); await q.waitForTimeout(600);
    // Sin entregas propias: el botón está igual (cuenta la de la otra persona) y el resumen abre con lo de todos
    ok(await q.evaluate(() => document.getElementById('bEnt')?.textContent.trim()) === 'Entregado hoy (1)', 'sin entregas propias el botón sigue a la vista (1: la de otra persona)');
    await q.click('#bEnt'); await q.waitForSelector('#dEnt'); await q.waitForTimeout(400);
    ok(await q.$$eval('.dlg.on [data-ent]', bs => bs.map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')).join(' | ')) === 'Mis entregas (0) | De todos (1) *' && (await q.inputValue('#dEnt')).includes('SKT-TOP-02600'), 'quien no entregó nada hoy lo abre directamente con lo de todos');
    await q.click('.dlg.on [data-x]:not(.dlg-x)'); await q.waitForTimeout(300);
    const db0 = DB(); delete db0['liberaciones/dr1']; delete db0['liberaciones/otra1'];
    const { ctx: c4, p: z } = await abrir(b, GAB, { db: db0 }); await verBandeja(z, 'EP'); await z.waitForTimeout(600);
    ok(await z.evaluate(() => document.getElementById('bEnt')?.textContent.trim()) === 'Entregado hoy (0)', 'con 0 entregas de nadie el botón se ve igual, con (0)');
    await z.click('#bEnt'); await z.waitForSelector('#dEnt'); await z.waitForTimeout(300);
    ok((await z.inputValue('#dEnt')).includes('Nadie ha entregado hoy.'), 'y el resumen dice que nadie ha entregado hoy');
    await c4.close();
    await c2.close();
    const { ctx: c3, p: j } = await abrir(b, JEFE);
    await j.evaluate(() => document.querySelector('#nav [data-v="bandeja"]').click()); await j.waitForTimeout(700);
    ok(await j.locator('#bEnt').count() === 0, 'el jefe de área no ve el botón (no entrega; su Bandeja es de Aspas y Levantamientos)');
    await c3.close();
  }

  // ===== Celular (375×812) =====
  {
    const { ctx: c4, p: m } = await abrir(b, GAB, { vp: { width: 375, height: 812 }, touch: true });
    await verBandeja(m, 'EP'); await esperar(m, () => !!document.getElementById('bEnt'));
    const bb = await m.locator('#bEnt').boundingBox();
    ok(bb && bb.x >= 0 && bb.x + bb.width <= 375 && bb.height >= 40, `celular: el botón «${await textoBoton(m)}» cabe (${Math.round(bb.x)},${Math.round(bb.y)} ${Math.round(bb.width)}×${Math.round(bb.height)})`);
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'celular: la Bandeja sin desplazamiento lateral');
    await m.screenshot({ path: path.join(OUT, 'celular-bandeja.png') });
    await m.click('#bEnt'); await m.waitForSelector('#dEnt'); await m.waitForTimeout(500);
    const cab = await m.locator('.dlg.on .dlg-box').boundingBox();
    ok(cab && cab.x >= 0 && cab.x + cab.width <= 375 && cab.y >= 0 && cab.y + cab.height <= 812, `celular: el diálogo cabe en la pantalla (${Math.round(cab.width)}×${Math.round(cab.height)})`);
    for (const [sel, nombre] of [['#dEntCopiar', 'Copiar'], ['#dEntWsp', 'WhatsApp'], ['.dlg.on [type=submit]', 'Enviar por correo'], ['.dlg.on .dlg-a [data-x]', 'Cerrar']]) {
      await m.locator(sel).scrollIntoViewIfNeeded();
      const r = await m.locator(sel).boundingBox(), arriba = await m.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!(e && (e.closest('#dEntCopiar,#dEntWsp,.dlg.on [type=submit],.dlg.on .dlg-a [data-x]'))); }, [r.x + r.width / 2, r.y + r.height / 2]);
      ok(r.x >= 0 && r.x + r.width <= 375 && r.y >= 0 && r.y + r.height <= 812 && arriba && r.height >= 40, `celular: «${nombre}» se alcanza y se puede tocar (${Math.round(r.width)}×${Math.round(r.height)})`);
    }
    await m.screenshot({ path: path.join(OUT, 'celular-dialogo.png') });
    await m.click('#dEntCopiar'); await m.waitForTimeout(300);
    ok(await m.evaluate(() => navigator.clipboard.readText()).then(t => t.startsWith(`Entregado a Calidad — ${FECHA}`)), 'celular: Copiar funciona');
    await c4.close();
  }
  await b.close();
  ok(errores.length === 0, 'sin errores en la consola');
})();
