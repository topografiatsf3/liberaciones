// Genera los XML de prueba de la auditoría (LandXML como el de Civil 3D) en casos/xml/.
// Uso: node generar-casos.js   (las superficies caen sobre el eje inventado de pruebas/datos/eje-prueba.xml, PK ~2+240)
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'xml'); fs.mkdirSync(OUT, { recursive: true });
// Último tramo recto del eje inventado (Norte, Este) y su dirección
const A = { N: 8301123.147094, E: 490982.368381 }, B = { N: 8301798.378892, E: 491787.078302 };
const L = Math.hypot(B.E - A.E, B.N - A.N), u = { E: (B.E - A.E) / L, N: (B.N - A.N) / L }, v = { E: u.N, N: -u.E }; // v: a la derecha
const PK0 = 2634.25 - 1050.474196; // PK del punto A
function sitio(pk, off) { const t = pk - PK0; return { E: A.E + u.E * t + v.E * off, N: A.N + u.N * t + v.N * off }; }
// Malla TIN rectangular: largo (a lo largo del eje) x ancho, con nx x ny puntos. P = [Norte, Este, Cota]
function malla({ pk = 2240, off = 0, largo = 20, ancho = 6, nx = 11, ny = 5, z0 = 797, pend = 0 }) {
  const P = [], F = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const s = pk - largo / 2 + largo * i / (nx - 1), o = off - ancho / 2 + ancho * j / (ny - 1), p = sitio(s, o);
    P.push([p.N, p.E, z0 + pend * (s - pk) + 0.01 * Math.sin(i * 7 + j * 3)]);
  }
  for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) { const a = j * nx + i + 1, b = a + 1, c = a + nx, d = c + 1; F.push([a, b, d], [a, d, c]); }
  return { P, F };
}
const fmt = x => x.toFixed(4);
function superficie(nombre, { P, F }, o = {}) {
  const ids = o.ids || (k => k + 1), pre = o.pre || '';
  const pts = P.map((p, k) => { const q = o.swap ? [p[1], p[0], p[2]] : p; const f = o.pie ? q.map(x => x / 0.3048006096) : q; return `<${pre}P id="${ids(k)}">${fmt(f[0])} ${fmt(f[1])} ${fmt(f[2])}</${pre}P>`; });
  const fac = o.sinCaras ? '' : `<${pre}Faces>${F.map((f, k) => `<${pre}F${o.invisible && o.invisible(k) ? ' i="1"' : ''}>${f.map(x => ids(x - 1)).join(' ')}</${pre}F>`).join('\n')}</${pre}Faces>`;
  return `<${pre}Surface name="${nombre}" desc="${o.desc || ''}">${o.source || ''}<${pre}Definition surfType="TIN">${o.sinPuntos ? '' : `<${pre}Pnts>${pts.join('\n')}</${pre}Pnts>`}${fac}</${pre}Definition></${pre}Surface>`;
}
function landxml(sups, o = {}) {
  const pre = o.pre || '', unidades = o.pie
    ? `<${pre}Units><${pre}Imperial areaUnit="squareFoot" linearUnit="USSurveyFoot" volumeUnit="cubicYard" temperatureUnit="fahrenheit" pressureUnit="inHG" angularUnit="decimal degrees" directionUnit="decimal degrees"/></${pre}Units>`
    : `<${pre}Units><${pre}Metric areaUnit="squareMeter" linearUnit="meter" volumeUnit="cubicMeter" temperatureUnit="celsius" pressureUnit="milliBars" angularUnit="decimal degrees" directionUnit="decimal degrees"/></${pre}Units>`;
  const ns = pre ? `xmlns:${pre.slice(0, -1)}="http://www.landxml.org/schema/LandXML-1.2"` : 'xmlns="http://www.landxml.org/schema/LandXML-1.2"';
  return `<?xml version="1.0"${o.enc ? ` encoding="${o.enc}"` : ''}?>\n<${pre}LandXML ${ns} version="1.2" date="2026-11-27" time="10:00:00">${unidades}<${pre}Application name="Autodesk Civil 3D" manufacturer="Autodesk, Inc." version="2026"/><${pre}Surfaces>${sups.join('\n')}</${pre}Surfaces></${pre}LandXML>\n`;
}
const casos = [];
const caso = (archivo, txt, que, buffer) => { fs.writeFileSync(path.join(OUT, archivo), buffer || txt); casos.push([archivo, que]); };
const M = malla({});
const C = 'SKT-TOP-02686';
if (require.main === module) {
  // 1. Formatos del código en el nombre de la superficie
  caso('c01-guion-bajo.xml', landxml([superficie('Pedestal_SKT_TOP_02686', M)]), 'Código con guiones bajos «SKT_TOP_02686»');
  caso('c02-espacios.xml', landxml([superficie('Pedestal SKT TOP 02686', M)]), 'Código con espacios «SKT TOP 02686»');
  caso('c03-minusculas-sin-ceros.xml', landxml([superficie('pedestal skt-top-2686', M)]), 'Minúsculas y sin ceros «skt-top-2686»');
  caso('c04-copia-1.xml', landxml([superficie('Pedestal_SKT-TOP-02686 (1)', M)]), 'Sufijo de copia «SKT-TOP-02686 (1)»');
  caso('c05-raya-larga.xml', landxml([superficie('Pedestal_SKT–TOP–02686', M)]), 'Raya «–» (en dash, autocorrector de Word/Excel) en vez de guion');
  caso('c06-dos-codigos.xml', landxml([superficie('Zona_SKT-TOP-02688_SKT-TOP-02686', M)]), 'Dos códigos en un nombre: solo cuenta el primero');
  caso('c07 SKT-TOP-02686 pedestal.xml', landxml([superficie('Surface1', M)]), 'Código SOLO en el nombre del archivo; la superficie se llama «Surface1»');
  caso('c08-sin-codigo-una-sola.xml', landxml([superficie('Pedestal post vaciado', M)]), 'Una sola superficie sin código (se entrega una sola liberación)');
  caso('c09-codigo-en-desc.xml', landxml([superficie('Superficie liberada', M, { desc: C })]), 'Código solo en la descripción (desc) de la superficie');
  caso('c10-cero-por-O.xml', landxml([superficie('Pedestal_SKT-T0P-02686', M)]), '«T0P» con cero en vez de O (error de tipeo)');
  caso('c11-pegado.xml', landxml([superficie('PedestalSKT-TOP-02686rev2', M)]), 'Código pegado a otras letras (debe aceptarse)');
  caso('c12-guion-espacio.xml', landxml([superficie('Pedestal SKT-TOP 02686', M)]), 'Mezcla «SKT-TOP 02686» (espacio antes del número)');
  // 2. Formato LandXML
  caso('c20-pies.xml', landxml([superficie('Pedestal_' + C, M, { pie: true })], { pie: true }), 'Unidades imperiales (pies US): coordenadas en pies');
  caso('c21-sin-caras.xml', landxml([superficie('Pedestal_' + C, M, { sinCaras: true })]), 'Solo puntos, sin <Faces>');
  caso('c22-caras-invisibles.xml', landxml([superficie('Pedestal_' + C, M, { invisible: k => k % 2 === 0 })]), 'Mitad de las caras con i="1" (invisibles)');
  caso('c23-solo-breaklines.xml', landxml([superficie('Pedestal_' + C, M, { sinPuntos: true, sinCaras: true, source: `<SourceData><Breaklines><Breakline brkType="standard"><PntList3D>${M.P.slice(0, 11).map(p => p.map(fmt).join(' ')).join(' ')}</PntList3D></Breakline></Breaklines></SourceData>` })]), 'Superficie sin Pnts/Faces: solo SourceData con Breaklines');
  caso('c24-varias-superficies.xml', landxml([superficie('EG_terreno', malla({ largo: 200, ancho: 60, nx: 41, ny: 13 })), superficie('Diseno_F1', malla({ largo: 100, ancho: 20 })), superficie('Pedestal_' + C, M)]), 'Tres superficies en un archivo: terreno, diseño y la liberación');
  caso('c25-prefijo-ns.xml', landxml([superficie('Pedestal_' + C, M, { pre: 'lx:' })], { pre: 'lx:' }), 'Espacio de nombres con prefijo (lx:LandXML)');
  caso('c26-bom-utf8.xml', null, 'UTF-8 con BOM', Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), Buffer.from(landxml([superficie('Pedestal_' + C, M)]))]));
  caso('c27-utf16.xml', null, 'UTF-16 LE con BOM (guardado como «Unicode» en el Bloc de notas)', Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(landxml([superficie('Losa_cimentación_' + C, M)], { enc: 'UTF-16' }), 'utf16le')]));
  caso('c28-latin1.xml', null, 'ISO-8859-1 con tilde en el nombre', Buffer.from(landxml([superficie('Losa_cimentación_' + C, M)], { enc: 'ISO-8859-1' }), 'latin1'));
  caso('c29-ids-salteados.xml', landxml([superficie('Pedestal_' + C, M, { ids: k => 1000 + k * 7 })]), 'Ids de puntos no consecutivos');
  const tr = landxml([superficie('Pedestal_' + C, M)]); caso('c30-truncado.xml', tr.slice(0, Math.floor(tr.length * 0.6)), 'Archivo cortado (descarga o copia incompleta)');
  caso('c31-eje.xml', fs.readFileSync(path.join(__dirname, '..', 'pruebas', 'datos', 'eje-prueba.xml'), 'utf8'), 'XML del eje (alineamiento) en la entrega');
  caso('c32-no-landxml.xml', '<?xml version="1.0"?><kml><Document/></kml>', 'XML que no es LandXML (KML)');
  caso('c33-E-N-invertidos.xml', landxml([superficie('Pedestal_' + C, M, { swap: true })]), 'Coordenadas «Este Norte Cota» (invertidas)');
  caso('c34-sin-namespace.xml', landxml([superficie('Pedestal_' + C, M)]).replace(/ xmlns="[^"]+"/, ''), 'Sin espacio de nombres');
  // 3. Geometría
  caso('c40-pedestal-2x2.xml', landxml([superficie('Pedestal de concreto_post-vaciado_' + C, malla({ largo: 2, ancho: 2, nx: 3, ny: 3 }))]), 'Pedestal 2 x 2 m con 9 puntos');
  caso('c41-tres-puntos.xml', landxml([superficie('Dado_' + C, { P: malla({ largo: 1, ancho: 1, nx: 2, ny: 2 }).P.slice(0, 3), F: [[1, 2, 3]] })]), 'Un solo triángulo (3 puntos)');
  caso('c42-a-260m.xml', landxml([superficie('Poza_' + C, malla({ off: 260 }))]), 'Superficie a 260 m del eje (como el incidente)');
  caso('c43-a-240m.xml', landxml([superficie('Poza_' + C, malla({ off: 240 }))]), 'Superficie a 240 m del eje (pasa)');
  caso('c44-vertical.xml', landxml([superficie('Muro_' + C, { P: [[0, 0, 0], [0, 0, 3], [0.001, 2, 0], [0.001, 2, 3]].map(q => { const p = sitio(2240 + q[1], q[0]); return [p.N, p.E, 797 + q[2]]; }), F: [[1, 2, 3], [2, 4, 3]] })]), 'Muro casi vertical (área en planta ~0)');
  caso('c45-pasa-fin-eje.xml', landxml([superficie('Plataforma_' + C, malla({ pk: 2600, largo: 120, ancho: 10, nx: 25, ny: 3 }))]), 'Superficie que pasa el final del eje (PK 2+540 a 2+660)');
  caso('c46-puntos-repetidos.xml', landxml([superficie('Pedestal_' + C, { P: [...M.P, ...M.P], F: M.F })]), 'Puntos repetidos (mismas coordenadas, otro id)');
  caso('c47-otro-nombre-mismo-codigo.xml', landxml([superficie('Pedestal_' + C + '_rev2', M)]), 'Re-entrega con otro nombre de superficie y el mismo código');
  caso('c48-dos-codigos-grupo.xml', landxml([superficie('Zona_SKT-TOP-02686_SKT-TOP-02688', M)]), 'Una superficie que cubre dos liberaciones (02686 y 02688) en una entrega en grupo');
  fs.writeFileSync(path.join(OUT, 'lista.json'), JSON.stringify(casos, null, 1));
  console.log(casos.length + ' casos en ' + OUT);
}
module.exports = { malla, superficie, landxml, sitio };
