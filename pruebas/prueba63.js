// Exportar a Excel con filtros, columnas a elegir y Dashboard:
// (A) Columnas: las fijas salen siempre (marcadas y bloqueadas), las opcionales se eligen y se recuerdan por persona (también tras recargar)
// (B) Ajustes → Exportar: fechas, estructura → frente, tipo, estado (varios) y actividad; el contador se sabe al leer y luego cuenta
//     sin volver a leer; Excel y los dos CSV con los mismos filtros (cuentas comprobadas contra la base)
// (C) Registros → «Excel»: diálogo con cuántos y qué filtros, columnas, Escape cierra sin bajar nada, «Descargar» baja con esas columnas;
//     la selección sigue de un clic con la elección guardada
// (D) El libro: hojas (datos, Dashboard, Tabla dinámica, Resumen), fórmulas con su valor guardado y esos valores iguales a los datos
//     (general, por estado, por mes, por frente × estado, por tipo), tabla dinámica y 2 gráficos, textos con «=» como texto
// (E) Tamaños: 1, 120 y 5.000 registros (tiempo de armado) · (F) celular: sin desplazamiento lateral y casillas de 44 px
// Uso: PUERTO=8771 node pruebas/prueba63.js     (los .xlsx quedan en pruebas/capturas/prueba63 para revisarlos en Excel con excel-com.ps1)
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const { URL } = require('./ayuda'); const filasXlsx = require('./xlsx');
const OUT = path.join(__dirname, 'capturas', 'prueba63'); fs.mkdirSync(OUT, { recursive: true });
const ADMIN = { uid: 'a1', email: 'brandonkluivertvillegasfranco@gmail.com', displayName: 'Brandon Villegas' };
const errores = [];
const ok = (c, m) => { if (!c) { console.log('FALLA:', m); process.exitCode = 1; } else console.log('ok  -', m); return !!c; };
// La app con un gancho para armar el libro sin pasar por la pantalla (tamaños grandes)
const H = (() => { const t = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), i = t.indexOf('<script type="module">'), j = t.indexOf('</script>', i);
  return t.slice(0, j) + '\nwindow.__X = { libroRegistros, S };\n' + t.slice(j); })();

const ahora = Date.now(), dia = 864e5;
const SUBS = ['pp-oeste', 'pp-este', 'dq-1'], TIPOS = ['filtro1', 'filtro2', 'masivo'], ESTS = ['PT', 'EP', 'EC', 'OB', 'RE', 'EC', 'EP', 'EC', 'NA'];
function reg(i) {
  const sub = SUBS[i % 3], estado = ESTS[(i * 5 + Math.floor(i / 9)) % 9], lev = estado === 'NA', fc = ahora - (i % 55) * dia - 3 * 36e5, con = ['EP', 'EC'].includes(estado);
  return { actividad: lev ? 'LEV' : 'LIB', creadoPor: 'operario@gmail.com', creadoNombre: 'Pedro Operario', origen: 'app', estructuraId: sub === 'dq-1' ? 'dq' : 'pp', subestructuraId: sub, elementoId: lev ? '' : 'mt', tipoId: lev ? '' : TIPOS[Math.floor(i / 3) % 3],
    capa: lev ? '' : 'Capa ' + (1 + i % 4), topografoId: 'GN', equipo: i % 2 ? 'ET' : 'GNSS', estado, numero: con ? 'SKT-TOP-' + String(1000 + i).padStart(5, '0') : '',
    descripcion: i % 17 === 0 ? '=HYPERLINK("http://x","clic") ' + i : 'Liberación ' + i, observaciones: i % 5 === 0 ? 'Obs ' + i : '', pkInicio: 100 + i * 10, pkFin: 100 + i * 10 + 20 + (i % 3) * 5,
    fechaCampo: { __ts: fc }, creadoEn: { __ts: fc }, ...(con ? { fechaLiberacion: { __ts: fc + dia } } : {}), ...(estado === 'EC' ? { fechaEntrega: { __ts: fc + 3 * dia }, numeroCargo: 'C-' + i } : {}), archivos: [] };
}
const N = 120;
const DB = () => {
  const d = {
    'usuarios/operario@gmail.com': { nombre: 'Pedro Operario', rol: 'operario', topografoId: 'GN', activo: true },
    'config/general': { obra: 'Prueba', prefijo: 'SKT-TOP-', digitos: 5, zona: 'America/Lima', resumenV: 2 }, 'contadores/skt': { ultimo: 2000 },
    'listas/tipos': { items: [['filtro1', 'Relleno filtro 1'], ['filtro2', 'Relleno filtro 2'], ['masivo', 'Relleno masivo']].map(([id, nombre], i) => ({ id, nombre, elementoId: 'mt', orden: i + 1, enGrafico: true })) },
    'listas/elementos': { items: [{ id: 'mt', nombre: 'Movimiento de tierras' }] }, 'listas/topografos': { items: [{ id: 'GN', nombre: 'Gabriel Nuñez' }] },
    'listas/estructuras': { items: [{ id: 'pp', nombre: 'Presa Principal', subs: [{ id: 'pp-oeste', nombre: 'Presa Principal Oeste', pkMin: 0, pkMax: 3000 }, { id: 'pp-este', nombre: 'Presa Principal Este', pkMin: 0, pkMax: 3000 }] }, { id: 'dq', nombre: 'Dique', subs: [{ id: 'dq-1', nombre: 'Dique 1', pkMin: 0, pkMax: 3000 }] }] }
  };
  for (let i = 0; i < N; i++) d['liberaciones/r' + String(i).padStart(3, '0')] = reg(i);
  // Un levantamiento con dron con 2 códigos (uno por protocolo) y uno eliminado (no se exporta)
  d['liberaciones/drn1'] = { ...reg(2), actividad: 'DRN', tipoId: '', capa: '', estado: 'EP', numero: 'SKT-TOP-09001', protocolos: [{ numero: 'SKT-TOP-09001', nombre: 'Protocolo A' }, { numero: 'SKT-TOP-09002', nombre: 'Protocolo B' }], descripcion: 'Dron con dos protocolos' };
  d['liberaciones/x1'] = { ...reg(4), estado: 'X', descripcion: 'Eliminado' };
  return d;
};
const vivos = () => Object.entries(DB()).filter(([k, r]) => k.startsWith('liberaciones/') && r.estado !== 'X').map(([, r]) => r);

// Lee las partes de un .xlsx guardado sin comprimir
function partes(f) {
  const b = fs.readFileSync(f), o = {}; let i = 0;
  while (b.readUInt32LE(i) === 0x04034b50) { const t = b.readUInt32LE(i + 18), nl = b.readUInt16LE(i + 26), el = b.readUInt16LE(i + 28), nom = b.slice(i + 30, i + 30 + nl).toString('utf8'); o[nom] = b.slice(i + 30 + nl + el, i + 30 + nl + el + t).toString('utf8'); i += 30 + nl + el + t; }
  return o;
}
const des = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
// Celdas de una hoja: { A1: { f, v, t } }
function celdas(xml) {
  const o = {}; for (const [, ref, at, cu] of xml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const f = (cu || '').match(/<f>([\s\S]*?)<\/f>/), v = (cu || '').match(/<v>([\s\S]*?)<\/v>/), t = (cu || '').match(/<t[^>]*>([\s\S]*?)<\/t>/);
    o[ref] = { f: f ? des(f[1]) : null, v: v ? des(v[1]) : t ? des(t[1]) : null, tipo: (at.match(/t="(\w+)"/) || [])[1] }; }
  return o;
}
// Lo que dice el Dashboard: secciones con sus filas [{ a, b, c, … }]
function dashboard(xml) {
  const c = celdas(xml), filas = {}; for (const ref in c) { const [, l, n] = ref.match(/([A-Z]+)(\d+)/); (filas[n] ||= {})[l] = c[ref]; }
  const sec = {}; let act = null;
  Object.keys(filas).map(Number).sort((a, b) => a - b).forEach(n => { const f = filas[n], a = f.A?.v; if (a && (!f.B || (f.B.v == null && !f.B.f)) && /^(General|Por )/.test(a)) { act = a; sec[act] = []; } else if (act && a != null && f.B) sec[act].push(f); });
  return { c, sec };
}
const num = x => x == null || x === '' ? 0 : +x;
async function abrir(b, o = {}) {
  const ctx = await b.newContext({ viewport: o.vp || { width: 1366, height: 900 }, acceptDownloads: true, serviceWorkers: 'block', ...(o.cel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.route(/gstatic\.com\/firebasejs\/.*\/(firebase-[a-z]+\.js)/, r => { const f = r.request().url().match(/(firebase-[a-z]+\.js)/)[1]; r.fulfill({ path: path.join(__dirname, 'fake', f), contentType: 'application/javascript' }); });
  await ctx.route(/fonts\./, r => r.abort());
  await ctx.route(u => u.pathname === '/' || u.pathname === '/index.html', r => r.fulfill({ body: H, contentType: 'text/html; charset=utf-8' }));
  const p = await ctx.newPage();
  p.on('pageerror', e => { errores.push(e.message); console.log('PAGEERROR', e.message); });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|fonts|net::|Failed to load resource/.test(m.text())) { errores.push(m.text()); console.log('CONSOLE', m.text()); } });
  await p.goto(URL);
  if (!o.mantener) await p.evaluate(([d, u]) => { localStorage.clear(); localStorage.setItem('__fakeDB', JSON.stringify(d)); localStorage.setItem('__fakeUser', JSON.stringify(u)); }, [DB(), ADMIN]);
  await p.reload(); await p.waitForSelector('#nav button'); await p.waitForTimeout(800);
  return { ctx, p };
}
const ir = async (p, v) => { await p.evaluate(v => (document.querySelector(`#nav [data-v="${v}"]`) || document.querySelector(`[data-v="${v}"]:not([hidden])`)).click(), v); await p.waitForTimeout(500); };
const ajExp = async p => { await ir(p, 'ajustes'); await p.evaluate(() => document.querySelector('[data-tab="exportar"]').click()); await p.waitForSelector('#xXl'); };
const bajar = async (p, accion, nombre) => { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), accion()]); const f = path.join(OUT, nombre || dl.suggestedFilename()); await dl.saveAs(f); return { f, nombre: dl.suggestedFilename() }; };
const CLAVE = 'lib.xlCols.' + ADMIN.email;

// Revisa un libro: hojas, datos y que cada número guardado del Dashboard sea el de los datos
function revisarLibro(f, et, esperado) {
  const P = partes(f), wb = P['xl/workbook.xml'] || '';
  const hojas = [...wb.matchAll(/<sheet name="([^"]+)"/g)].map(m => des(m[1]));
  ok(hojas.length === 4 && /^(Liberaciones|Registros)$/.test(hojas[0]) && hojas[1] === 'Dashboard' && hojas[2] === 'Tabla dinámica' && hojas[3] === 'Resumen' && /activeTab="1"/.test(wb), `${et}: hojas ${hojas.join(' · ')} y abre en el Dashboard`);
  const datos = filasXlsx(f), iC = datos.findIndex(r => r && r[0] === 'N°'), cab = datos[iC] || [], filas = datos.slice(iC + 1).filter(r => r && r.length);
  const col = t => cab.indexOf(t), n = filas.length;
  if (esperado != null) ok(n === esperado, `${et}: ${n} filas de datos (esperadas ${esperado})`);
  const fijas = ['N°', 'Código', 'Estado', 'Fecha de liberación', 'Estructura', 'Frente', 'Tipo de liberación', 'Capa', 'PK inicio', 'PK fin', 'Descripción'];
  ok(fijas.every(t => col(t) >= 0), `${et}: trae las 11 columnas fijas`);
  // Columnas de apoyo ocultas al final (dentro del filtro)
  const s1 = P['xl/worksheets/sheet1.xml'], iVis = col('Dashboard: visible');
  ok(iVis > 0 && /hidden="1"/.test(s1) && new RegExp(`<autoFilter ref="A${iC + 1}:[A-Z]+${iC + 1 + n}"/>`).test(s1) && /N\(SUBTOTAL\(103,\$A\d+\)\)/.test(s1), `${et}: columna «visible» oculta con SUBTOTAL y el filtro la abarca`);
  const D = dashboard(P['xl/worksheets/sheet2.xml'] || ''), S = D.sec, gen = Object.fromEntries((S.General || []).map(f => [f.A.v, f.B]));
  const est = {}; filas.forEach(r => { est[r[col('Estado')]] = (est[r[col('Estado')]] || 0) + 1; });
  const cods = new Set(filas.flatMap(r => (r[col('Código')] || '').split(', ').filter(Boolean)));
  ok(num(gen[Object.keys(gen)[0]]?.v) === n && /^SUM\(/.test(gen[Object.keys(gen)[0]]?.f || ''), `${et}: General · total ${gen[Object.keys(gen)[0]]?.v} con fórmula ${gen[Object.keys(gen)[0]]?.f?.slice(0, 40)}`);
  ok(num(gen['Códigos (protocolos)']?.v) === cods.size && /SUMIFS/.test(gen['Códigos (protocolos)']?.f || ''), `${et}: General · códigos únicos ${gen['Códigos (protocolos)']?.v} = ${cods.size}`);
  const fr = new Set(filas.map(r => r[col('Frente')]).filter(Boolean));
  ok(num(gen.Frentes?.v) === fr.size && /COUNTIF/.test(gen.Frentes?.f || ''), `${et}: General · ${gen.Frentes?.v} frentes`);
  const porE = (S['Por estado'] || []).filter(f => f.A.v !== 'Estado' && f.A.v !== 'Total');
  ok(porE.length === Object.keys(est).length && porE.every(f => num(f.B.v) === est[f.A.v] && /COUNTIFS/.test(f.B.f) && /REPT/.test(f.D?.f || '')), `${et}: Por estado igual a los datos: ${porE.map(f => f.A.v + ' ' + f.B.v).join(', ')}`);
  const orden = ['Pendiente topografía', 'En proceso', 'Entregado a Calidad', 'Observado', 'Rechazado', 'No lleva código', 'Eliminado'].filter(t => est[t]);
  ok(JSON.stringify(porE.map(f => f.A.v)) === JSON.stringify(orden), `${et}: los estados en el orden de la app`);
  const mes = (S['Por mes'] || []).filter(f => f.A.v !== 'Mes' && f.A.v !== 'Total'), totMes = (S['Por mes'] || []).find(f => f.A.v === 'Total');
  const nFc = filas.filter(r => r[col('Fecha de liberación')]).length;
  ok(mes.length >= 1 && mes.reduce((t, f) => t + num(f.B.v), 0) === nFc && num(totMes?.B?.v) === nFc && mes.every(f => /COUNTIFS/.test(f.B.f)), `${et}: Por mes: ${mes.length} meses, ${nFc} registrados en campo`);
  if (esperado == null || esperado > 1) ok(!!S['Por semana (de lunes a domingo)'] === true, `${et}: con menos de 3 meses trae también la tabla por semana`);
  const mat = (S['Por frente y estado'] || []), cabM = mat[0], totM = mat.find(f => f.A.v === 'Total'), filM = mat.filter(f => f !== cabM && f !== totM);
  const okM = filM.every(f => { const nombre = f.A.v === '(sin frente)' ? '' : f.A.v; return Object.keys(f).filter(l => l !== 'A' && cabM[l]?.v !== 'Total').every(l => num(f[l].v) === filas.filter(r => (r[col('Frente')] || '') === nombre && r[col('Estado')] === cabM[l].v).length); });
  ok(filM.length === fr.size + (filas.some(r => !r[col('Frente')]) ? 1 : 0) && okM && totM && num(Object.values(totM).pop().v) === n, `${et}: Por frente × estado igual a los datos (${filM.length} frentes, total ${totM && Object.values(totM).pop().v})`);
  const porT = (S['Por tipo de liberación'] || S[Object.keys(S).find(k => k.startsWith('Por tipo'))] || []).filter(f => f.A.v !== 'Tipo de liberación' && f.A.v !== 'Total');
  ok(porT.reduce((t, f) => t + num(f.B.v), 0) === n && porT.every(f => num(f.B.v) === filas.filter(r => (r[col('Tipo de liberación')] || '') === (f.A.v === '(sin tipo)' ? '' : f.A.v)).length), `${et}: Por tipo igual a los datos: ${porT.map(f => f.A.v + ' ' + f.B.v).join(', ')}`);
  // Tabla dinámica y gráficos
  const pc = P['xl/pivotCache/pivotCacheDefinition1.xml'] || '', pr = P['xl/pivotCache/pivotCacheRecords1.xml'] || '', pt = P['xl/pivotTables/pivotTable1.xml'] || '';
  ok(/refreshOnLoad="1"/.test(pc) && (pr.match(/<r>/g) || []).length === n && /axisRow/.test(pt) && /axisCol/.test(pt) && /<pivotCache cacheId="1"/.test(wb), `${et}: tabla dinámica (caché, ${(pr.match(/<r>/g) || []).length} registros y definición)`);
  ok(!!P['xl/charts/chart1.xml'] && !!P['xl/charts/chart2.xml'] && /<drawing r:id="rId1"\/>/.test(P['xl/worksheets/sheet2.xml']), `${et}: 2 gráficos nativos en el Dashboard`);
  // Los textos con «=» siguen siendo texto en los datos (no fórmulas)
  if (filas.some(r => /^=HYPERLINK/.test(r[col('Descripción')]))) { const fx = (s1.match(/<f>[^<]*<\/f>/g) || []).filter(x => !/N\(SUBTOTAL\(103/.test(x)); ok(!fx.length && /t="inlineStr"><is><t xml:space="preserve">=HYPERLINK/.test(s1), `${et}: «=HYPERLINK…» va como texto y la única fórmula de la hoja de datos es «visible»`); }
  return { cab, filas, col, P };
}

(async () => {
  const b = await chromium.launch();
  try {
    const { ctx, p } = await abrir(b);
    // ---------- (A) y (B) Ajustes → Exportar
    await ajExp(p);
    const fijasUI = await p.$$eval('#xCols .xc.fija input', x => x.map(i => i.checked && i.disabled));
    ok(fijasUI.length === 11 && fijasUI.every(Boolean), `A: ${fijasUI.length} columnas fijas marcadas y bloqueadas`);
    ok(/Pulsa «Contar»/.test(await p.textContent('#xCuenta')), 'B: antes de leer, el contador pide «Contar» (no lee en cada cambio)');
    ok(await p.evaluate(k => localStorage.getItem(k), CLAVE) === null, 'A: sin elección guardada');
    await p.uncheck('#xCols [data-xc="Topógrafo"]'); await p.uncheck('#xCols [data-xc="Observaciones"]');
    ok(JSON.stringify(await p.evaluate(k => JSON.parse(localStorage.getItem(k)), CLAVE)) === '["Topógrafo","Observaciones"]', 'A: la elección se guarda por persona al cambiarla');
    await p.click('[data-r="todo"]'); await p.click('#xContar');
    await p.waitForFunction(() => /registros salen/.test(document.querySelector('#xCuenta').textContent));
    const todos = vivos().length;
    ok(new RegExp(`^${todos} registros salen`).test((await p.textContent('#xCuenta')).trim()), `B: «Contar» con «Todo»: ${(await p.textContent('#xCuenta')).trim()}`);
    // Estructura → frente depende de ella
    await p.selectOption('#xEst', 'pp'); await p.waitForTimeout(150);
    const frs = await p.$$eval('#xSub option', o => o.map(x => x.value).filter(Boolean));
    ok(JSON.stringify(frs) === '["pp-oeste","pp-este"]', 'B: con estructura «Presa Principal» el frente ofrece solo sus frentes: ' + frs.join(', '));
    await p.selectOption('#xSub', 'pp-oeste'); await p.selectOption('#xTipo', 'filtro1');
    await p.click('#xSt [data-xst="EC"]'); await p.click('#xSt [data-xst="EP"]'); await p.waitForTimeout(150);
    const fil = vivos().filter(r => r.estructuraId === 'pp' && r.subestructuraId === 'pp-oeste' && r.tipoId === 'filtro1' && ['EC', 'EP'].includes(r.estado));
    ok(new RegExp(`^${fil.length} registros? salen?`).test((await p.textContent('#xCuenta')).trim()) && fil.length > 2, `B: frente + tipo + 2 estados cuenta al instante sin leer otra vez: ${(await p.textContent('#xCuenta')).trim()} (base: ${fil.length})`);
    ok(await p.getAttribute('#xSt [data-xst=""]', 'aria-pressed') === 'false' && await p.getAttribute('#xSt [data-xst="EC"]', 'aria-pressed') === 'true', 'B: los chips de estado marcan varios a la vez');
    await p.screenshot({ path: OUT + '/01-ajustes-exportar.png', fullPage: true });
    const x1 = await bajar(p, () => p.click('#xXl'));
    ok(/^registros_\d{4}-\d\d-\d\d_\d{4}-\d\d-\d\d\.xlsx$/.test(x1.nombre), 'B: «Descargar Excel» baja ' + x1.nombre);
    const L1 = revisarLibro(x1.f, 'Ajustes · filtrado', fil.length);
    ok(L1.col('Topógrafo') < 0 && L1.col('Observaciones') < 0 && L1.col('Equipo') >= 0, 'A: sin las columnas que se desmarcaron (Topógrafo, Observaciones) y con las demás');
    ok(L1.filas.every(r => r[L1.col('Frente')] === 'Presa Principal Oeste' && r[L1.col('Tipo de liberación')] === 'Relleno filtro 1' && /^(Entregado a Calidad|En proceso)$/.test(r[L1.col('Estado')])), 'B: todas las filas cumplen frente, tipo y estados');
    ok(/Ajustes → Exportar · Fecha de liberación del .* · Estructura: Presa Principal · Frente: Presa Principal Oeste · Tipo: Relleno filtro 1 · Estado: En proceso \+ Entregado a Calidad|Estado: Entregado a Calidad \+ En proceso/.test(filasXlsx(x1.f)[1][0]), 'B: la cabecera dice los filtros: ' + filasXlsx(x1.f)[1][0]);
    // CSV con los mismos filtros
    const c1 = await bajar(p, () => p.click('#xReg')); const t1 = fs.readFileSync(c1.f, 'utf8').split('\r\n');
    ok(t1.length - 1 === fil.length && t1.slice(1).every(l => l.includes('Presa Principal Oeste')), `B: CSV «Registros» con los mismos filtros: ${t1.length - 1} filas`);
    const c2 = await bajar(p, () => p.click('#xDia')); const t2 = fs.readFileSync(c2.f, 'utf8').split('\r\n').slice(1).map(l => l.split(','));
    const reg2 = t2.reduce((t, l) => t + +l[5], 0), esp2 = fil.filter(r => r.estado !== 'RE').length;
    ok(t2.length && t2.every(l => l[2] === 'Presa Principal Oeste' && l[3] === 'Relleno filtro 1') && reg2 === esp2, `B: CSV «Avance diario» con los mismos filtros: ${reg2} registradas en campo (base ${esp2})`);
    // Actividad y fechas: solo levantamientos de los últimos 7 días
    await p.selectOption('#xEst', ''); await p.selectOption('#xSub', ''); await p.selectOption('#xTipo', ''); await p.click('#xSt [data-xst=""]');
    await p.selectOption('#xAct', 'LEV'); await p.click('[data-r="semana"]'); await p.waitForTimeout(150);
    ok(/Pulsa «Contar»/.test(await p.textContent('#xCuenta')), 'B: al cambiar las fechas vuelve a pedir «Contar»');
    await p.click('#xContar'); await p.waitForFunction(() => /salen?/.test(document.querySelector('#xCuenta').textContent));
    const d7 = new Date(); d7.setDate(d7.getDate() - 6); d7.setHours(0, 0, 0, 0);
    const lev = vivos().filter(r => r.actividad === 'LEV' && r.fechaCampo.__ts >= d7.getTime());
    ok(new RegExp(`^${lev.length} registros? salen?`).test((await p.textContent('#xCuenta')).trim()), `B: actividad «Levantamiento» + últimos 7 días: ${(await p.textContent('#xCuenta')).trim()} (base ${lev.length})`);
    await p.selectOption('#xAct', ''); await p.click('[data-r="todo"]');
    // Todo: el libro completo (para Excel de verdad)
    await p.click('#xContar'); await p.waitForFunction(() => /salen/.test(document.querySelector('#xCuenta').textContent));
    const x2 = await bajar(p, () => p.click('#xXl'), 'todo-120.xlsx');
    revisarLibro(x2.f, 'Ajustes · todo', todos);
    // (A) tras recargar sigue la elección
    await p.reload(); await p.waitForSelector('#nav button'); await p.waitForTimeout(600); await ajExp(p);
    ok(!(await p.isChecked('#xCols [data-xc="Topógrafo"]')) && await p.isChecked('#xCols [data-xc="Equipo"]'), 'A: tras recargar, la elección de columnas sigue');

    // ---------- (C) Registros → diálogo
    await ir(p, 'todos'); await p.waitForSelector('#rExp');
    await p.click('#rSt [data-st="EC"]'); await p.waitForTimeout(400);
    const nVis = await p.$$eval('#lista tr[data-id]', x => x.length);
    let bajo = false; const oy = () => { bajo = true; }; p.on('download', oy);
    await p.click('#rExp'); await p.waitForSelector('.dlg.on .xcols');
    const txt = await p.textContent('.dlg.on .dlg-c');
    ok(new RegExp(`Se exportan ${nVis} registros`).test(txt) && /Entregado a Calidad/.test(await p.textContent('.dlg.on .xfil')), `C: el diálogo dice cuántos (${nVis}) y el filtro de estado`);
    ok(!(await p.isChecked('.dlg.on [data-xc="Topógrafo"]')) && (await p.$$('.dlg.on .xc.fija input:disabled')).length === 11, 'C: el diálogo muestra la elección guardada y las 11 fijas bloqueadas');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    ok(!(await p.$('.dlg.on')) && !bajo, 'C: Escape cierra el diálogo sin descargar');
    p.off('download', oy);
    await p.click('#rExp'); await p.waitForSelector('.dlg.on .xcols'); await p.uncheck('.dlg.on [data-xc="Equipo"]');
    const x3 = await bajar(p, () => p.click('.dlg.on [type=submit]'), 'registros-filtrado.xlsx');
    const L3 = revisarLibro(x3.f, 'Registros · Entregado a Calidad', nVis);
    ok(L3.col('Equipo') < 0 && L3.col('Topógrafo') < 0 && L3.filas.every(r => r[L3.col('Estado')] === 'Entregado a Calidad'), 'C: el Excel sale sin Equipo ni Topógrafo y solo con lo filtrado');
    ok(JSON.stringify((await p.evaluate(k => JSON.parse(localStorage.getItem(k)), CLAVE)).sort()) === '["Equipo","Observaciones","Topógrafo"]', 'C: «Descargar» guarda la elección');
    // La selección: un clic, con la elección guardada; 1 registro
    await p.click('#rSt [data-st=""]'); await p.waitForTimeout(300);
    await p.click('#lista tr[data-id] td.ck >> nth=0'); await p.waitForTimeout(200);
    const x4 = await bajar(p, () => p.click('#rBulk [data-rk="exportar"]'), 'uno.xlsx');
    ok(!(await p.$('.dlg.on')), 'C: «Exportar a Excel» de la selección no abre diálogo');
    const L4 = revisarLibro(x4.f, '1 registro', 1);
    ok(L4.col('Equipo') < 0, 'C: la selección usa la elección guardada (sin Equipo)');
    // Solo las fijas → salen exactamente las fijas
    await p.click('#rBulk [data-rk="limpiar"]').catch(() => {});
    await p.click('#rExp'); await p.waitForSelector('.dlg.on .xcols'); await p.click('.dlg.on [data-xct="0"]');
    const x5 = await bajar(p, () => p.click('.dlg.on [type=submit]'), 'solo-fijas.xlsx');
    const L5 = revisarLibro(x5.f, 'Solo las fijas');
    ok(L5.cab.filter(t => !/^Dashboard: /.test(t)).join('|') === 'N°|Código|Estado|Fecha de liberación|Estructura|Frente|Tipo de liberación|Capa|PK inicio|PK fin|Descripción', 'A: «Solo las fijas» saca justo las 11 fijas: ' + L5.cab.filter(t => !/^Dashboard: /.test(t)).join('|'));
    await p.click('#rExp'); await p.waitForSelector('.dlg.on .xcols'); await p.click('.dlg.on [data-xct="1"]');
    const x6 = await bajar(p, () => p.click('.dlg.on [type=submit]'), 'todas.xlsx');
    const L6 = revisarLibro(x6.f, 'Todas'), vacias = ['Detalle', 'Superficie (m²)', 'Carpeta OneDrive', 'Cota'];
    ok(L6.col('Topógrafo') >= 0 && L6.col('Equipo') >= 0 && vacias.every(t => L6.col(t) < 0), 'A: «Marcar todas» vuelve a sacar las opcionales, menos las vacías en todas las filas (Detalle, Superficie, Carpeta, Cota)');
    await p.screenshot({ path: OUT + '/02-registros.png' });

    // ---------- (E) Tamaños: 1, 120 y 5.000 registros armados en la página (tiempo y que el zip esté entero)
    for (const nn of [1, 120, 5000]) {
      const r = await p.evaluate(nn => { const base = Object.entries(JSON.parse(localStorage.getItem('__fakeDB'))).filter(([k]) => k.startsWith('liberaciones/r')).map(([, v]) => v);
        const regs = Array.from({ length: nn }, (_, i) => { const x = base[i % base.length], f = t => t && t.__ts ? new Date(t.__ts) : t; return { ...x, id: 'g' + i, fechaCampo: f(x.fechaCampo), fechaLiberacion: f(x.fechaLiberacion), fechaEntrega: f(x.fechaEntrega), pkInicio: x.pkInicio + i, pkFin: x.pkFin + i, numero: x.numero ? 'SKT-TOP-' + String(10000 + i) : '' }; });
        const t0 = performance.now(), blob = window.__X.libroRegistros(regs, 'Prueba de tamaño', null), ms = performance.now() - t0;
        return blob.arrayBuffer().then(a => { const u = new Uint8Array(a); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { ms, b64: btoa(s), tam: u.length }; }); }, nn);
      const f = path.join(OUT, `tam-${nn}.xlsx`); fs.writeFileSync(f, Buffer.from(r.b64, 'base64'));
      ok(r.ms < (nn === 5000 ? 8000 : 1500), `E: ${nn} ${nn === 1 ? 'registro' : 'registros'}: el libro se arma en ${Math.round(r.ms)} ms (${(r.tam / 1048576).toFixed(1)} MB)`);
      revisarLibro(f, `E · ${nn}`, nn);
    }
    await ctx.close();

    // ---------- (F) Celular
    const C = await abrir(b, { vp: { width: 390, height: 844 }, cel: true });
    await ajExp(C.p); await C.p.waitForTimeout(300);
    const m1 = await C.p.evaluate(() => ({ ancho: document.documentElement.scrollWidth, vw: innerWidth, altos: [...document.querySelectorAll('#xCols .check.xc')].map(l => l.getBoundingClientRect().height), btns: [...document.querySelectorAll('#xSt .chip, #xXl, #xReg')].map(b => b.getBoundingClientRect().height) }));
    ok(m1.ancho <= m1.vw && Math.min(...m1.altos) >= 44 && Math.min(...m1.btns) >= 44, `F: Ajustes → Exportar a 390 px sin desplazamiento lateral (${m1.ancho}/${m1.vw}), casillas de ${Math.min(...m1.altos)} px y botones de ${Math.min(...m1.btns)} px`);
    await C.p.screenshot({ path: OUT + '/03-celular-ajustes.png', fullPage: true });
    await ir(C.p, 'todos'); await C.p.waitForSelector('#rExp'); await C.p.evaluate(() => document.querySelector('#rExp').click()); await C.p.waitForSelector('.dlg.on .xcols'); await C.p.waitForTimeout(400);
    const m2 = await C.p.evaluate(() => { const b = document.querySelector('.dlg.on .dlg-box').getBoundingClientRect(); return { izq: b.left, der: b.right, vw: innerWidth, altos: [...document.querySelectorAll('.dlg.on .check.xc')].map(l => l.getBoundingClientRect().height), sc: document.querySelector('.dlg.on .dlg-c').scrollWidth <= document.querySelector('.dlg.on .dlg-c').clientWidth }; });
    ok(m2.izq >= 0 && m2.der <= m2.vw && m2.sc && Math.min(...m2.altos) >= 44, `F: diálogo de Registros en celular dentro de la pantalla, sin desplazamiento lateral y casillas de ${Math.min(...m2.altos)} px`);
    await C.p.screenshot({ path: OUT + '/04-celular-dialogo.png' });
    const x7 = await bajar(C.p, () => C.p.click('.dlg.on [type=submit]'), 'celular.xlsx');
    ok(fs.statSync(x7.f).size > 1000, 'F: desde el celular también descarga');
    await C.ctx.close();
  } catch (e) { console.log('FALLA: error', e); process.exitCode = 1; }
  finally { console.log('Errores:', errores.length ? errores : 'ninguno'); if (errores.length) process.exitCode = 1; await b.close(); }
})();
