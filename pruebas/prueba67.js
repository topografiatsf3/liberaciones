// Entregar a Calidad con el XML: los casos de la auditoría (pruebas/datos/xml-casos, LEEME.txt) por el diálogo de entrega.
//  · A2 código tolerante: «SKT_TOP_02686», «SKT TOP 02686», «skt-top-2686», «SKT–TOP–02686», «SKT-TOP 02686», pegado, «(1)»; «T0P» se rechaza con pista
//  · A1 código fuera del nombre: en el nombre del archivo (c07), en la descripción (c09); sin código, una sola superficie y una sola liberación (c08): aviso y «Quitar»
//  · A3 dos códigos en un nombre (c06 de una; c48 en grupo: vale para las dos y se guarda una superficie por liberación; en entregas separadas y de capas distintas ninguna pisa a la otra)
//  · A4 en grupo con una sin XML: «Entregar las 2 que tienen XML»; la otra sigue «En proceso»
//  · B1 una superficie por código (c04 y luego c47: «Reemplaza a …») y «Quitar»; un registro de dron con dos códigos lleva una por código
//  · C2 varias superficies en un archivo (c24): las sin código se ignoran sin error
//  · Errores junto a su archivo hasta que se resuelven o se quitan; B5 falla a medias; superficie que no se guarda; C5 señal colgada; C6 soltar archivos; celular
// Uso: PUERTO=8771 node pruebas/prueba67.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { supXml } = require('./xml');
const { URL, quieto, hasta } = require('./ayuda');
const OUT = path.join(__dirname, 'capturas', 'prueba67'); fs.mkdirSync(OUT, { recursive: true });
const D = f => path.join(__dirname, 'datos', f);
const C = f => ({ name: f, mimeType: 'application/xml', buffer: fs.readFileSync(D(path.join('xml-casos', f))) });
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const GAB = { uid: 'g1', email: 'gabinete@gmail.com', displayName: 'Gabinete Prueba' };
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
const store = p => p.evaluate(() => window.__fakeStore());
const lib = (id, numero, extra) => ({ actividad: 'LIB', estado: 'EP', numero, creadoPor: 'operario@gmail.com', origen: 'app', estructuraId: 'pp', subestructuraId: 'pp-oeste', elementoId: 'mt', tipoId: 'filtro1', capa: 'Capa 11', topografoId: 'GN', pkInicio: 2220, pkFin: 2260, descripcion: 'Pedestal ' + id, nombreLiberacion: 'Pedestal ' + id, fechaCampo: { __ts: Date.now() - 864e5 }, creadoEn: { __ts: Date.now() - 864e5 }, fechaLiberacion: { __ts: Date.now() - 3600e3 }, archivos: [], ...extra });
async function entrarComo(p, u) { await p.click('#btnSalir'); await p.waitForSelector('#gEntrar'); await p.evaluate(u => { window.__fakeLogin = u; }, u); await p.click('#gEntrar'); await p.waitForSelector('#nav button'); await quieto(p, 400); }
const errXml = p => p.$eval('.dlg.on #dXmlE', e => e.textContent);
const filas = p => p.$$eval('.dlg.on #dXmlL li', l => l.map(x => x.textContent.replace(/\s+/g, ' ')));
const fila = async (p, i = 0) => (await filas(p))[i] || '';
const nOk = p => p.$$eval('.dlg.on #dXmlL .xml-ok', l => l.length);
const boton = p => p.$eval('.dlg.on [type=submit]', e => e.textContent.trim());
async function subir(p, archivos) {
  await p.evaluate(() => { document.querySelector('.dlg.on #dXmlE').innerHTML = '<p>__esperando</p>'; });
  await p.setInputFiles('.dlg.on #dXml', archivos);
  await p.waitForFunction(() => { const t = document.querySelector('.dlg.on #dXmlE')?.textContent || ''; return !/__esperando|Leyendo/.test(t); }, null, { timeout: 15000 }).catch(() => {});
}
async function quitarTodo(p) { while (await p.$('.dlg.on [data-q]')) { await p.click('.dlg.on [data-q]'); } while (await p.$('.dlg.on [data-qa]')) { await p.click('.dlg.on [data-qa]'); } }
const esperarEstado = (p, ids, est) => p.waitForFunction(([ids, est]) => ids.every(id => window.__fakeStore()['liberaciones/' + id]?.estado === est), [ids, est], { timeout: 15000 }).catch(() => {});
const esperarToast = (p, re, ms = 10000) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#toast')?.textContent || ''), re.source, { timeout: ms }).then(() => true).catch(() => false);
async function abrir(p, id) {
  await p.click('[data-bt="EP"]'); await p.waitForSelector(`#blist tr[data-rid="${id}"]`);
  await p.click(`#blist tr[data-rid="${id}"] [data-a="entregar"]`); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' }); await quieto(p, 200);
}
async function cerrar(p) { await p.click('.dlg.on .dlg-a [data-x]'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 5000 }).catch(() => {}); await quieto(p, 200); }
const supsDe = (st, rid) => Object.entries(st).filter(([k, v]) => k.startsWith('superficies/') && v && v.liberacionId === rid);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::|Failed to load resource|Fallo simulado|insufficient permissions/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.goto(URL);
  const regs = { ep1: 'SKT-TOP-02686', ep2: 'SKT-TOP-02688', ep3: 'SKT-TOP-02689', ep4: 'SKT-TOP-02690', ep5: 'SKT-TOP-02691', ep6: 'SKT-TOP-02692' };
  const datos = Object.fromEntries(Object.entries(regs).map(([id, n]) => ['liberaciones/' + id, lib(id, n)]));
  datos['liberaciones/ep7'] = lib('ep7', 'SKT-TOP-02693'); datos['liberaciones/ep8'] = lib('ep8', 'SKT-TOP-02694', { capa: 'Capa 12' });
  datos['liberaciones/dr1'] = lib('dr1', 'SKT-TOP-02700', { protocolos: [{ id: 'p1', numero: 'SKT-TOP-02700', nombre: 'Zona 1' }, { id: 'p2', numero: 'SKT-TOP-02701', nombre: 'Zona 2' }] });
  await p.evaluate(([A, d]) => {
    localStorage.clear();
    localStorage.setItem('__fakeDB', JSON.stringify({ 'capas/pp-oeste': { tipos: { filtro1: { capas: [{ nombre: 'Capa 11' }, { nombre: 'Capa 12' }], noAplica: [] } } },
      'usuarios/gabinete@gmail.com': { nombre: 'Gabinete Prueba', rol: 'gabinete', activo: true }, ...d }));
    localStorage.setItem('__fakeUser', JSON.stringify(A)); localStorage.setItem('lib.panelSub', JSON.stringify('pp-oeste')); localStorage.setItem('lib.panelVista', JSON.stringify('modelo'));
  }, [ADMIN, datos]);
  await p.reload(); await p.waitForSelector('#nav button');
  await p.click('[data-v="panel"]'); await p.waitForSelector('#mBody');
  await p.setInputFiles('#mFile', D('eje-prueba.xml')); await p.waitForSelector('.dlg.on [type=submit]'); await quieto(p, 250); await p.click('.dlg.on [type=submit]');
  await p.waitForFunction(() => window.__fakeStore()['secciones/pp-oeste']);
  await entrarComo(p, GAB);
  await p.click('[data-v="bandeja"]');

  // 1. Una liberación (SKT-TOP-02686): cada caso del código
  await abrir(p, 'ep1');
  ok(/También puedes soltar el XML aquí/.test(await p.textContent('.dlg.on .xml-ent .hint')), 'la ayuda dice que se puede soltar el XML');
  // 0. Lo que viene de la lectura del XML también llega al diálogo de entrega: notas de aviso, rechazos que dicen qué hacer y codificación
  await subir(p, C('c20-pies.xml'));
  ok(await nOk(p) === 1 && /viene en pies/.test(await fila(p)) && (await errXml(p)) === '', `un XML en pies se acepta convertido a metros, con su nota: ${(await fila(p)).slice(0, 160)}`);
  await quitarTodo(p); await subir(p, C('c33-E-N-invertidos.xml'));
  ok(await nOk(p) === 0 && /Este, Norte/.test(await errXml(p)) && /Civil 3D/.test(await errXml(p)), `Este y Norte invertidos: no se acepta y dice qué hacer: ${(await errXml(p)).slice(0, 200)}`);
  await quitarTodo(p); await subir(p, C('c21-sin-caras.xml'));
  ok(await nOk(p) === 1 && /No trae triángulos/.test(await fila(p)), 'sin triángulos: se acepta con la nota de aviso');
  await quitarTodo(p); await subir(p, C('c45-pasa-fin-eje.xml'));
  ok(await nOk(p) === 1 && /queda fuera del eje/.test(await fila(p)), 'pasa del final del eje: se acepta con la nota del tramo que queda fuera');
  await quitarTodo(p); await subir(p, C('c28-latin1.xml'));
  ok(await nOk(p) === 1 && !/�/.test(await fila(p)) && /ó|í|á|é|ú|ñ/.test(await fila(p)), `un XML en ISO-8859-1 conserva sus tildes: ${(await fila(p)).slice(0, 120)}`);
  await quitarTodo(p);
  const acepta = [['c01-guion-bajo.xml', 'Pedestal_SKT_TOP_02686'], ['c02-espacios.xml', 'Pedestal SKT TOP 02686'], ['c03-minusculas-sin-ceros.xml', 'pedestal skt-top-2686'], ['c04-copia-1.xml', 'Pedestal_SKT-TOP-02686 (1)'],
    ['c05-raya-larga.xml', 'Pedestal_SKT–TOP–02686'], ['c11-pegado.xml', 'PedestalSKT-TOP-02686rev2'], ['c12-guion-espacio.xml', 'Pedestal SKT-TOP 02686']];
  for (const [f, nombre] of acepta) {
    await subir(p, C(f)); const t = await fila(p);
    ok((await errXml(p)) === '' && t.includes('✓ ' + nombre) && t.includes(f) && !/Falta XML/.test(t), `${f.slice(0, 3)} se acepta: «${t.slice(0, 120)}»`);
    await quitarTodo(p);
  }
  ok(/SKT-TOP-02686\s*Falta XML/.test(await fila(p)) && await boton(p) === 'Entregar', '«Quitar» deja la fila en «Falta XML»');
  await subir(p, C('c06-dos-codigos.xml'));
  ok(/✓ Zona_SKT-TOP-02688_SKT-TOP-02686/.test(await fila(p)) && /También trae SKT-TOP-02688, que no es de esta entrega\./.test(await fila(p)) && (await errXml(p)) === '', 'c06 dos códigos: vale para la que se entrega, con nota del otro');
  await quitarTodo(p);
  await subir(p, C('c07 SKT-TOP-02686 pedestal.xml'));
  ok(/✓ Surface1/.test(await fila(p)) && /El código se tomó del nombre del archivo: la superficie se llama «Surface1»\./.test(await fila(p)) && (await errXml(p)) === '', 'c07 código en el nombre del archivo: se acepta con nota');
  await quitarTodo(p);
  await subir(p, C('c09-codigo-en-desc.xml'));
  ok(/✓ Superficie liberada/.test(await fila(p)) && /El código se tomó de la descripción de la superficie «Superficie liberada»\./.test(await fila(p)), 'c09 código en la descripción: se acepta con nota');
  await quitarTodo(p);
  await subir(p, C('c08-sin-codigo-una-sola.xml'));
  ok(/✓ Pedestal post vaciado/.test(await fila(p)) && (await p.$eval('.dlg.on #dXmlL .xml-aviso', e => e.textContent)) === 'Esta superficie no trae el código SKT-TOP-02686 en el nombre. Se entrega como la de esta liberación; si no lo es, quítala.', 'c08 sin código (una sola superficie, una sola liberación): se acepta con el aviso en su fila');
  await subir(p, supXml(null, 'otra-sin-codigo.xml'));
  ok(/SKT-TOP-02686 ya tiene su XML \(c08-sin-codigo-una-sola\.xml\)\. No se usa/.test(await errXml(p)) && await nOk(p) === 1, 'otra superficie sin código no reemplaza a la que ya tiene: lo explica');
  await quitarTodo(p);
  await subir(p, C('c10-cero-por-O.xml'));
  const e10 = await errXml(p);
  ok(/c10-cero-por-O\.xml/.test(e10) && /«Pedestal_SKT-T0P-02686» no trae un código válido: ¿un cero en lugar de la O en «TOP»\? Corrige el nombre en Civil 3D/.test(e10) && /Falta XML/.test(await fila(p)), 'c10 «T0P» se rechaza con la pista del cero: «' + e10.slice(0, 140) + '»');
  await subir(p, supXml('SKT-TOP-02688', 'otra.xml'));
  const e2 = await errXml(p);
  ok(/c10-cero-por-O\.xml/.test(e2) && /otra\.xml/.test(e2) && /La superficie «2\+220_2\+260_STN F1_SKT-TOP-02688» es SKT-TOP-02688, que no es de la liberación que entregas \(SKT-TOP-02686\)\. No se acepta: sube el XML de SKT-TOP-02686 o, si el código está mal, corrígelo en Civil 3D\./.test(e2), 'los errores se quedan junto a cada archivo (c10 y otra.xml a la vez)');
  await p.click('.dlg.on [data-qa="0"]');
  ok(!/c10-cero-por-O/.test(await errXml(p)) && /otra\.xml/.test(await errXml(p)), '«Quitar» en un archivo con error lo saca de la lista');
  await subir(p, C('c24-varias-superficies.xml'));
  const t24 = await fila(p);
  ok(/✓ Pedestal_SKT-TOP-02686/.test(t24) && /Se ignoraron 2 superficies sin código: EG_terreno, Diseno_F1\./.test(t24) && (await errXml(p)) === '', 'c24 varias superficies: acepta la de la liberación, ignora las otras en gris y, ya resuelto, se va el error anterior');
  const gris = await p.$eval('.dlg.on #dXmlL .xml-nota', e => getComputedStyle(e).color), rojo = await p.$eval('.dlg.on #dXmlE', e => getComputedStyle(e).color);
  ok(gris !== rojo, 'la nota de las ignoradas no va en rojo (' + gris + ')');
  await quitarTodo(p);
  await subir(p, C('c04-copia-1.xml')); await subir(p, C('c47-otro-nombre-mismo-codigo.xml'));
  const t47 = await fila(p);
  ok(await nOk(p) === 1 && /✓ Pedestal_SKT-TOP-02686_rev2/.test(t47) && /Reemplaza a «Pedestal_SKT-TOP-02686 \(1\)» \(c04-copia-1\.xml\)\./.test(t47), 'c04 + c47: una superficie por código, la última reemplaza y lo dice: «' + t47.slice(0, 160) + '»');
  await p.screenshot({ path: path.join(OUT, '1-una.png') });
  await cerrar(p);
  // Al volver a abrir no queda nada de antes
  await abrir(p, 'ep1');
  ok(/SKT-TOP-02686\s*Falta XML/.test(await fila(p)) && (await errXml(p)) === '', 'al volver a abrir el diálogo empieza limpio');
  await cerrar(p);

  // 2. En grupo con c48 (02686 y 02688) y una sin XML (02689): se entregan las dos que lo tienen
  await p.click('[data-bt="EP"]'); await p.waitForSelector('#blist tr[data-rid="ep3"]');
  for (const id of ['ep1', 'ep2', 'ep3']) await p.click(`#blist tr[data-rid="${id}"] [data-sel]`);
  await p.click('[data-bk="entregar"]'); await p.waitForSelector('.dlg.on #dXml', { state: 'attached' }); await quieto(p, 200);
  ok((await filas(p)).length === 3 && /Puedes elegir varios XML a la vez o soltarlos aquí/.test(await p.textContent('.dlg.on .xml-ent .hint')), 'el diálogo del grupo lista las 3');
  await p.click('.dlg.on [type=submit]'); await esperarToast(p, /Faltan 3 XML/);
  ok(!!(await p.$('.dlg.on')) && /Faltan 3 XML: SKT-TOP-02686, SKT-TOP-02688, SKT-TOP-02689\. Súbelos con «Subir XML»\./.test(await p.textContent('#toast')), 'si faltan todas, sigue sin dejar entregar');
  await subir(p, supXml(null, 'sin-codigo-grupo.xml'));
  ok(/no trae código SKT-TOP y entregas 3 liberaciones: no se sabe de cuál es\. En Civil 3D ponle el código en el nombre/.test(await errXml(p)), 'en grupo, una superficie sin código no se adivina: dice qué hacer');
  await subir(p, C('c48-dos-codigos-grupo.xml'));
  let fs3 = await filas(p);
  ok(/SKT-TOP-02686\s*✓ Zona_SKT-TOP-02686_SKT-TOP-02688/.test(fs3[0]) && /SKT-TOP-02688\s*✓ Zona_SKT-TOP-02686_SKT-TOP-02688/.test(fs3[1]), 'c48: la superficie con los dos códigos vale para las dos');
  ok(/SKT-TOP-02689\s*Falta XML\s*No se entrega: sigue «En proceso» hasta que subas su XML\./.test(fs3[2]), 'la que no tiene XML dice que no se entrega y sigue en proceso');
  ok(await boton(p) === 'Entregar las 2 que tienen XML', 'el botón dice «Entregar las 2 que tienen XML»');
  ok(/sin-codigo-grupo\.xml/.test(await errXml(p)), 'el error de antes sigue a la vista mientras falte una');
  await p.screenshot({ path: path.join(OUT, '2-grupo-parcial.png') });
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['ep1', 'ep2'], 'EC');
  ok(await esperarToast(p, /2 entregadas a Calidad · 1 sin XML sigue en proceso/), 'el aviso dice cuántas se entregaron y que una sigue en proceso');
  await p.waitForSelector('#dEnt', { timeout: 8000 }).catch(() => {}); if (await p.$('#dEnt')) { await p.click('.dlg.on [data-x]:not(.dlg-x)'); await quieto(p, 300); }
  let st = await store(p);
  const x1 = st['liberaciones/ep1'].xmlEntrega, x2 = st['liberaciones/ep2'].xmlEntrega;
  ok(st['liberaciones/ep3'].estado === 'EP' && !st['liberaciones/ep3'].xmlEntrega, 'SKT-TOP-02689 sigue «En proceso» y sin XML');
  ok(x1.length === 1 && x2.length === 1 && x1[0].codigo === 'SKT-TOP-02686' && x2[0].codigo === 'SKT-TOP-02688' && x1[0].archivo === 'c48-dos-codigos-grupo.xml' && x1[0].supId && x2[0].supId && x1[0].supId !== x2[0].supId, 'cada una guarda su código y apunta a su propia superficie');
  const s1 = supsDe(st, 'ep1'), s2 = supsDe(st, 'ep2');
  ok(s1.length === 1 && s2.length === 1 && s1[0][0] === 'superficies/' + x1[0].supId && s2[0][0] === 'superficies/' + x2[0].supId && s1[0][1].codigo === 'SKT-TOP-02686' && s2[0][1].codigo === 'SKT-TOP-02688' && s1[0][1].area > 0 && s2[0][1].area > 0, 'c48: un documento de superficie por liberación, cada uno con su código y su liberacionId');

  // 2b. Lo mismo en entregas separadas y de capas distintas: la segunda no pisa a la primera
  await abrir(p, 'ep7');
  const c48b = { name: 'c48-b.xml', mimeType: 'application/xml', buffer: Buffer.from(C('c48-dos-codigos-grupo.xml').buffer.toString().replace(/02686/g, '02693').replace(/02688/g, '02694')) };
  await subir(p, c48b); await p.waitForSelector('.dlg.on .xml-ok');
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['ep7'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  await abrir(p, 'ep8'); await subir(p, c48b); await p.waitForSelector('.dlg.on .xml-ok');
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['ep8'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  st = await store(p); const s7 = supsDe(st, 'ep7'), s8 = supsDe(st, 'ep8'), y7 = st['liberaciones/ep7'].xmlEntrega[0], y8 = st['liberaciones/ep8'].xmlEntrega[0];
  ok(s7.length === 1 && s8.length === 1 && y7.supId !== y8.supId && s7[0][0] === 'superficies/' + y7.supId && s8[0][0] === 'superficies/' + y8.supId, 'entregas separadas: dos superficies, cada registro apunta a la suya');
  ok(s7[0][1].codigo === 'SKT-TOP-02693' && s7[0][1].capa === 'Capa 11' && s7[0][1].area > 0 && s8[0][1].codigo === 'SKT-TOP-02694' && s8[0][1].capa === 'Capa 12' && y7.grupo !== y8.grupo, 'la primera conserva su código, su capa (' + s7[0][1].capa + ') y su área tras entregar la segunda (capa ' + s8[0][1].capa + ')');

  // 3. B5: se guarda la superficie y falla el registro
  await abrir(p, 'ep3');
  await subir(p, supXml('SKT-TOP-02689', 'b5.xml')); await p.waitForSelector('.dlg.on .xml-ok');
  await p.evaluate(() => { window.__fakeFallar = rutas => rutas.some(r => r.startsWith('liberaciones/')); });
  await p.click('.dlg.on [type=submit]');
  await hasta(p, () => /el registro no/.test(document.querySelector('.dlg.on #dXmlE')?.textContent || ''), null, 10000);
  st = await store(p);
  ok(/La superficie ya quedó guardada en el Modelo 2D; el registro no\. Pulsa «Entregar» otra vez \(la superficie se reemplaza, no se duplica\)\./.test(await errXml(p)) && !!(await p.$('.dlg.on')), 'falla a medias: el diálogo lo dice y se queda abierto');
  ok(/La superficie ya quedó guardada; el registro no: /.test(await p.textContent('#toast')), 'el aviso dice lo mismo: «' + (await p.textContent('#toast')) + '»');
  ok(st['liberaciones/ep3'].estado === 'EP' && supsDe(st, 'ep3').length === 1, 'el registro sigue en proceso y la superficie ya está');
  await p.evaluate(() => { window.__fakeFallar = null; });
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['ep3'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  st = await store(p); const s3 = supsDe(st, 'ep3');
  ok(st['liberaciones/ep3'].estado === 'EC' && s3.length === 1 && s3[0][1].v === 2 && st['liberaciones/ep3'].xmlEntrega[0].supId === s3[0][0].slice(12), 'al reintentar se entrega y la superficie se reemplaza (una sola, versión 2)');

  // 4. No se guarda la superficie (sin permiso) y luego señal colgada (navigator.onLine sigue en true)
  await abrir(p, 'ep4');
  await subir(p, supXml('SKT-TOP-02690', 'c5.xml')); await p.waitForSelector('.dlg.on .xml-ok');
  await p.evaluate(() => { window.__fakeNegar = true; });
  await p.click('.dlg.on [type=submit]');
  await hasta(p, () => /No se guardó nada/.test(document.querySelector('.dlg.on #dXmlE')?.textContent || ''), null, 10000);
  ok(/No se guardó nada \(ni la superficie ni el registro\)\. Revisa la señal y pulsa «Entregar» otra vez\./.test(await errXml(p)), 'si no se guarda la superficie, el diálogo lo dice y no se toca el registro');
  st = await store(p); ok(st['liberaciones/ep4'].estado === 'EP' && supsDe(st, 'ep4').length === 0, 'nada guardado');
  await p.evaluate(() => { window.__fakeNegar = false; window.__fakeOffline = true; });
  ok(await p.evaluate(() => navigator.onLine), 'navigator.onLine sigue en true');
  await p.click('.dlg.on [type=submit]');
  ok(await esperarToast(p, /Guardando la superficie… la señal está lenta\. No cierres la app hasta que termine\./, 12000), 'con la señal colgada, a los 8 s avisa que sigue guardando');
  await p.screenshot({ path: path.join(OUT, '3-senal-lenta.png') });
  await p.evaluate(() => window.__fakeGoOnline());
  await esperarEstado(p, ['ep4'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  ok((await store(p))['liberaciones/ep4'].estado === 'EC', 'al volver la señal se completa la entrega');
  await quieto(p, 300);

  // 5. Sin código en el nombre: lo que se guarda
  await abrir(p, 'ep5');
  await subir(p, C('c07 SKT-TOP-02686 pedestal.xml'));
  ok(/El archivo es SKT-TOP-02686 \(su superficie «Surface1» no trae código\), que no es de la liberación que entregas \(SKT-TOP-02691\)\./.test(await errXml(p)), 'c07 con otra liberación: el código del archivo no es el suyo');
  await subir(p, C('c08-sin-codigo-una-sola.xml')); await p.waitForSelector('.dlg.on .xml-ok');
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['ep5'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  st = await store(p); const x5 = st['liberaciones/ep5'].xmlEntrega[0], s5 = st['superficies/' + x5.supId] || {};
  ok(x5.codigo === 'SKT-TOP-02691' && x5.archivo === 'c08-sin-codigo-una-sola.xml' && x5.superficie === 'Pedestal post vaciado' && x5.codigoEn === 'ninguno' && /02691/.test(x5.supId), 'xmlEntrega lleva el código de la liberación, «codigoEn: ninguno» y un id con el código (' + x5.supId + ')');
  ok(s5.codigo === 'SKT-TOP-02691' && s5.liberacionId === 'ep5' && s5.nombre === 'Pedestal post vaciado', 'la superficie queda con el código de la liberación');

  // 6. Soltar archivos sobre el diálogo y fuera de él
  await abrir(p, 'ep6');
  const xml6 = supXml('SKT-TOP-02692', 'soltado.xml').buffer.toString(), xml6b = supXml('SKT-TOP-02688', 'ajeno.xml').buffer.toString();
  const soltar = (sel, archivos) => p.evaluate(([sel, archivos]) => {
    const dt = new DataTransfer(); archivos.forEach(([n, t]) => dt.items.add(new File([t], n, { type: n.endsWith('.xml') ? 'application/xml' : 'image/png' })));
    const el = document.querySelector(sel), ov = new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }); el.dispatchEvent(ov);
    const resaltado = !!document.querySelector('.dlg.on .xml-ent.soltar');
    const dr = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }); el.dispatchEvent(dr);
    return { over: ov.defaultPrevented, drop: dr.defaultPrevented, resaltado };
  }, [sel, archivos]);
  const r6 = await soltar('.dlg.on .xml-ent', [['soltado.xml', xml6], ['ajeno.xml', xml6b], ['foto.png', 'x']]);
  await p.waitForFunction(() => document.querySelector('.dlg.on .xml-ok') && !/Leyendo/.test(document.querySelector('.dlg.on #dXmlE').textContent), null, { timeout: 10000 }).catch(() => {});
  const e6 = await errXml(p);
  ok(r6.over && r6.drop && r6.resaltado && /✓ 2\+220_2\+260_STN F1_SKT-TOP-02692/.test(await fila(p)) && /soltado\.xml/.test(await fila(p)), 'soltar varios archivos en la zona: se leen (la zona se resalta)');
  ok(/ajeno\.xml/.test(e6) && /foto\.png/.test(e6) && /No es un XML\. Sube el LandXML que exportaste de Civil 3D\./.test(e6), 'los que no valen quedan con su error: «' + e6.slice(0, 200) + '»');
  const fuera = await p.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File(['x'], 'x.xml')); const ev = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }); document.body.dispatchEvent(ev); const ov = new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }); document.body.dispatchEvent(ov); return ev.defaultPrevented && ov.defaultPrevented; });
  ok(fuera, 'soltar un archivo fuera del diálogo no deja que el navegador lo abra');
  await p.screenshot({ path: path.join(OUT, '4-soltar.png') });

  // 7. Celular: filas con notas, «Quitar» y errores sin desbordes y con objetivos de 44 px
  await subir(p, C('c06-dos-codigos.xml'));
  await p.setViewportSize({ width: 375, height: 812 }); await quieto(p, 300);
  const m = await p.evaluate(() => { const d = document.querySelector('.dlg.on'), dl = d.querySelector('.dlg-box').getBoundingClientRect(); const qs = [...d.querySelectorAll('.xml-q')].map(b => b.getBoundingClientRect());
    const sale = [...d.querySelectorAll('.xml-l *, .xml-err *, .xml-ent .upbtn')].filter(e => e.getBoundingClientRect().right > dl.right + 1).length;
    return { doc: document.documentElement.scrollWidth, sw: d.querySelector('.dlg-c').scrollWidth, cw: d.querySelector('.dlg-c').clientWidth, sale, q: qs.length, qMin: Math.min(...qs.map(r => Math.min(r.height, r.width))), up: Math.round(d.querySelector('.xml-ent .upbtn').getBoundingClientRect().height), ok: Math.round(d.querySelector('[type=submit]').getBoundingClientRect().height) }; });
  ok(m.doc <= 375 && m.sw <= m.cw + 1 && m.sale === 0 && m.q >= 2 && m.qMin >= 44 && m.up >= 44 && m.ok >= 44, 'celular 375×812: sin desbordes y con objetivos de 44 px ' + JSON.stringify(m));
  await p.screenshot({ path: path.join(OUT, '5-celular.png') });
  await p.setViewportSize({ width: 1440, height: 900 }); await quieto(p, 300);
  await cerrar(p);
  const tras = await p.evaluate(() => { const ev = new DragEvent('drop', { dataTransfer: new DataTransfer(), bubbles: true, cancelable: true }); ev.dataTransfer.items.add(new File(['x'], 'x.xml')); document.body.dispatchEvent(ev); return ev.defaultPrevented; });
  ok(!tras, 'con el diálogo cerrado, la página deja de interceptar lo que se suelta');

  // 8. Registro de dron con dos códigos: una superficie por cada código
  await abrir(p, 'dr1');
  ok(/SKT-TOP-02700, SKT-TOP-02701\s*Falta XML/.test(await fila(p)), 'el registro de dron lista sus dos códigos');
  await subir(p, [supXml('SKT-TOP-02700', 'z1.xml'), supXml('SKT-TOP-02701', 'z2.xml')]);
  ok(await nOk(p) === 2 && (await errXml(p)) === '', 'un XML por código: se aceptan los dos');
  await subir(p, supXml('SKT-TOP-02700', 'z1-bis.xml'));
  ok(await nOk(p) === 2 && /Reemplaza a «2\+220_2\+260_STN F1_SKT-TOP-02700» \(z1\.xml\)\./.test(await fila(p)), 'otro XML del mismo código reemplaza solo al de ese código');
  await p.click('.dlg.on [type=submit]'); await esperarEstado(p, ['dr1'], 'EC'); await p.waitForSelector('.dlg.on', { state: 'detached', timeout: 10000 }).catch(() => {});
  st = await store(p); const xd = st['liberaciones/dr1'].xmlEntrega;
  ok(xd.length === 2 && xd.map(x => x.codigo).join() === 'SKT-TOP-02700,SKT-TOP-02701' && xd[0].archivo === 'z1-bis.xml' && supsDe(st, 'dr1').length === 2, 'se guardan dos superficies, una por código');

  ok(errores.length === 0, 'sin errores de consola ni de la página: ' + errores.join(' | '));
  await b.close();
})();
