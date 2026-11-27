// Lectura del XML y subida al Modelo 2D (casos de pruebas/datos/xml-casos):
//  · Pies (<Units><Imperial>) se convierten a metros con nota; E/N invertidos se rechazan diciendo qué hacer: con eje, por la distancia al eje; sin eje, por las magnitudes de UTM sur (con coordenadas locales no se puede saber y se acepta)
//  · Sin triángulos (c21) y vertical (c44): área del casco / aviso; PK que pasa del final del eje (c45): aviso con el tramo
//  · Mensajes que dicen qué hacer (c23, c30, c32); codificación ISO-8859-1 (c28), BOM, UTF-16, prefijos y sin espacio de nombres
//  · «Subir base» ya no se ofrece si hay código de liberación; XML con eje + superficie avisa; varios archivos listan todos sus errores
//  · «avisos» (transitorio) no llega al documento de Firestore
// Uso: PUERTO=8772 node pruebas/prueba68.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { URL, quieto, hasta } = require('./ayuda');
const D = f => path.join(__dirname, 'datos', f), C = f => path.join(__dirname, 'datos', 'xml-casos', f);
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const store = p => p.evaluate(() => window.__fakeStore());
const arch = (f, nombre) => ({ name: nombre || f, mimeType: 'text/xml', buffer: fs.readFileSync(C(f)) });
const subir = async (p, archivos) => { await p.setInputFiles('#mFile', archivos); await p.waitForSelector('.dlg.on', { timeout: 10000 }); await quieto(p, 250); };
// XML mínimo con una superficie cuadrada de 10 m en (n, e), tal como Civil 3D escribe cada punto: «Norte Este cota»
const xmlCuadro = (n, e, nombre = 'Zona_SKT-TOP-02686') => `<?xml version="1.0"?><LandXML xmlns="http://www.landxml.org/schema/LandXML-1.2" version="1.2"><Units><Metric areaUnit="squareMeter" linearUnit="meter" volumeUnit="cubicMeter"/></Units><Surfaces><Surface name="${nombre}"><Definition surfType="TIN"><Pnts><P id="1">${n} ${e} 100</P><P id="2">${n} ${e + 10} 100.1</P><P id="3">${n + 10} ${e + 10} 100</P><P id="4">${n + 10} ${e} 100.2</P></Pnts><Faces><F>1 2 3</F><F>1 3 4</F></Faces></Definition></Surface></Surfaces></LandXML>`;
const bufXml = (t, name) => ({ name, mimeType: 'text/xml', buffer: Buffer.from(t) });
const titulo = p => p.textContent('.dlg.on h3');
const avisos = p => p.$$eval('.dlg.on .dlg-p.aviso', l => l.map(x => x.textContent.trim()));
const errs = p => p.$$eval('.dlg.on .xml-err p', l => l.map(x => x.textContent.trim()));
const cerrar = async p => { await p.keyboard.press('Escape'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 5000 }).catch(() => {}); await quieto(p, 200); };
const ultima = (st, sub) => Object.entries(st).filter(([k]) => k.startsWith('superficies/' + sub + '~')).map(([, v]) => v).sort((a, b) => b.fecha - a.fecha)[0];
// Sube, guarda la vista previa y devuelve lo guardado
async function guardar(p, sub) {
  const antes = (ultima(await store(p), sub) || {}).fecha || 0;
  await p.click('.dlg.on [type=submit]');
  await hasta(p, ([s, a]) => Object.entries(window.__fakeStore()).some(([k, v]) => k.startsWith('superficies/' + s + '~') && v.fecha > a), [sub, antes], 10000);
  await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {}); await quieto(p, 300);
  return ultima(await store(p), sub);
}
const area = async p => +((await p.textContent('.dlg.on .mprev-c .mono')).match(/([\d.]+) m²/) || [0, 'NaN'])[1].replace(/\./g, '');
async function irAFrente(p, sub) { await p.evaluate(s => localStorage.setItem('lib.panelSub', JSON.stringify(s)), sub); await p.reload(); await p.waitForSelector('#mBody'); await quieto(p, 500); }

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::|Failed to load resource/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.goto(URL);
  await p.evaluate(A => {
    localStorage.clear();
    localStorage.setItem('__fakeDB', JSON.stringify({ 'capas/pp-oeste': { tipos: { filtro1: { capas: [{ nombre: 'Capa 11' }], noAplica: [] } } } }));
    localStorage.setItem('__fakeUser', JSON.stringify(A)); localStorage.setItem('lib.panelSub', JSON.stringify('pp-oeste')); localStorage.setItem('lib.panelVista', JSON.stringify('modelo'));
  }, ADMIN);
  await p.reload(); await p.waitForSelector('#nav button');
  await p.click('[data-v="panel"]'); await p.waitForSelector('#mBody');
  await p.setInputFiles('#mFile', D('eje-prueba.xml')); await p.waitForSelector('.dlg.on [type=submit]'); await quieto(p, 250); await p.click('.dlg.on [type=submit]');
  await p.waitForFunction(() => window.__fakeStore()['secciones/pp-oeste']); await quieto(p, 400);

  // ---------- Con eje (pp-oeste) ----------
  // 1. Pies: se convierten a metros, con nota; el área sale de ≈120 m², no 1.291
  await subir(p, arch('c20-pies.xml'));
  let av = await avisos(p), a = await area(p);
  ok(av.some(t => t === 'El XML viene en pies (topográficos de EE. UU.): se convirtió a metros.'), 'c20 pies: nota «se convirtió a metros» (' + av.join(' | ') + ')');
  ok(a > 100 && a < 140, 'c20 pies: área ≈ 120 m² (' + a + ')');
  ok(!av.some(t => /del eje del frente/.test(t)), 'c20 pies: ya no sale «lejos del eje»');
  let s = await guardar(p, 'pp-oeste');
  ok(s.pk0 > 2200 && s.pk0 < 2300 && s.area > 100 && s.area < 140 && s.cs.length > 0 && !('dEje' in s), 'c20 se guarda sobre el eje con progresiva (' + s.pk0 + '), cortes (' + s.cs.length + ') y área ' + s.area);
  ok(!('avisos' in s), '«avisos» no llega al documento de Firestore');
  ok(!('avisos' in (await store(p))['superficiesRes/pp-oeste'].r[Object.keys((await store(p))['superficiesRes/pp-oeste'].r)[0]]), 'ni al resumen del modelo');

  // 2. Este/Norte invertidos: se rechazan con el qué hacer (no se guardan como «lejanas»)
  const antes = Object.keys(await store(p)).filter(k => k.startsWith('superficies/')).length;
  await subir(p, arch('c33-E-N-invertidos.xml'));
  ok(/No se pudo subir un archivo/.test(await titulo(p)), 'c33: diálogo de error (' + await titulo(p) + ')');
  let e = await errs(p);
  ok(e.length === 1 && /c33-E-N-invertidos\.xml/.test(e[0]) && /Este, Norte: en Civil 3D exporta el LandXML normal \(Norte, Este\) y vuelve a subirlo/.test(e[0]), 'c33: «' + e[0] + '»');
  ok(!(await p.$('.dlg.on .mprev-c')), 'c33: no hay vista previa para guardar');
  await cerrar(p);
  ok(!(await p.$('.dlg.on')) && Object.keys(await store(p)).filter(k => k.startsWith('superficies/')).length === antes, 'c33: nada se guardó y no se abrió «Subir base» (' + (await p.$$('.dlg.on')).length + ' diálogos)');

  // 3. Sin triángulos (c21) y vertical (c44)
  await subir(p, arch('c21-sin-caras.xml')); av = await avisos(p); a = await area(p);
  ok(av.some(t => /^No trae triángulos: se guarda solo el contorno, sin cortes de sección\. En Civil 3D exporta la superficie con sus caras\.$/.test(t)), 'c21: nota «No trae triángulos…»');
  ok(a > 0, 'c21: área del casco, no 0 (' + a + ')');
  s = await guardar(p, 'pp-oeste'); ok(s.area > 0 && s.cs.length === 0 && s.pk0 > 2200, 'c21 guardada: área ' + s.area + ', 0 cortes, pk0 ' + s.pk0);
  await subir(p, arch('c44-vertical.xml')); av = await avisos(p);
  ok(av.some(t => /parece una superficie vertical/.test(t)), 'c44: aviso de superficie vertical (' + av.join(' | ') + ')');
  s = await guardar(p, 'pp-oeste'); ok(s.area < 0.1 && s.cs.length === 0, 'c44: se guarda con aviso (área ' + s.area + ')');

  // 4. PK que pasa del final del eje (c45)
  await subir(p, arch('c45-pasa-fin-eje.xml')); av = await avisos(p);
  ok(av.some(t => /^Pasa del final del eje: el tramo PK 2\+634\.\d+ – 2\+6[56]\d(\.\d+)? queda fuera del eje y la progresiva se recortó a 2\+634\.\d+\.$/.test(t)), 'c45: aviso con el tramo fuera del eje (' + av.join(' | ') + ')');
  s = await guardar(p, 'pp-oeste'); ok(s.pk1 > 2634 && s.pk1 < 2635, 'c45: pk1 recortada al final del eje (' + s.pk1 + ')');

  // 5. Mensajes que dicen qué hacer
  await subir(p, arch('c23-solo-breaklines.xml')); e = await errs(p);
  ok(e.length === 1 && /no trae puntos suficientes.*líneas de quiebre.*exporta la superficie a LandXML con sus puntos y triángulos/.test(e[0]), 'c23: «' + e[0] + '»');
  await cerrar(p);
  ok(!(await p.$('.dlg.on')), 'c23 (lleva código): no se ofrece «Subir base de la capa»');
  await subir(p, arch('c30-truncado.xml')); e = await errs(p); ok(/no es un XML válido: el archivo puede estar incompleto o dañado \(vuelve a exportarlo/.test(e[0] || ''), 'c30: «' + e[0] + '»'); await cerrar(p);
  await subir(p, arch('c32-no-landxml.xml')); e = await errs(p); ok(/no es un LandXML: en Civil 3D expórtalo con «Exportar a LandXML»/.test(e[0] || ''), 'c32: «' + e[0] + '»'); await cerrar(p);

  // 6. Codificaciones y formas del XML que ya funcionaban
  await subir(p, arch('c28-latin1.xml')); let tx = await p.textContent('.dlg.on .mprev-h');
  ok(/Losa_cimentación_SKT-TOP-02686/.test(tx) && !/�/.test(tx), 'c28 ISO-8859-1: nombre con su tilde (' + tx + ')');
  s = await guardar(p, 'pp-oeste'); ok(/cimentación/.test(s.nombre) && !/�/.test(s.nombre), 'c28: se guarda sin «�»');
  for (const [f, desc] of [['c26-bom-utf8.xml', 'BOM UTF-8'], ['c27-utf16.xml', 'UTF-16'], ['c25-prefijo-ns.xml', 'prefijo lx:'], ['c34-sin-namespace.xml', 'sin xmlns'], ['c29-ids-salteados.xml', 'ids salteados'], ['c46-puntos-repetidos.xml', 'puntos repetidos']]) {
    await subir(p, arch(f)); av = await avisos(p);
    ok((await titulo(p)).startsWith('Subir superficie') && av.length === 0 && (await area(p)) > 0, f + ' (' + desc + '): se acepta, sin notas, área ' + await area(p));
    await cerrar(p);
  }
  await subir(p, arch('c22-caras-invisibles.xml')); a = await area(p); av = await avisos(p);
  ok(a === 60 && av.length === 0, 'c22 caras invisibles: 60 m², sin notas (' + a + ')'); s = await guardar(p, 'pp-oeste'); ok(s.cs.length > 0, 'c22: con cortes de sección');
  await subir(p, arch('c40-pedestal-2x2.xml')); a = await area(p); av = await avisos(p); ok(a === 4 && av.length === 0, 'c40 pedestal 2×2 m: 4 m² sin notas (' + a + ')');
  s = await guardar(p, 'pp-oeste'); ok(s.cs.length === 1, 'c40: 1 sección (' + s.cs.length + ')');
  await subir(p, arch('c41-tres-puntos.xml')); av = await avisos(p); ok(av.length === 0 && (await area(p)) > 0, 'c41 un triángulo: se acepta sin notas'); await cerrar(p);
  await subir(p, arch('c43-a-240m.xml')); av = await avisos(p); ok(av.length === 0, 'c43 a 240 m: se acepta sin nota de lejanía'); await cerrar(p);
  await subir(p, arch('c42-a-260m.xml')); av = await avisos(p); ok(av.some(t => /^Está a \d+ m del eje del frente/.test(t)), 'c42 a 260 m: sigue la nota «lejos del eje» con la distancia (' + av[0] + ')'); await cerrar(p);

  // 7. Desvío a «Subir base»: solo sin código en ningún nombre
  const sinCodigo = fs.readFileSync(C('c23-solo-breaklines.xml'), 'utf8').replace(/_SKT-TOP-02686/g, '');
  await subir(p, { name: 'borde-sin-codigo.xml', mimeType: 'text/xml', buffer: Buffer.from(sinCodigo) });
  tx = await titulo(p); e = await errs(p);
  ok(/No se pudo subir un archivo/.test(tx) && e.length === 1, 'sin código y falla: primero se muestran los errores (' + tx + ')');
  await cerrar(p).catch(() => {}); await quieto(p, 400);
  ok(!(await p.$('.dlg.on')) || /Subir base/.test(await titulo(p)), 'sin código: después puede ofrecerse la base (' + (await p.$('.dlg.on') ? await titulo(p) : 'nada, el contorno no es cerrado') + ')');
  if (await p.$('.dlg.on')) await cerrar(p);

  // 8. XML con eje + superficie: se avisa de la superficie
  const eje = fs.readFileSync(C('c31-eje.xml'), 'utf8'), sup = fs.readFileSync(C('c40-pedestal-2x2.xml'), 'utf8').match(/<Surfaces>[\s\S]*<\/Surfaces>/)[0];
  await subir(p, { name: 'eje-y-superficie.xml', mimeType: 'text/xml', buffer: Buffer.from(eje.replace('</LandXML>', sup + '</LandXML>')) });
  av = await avisos(p);
  ok(/Subir modelo del frente/.test(await titulo(p)) && av.some(t => /^El archivo también trae 1 superficie \(TIN\): no se suben junto con el eje\. Súbelas después de guardar el eje\.$/.test(t)), 'eje + superficie: «Subir modelo» con el aviso (' + av.join(' | ') + ')');
  await cerrar(p);

  // 9. Varios archivos con varios errores: se ven todos, cada uno con su archivo, y luego lo que sí sirvió
  await subir(p, [arch('c30-truncado.xml'), arch('c32-no-landxml.xml'), arch('c33-E-N-invertidos.xml'), arch('c23-solo-breaklines.xml'), arch('c40-pedestal-2x2.xml')]);
  e = await errs(p); tx = await titulo(p);
  ok(/No se pudieron subir 4 archivos/.test(tx) && e.length === 4, 'varios archivos: 4 errores en un diálogo (' + tx + ', ' + e.length + ')');
  ok(['c30-truncado.xml', 'c32-no-landxml.xml', 'c33-E-N-invertidos.xml', 'c23-solo-breaklines.xml'].every(n => e.some(t => t.startsWith(n))), 'cada error con su archivo');
  await p.screenshot({ path: path.join(__dirname, 'capturas', 'prueba68-errores.png') }).catch(() => {});
  await p.waitForTimeout(3500);
  ok(await p.$('.dlg.on .xml-err') !== null, 'el diálogo no desaparece solo');
  await p.click('.dlg.on [type=submit]'); await p.waitForSelector('.dlg.on .mprev-c', { timeout: 5000 }).catch(() => {});
  ok(/Subir superficie/.test(await titulo(p)), 'al cerrar, se sigue con el archivo que sí sirvió (' + await titulo(p) + ')'); await cerrar(p);

  // ---------- Sin eje (pp-este) ----------
  await irAFrente(p, 'pp-este');
  // El caso que falló en la revisión: frente sin eje y vacío; primero algo «invertido» en coordenadas locales (no se puede saber: se acepta y se guarda) y luego lo correcto (debe aceptarse también)
  await subir(p, bufXml(xmlCuadro(3400, 1200, 'Zona_SKT-TOP-02686'), 'local-1.xml')); av = await avisos(p);
  ok((await titulo(p)).startsWith('Subir superficie') && (await area(p)) === 100, 'pp-este vacío, coordenadas locales: se acepta (' + await titulo(p) + ')');
  s = await guardar(p, 'pp-este'); ok(s.pk0 === null && s.area === 100, 'pp-este local: se guarda sin progresiva');
  await subir(p, bufXml(xmlCuadro(1200, 3400, 'Zona_SKT-TOP-02686'), 'local-2.xml')); e = await errs(p);
  ok(e.length === 0 && (await titulo(p)).startsWith('Subir superficie') && (await area(p)) === 100, 'pp-este con lo anterior ya subido: la versión «corregida» también se acepta, no se compara con lo subido (' + await titulo(p) + ')'); await cerrar(p);
  await subir(p, arch('c20-pies.xml')); av = await avisos(p); a = await area(p);
  ok(av.some(t => /se convirtió a metros/.test(t)) && a > 100 && a < 140, 'pp-este c20 pies: nota y área ≈ 120 m² (' + a + '), no 1.291,7');
  s = await guardar(p, 'pp-este'); ok(s.pk0 === null && s.area > 100 && s.area < 140 && !('avisos' in s), 'pp-este c20 se guarda sin progresiva, con área ' + s.area + ' y sin «avisos»');
  await subir(p, arch('c21-sin-caras.xml')); av = await avisos(p); a = await area(p);
  ok(av.some(t => /^No trae triángulos/.test(t)) && a > 0, 'pp-este c21: misma nota y área del casco (' + a + ')'); await cerrar(p);
  // Sin eje: la regla de UTM sur (Norte de 7 cifras, Este de 6) vale con lo que haya o no haya subido en el frente
  await subir(p, arch('c33-E-N-invertidos.xml')); e = await errs(p);
  ok(e.length === 1 && /Este, Norte/.test(e[0]), 'pp-este c33 (UTM invertido, con una superficie ya subida): se rechaza por las magnitudes (' + (e[0] || '').slice(0, 60) + ')'); await cerrar(p);
  const utm = xmlCuadro(8301540, 491475);
  await subir(p, bufXml(utm, 'utm-bien.xml')); av = await avisos(p);
  ok((await titulo(p)).startsWith('Subir superficie') && (await area(p)) === 100, 'pp-este UTM correcto (Norte 7 cifras, Este 6): se acepta, área 100 m² (' + await area(p) + ')'); await cerrar(p);
  await subir(p, bufXml(xmlCuadro(491475, 8301540), 'utm-al-reves.xml')); e = await errs(p);
  ok(e.length === 1 && /utm-al-reves\.xml/.test(e[0]) && /Este, Norte: en Civil 3D exporta el LandXML normal \(Norte, Este\) y vuelve a subirlo/.test(e[0]), 'pp-este UTM al revés: se rechaza con el mismo mensaje'); await cerrar(p);
  await irAFrente(p, 'pp-este');
  await irAFrente(p, 'pp-este');
  await b.close();
  ok(errores.length === 0, 'sin errores de consola ni de la página: ' + errores.join(' | '));
})();
