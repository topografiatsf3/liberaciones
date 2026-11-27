// Superficie lejos del eje (una estructura que no está sobre el eje del frente, como un pedestal): ya no se rechaza.
//  · Al entregar a Calidad: el XML lejano con el código correcto se acepta (✓ y nota en color de aviso con la distancia y el frente), se entrega,
//    y la superficie queda guardada como la de un frente sin eje (sin progresiva ni cortes, con su contorno real y la distancia al eje en «dEje»)
//  · Un XML cercano sigue igual: con progresiva y cortes, sin nota ni «dEje»
//  · En Panel → Modelo 2D: subir el XML lejano lo muestra con la misma nota y se guarda; resaltada, la barra lo explica y no ofrece «Ir a su sección»
//  · Planta real, planta desarrollada, lista y sección sin errores con esa superficie; celular sin desbordes en el diálogo de entrega
// Uso: PUERTO=8772 node pruebas/prueba66.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { supXml } = require('./xml');
const { URL, quieto, hasta } = require('./ayuda');
const OUT = path.join(__dirname, 'capturas', 'prueba66'); fs.mkdirSync(OUT, { recursive: true });
const D = f => path.join(__dirname, 'datos', f);
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const GAB = { uid: 'g1', email: 'gabinete@gmail.com', displayName: 'Gabinete Prueba' };
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const store = p => p.evaluate(() => window.__fakeStore());
const lib = (id, numero) => ({ actividad: 'LIB', estado: 'EP', numero, creadoPor: 'operario@gmail.com', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 11', topografoId: 'GN', pkInicio: 2220, pkFin: 2260, descripcion: 'Pedestal ' + id, nombreLiberacion: 'Pedestal ' + id, fechaCampo: { __ts: Date.now() - 864e5 }, creadoEn: { __ts: Date.now() - 864e5 }, fechaLiberacion: { __ts: Date.now() - 3600e3 }, archivos: [] });
// La superficie de prueba movida hacia un costado: sus puntos quedan a unos cientos de metros del eje de prueba
function supLejos(codigo, archivo, desvio = 450) {
  const base = supXml(codigo, archivo), txt = base.buffer.toString().replace(/(<P id="\d+">)(-?[\d.]+) (-?[\d.]+) (-?[\d.]+)(<\/P>)/g, (_, a, n, e, z, c) => `${a}${(+n + desvio).toFixed(4)} ${(+e - desvio).toFixed(4)} ${z}${c}`);
  return { ...base, buffer: Buffer.from(txt) };
}
async function entrarComo(p, u) { await p.click('#btnSalir'); await p.waitForSelector('#gEntrar'); await p.evaluate(u => { window.__fakeLogin = u; }, u); await p.click('#gEntrar'); await p.waitForSelector('#nav button'); await quieto(p, 400); }
const errXml = p => p.textContent('.dlg.on #dXmlE');
const filas = p => p.$$eval('.dlg.on #dXmlL li', l => l.map(x => x.textContent));
async function subirXml(p, archivos) {
  await p.evaluate(() => { document.querySelector('.dlg.on #dXmlE').innerHTML = '<p>__esperando</p>'; });
  await p.setInputFiles('.dlg.on #dXml', archivos);
  await p.waitForFunction(() => { const t = document.querySelector('.dlg.on #dXmlE')?.textContent || ''; return !/__esperando|Leyendo/.test(t); }, null, { timeout: 15000 }).catch(() => {});
}
const esperarEstado = (p, ids, est) => p.waitForFunction(([ids, est]) => ids.every(id => window.__fakeStore()['liberaciones/' + id]?.estado === est), [ids, est], { timeout: 15000 }).catch(() => {});
const NOTA = /Está a \d+ m del eje del frente Presa Principal Oeste: se guarda sin progresiva ni cortes de sección\. Si la liberación es de otro frente, corrige el frente del registro antes de entregar\./;

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::|Failed to load resource/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.goto(URL);
  await p.evaluate(([A, d]) => {
    localStorage.clear();
    localStorage.setItem('__fakeDB', JSON.stringify({ 'capas/pp-oeste': { tipos: { filtro1: { capas: [{ nombre: 'Capa 11' }], noAplica: [] } } },
      'usuarios/gabinete@gmail.com': { nombre: 'Gabinete Prueba', rol: 'gabinete', activo: true }, ...d }));
    localStorage.setItem('__fakeUser', JSON.stringify(A)); localStorage.setItem('lib.panelSub', JSON.stringify('pp-oeste')); localStorage.setItem('lib.panelVista', JSON.stringify('modelo'));
  }, [ADMIN, { 'liberaciones/ep1': lib('ep1', 'SKT-TOP-02812'), 'liberaciones/ep2': lib('ep2', 'SKT-TOP-02688') }]);
  await p.reload(); await p.waitForSelector('#nav button');
  // El frente tiene su eje con secciones
  await p.click('[data-v="panel"]'); await p.waitForSelector('#mBody');
  await p.setInputFiles('#mFile', D('eje-prueba.xml')); await p.waitForSelector('.dlg.on [type=submit]'); await quieto(p, 250); await p.click('.dlg.on [type=submit]');
  await p.waitForFunction(() => window.__fakeStore()['secciones/pp-oeste']);

  // 1. Entrega con el XML lejano
  await entrarComo(p, GAB);
  await p.click('[data-v="bandeja"]'); await p.click('[data-bt="EP"]'); await p.waitForSelector('#blist tr[data-rid="ep1"]');
  await p.click('#blist tr[data-rid="ep1"] [data-a="entregar"]'); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' });
  await p.fill('#dCarpeta', 'OneDrive\\Liberaciones\\Cargo 21');
  await subirXml(p, supLejos('SKT-TOP-02812', 'Pedestal de concreto_post-vaciado_SKT-TOP-02812.xml'));
  await p.waitForSelector('.dlg.on .xml-ok');
  ok((await errXml(p)) === '', 'el XML lejano no da error: «' + (await errXml(p)).slice(0, 90) + '»');
  const fl = (await filas(p)).join(' ');
  ok(/✓ /.test(fl) && !/Falta XML/.test(fl), 'la fila queda aceptada (✓)');
  ok(NOTA.test(fl), 'con la nota de la distancia y el frente: «' + fl.replace(/\s+/g, ' ').slice(0, 260) + '»');
  const col = await p.$eval('.dlg.on .xml-aviso', e => ({ c: getComputedStyle(e).color, e: getComputedStyle(document.querySelector('.dlg.on #dXmlE')).color }));
  ok(col.c === 'rgb(154, 90, 0)' && col.c !== col.e, 'la nota va en color de aviso (' + col.c + '), no en el de error (' + col.e + ')');
  await p.screenshot({ path: path.join(OUT, '1-entrega-lejana.png') });
  // Celular: sin desbordes con la nota
  await p.setViewportSize({ width: 375, height: 812 }); await quieto(p, 300);
  const m = await p.evaluate(() => { const d = document.querySelector('.dlg.on'), r = d.getBoundingClientRect(); return { doc: document.documentElement.scrollWidth, dlgSW: d.scrollWidth, dlgCW: d.clientWidth, der: Math.round(r.right), nota: Math.round(document.querySelector('.dlg.on .xml-aviso').getBoundingClientRect().right) }; });
  ok(m.doc <= 375 && m.dlgSW <= m.dlgCW + 1 && m.der <= 375 && m.nota <= 375, 'celular 375×812: la página, el diálogo y la nota no se desbordan ' + JSON.stringify(m));
  await p.screenshot({ path: path.join(OUT, '2-entrega-lejana-celular.png') });
  await p.setViewportSize({ width: 1440, height: 900 }); await quieto(p, 300);
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['ep1'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  let st = await store(p); const r1 = st['liberaciones/ep1'], x1 = (r1.xmlEntrega || [])[0] || {}, s1 = st['superficies/' + x1.supId] || {};
  ok(r1.estado === 'EC' && !!x1.supId, 'se entrega: el registro queda EC con xmlEntrega[0].supId (' + x1.supId + ')');
  ok(s1.pk0 === null && s1.pk1 === null && s1.oMin === null && s1.oMax === null && s1.cs.length === 0 && s1.borde.length === 0, 'la superficie se guarda sin progresiva, desfase, cortes ni borde desarrollado');
  ok(s1.bordeEN.length >= 6 && s1.zMed > 0 && s1.area > 0 && s1.codigo === 'SKT-TOP-02812', 'pero con su contorno real (' + s1.bordeEN.length / 2 + ' puntos), cota y área');
  ok(Number.isInteger(s1.dEje) && s1.dEje > 250, 'y la distancia al eje en «dEje» (' + s1.dEje + ' m)');
  const res1 = st['superficiesRes/pp-oeste'].r[x1.supId];
  ok(Array.isArray(res1) && res1.length === 14 && res1[4] === null && res1[5] === null, 'el resumen del modelo sigue con sus 14 posiciones y pk0/pk1 nulos');

  // 2. Un XML cercano sigue igual
  await p.click('[data-bt="EP"]'); await p.waitForSelector('#blist tr[data-rid="ep2"]');
  await p.click('#blist tr[data-rid="ep2"] [data-a="entregar"]'); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' });
  await subirXml(p, supXml('SKT-TOP-02688', 'cercano.xml')); await p.waitForSelector('.dlg.on .xml-ok');
  ok((await errXml(p)) === '' && !(await p.$('.dlg.on .xml-aviso')), 'el XML cercano se acepta sin nota');
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['ep2'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  st = await store(p); const x2 = (st['liberaciones/ep2'].xmlEntrega || [])[0] || {}, s2 = st['superficies/' + x2.supId] || {};
  ok(s2.pk0 > 2200 && s2.cs.length > 0 && s2.borde.length > 0 && !('dEje' in s2), 'la cercana queda con progresiva (' + s2.pk0 + '), cortes (' + (s2.cs || []).length + ') y sin «dEje»');

  // 3. Panel → Modelo 2D: subir el XML lejano
  await entrarComo(p, ADMIN);
  await p.click('[data-v="panel"]'); await p.waitForSelector('#mBody'); await quieto(p, 400);
  await p.setInputFiles('#mFile', supLejos('SKT-TOP-02690', 'otro pedestal SKT-TOP-02690.xml', 500));
  await p.waitForSelector('.dlg.on .mprev-c');
  const prev = await p.textContent('.dlg.on'), nm = prev.match(/Está a (\d+) m del eje del frente Presa Principal Oeste: se guarda sin progresiva ni cortes de sección\. Si es de otro frente, súbela desde el Modelo 2D de ese frente\./);
  ok(!!nm && /Sin eje: se ubica por sus coordenadas/.test(prev) && !/PK null|undefined|NaN/.test(prev), 'la vista previa trae la superficie con la nota (' + (nm ? nm[1] : '?') + ' m) y sin «PK null»');
  await p.screenshot({ path: path.join(OUT, '3-modelo-previa.png') });
  await p.click('.dlg.on [type=submit]');
  await hasta(p, () => Object.keys(window.__fakeStore()).some(k => /^superficies\/.*02690/i.test(k)), null, 10000);
  await quieto(p, 500);
  st = await store(p); const id3 = Object.keys(st).find(k => /^superficies\/.*02690/i.test(k)), s3 = st[id3] || {};
  ok(s3.pk0 === null && s3.dEje > 250 && s3.bordeEN.length >= 6, 'se guarda desde el Modelo 2D igual (dEje ' + s3.dEje + ')');
  ok(await p.$eval('#mRsel', e => !e.hidden), 'queda resaltada al guardarse');
  let barra = await p.textContent('#mRsel');
  ok(new RegExp('Está a ' + s3.dEje + ' m del eje de este frente: se ve en la planta real, sin progresiva ni sección\\.').test(barra), 'la barra lo explica: «' + barra.replace(/\s+/g, ' ').slice(0, 200) + '»');
  ok(!/Sin cortes|PK null/.test(barra) && !(await p.$('#mRsel [data-xir]')), 'sin «Sin cortes» y sin «Ir a su sección»');
  await p.screenshot({ path: path.join(OUT, '4-modelo-barra.png') });

  // 4. Todas las vistas con esa superficie (la de la entrega también se resalta)
  const sidEnt = x1.supId;
  const modo = async k => { await p.click(`#mBody [data-modo="${k}"]`); await quieto(p, 400); };
  await p.selectOption('#mGrupo', '').catch(() => {}); await quieto(p, 300);
  await modo('real');
  ok(await p.$$eval('#mReal [data-sid]', e => e.length) >= 2, 'planta real: se dibujan las superficies');
  await p.evaluate(id => document.querySelector(`#mLista tr[data-sid="${id}"]`)?.click(), sidEnt); await quieto(p, 300);
  barra = await p.textContent('#mRsel');
  ok(/Está a \d+ m del eje de este frente/.test(barra) && !(await p.$('#mRsel [data-xir]')), 'resaltar la de la entrega desde el panel: misma explicación');
  await modo('des'); ok(await p.$('#mPlan svg') !== null, 'planta desarrollada se dibuja');
  const lista = await p.textContent('#mLista'); ok(/SKT-TOP-02812/.test(lista) && /SKT-TOP-02690/.test(lista) && !/null|NaN|undefined/.test(lista), 'la lista las muestra sin «null»');
  await p.evaluate(() => { document.querySelector('#mLista tr[data-sid]')?.click(); }); await quieto(p, 300);
  const sec = await p.textContent('#mBody'); ok(!/NaN|undefined|PK null/.test(sec), 'la sección y el cuerpo del modelo sin «NaN»/«undefined»/«PK null»');
  await modo('real');
  await p.click('#mBody [data-sed]').catch(() => {}); await quieto(p, 400);
  ok(await p.evaluate(() => !!document.querySelector('.dlg.on')) && !/PK|null|NaN/.test(await p.textContent('.dlg.on dl')), '«Editar datos» abre sin PK vacío ni «null»');
  await p.keyboard.press('Escape'); await quieto(p, 300);
  await p.reload(); await p.waitForSelector('#mBody'); await quieto(p, 800);
  await p.evaluate(id => { document.querySelector(`#mLista tr[data-sid="${id}"]`)?.click(); }, sidEnt); await quieto(p, 400);
  barra = await p.textContent('#mRsel');
  ok(/Está a \d+ m del eje de este frente/.test(barra), 'tras recargar, la barra sigue explicándola');

  ok(errores.length === 0, 'sin errores de consola ni de la página: ' + errores.join(' | '));
  await b.close();
})();
