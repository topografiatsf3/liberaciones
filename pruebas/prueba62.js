// «Validado por CQA» (estado VC, después de «Entregado a Calidad»): gabinete y el administrador lo marcan con el enlace al
// documento validado, uno o en grupo; se corrige sin cambiar de estado y «Quitar validación» lo devuelve a «Entregado a Calidad».
// (1) Ficha: enlace obligatorio y bien escrito (igual que las reglas), fecha no futura, nota opcional; lo que se escribe
//     (los seis campos, la fila del resumen con VC y el historial, en un solo envío)
// (2) Ficha de un validado: enlace seguro (solo http/https, pestaña nueva, noopener), fecha, quién, nota; sin acciones prohibidas
// (3) Corregir (sigue VC) y quitar la validación (vuelve a EC y se borran los seis campos), con historial
// (4) En grupo desde Registros (también filas resumidas del historial, por el acceso «Por validar CQA» de la Bandeja)
// (5) Filtro «Validado por CQA» en Registros, menú «⋯», barra de selección sin papelera
// (6) Panel: cuenta como entregado, tiene su color y su fila de leyenda · Excel con el estado y su hoja Resumen
// (7) Administrador sin «Editar» ni papelera en un validado · topógrafo sin acciones · celular (375×812)
// Uso: PUERTO=8790 node pruebas/prueba62.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const filasXlsx = require('./xlsx');
const OUT = path.join(__dirname, 'capturas', 'prueba62'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:' + (process.env.PUERTO || 8765) + '/';
const GAB = { uid: 'g1', email: 'gabinete@gmail.com', displayName: 'Gabinete Prueba' };
const OPE = { uid: 'o1', email: 'operario@gmail.com', displayName: 'Pedro Operario' };
const ADM = { uid: 'a1', email: 'admin2@gmail.com', displayName: 'Admin Prueba' };
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const ahora = Date.now(), dia = 864e5;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HOY = iso(new Date()), AYER = iso(new Date(ahora - dia)), MANANA = iso(new Date(ahora + dia));
const LINK = 'https://cqa.example.com/acta/12.pdf', LINK2 = 'https://cqa.example.com/acta/13.pdf', LINK3 = 'https://cqa.example.com/acta/20.pdf';
const CQA = ['cqaLink', 'cqaFecha', 'cqaNota', 'cqaPor', 'cqaNombre', 'cqaEn'];
function parteRes(id) { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return Math.abs(h) % 4; }
const docRes = (sid, id) => 'resumen/' + (parteRes(id) ? sid + '~' + parteRes(id) : sid);
const reg = extra => ({ actividad: 'LIB', creadoPor: 'operario@gmail.com', creadoNombre: 'Pedro Operario', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 12', topografoId: 'GN', equipo: 'GNSS', estado: 'EC', descripcion: 'Registro', observaciones: '', fechaCampo: { __ts: ahora - 3 * dia }, creadoEn: { __ts: ahora - 3 * dia }, fechaLiberacion: { __ts: ahora - 2 * dia }, fechaEntrega: { __ts: ahora - dia }, xmlEntrega: [{ archivo: 'x.xml', codigo: 'x', supId: 's' }], archivos: [], ...extra });
const validado = (link, extra) => ({ estado: 'VC', cqaLink: link, cqaFecha: { __ts: ahora - dia }, cqaNota: 'Acta 7', cqaPor: 'gab2@gmail.com', cqaNombre: 'Otra Gabinete', cqaEn: { __ts: ahora - dia }, ...extra });
function DB() {
  const d = {
    'usuarios/operario@gmail.com': { nombre: 'Pedro Operario', rol: 'operario', topografoId: 'GN', activo: true },
    'usuarios/gabinete@gmail.com': { nombre: 'Gabinete Prueba', rol: 'gabinete', topografoId: '', activo: true },
    'usuarios/admin2@gmail.com': { nombre: 'Admin Prueba', rol: 'admin', topografoId: '', activo: true },
    'config/general': { obra: 'Prueba', prefijo: 'SKT-TOP-', digitos: 5, zona: 'America/Lima', resumenV: 2 },
    'contadores/skt': { ultimo: 3000 },
    'listas/tipos': { items: [{ id: 'filtro1', nombre: 'Relleno filtro 1', elementoId: 'mt', orden: 1, enGrafico: true }] },
    'listas/elementos': { items: [{ id: 'mt', nombre: 'Movimiento de tierras' }] },
    'listas/topografos': { items: [{ id: 'GN', nombre: 'Gabriel Nuñez' }] },
    'listas/estructuras': { items: [{ id: 'pp', nombre: 'Presa Principal', subs: [{ id: 'pp-oeste', nombre: 'Presa Principal Oeste', pkMin: 0, pkMax: 2700 }] }] },
    'capas/pp-oeste': { tipos: { filtro1: { capas: [{ nombre: 'Capa 12', cota: '' }], noAplica: [] } } },
    // Entregados (de la app): uno para la ficha y tres para el grupo
    'liberaciones/c1': reg({ numero: 'SKT-TOP-02801', pkInicio: 100, pkFin: 140, descripcion: 'Uno' }),
    'liberaciones/c2': reg({ numero: 'SKT-TOP-02802', pkInicio: 200, pkFin: 240, descripcion: 'Dos' }),
    'liberaciones/c3': reg({ numero: 'SKT-TOP-02803', pkInicio: 300, pkFin: 340, descripcion: 'Tres' }),
    'liberaciones/c4': reg({ numero: 'SKT-TOP-02804', pkInicio: 400, pkFin: 440, descripcion: 'Cuatro' }),
    // Ya validado por otra persona, y uno con un enlace raro guardado (no debe ir a un href)
    'liberaciones/v1': reg({ ...validado(LINK), numero: 'SKT-TOP-02810', pkInicio: 600, pkFin: 640, descripcion: 'Validado' }),
    'liberaciones/v2': reg({ ...validado('javascript:alert(1)'), numero: 'SKT-TOP-02811', pkInicio: 700, pkFin: 740, descripcion: 'Enlace raro' }),
    // En proceso: no se valida
    'liberaciones/p1': reg({ estado: 'EP', numero: 'SKT-TOP-02820', pkInicio: 800, pkFin: 840, fechaEntrega: null, xmlEntrega: [], descripcion: 'En proceso' }),
    // Del histórico (Excel, sin creadoEn): en Registros solo salen como filas resumidas del historial
    'liberaciones/h1': reg({ origen: 'excel', creadoEn: null, numero: 'SKT-TOP-00031', pkInicio: 1000, pkFin: 1040, xmlEntrega: [], descripcion: 'Histórico 1' }),
    'liberaciones/h2': reg({ origen: 'excel', creadoEn: null, numero: 'SKT-TOP-00032', pkInicio: 1100, pkFin: 1140, xmlEntrega: [], descripcion: 'Histórico 2' })
  };
  for (const [k, r] of Object.entries(d)) if (k.startsWith('liberaciones/')) { const id = k.split('/')[1], dr = docRes('pp-oeste', id); (d[dr] ||= { r: {} }).r[id] = [r.tipoId, r.capa, r.pkInicio, r.pkFin, r.estado, r.fechaCampo.__ts, r.numero, r.actividad, r.topografoId, 0]; }
  return d;
}
async function abrir(b, u, o = {}) {
  const ctx = await b.newContext({ viewport: o.vp || { width: 1366, height: 860 }, serviceWorkers: 'block', acceptDownloads: true, hasTouch: !!o.touch });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|fonts|net::|Failed to load resource|Fallo simulado/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.addInitScript(() => { window.__avisos = []; const ver = () => { const t = document.getElementById('toast'); if (t && t.textContent && window.__avisos[window.__avisos.length - 1] !== t.textContent) window.__avisos.push(t.textContent); }; new MutationObserver(ver).observe(document, { subtree: true, childList: true, characterData: true }); });
  await p.goto(URL);
  await p.evaluate(([d, u]) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('__fakeDB', JSON.stringify(d)); localStorage.setItem('__fakeUser', JSON.stringify(u)); localStorage.setItem('lib.panelSub', JSON.stringify('pp-oeste')); localStorage.setItem('lib.panelVista', JSON.stringify('perfil')); }, [o.db || DB(), u]);
  await p.reload(); await p.waitForSelector('#nav button'); await p.waitForTimeout(700);
  return { ctx, p };
}
const esperar = (p, fn, arg, ms = 15000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true).catch(() => false);
const store = p => p.evaluate(() => window.__fakeStore());
const estado = (p, id) => p.evaluate(id => window.__fakeStore()['liberaciones/' + id]?.estado, id);
const filaRes = (st, id) => (st[docRes('pp-oeste', id)]?.r || {})[id];
const histDe = (st, id) => Object.entries(st).filter(([k, v]) => k.startsWith('historial/') && v.liberacionId === id).map(([, v]) => v);
const vista = async (p, v) => { await p.evaluate(v => document.querySelector(`#nav [data-v="${v}"]`).click(), v); await p.waitForTimeout(500); };
const fila = (p, id) => `#lista tr[data-id="${id}"]`;
async function ficha(p, id) { await p.click(`${fila(p, id)} td:nth-child(4)`); await p.waitForSelector('#sheet.on'); await esperar(p, id => window.__fichaId === id || document.querySelector('#sheet .fnum'), id); await p.waitForTimeout(350); }
const hay = (p, sel) => p.$(sel).then(x => !!x);
const err = p => p.textContent('.dlg.on #dCqaErr').then(t => t.trim());
const errFe = p => p.textContent('.dlg.on #dCqaFeErr').then(t => t.trim());
async function menu(p, id) { await p.click(`${fila(p, id)} [data-mas]`); await p.waitForSelector('#ctx .ctx-i'); const t = await p.$$eval('#ctx .ctx-i', l => l.map(x => x.textContent.trim())); await p.keyboard.press('Escape'); await p.waitForTimeout(200); return t; }
const caja = async (p, sel) => { await p.locator(sel).scrollIntoViewIfNeeded(); return p.locator(sel).boundingBox(); };

(async () => {
  const b = await chromium.launch();
  // ===== Computadora: gabinete =====
  const { ctx, p } = await abrir(b, GAB);
  await vista(p, 'todos'); await p.waitForSelector(fila(p, 'c1'));
  ok(/Validado por CQA/.test(await p.textContent(`${fila(p, 'v1')} .tcod`)) && await hay(p, `${fila(p, 'v1')} .st.VC`), 'Registros: el validado lleva su chip «Validado por CQA» (clase VC)');
  const colChip = await p.$eval(`${fila(p, 'v1')} .st.VC`, e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
  const colEC = await p.$eval(`${fila(p, 'c1')} .st.EC`, e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
  ok(colChip[0] === 'rgb(44, 62, 158)' && colChip[1] === 'rgb(228, 232, 247)' && colChip.join() !== colEC.join(), `color propio del chip (${colChip.join(' sobre ')}), distinto del de «Entregado a Calidad» (${colEC.join(' sobre ')})`);

  // (1) Validar uno desde la ficha
  await ficha(p, 'c1');
  ok(await hay(p, '#fValidar') && !await hay(p, '#fCorregirCqa') && !await hay(p, '#fQuitarCqa'), 'ficha de un entregado: «Validar por CQA» (sin corregir ni quitar)');
  await p.click('#fValidar'); await p.waitForSelector('.dlg.on #dCqaLink');
  ok(await p.textContent('.dlg.on .dlg-h h3') === 'Validar por CQA', 'diálogo «Validar por CQA»');
  ok((await p.$$eval('.dlg.on .cqa-l li', l => l.map(x => x.textContent))).join() === 'SKT-TOP-02801', 'la lista corta trae el código que se valida');
  ok(await p.inputValue('.dlg.on #dCqaFe') === HOY, 'la fecha viene con hoy');
  await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(300);
  ok(await err(p) === 'Falta el enlace al documento validado.' && await estado(p, 'c1') === 'EC', `sin enlace no se guarda: «${await err(p)}»`);
  ok(await p.$eval('.dlg.on #dCqaLink', e => e.getAttribute('aria-invalid') === 'true' && document.activeElement === e), 'el campo queda marcado y con el foco');
  for (const [v, re, que] of [['javascript:alert(1)', /no es un enlace/, 'javascript:'], ['cqa.example.com/acta.pdf', /no es un enlace/, 'sin https://'], ['https://x y', /espacios/, 'con espacios en medio'], ['https://x/' + 'a'.repeat(1000), /demasiado largo/, 'de más de 1.000 caracteres'], ['https://', /falta la dirección/, 'solo «https://»']]) {
    await p.fill('.dlg.on #dCqaLink', v); await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(250);
    ok(re.test(await err(p)) && await estado(p, 'c1') === 'EC', `enlace ${que}: «${await err(p)}» y no se guarda`);
  }
  await p.fill('.dlg.on #dCqaLink', 'x'); ok(await err(p) === '', 'al escribir se borra el aviso');
  await p.fill('.dlg.on #dCqaLink', '   ' + LINK + '  '); await p.fill('.dlg.on #dCqaFe', MANANA); await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(250);
  ok(await errFe(p) === 'La fecha de validación no puede ser futura.' && await estado(p, 'c1') === 'EC', `fecha futura: «${await errFe(p)}»`);
  ok(await p.$eval('.dlg.on #dCqaFe', e => e.max) === HOY, 'el campo de fecha no deja pasar de hoy (max)');
  await p.fill('.dlg.on #dCqaFe', AYER); await p.fill('.dlg.on #dCqaNota', 'Acta 12');
  await p.evaluate(() => { window.__fakeEnvios = []; });
  await p.screenshot({ path: path.join(OUT, 'escritorio-dialogo.png') });
  await p.click('.dlg.on [type=submit]');
  ok(await esperar(p, () => window.__fakeStore()['liberaciones/c1']?.estado === 'VC'), 'se guarda «Validado por CQA»');
  let st = await store(p), c1 = st['liberaciones/c1'];
  ok(c1.cqaLink === LINK, `el enlace pegado con espacios alrededor se guarda recortado: «${c1.cqaLink}»`);
  ok(c1.cqaFecha && c1.cqaFecha.__ts === new Date(AYER + 'T12:00:00').getTime(), 'cqaFecha = el día elegido (ayer, a mediodía)');
  ok(c1.cqaNota === 'Acta 12' && c1.cqaPor === 'gabinete@gmail.com' && c1.cqaNombre === 'Gabinete Prueba' && c1.cqaEn && Math.abs(c1.cqaEn.__ts - Date.now()) < 60000, 'cqaNota, cqaPor, cqaNombre y cqaEn (hora del servidor)');
  ok(c1.editadoPor === 'gabinete@gmail.com' && c1.fechaEntrega && c1.xmlEntrega.length === 1, 'sello de edición y lo de la entrega se conserva');
  ok(filaRes(st, 'c1')?.[4] === 'VC', 'la fila del resumen queda con VC');
  let h = histDe(st, 'c1').filter(x => x.a === 'VC');
  ok(h.length === 1 && h[0].de === 'EC' && h[0].accion === 'estado' && h[0].usuario === 'gabinete@gmail.com' && h[0].nota.includes('Enlace: ' + LINK) && h[0].nota.includes('Nota: Acta 12') && h[0].nota.includes('Fecha: '), `historial: «${h[0]?.nota}»`);
  const env = (await p.evaluate(() => window.__fakeEnvios)).filter(e => e.some(x => x.includes('liberaciones/c1')));
  ok(env.length === 1 && env[0].some(x => x.startsWith('update:liberaciones/c1')) && env[0].some(x => x.includes('resumen/')) && env[0].some(x => x.includes('historial/')), 'un solo envío: registro + fila del resumen + historial');
  ok((await p.evaluate(() => window.__avisos)).some(a => /^Validada por CQA/.test(a)), 'aviso «Validada por CQA»');
  await p.waitForTimeout(800);
  if (!await p.$eval('#sheet', e => e.hidden)) await p.click('#fX'); await p.waitForTimeout(400);

  // (2) Ficha de un validado: el enlace, la fecha, quién y la nota; sin acciones prohibidas
  await ficha(p, 'v1');
  ok(/Validado por CQA/.test(await p.textContent('#sheet .fhead')), 'la cabecera de la ficha dice «Validado por CQA»');
  const a = await p.$eval('#fCqaLink', e => ({ href: e.getAttribute('href'), t: e.target, rel: e.rel }));
  ok(a.href === LINK && a.t === '_blank' && a.rel === 'noopener noreferrer', `enlace al documento: ${a.href} · ${a.t} · ${a.rel}`);
  const kv = await p.textContent('#sheet .kv');
  ok(kv.includes('Validado por CQA') && kv.includes('Otra Gabinete') && kv.includes('Acta 7') && kv.includes('cqa.example.com/acta/12.pdf'), 'muestra la fecha, quién validó, la nota y el enlace');
  ok(await hay(p, '#fCorregirCqa') && await hay(p, '#fQuitarCqa') && await hay(p, '#fCarpeta'), 'acciones: «Corregir validación», «Quitar validación» (y la carpeta)');
  const prohib = ['#fValidar', '#fEditar', '#fObservar', '#fReabrir', '#fBorrar', '#fCapa', '#fRechazar', '#fEntregar', '#fAceptar'];
  ok(!(await Promise.all(prohib.map(s => hay(p, s)))).some(Boolean), 'sin Validar, Editar, Observar, Devolver, Papelera, Capa, Rechazar ni Entregar');
  await p.screenshot({ path: path.join(OUT, 'escritorio-ficha-validado.png') });
  await p.click('#fX'); await p.waitForTimeout(400);
  await ficha(p, 'v2');
  ok(!await hay(p, '#fCqaLink') && !await hay(p, '#sheet a[href^="javascript"]') && (await p.textContent('#sheet .kv')).includes('javascript:alert(1)'), 'un enlace que no es http(s) se muestra como texto, nunca en un href');
  await p.click('#fX'); await p.waitForTimeout(400);

  // (3) Corregir: sigue validado
  await ficha(p, 'v1');
  await p.click('#fCorregirCqa'); await p.waitForSelector('.dlg.on #dCqaLink');
  ok(await p.textContent('.dlg.on .dlg-h h3') === 'Corregir validación CQA' && await p.inputValue('.dlg.on #dCqaLink') === LINK && await p.inputValue('.dlg.on #dCqaNota') === 'Acta 7' && await p.inputValue('.dlg.on #dCqaFe') === AYER, 'corregir: viene con el enlace, la nota y la fecha que tenía');
  await p.fill('.dlg.on #dCqaLink', ''); await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(250);
  ok(await err(p) === 'Falta el enlace al documento validado.', 'al corregir el enlace tampoco puede quedar vacío');
  await p.fill('.dlg.on #dCqaLink', 'HTTPS://cqa.example.com/acta/13.pdf'); await p.fill('.dlg.on #dCqaNota', '');
  await p.click('.dlg.on [type=submit]');
  ok(await esperar(p, l => window.__fakeStore()['liberaciones/v1']?.cqaLink === l, LINK2), '«HTTPS://» pasa a minúsculas y se guarda el enlace nuevo');
  st = await store(p);
  ok(st['liberaciones/v1'].estado === 'VC' && st['liberaciones/v1'].cqaNota === '' && st['liberaciones/v1'].cqaPor === 'gabinete@gmail.com' && filaRes(st, 'v1')[4] === 'VC', 'sigue VC, la nota quedó vacía y quién la corrigió');
  h = histDe(st, 'v1');
  ok(h.length === 1 && h[0].accion === 'editado' && h[0].nota.startsWith('Validación CQA corregida') && h[0].nota.includes(LINK2), `historial de la corrección: «${h[0]?.nota}»`);
  await esperar(p, l => document.querySelector('#fCqaLink')?.getAttribute('href') === l, LINK2, 4000);
  ok(await p.$eval('#fCqaLink', e => e.getAttribute('href')) === LINK2, 'la ficha muestra ya el enlace nuevo');

  // (3) Quitar validación
  await p.click('#fQuitarCqa'); await p.waitForSelector('.dlg.on [type=submit]');
  ok(/vuelve a «Entregado a Calidad»/.test(await p.textContent('.dlg.on .dlg-c')) && await p.textContent('.dlg.on [type=submit]') === 'Quitar validación', 'pide confirmación: «Quitar validación»');
  await p.click('.dlg.on [type=submit]');
  ok(await esperar(p, () => window.__fakeStore()['liberaciones/v1']?.estado === 'EC'), 'vuelve a «Entregado a Calidad»');
  st = await store(p);
  ok(CQA.every(k => !(k in st['liberaciones/v1'])), 'se borran los seis campos de la validación');
  ok(filaRes(st, 'v1')[4] === 'EC', 'la fila del resumen vuelve a EC');
  h = histDe(st, 'v1').filter(x => x.a === 'EC');
  ok(h.length === 1 && h[0].de === 'VC' && h[0].nota === 'Validación CQA quitada · tenía el enlace ' + LINK2, `historial: «${h[0]?.nota}»`);
  await esperar(p, () => !!document.getElementById('fValidar'), null, 4000);
  ok(await hay(p, '#fValidar') && !await hay(p, '#fCqaLink'), 'la ficha vuelve a ofrecer «Validar por CQA» y ya no muestra el enlace');
  await p.click('#fX'); await p.waitForTimeout(400);

  // (4) En grupo desde Registros
  for (const id of ['c2', 'c3', 'c4']) await p.click(`${fila(p, id)} td.ck`);
  ok(await hay(p, '#rBulk [data-rk="validar"]') && !await hay(p, '#rBulk [data-rk="entregar"]'), 'tres entregados marcados: la barra ofrece «Validar por CQA»');
  await p.click(`${fila(p, 'p1')} td.ck`);
  ok(!await hay(p, '#rBulk [data-rk="validar"]'), 'con uno en proceso en la selección no se ofrece validar');
  await p.click(`${fila(p, 'p1')} td.ck`);
  await p.click('#rBulk [data-rk="validar"]'); await p.waitForSelector('.dlg.on #dCqaLink');
  ok(await p.textContent('.dlg.on .dlg-h h3') === 'Validar 3 por CQA' && (await p.$$eval('.dlg.on .cqa-l li', l => l.map(x => x.textContent))).join() === 'SKT-TOP-02802,SKT-TOP-02803,SKT-TOP-02804', 'en grupo: «Validar 3 por CQA» con sus tres códigos');
  ok(/mismo enlace vale para las 3/.test(await p.textContent('.dlg.on .hint')), 'dice que el mismo enlace vale para las 3');
  await p.fill('.dlg.on #dCqaLink', LINK3); await p.evaluate(() => { window.__fakeEnvios = []; });
  await p.click('.dlg.on [type=submit]');
  ok(await esperar(p, () => ['c2', 'c3', 'c4'].every(id => window.__fakeStore()['liberaciones/' + id]?.estado === 'VC')), 'las tres quedan validadas');
  st = await store(p);
  ok(['c2', 'c3', 'c4'].every(id => st['liberaciones/' + id].cqaLink === LINK3 && st['liberaciones/' + id].cqaFecha.__ts === new Date(HOY + 'T12:00:00').getTime() && filaRes(st, id)[4] === 'VC' && histDe(st, id).some(x => x.a === 'VC')), 'con el mismo enlace, la fecha de hoy, su fila del resumen y su historial');
  ok((await p.evaluate(() => window.__fakeEnvios)).filter(e => e.some(x => x.startsWith('update:liberaciones/'))).length === 1, 'en un solo envío');
  await p.waitForTimeout(700);

  // (5) Filtro en Registros
  await p.click('#rSt [data-st="VC"]'); await p.waitForTimeout(400);
  let ids = await p.$$eval('#lista tr[data-id]', l => l.map(x => x.dataset.id));
  ok(ids.sort().join() === 'c1,c2,c3,c4,v2' && (await p.$$eval('#lista tr[data-id] .tcod', l => l.every(x => /Validado por CQA/.test(x.textContent)))), `filtro «Validado por CQA»: ${ids.join(',')}`);
  ok(/Validado por CQA\s*5/.test(await p.textContent('#rSt [data-st="VC"]')), 'el chip cuenta 5');
  // Barra con validados: corregir y quitar, sin papelera (ni validar ni entregar)
  for (const id of ['c3', 'c4']) await p.click(`${fila(p, id)} td.ck`);
  ok(await hay(p, '#rBulk [data-rk="corregirCqa"]') && await hay(p, '#rBulk [data-rk="quitarCqa"]') && !await hay(p, '#rBulk [data-rk="papelera"]') && !await hay(p, '#rBulk [data-rk="validar"]'), 'validados marcados: «Corregir validación» y «Quitar validación», sin papelera');
  // Menú «⋯»
  const mV = await menu(p, 'c2');
  ok(mV.includes('Corregir validación CQA') && mV.includes('Quitar validación') && !mV.some(t => /Editar|papelera|Observar|Devolver|Entregar|Rechazar|Capa/.test(t)), '«⋯» de un validado: ' + mV.join(' | '));
  // Quitar en grupo
  await p.click('#rBulk [data-rk="quitarCqa"]'); await p.waitForSelector('.dlg.on [type=submit]');
  ok(await p.textContent('.dlg.on .dlg-h h3') === 'Quitar validación a 2', 'en grupo: «Quitar validación a 2»');
  await p.click('.dlg.on [type=submit]');
  ok(await esperar(p, () => ['c3', 'c4'].every(id => window.__fakeStore()['liberaciones/' + id]?.estado === 'EC')), 'las dos vuelven a «Entregado a Calidad»');
  st = await store(p);
  ok(['c3', 'c4'].every(id => CQA.every(k => !(k in st['liberaciones/' + id])) && filaRes(st, id)[4] === 'EC'), 'sin los seis campos y con su fila del resumen en EC');
  await p.click('#rSt [data-st=""]'); await p.waitForTimeout(400);
  const mE = await menu(p, 'c3');
  ok(mE.includes('Validar por CQA') && !mE.includes('Quitar validación'), '«⋯» de un entregado: «Validar por CQA»');

  // (4) Filas resumidas del historial, por el acceso de la Bandeja
  await vista(p, 'bandeja'); await p.click('[data-bt="EP"]'); await p.waitForSelector('#bPorValidar');
  await p.click('#bPorValidar'); await p.waitForSelector(fila(p, 'h1'));
  ok(await p.evaluate(() => location.hash) === '#todos' && await p.$eval('#rSt [data-st="EC"]', e => e.getAttribute('aria-pressed')) === 'true' && /todo el historial/.test(await p.textContent('#view .lead')), '«Por validar CQA» abre Registros con «Entregado a Calidad» de todo el historial');
  ids = await p.$$eval('#lista tr[data-id]', l => l.map(x => x.dataset.id));
  ok(ids.includes('h1') && ids.includes('h2') && ids.includes('c3') && !ids.includes('c1'), 'salen también los del histórico (filas resumidas): ' + ids.join(','));
  await p.evaluate(() => { window.__fakeLecturas = []; });
  for (const id of ['h1', 'h2']) await p.click(`${fila(p, id)} td.ck`);
  await p.click('#rBulk [data-rk="validar"]'); await p.waitForSelector('.dlg.on #dCqaLink');
  ok((await p.$$eval('.dlg.on .cqa-l li', l => l.map(x => x.textContent))).join() === 'SKT-TOP-00031,SKT-TOP-00032', 'el diálogo trae los dos del histórico');
  ok((await p.evaluate(() => window.__fakeLecturas)).some(l => l.col === 'liberaciones' && l.w.includes('__name__')), 'las filas resumidas se leyeron completas antes de actuar (por id)');
  await p.fill('.dlg.on #dCqaLink', LINK3); await p.click('.dlg.on [type=submit]');
  ok(await esperar(p, () => ['h1', 'h2'].every(id => window.__fakeStore()['liberaciones/' + id]?.estado === 'VC')), 'los del histórico quedan validados');
  st = await store(p);
  ok(['h1', 'h2'].every(id => filaRes(st, id)[4] === 'VC' && st['liberaciones/' + id].descripcion.startsWith('Histórico') && st['liberaciones/' + id].origen === 'excel'), 'su fila del resumen queda en VC y no se tocó lo demás');
  ok(await esperar(p, () => !document.querySelector('#lista tr[data-id="h1"]'), null, 5000), 'con el filtro «Entregado a Calidad» salen de la lista al validarlos');

  // (6) Excel con el estado y su hoja Resumen
  await p.click('#rSt [data-st=""]'); await p.waitForTimeout(400);
  for (const id of ['c1', 'c3']) await p.click(`${fila(p, id)} td.ck`);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#rBulk [data-rk="exportar"]')]);
  const fx = path.join(OUT, 'seleccion.xlsx'); await dl.saveAs(fx);
  const filas = filasXlsx(fx).filter(Boolean), cab = filas.find(f => f.includes('Estado')) || [], datos = filas.slice(filas.indexOf(cab) + 1).filter(f => f && f[1]);
  const col = t => cab.indexOf(t), fC1 = datos.find(f => f[col('Código')] === 'SKT-TOP-02801') || [], fC3 = datos.find(f => f[col('Código')] === 'SKT-TOP-02803') || [];
  ok(fC1[col('Estado')] === 'Validado por CQA' && fC3[col('Estado')] === 'Entregado a Calidad', 'Excel: el estado «Validado por CQA» (y el entregado como tal)');
  ok(col('Documento CQA') >= 0 && fC1[col('Documento CQA')] === LINK && !fC3[col('Documento CQA')] && col('Validación CQA') >= 0 && fC1[col('Validación CQA')], 'Excel: columnas «Validación CQA» y «Documento CQA» (solo en el validado)');
  ok(/Validado por CQA: 1/.test(filas.slice(0, 5).map(f => (f || []).join(' ')).join(' ')), 'Excel: el resumen de arriba cuenta «Validado por CQA: 1»');
  // Hoja Resumen (el ayudante xlsx.js lee la primera): la fila «Por estado» del validado, con 1
  const hojaXml = (ruta, n) => { const t = fs.readFileSync(ruta).toString('utf8'), nom = `xl/worksheets/sheet${n}.xml`; let i = -1; while ((i = t.indexOf(nom, i + 1)) >= 0) { if (!t.startsWith('<?xml', i + nom.length)) continue; const j = t.indexOf('<sheetData>', i); return t.slice(j, t.indexOf('</sheetData>', j)); } return ''; };
  const filaEst = (x, e) => ([...x.matchAll(/<row[^>/]*>([\s\S]*?)<\/row>/g)].find(m => m[1].includes('>' + e + '<')) || [])[1] || '';
  const h2 = hojaXml(fx, 2);
  ok(/<v>1<\/v>/.test(filaEst(h2, 'Validado por CQA')) && /<v>1<\/v>/.test(filaEst(h2, 'Entregado a Calidad')), 'Excel, hoja Resumen: «Validado por CQA» tiene su fila por estado (1) aparte de «Entregado a Calidad» (1)');
  // Estilo de la celda del estado: el color del validado
  const sheet = fs.readFileSync(fx).toString('utf8');
  ok(/E4E8F7/i.test(sheet) && /2C3E9E/i.test(sheet), 'Excel: el estado lleva su color (fondo E4E8F7, letra 2C3E9E)');
  await p.click('#rBulk [data-rk="limpiar"]'); await p.waitForTimeout(300);

  // (6) Panel: cuenta como entregado, con su color y su fila de leyenda
  await vista(p, 'panel'); await p.waitForSelector('#pStats .stat'); await esperar(p, () => document.querySelectorAll('#chart rect.seg').length >= 9);
  const stats = await p.textContent('#pStats');
  // En el frente: c1, c2, v2, h1, h2 validados; c3, c4, v1 entregados → 8 entregadas, 5 de ellas validadas
  ok(/8\s*Entregadas a Calidad \(5 validadas por CQA\)/.test(stats.replace(/\s+/g, ' ')), `Panel: «${stats.trim().replace(/\s+/g, ' ')}»`);
  const ley = await p.$$eval('.legend span', l => l.map(s => [s.textContent.trim(), s.querySelector('i')?.style.background || '']));
  const lvc = ley.find(x => x[0] === 'Validado por CQA');
  ok(lvc && /rgb\(64, 82, 181\)|#4052b5/i.test(lvc[1]) && ley.findIndex(x => x[0] === 'Validado por CQA') === ley.findIndex(x => x[0] === 'Entregado a Calidad') + 1, 'leyenda: «Validado por CQA» con su color, después de «Entregado a Calidad»');
  const fills = await p.$$eval('#chart rect.seg', l => Object.fromEntries(l.map(r => [r.dataset.id, r.getAttribute('fill')])));
  ok(fills.c1 === '#4052b5' && fills.c3 === '#2e9a5c' && fills.c1 !== fills.c3, `perfil: el validado se dibuja con su color (${fills.c1}) y el entregado en verde (${fills.c3})`);
  ok(Object.keys(fills).length === 9, 'los 9 tramos (validados incluidos) se dibujan como liberados');
  // «Qué falta»: los tramos validados no figuran como faltantes
  const falta = (await p.textContent('#pFalta').catch(() => '')) || '';
  ok(!/0\+100 – 0\+140|0\+200 – 0\+240/.test(falta), 'los tramos validados no salen en «Qué falta»');
  await p.click('.acc-h[data-acc="fil"]').catch(() => {}); await p.waitForTimeout(300);
  ok(await hay(p, '.fchips-st [data-st="VC"]'), 'el filtro de estado del Panel tiene «Validado por CQA»');
  await p.click('.fchips-st [data-st="VC"]'); await p.waitForTimeout(500);
  ok(/5 liberaciones con estos filtros/.test(await p.textContent('#pListaT')), `filtro VC en el Panel: «${await p.textContent('#pListaT')}»`);
  await p.screenshot({ path: path.join(OUT, 'escritorio-panel.png') });
  await ctx.close();

  // ===== Administrador: un validado tampoco se edita ni va a la papelera =====
  {
    const { ctx: c2, p: q } = await abrir(b, ADM);
    await vista(q, 'todos'); await q.waitForSelector(fila(q, 'v1'));
    await ficha(q, 'v1');
    ok(await hay(q, '#fCorregirCqa') && await hay(q, '#fQuitarCqa') && !await hay(q, '#fEditar') && !await hay(q, '#fBorrar'), 'administrador: corrige o quita la validación, sin «Editar» ni papelera');
    await q.click('#fX'); await q.waitForTimeout(300);
    await ficha(q, 'c1');
    ok(await hay(q, '#fValidar') && await hay(q, '#fEditar'), 'administrador: un entregado se valida (y se sigue pudiendo editar)');
    const mA = await menu(q, 'v1');
    ok(!mA.some(t => /Editar|papelera/.test(t)), '«⋯» del administrador sobre un validado sin Editar ni papelera: ' + mA.join(' | '));
    await c2.close();
  }

  // ===== Topógrafo / operario: ve el estado y el enlace, sin acciones =====
  {
    const { ctx: c3, p: o } = await abrir(b, OPE);
    await vista(o, 'mis'); await o.waitForSelector('.item[data-id="v1"]');
    ok(await hay(o, '.item[data-id="v1"] .st.VC'), 'Mis registros: el chip «Validado por CQA»');
    await o.click('.item[data-id="v1"]'); await o.waitForSelector('#sheet.on'); await o.waitForTimeout(300);
    ok(await hay(o, '#fCqaLink') && !(await Promise.all(['#fValidar', '#fCorregirCqa', '#fQuitarCqa', '#fEditar', '#fBorrar', '#fCarpeta'].map(s => hay(o, s)))).some(Boolean), 'ficha: ve el enlace, sin Validar, Corregir, Quitar, Editar, Papelera ni Carpeta');
    await o.click('#fX'); await o.waitForTimeout(300);
    await o.click('.item[data-id="c3"]'); await o.waitForSelector('#sheet.on'); await o.waitForTimeout(300);
    ok(!await hay(o, '#fValidar'), 'ficha de un entregado: tampoco «Validar por CQA»');
    await c3.close();
  }

  // ===== Celular (375×812): ficha, diálogo y acceso de la Bandeja =====
  {
    const { ctx: c4, p: m } = await abrir(b, GAB, { vp: { width: 375, height: 812 }, touch: true });
    const cabe = (r, alto = 44) => r && r.x >= 0 && r.x + r.width <= 375 && r.y >= 0 && r.y + r.height <= 812 && r.height >= alto;
    await vista(m, 'bandeja'); await m.click('[data-bt="EP"]'); await m.waitForSelector('#bPorValidar');
    let r = await caja(m, '#bPorValidar');
    ok(cabe(r), `celular: «Por validar CQA» cabe y mide ${Math.round(r.height)} px de alto`);
    ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'celular: la Bandeja sin desplazamiento lateral');
    await vista(m, 'todos'); await m.waitForSelector('.item[data-id="c4"]');
    await m.click('.item[data-id="c4"]'); await m.waitForSelector('#sheet.on'); await m.waitForTimeout(500);
    r = await caja(m, '#fValidar');
    ok(cabe(r), `celular: «Validar por CQA» en la ficha cabe (${Math.round(r.width)}×${Math.round(r.height)})`);
    await m.click('#fValidar'); await m.waitForSelector('.dlg.on #dCqaLink'); await m.waitForTimeout(500);
    const bx = await m.locator('.dlg.on .dlg-box').boundingBox();
    ok(bx && bx.x >= 0 && bx.x + bx.width <= 375 && bx.y >= 0 && bx.y + bx.height <= 812, `celular: el diálogo cabe (${Math.round(bx.width)}×${Math.round(bx.height)})`);
    for (const [sel, n] of [['.dlg.on #dCqaLink', 'el enlace'], ['.dlg.on #dCqaFe', 'la fecha'], ['.dlg.on [type=submit]', '«Validar»'], ['.dlg.on .dlg-a [data-x]', '«Cancelar»']]) { const q = await caja(m, sel); ok(cabe(q, 40) && q.width > 60, `celular: ${n} se alcanza (${Math.round(q.width)}×${Math.round(q.height)})`); }
    ok((await caja(m, '.dlg.on [type=submit]')).height >= 44, 'celular: el botón de guardar mide al menos 44 px');
    await m.screenshot({ path: path.join(OUT, 'celular-dialogo.png') });
    await m.fill('.dlg.on #dCqaLink', LINK); await m.click('.dlg.on [type=submit]');
    ok(await esperar(m, () => window.__fakeStore()['liberaciones/c4']?.estado === 'VC'), 'celular: se valida');
    await m.waitForTimeout(900);
    if (await m.$eval('#sheet', e => !e.hidden)) { await m.click('#fX'); await m.waitForTimeout(400); }
    await m.click('.item[data-id="c4"]'); await m.waitForSelector('#sheet.on'); await m.waitForTimeout(500);
    for (const [sel, n] of [['#fCorregirCqa', 'Corregir validación'], ['#fQuitarCqa', 'Quitar validación'], ['#fCqaLink', 'el enlace']]) { const q = await caja(m, sel); ok(q && q.x >= 0 && q.x + q.width <= 375 && (sel === '#fCqaLink' || q.height >= 44), `celular: «${n}» cabe${sel === '#fCqaLink' ? '' : ' y mide ≥ 44 px'} (${Math.round(q.width)}×${Math.round(q.height)})`); }
    ok(await m.evaluate(() => document.querySelector('#sheet').scrollWidth <= document.querySelector('#sheet').clientWidth + 1), 'celular: la ficha sin desplazamiento lateral (enlace largo incluido)');
    await m.screenshot({ path: path.join(OUT, 'celular-ficha.png') });
    await c4.close();
  }
  await b.close();
  ok(errores.length === 0, 'sin errores en la consola');
})();
