// Progresivas negativas (versión 1.49.1): antes del 0+000 se acepta hasta -0+200, escrita («-0+050», «-50») o con el botón «±»
// (el teclado numérico del celular no trae el signo menos); más allá avisa y no se guarda; se ve y se busca con su signo.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, 'capturas', 'prueba69'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://127.0.0.1:' + (process.env.PUERTO || 8765) + '/';
const FS = 'https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js';
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const OPER = { uid: 'o1', email: 'operario@gmail.com', displayName: 'Pedro Operario' };
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); };
const ahora = Date.now(), hora = 36e5;
const base = extra => ({ actividad: 'LIB', creadoPor: 'operario@gmail.com', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 11', topografoId: 'GN', numero: '', equipo: 'ET', estado: 'PT', fechaCampo: { __ts: ahora - hora }, creadoEn: { __ts: ahora - hora }, editadoEn: { __ts: ahora - hora }, archivos: [], ...extra });
const DB = {
  'usuarios/operario@gmail.com': { nombre: 'Pedro Operario', rol: 'operario', topografoId: 'GN', activo: true },
  'liberaciones/pt1': base({ descripcion: 'Liberación pendiente uno', pkInicio: 100, pkFin: 140, cota: '770.10' }),
  'liberaciones/pt2': base({ descripcion: 'Liberación pendiente dos', pkInicio: 140, pkFin: 170, cota: '770.20' }),
  'liberaciones/ob1': base({ estado: 'OB', descripcion: 'Liberación observada', notaObservacion: 'Falta foto', pkInicio: 170, pkFin: 200, observaciones: '' }),
};
const FOTO = fs.readFileSync(path.join(__dirname, 'datos', 'foto-prueba.png'));
const foto = n => ({ name: n, mimeType: 'image/png', buffer: FOTO });
const esperar = (p, fn, arg, ms = 8000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true).catch(() => false);
async function entrarComo(p, u) { await p.click('#btnSalir'); await p.waitForSelector('#gEntrar'); await p.evaluate(u => { window.__fakeLogin = u; }, u); await p.click('#gEntrar'); await p.waitForSelector('#nav button'); await p.waitForTimeout(500); }
// Lo guardado en IndexedDB para una clave («nueva|correo» o «edita|correo»)
const idb = (p, k) => p.evaluate(k => new Promise(ok => {
  let r; try { r = indexedDB.open('lib-adjuntos', 1); } catch (e) { ok('sin'); return; }
  r.onupgradeneeded = () => r.result.createObjectStore('b');
  r.onsuccess = () => { const db = r.result, g = db.transaction('b').objectStore('b').get(k); g.onsuccess = () => { const v = g.result; ok(v ? { n: v.archivos.length, nombres: v.archivos.map(a => a.nombre), chars: v.archivos.reduce((s, a) => s + (a.datos || '').length, 0) } : null); db.close(); }; };
  r.onerror = () => ok('error');
}), k);
const regs = (p, desc) => p.evaluate(d => Object.entries(window.__fakeStore()).filter(([k, v]) => k.startsWith('liberaciones/') && v.descripcion === d).map(([k, v]) => ({ id: k.split('/')[1], ...v })), desc);
const archDe = (p, id) => p.evaluate(id => Object.values(window.__fakeStore()).filter(v => v && v.liberacionId === id && v.datos).map(v => ({ nombre: v.nombre, foto: /^data:image\/jpeg;base64,/.test(v.datos) })), id);
const nombresArch = p => p.$$eval('#fLib .arch .an b', b => b.map(x => x.textContent.trim()));
// Texto de Ajustes con lo que hay dentro de los campos (los nombres están en inputs)
const textoAj = p => p.$eval('#ajBody', e => e.textContent + ' ' + [...e.querySelectorAll('input')].map(i => i.value).join(' | '));
const titulo = p => p.textContent('#view .view-title').then(t => t.trim()).catch(() => '');
const errDe = (p, name) => p.$eval(`#fLib [name="${name}"]`, el => el.closest('.f').querySelector('.err-msg')?.textContent || '').catch(() => '');
const recargar = async p => { await p.reload(); await p.waitForSelector('#nav button'); await p.waitForTimeout(700); };
const confirmarDlg = async p => { await p.waitForSelector('.dlg.on [type=submit]'); await p.click('.dlg.on [type=submit]'); await p.waitForTimeout(300); };
async function tipo(p, id) {
  if (await p.$('#tCambiar')) { if (await p.inputValue('#fLib [name="tipoId"]') === id) return; await p.click('#tCambiar'); }
  if (!(await p.$(`#tRes [data-tipo="${id}"]`))) await p.click('#tRes [data-todos]');
  await p.click(`#tRes [data-tipo="${id}"]`); await p.waitForSelector('#tCambiar');
}
async function llenar(p, desc, pk1 = '1+000', pk2 = '1+020') {
  await p.selectOption('#iTopo', 'GN'); await p.selectOption('#iEst', 'pp'); await p.waitForTimeout(100); await p.selectOption('#iSub', 'pp-oeste');
  await tipo(p, 'filtro2');
  if (!(await p.$('#fEquipo [data-eq="ET"][aria-pressed="true"]'))) await p.click('#fEquipo [data-eq="ET"]');
  await p.fill('#iPk1', pk1); await p.fill('#iPk2', pk2); await p.fill('#iDesc', desc);
}
let b;
(async () => {
  // La lectura compartida (buscador, importación, filtros): con signo, y lo de siempre igual
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const leerPk = new Function(src.slice(src.indexOf('function leerPk(t) {'), src.indexOf('\nfunction fmtPk')) + ';return leerPk;')();
  const tabla = [['-0+050', -50], ['-50', -50], ['−0+050', -50], ['–0+025', -25], ['- 0+050', -50], ['-0', 0], ['2+500', 2500], ['2500', 2500], ['2,500', 2.5], ['', null]];
  ok(tabla.every(([t, v]) => leerPk(t) === v), 'leerPk acepta el signo (guion, menos y raya) y lo demás sigue igual: ' + tabla.map(([t]) => `«${t}»→${leerPk(t)}`).join(' · '));

  b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 412, height: 900 } });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.goto(URL);
  await p.evaluate(([d, u]) => { localStorage.clear(); localStorage.setItem('__fakeDB', JSON.stringify(d)); localStorage.setItem('__fakeUser', JSON.stringify(u)); }, [DB, ADMIN]);
  await recargar(p); await p.waitForTimeout(600);
  await entrarComo(p, OPER);
  await p.click('#nav [data-v="nueva"]'); await p.waitForSelector('#fLib:not([hidden])');

  // Escrita a mano: «-0+050» se acepta y se ordena sola al salir del campo
  await llenar(p, 'Zanja antes del cero', '-0+050', '0+025');
  await p.click('#iCota'); await p.waitForTimeout(150);
  ok(await p.inputValue('#iPk1') === '-0+050' && !(await errDe(p, 'pkInicio')), 'PK inicio «-0+050» se acepta sin error');
  await p.fill('#iPk1', '-50'); await p.click('#iCota'); await p.waitForTimeout(120);
  ok(await p.inputValue('#iPk1') === '-0+050', '«-50» se ordena como -0+050');

  // «±»: el teclado numérico del celular no trae el signo menos
  const bt = await p.$('#fLib [data-pkneg="iPk1"]'), bb = await bt.boundingBox();
  ok(bb && bb.height >= 44 && bb.width >= 44, `el botón «±» se ve junto al PK inicio y mide al menos 44 px (${bb && Math.round(bb.width)}×${bb && Math.round(bb.height)})`);
  await p.click('#fLib [data-pkneg="iPk1"]'); await p.waitForTimeout(120);
  ok(await p.inputValue('#iPk1') === '0+050', '«±» quita el signo: 0+050');
  await p.click('#fLib [data-pkneg="iPk1"]'); await p.waitForTimeout(120);
  ok(await p.inputValue('#iPk1') === '-0+050', '«±» lo vuelve a poner: -0+050');
  await p.fill('#iPk1', '30'); await p.click('#fLib [data-pkneg="iPk1"]'); await p.waitForTimeout(120);
  ok(await p.inputValue('#iPk1') === '-0+030', '«30» y «±» → -0+030');
  const fila = await p.$eval('#fLib .pkw', e => { const r = e.getBoundingClientRect(); return { r: r.right, w: document.documentElement.scrollWidth }; });
  await (await p.$('#gPk')).screenshot({ path: OUT + '/00-campos-pk.png' });
  ok(fila.r <= 412 && fila.w <= 412, 'el campo con su botón cabe en el celular sin desplazarse a los lados');

  // Límite: hasta -0+200
  await p.fill('#iPk1', '-0+201'); await p.click('#iCota'); await p.waitForTimeout(150);
  ok(/llega hasta -0\+200/.test(await errDe(p, 'pkInicio')), 'más allá de -0+200 avisa: «' + await errDe(p, 'pkInicio') + '»');
  await p.click('#bGuardar'); await p.waitForTimeout(700);
  ok(!(await regs(p, 'Zanja antes del cero')).length, '-0+201 no se guarda');
  await p.fill('#iPk1', '-0+200'); await p.click('#iCota'); await p.waitForTimeout(150);
  ok(!(await errDe(p, 'pkInicio')), '-0+200 justo sí vale');

  // Y el final no puede quedar antes que el inicio también con negativos
  await p.fill('#iPk1', '-0+050'); await p.fill('#iPk2', '-0+080'); await p.click('#iCota'); await p.waitForTimeout(150);
  ok(/no puede ser menor/.test(await errDe(p, 'pkFin')), 'PK final -0+080 antes que el inicio -0+050: avisa');
  await p.fill('#iPk2', '0+025'); await p.click('#iCota'); await p.waitForTimeout(150);
  await p.click('#bGuardar'); await p.waitForTimeout(900);
  const r = await regs(p, 'Zanja antes del cero');
  ok(r.length === 1 && r[0].pkInicio === -50 && r[0].pkFin === 25, 'se guarda -0+050 – 0+025 (-50 y 25): ' + JSON.stringify(r.map(x => [x.pkInicio, x.pkFin])));
  await p.screenshot({ path: OUT + '/01-guardado.png' });

  // Se ve con su signo en «Mis registros» y el buscador la encuentra por un PK negativo de su tramo
  await p.click('#nav [data-v="mis"]'); await p.waitForTimeout(700);
  ok(/-0\+050\s*[–-]\s*0\+025/.test(await p.textContent('#view')), 'en «Mis registros» se lee -0+050 – 0+025');
  await p.fill('#q', '-0+010'); await p.waitForTimeout(700);
  ok(/Zanja antes del cero/.test(await p.textContent('#view')), 'buscar «-0+010» la encuentra (cae dentro de su tramo)');

  await b.close();
  ok(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
})().catch(async e => { console.log('FALLA: la prueba se cortó:', e.message); process.exitCode = 1; try { await b.close(); } catch (_) {} });
