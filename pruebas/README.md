# Pruebas de Liberaciones TSF3

Pruebas automáticas que abren la app en un navegador real (Chromium con Playwright) y revisan los flujos completos: registrar en campo sin señal, bandeja y código SKT-TOP único, panel, papelera, Modelo 2D, versión de computadora, celular, etc.

- **No usan Firebase real**: `fake/` es un Firebase simulado que guarda todo en el navegador. No gastan lecturas ni almacenamiento.
- **No usan datos reales**: `datos/` tiene un histórico, un eje y una liberación inventados, con la misma forma que los de obra. Se regeneran con los scripts `generar_historico.py`, `generar_excel.py` (Excel de protocolos con las columnas del «Log» mensual), `generar_eje.py` e `inventar_liberacion.py`.
- Las capturas de pantalla se guardan en `capturas/` (no se suben al repositorio).

## Cómo correrlas

Requisitos: Node.js y Playwright con Chromium (el servidor de prueba es `servidor.js`, en Node). Python 3 solo hace falta para regenerar los datos de `datos/`.

```
npm i -D playwright && npx playwright install chromium
bash pruebas/correr.sh            # todas
bash pruebas/correr.sh prueba5    # una sola
```

En Windows sin bash: `powershell -ExecutionPolicy Bypass -File pruebas\correr.ps1` (todas) o `... pruebas\correr.ps1 prueba5 prueba25` (algunas).

| Prueba | Qué revisa |
|---|---|
| prueba | Entrar, registrar sin señal, editar, buscar, roles |
| prueba2 | Archivos (CSV y fotos), panel, ejes, capas, ajustes |
| prueba3 | Importar el histórico, reimportar sin duplicar, quitar importados |
| prueba4 | Progresiva, filtro de capas, huecos, Ajustes → Capas |
| prueba5 | Operario → gabinete (códigos únicos) → entrega → exportar CSV |
| prueba6 | Jefe con los mismos Ajustes que el administrador |
| prueba7 | Resumen por frente, «Qué falta» en celular, siguiente tramo, botón atrás |
| prueba8 | Modelo 2D: eje con secciones y superficie de una liberación |
| prueba9 | Computadora (menú lateral, Ctrl+K, clic derecho, ficha lateral), rechazar, papelera, «no se libera» |
| prueba11 | Avance por capa en planta real: base (superficie o contorno), cruces, fuera de la base, lista de capas con filtros, frente sin eje |
| prueba12 | App instalable: manifiesto, logo, botón «Instalar», número en el ícono, atajos, aviso de versión nueva y apertura sin señal |
| prueba13 | Mudanza de dirección: aviso en la dirección vieja y paso a la nueva solo cuando no queda nada por subir |
| prueba14 | Estilo «Cuaderno de obra»: ventanas emergentes (✕, Escape, «Atrás», tocar fuera, tamaños), filtros del panel (acordeón y hoja con «Aplicar»), búsqueda sin trabarse, hora actual y no perder lo escrito si falla la grabación |
| prueba15 | Aspas para vuelo de dron: llegan a la bandeja del administrador y del jefe de área, se descargan y se marcan como procesadas; gabinete no las ve; pestaña Levantamientos |
| prueba16 | «Qué se liberó»: buscador único que tolera errores, agregar tipos y elementos desde campo revisando parecidos, revisar y unir en Ajustes |
| prueba17 | Cambio de rol con la app abierta (aparece la Bandeja sin cerrar la app y sin perder lo escrito) y rol elegido al aprobar una solicitud |
| prueba18 | Equipo del levantamiento, filtros de Registros (fechas, tipo, frente, topógrafo, actividad, equipo) y levantamiento con dron con protocolos por zona |
| prueba19 | Fotos HEIC (Samsung con «alta eficiencia», iPhone): se convierten a JPG en el teléfono; si no se puede, explica qué hacer |
| prueba20 | Actualizaciones: al abrir con una copia vieja guardada se pone sola la versión nueva (si aún no se escribió nada); si se está escribiendo, avisa «Actualizar». Lo nuevo (dron, equipos) aparece aunque la lista de Firebase sea vieja |
| prueba21 | Capa al aceptar (uno y en grupo) con aviso de traslape, gabinete solo cambia la capa, levantamientos con «Enterado» (gabinete y jefe), resumen para WhatsApp en Mis registros y base de una capa en un frente vacío |
| prueba22 | Modelo 2D fácil de encontrar: frentes con modelo marcados, un frente vacío dice dónde sí hay, la capa con base se elige sola con su porcentaje y se recuerda la capa elegida en cada frente |
| prueba23 | Mejoras de diseño: descripción que se llena sola, aviso sin señal, título según la actividad, aviso del PK, actividad segmentada, 44 px y 13 px en celular, contraste, «Observado» rayado, esquinas, ojo para ocultar capas, botón «⋯», menú de 5 botones con engranaje, «Enterado» y «Panel», y el punto que late solo con pendientes |
| prueba24 | Ronda 2: bandeja y Registros caben a 1024 y 1366 px con «⋯», perfil en celular (nombre arriba, últimas 5 capas, «Ver todas»), recuadro de datos para corregir, el dron no se arrastra, ejemplos con «Ej.:», nombres cortos de actividad y «N/A» que no es capa |
| prueba26 | Panel: avance sin contar dos veces lo «no se libera», eje CSV en formato español, bases con varias islas, borde de TIN con hueco, resumen repartido en 4 partes; carpeta de OneDrive en la ficha y en el CSV; Ajustes → Tipos (catálogo por elemento, buscador, unir con el parecido, desactivar con «Deshacer», mover a una posición); Usuarios del jefe; «Depurar fotos» explica por qué no hay |
| prueba27 | Archivos que Android no deja leer: el CSV y la foto se copian al elegirlos (antes de vaciar el selector), se reintenta si el teléfono falla y, si nunca se puede, aviso en español con qué hacer y «Elegir de nuevo» |
| prueba28 | Entregar a Calidad con el XML de la superficie: obligatorio, se rechaza otro código, sin código o un archivo que no es XML; en grupo se empareja cada XML por su código; la superficie queda en el Modelo 2D con su tipo y capa; acceso directo «Superficies (XML)» y «Ver en el modelo» solo para jefe y administradores (también en celular) |
| prueba29 | Cambiar la clave de un topógrafo: pasa a sus registros, resumen, historial y cuenta; no deja usar la de otro, una con números ni la clave vieja para otro topógrafo; un registro que llega tarde con la clave vieja se ve con el nombre y sale con la nueva en el Excel; se puede volver a la anterior; clave de 5 letras y celular |
| prueba30 | Nombres de las fechas: «Fecha de liberación» (fecha en campo), «Fecha de entrega» (cuando se genera el código) y «Entrega a Calidad» en la ficha, el filtro de Registros y el formulario |
| prueba31 | Versión 26: carpeta de OneDrive opcional y de texto libre (entrega en grupo sin borrar la que había), pestaña «En proceso», renombrar una capa pasa registros, superficie XML y resumen del modelo y «Ver en el modelo» abre la capa nueva; Ajustes → Tipos con elementos como tarjetas (agregar tipo en su grupo, quitar con «Deshacer», un tipo con registros no ofrece «Quitar», renombrar elemento, quitar elemento vacío); Lugares por id (agregar y quitar frente, mover frente a otra estructura, desactivar con «Deshacer», «Subir eje» con Tab); celular sin desplazamiento lateral |
| prueba32 | La fecha del registro nuevo no queda en la de ayer (app abierta toda la noche, borrador viejo, recarga); la fecha cambiada a mano se respeta; la versión nueva se aplica sola sin nada escrito y, con algo escrito, al volver a la app |
| prueba33 | Jornada completa con cada rol: administrador crea tipo y capa, operario registra 2, gabinete acepta y observa, operario corrige, gabinete re-acepta y entrega con XML sin carpeta, la ficha muestra las tres fechas, y al renombrar capa y tipo la ruta del modelo dice los nombres nuevos |
| prueba34 | Etiquetas de seguimiento: «Procesado»/«Por procesar» en aspas y «Enterado»/«Por ver» en levantamientos, iguales en la tabla, la ficha, el menú «⋯», Ctrl+K y el celular; chips para filtrar por ellas; marcar procesado en la Bandeja cambia la etiqueta en Registros |
| prueba35 | Versión 28: tipos sugeridos según el frente («Usados en…», «usado aquí»), «Detalle» aparte del tipo (separar «pz3-7» al agregar y al buscar), y en Ajustes → Tipos corregir nombre antes de aprobar, ver los registros, unir con buscador y «Deshacer» la unión |
| prueba36 | Versión 29: «Guardar» fijo y «Limpiar» arriba, «Mis registros» abre en «Todos» con aviso de observados, ✕ de la ficha sin pisar las flechas, «Rechazar» al pie y al final de la barra de grupo, gabinete entra a la Bandeja, números del Panel arriba con su alcance, «Registrado por» con nombre, «Fecha de entrega a Calidad» y 44 px en tableta táctil |
| prueba37 | Versión 30: importaciones mes a mes. Respaldo, quitar lo importado antes conservando lo trabajado en la app, leer el .xlsx, emparejar frentes y tipos (también de otro elemento), vista previa, importar con nombre, ver una importación en Registros, segunda carga por CSV, quitar solo una importación, reimportar sin duplicar y celular |
| prueba38 | Versión 32: Modelo 2D en computadora. Rueda para acercar (planta real, desarrollada y sección) sin deformar y con el punto fijo bajo el cursor, rótulos del mismo tamaño, lectura de coordenadas, escala vertical, «Medir», ocultar/renombrar/colorear superficies de diseño (guardado), pantalla completa con divisor, teclado y celular sin cambios |
| prueba39 | Versión 33: computadora. Ancho completo, columna de filtros con conteos y varias opciones (Registros y Bandeja), buscar dentro de un filtro, filtros recordados, tabla compacta de una línea, ordenar y filtrar desde la cabecera (estado, topógrafo, progresiva, frente), ficha sin tapar la tabla, Ajustes con menú lateral y dos columnas, laptop 1366 sin desbordes y celular igual |
| prueba40 | Versión 34: Panel en computadora (rueda en el perfil como filtro de progresiva, arrastrar, doble clic, regla fija, filas compactas recordadas, «Qué falta» en dos columnas, tabla y lista lado a lado, planta con rueda sin deformar) y listas desplegables en Ajustes (Tipos, Lugares, Topógrafos: «Ver todos», plegar, recordar, buscar) |
| prueba41 | Versión 35: media pantalla (960 px) con tabla compacta y filtros en fila en Registros y Bandeja; filtros puestos sobre la tabla con ✕; ocultar la columna de filtros; cabecera fija; Ajustes con lista y detalle (Tipos, Lugares, Equipos, nuevo) y desplegables suaves a media pantalla; Modelo 2D con filtros legibles y «Ocultar capas» (tecla C) |
| prueba42 | Versiones 37 y 38: exportar a Excel con marca (título, de dónde, quién, resumen, código una sola vez, sin columnas vacías) y Planta sin desfase, tipo y capa con etiqueta, más liberados, aviso de tipo sin liberaciones, tabla de avance por capa y frente; la rueda acerca solo con Ctrl (con aviso); clic derecho en una capa del perfil: exportar su CSV completo, lo que falta y verla en Registros |
| prueba43 | Versión 39: el buscador de Registros busca en todo el historial con 150 registros (código antiguo, foco y cursor intactos, sin «Nada coincide» mientras llega, sin «solo los últimos 100»), PK dentro de un tramo (bordes inclusive y justo fuera), borrar vuelve a los últimos 100, filtro recordado con «con los filtros puestos» y «Buscar sin filtros», Ctrl+K por PK y «Mis registros» sin cambios || prueba25 | Productividad: observado → corregido (nota visible al editar, «Corregido» en la Bandeja, historial con lo que cambió) → re-aceptado con su mismo código, búsqueda sin tildes, duplicar un rechazado, Bandeja con teclado y Mayús+clic, ficha con anterior/siguiente que pasa sola al siguiente, «Deshacer», filtros que se recuerdan, varios estados, «Esta semana» y «Ver más» en Mis registros |
| prueba44 | Versión 40: filas resumidas del historial en Registros: flechas de la ficha, «⋯» y grupo (Observar, Devolver, Entregar con control de XML, registro que ya no existe), la lista se pone al día sola, Excel con datos completos (sin señal no exporta) y seguimiento de levantamientos antiguos |
| prueba45 | Versión 41: Panel sin datos falsos: capas escritas distinto unidas, filtros que solo resaltan (mismo % y mismos huecos), «sin filtros» en los números, tramo invertido, total de avance, `fmtPk` y «Liberadas hoy en campo» |
| prueba46 | Versión 42: adjuntos del borrador en IndexedDB (y aviso si falla), PK «2,500» con las dos lecturas, fecha futura, edición recuperada al recargar, «Nueva» mientras se edita, Usuarios sin perder lo escrito y guardado rechazado que se revierte |
| prueba47 | Versión 43, con mediciones en 7 tamaños: barra de acciones en grupo fija (la fila marcada no se mueve, la barra no tapa la última fila), tabla con la ficha abierta a 1366 y 1440, toques de 44 px en táctil, cabecera de la ficha pegajosa, salir de una edición y reemplazar el borrador preguntan |
| prueba48 | Versión 1.43.1, con mediciones: tipo largo en «Nueva», Capas, Lugares y Usuarios en laptop, correo largo, aviso que no tapa, chips y filtros en tableta, «Sin código», Planta en celular, WhatsApp, textos con «…», letra de 12 px y contraste |
| prueba49 | Versión 1.43.2, grupo A: chips marcados con varios estados, «Ver registros» de una importación, Excel con «Seguimiento», año en las fechas, título de la columna de fecha, Enter doble, Ctrl+K con diálogo y cifras del encabezado |
| prueba50 | Versión 1.43.2, grupo B: ruta prohibida, etiqueta de fecha por actividad, «No lleva código», nombre en «Registrado por», renombrar sin repetir, capas ordenadas, cotas en serie, emparejamientos recordados, correo, topógrafo sin clave y eje sin centro |
| prueba51 | Versión 1.44.0, con las animaciones encendidas: la escritura sale antes que la animación, la fila no reaparece con un redibujo a mitad, vuelve si el guardado falla, orden de la confirmación al aceptar, resaltado una sola vez, el buscador no anima, «reducir movimiento» y nada a medio animar. `--tanda` corre todas las pruebas con animaciones |
| prueba52 | Versión 1.44.1: con nombres largos de producción, ninguna pantalla se corre de lado ni ningún control sale de su tarjeta a 320, 360, 390 y 430 px (`BARRIDO=1` añade más anchos, `SOLO=` corre por bloques) |
| prueba53 | Versión 1.44.2, lote A de la auditoría: el Panel se dibuja 2 veces al entrar (antes 13), aceptar en grupo redibuja la Bandeja un número acotado de veces, el buscador de la Bandeja no pierde el foco cuando llegan datos de otros, `natural` y `L.*` dan lo mismo que antes y la búsqueda sigue al día al renombrar un tipo |
| prueba54 | Versión 1.44.1, lote B de la auditoría: papelera de campo de a uno, éxito parcial en grupo, consultas con filtro de tipo, una lectura del resumen por frente, seguimiento en el resumen, errores que avisan, CSV sin fórmulas y el límite del filtro por fechas |
| prueba55 | Versión 1.45.0, lote D: listas de Ajustes con transacción (dos sesiones), sin señal no se cambian listas ni capas, «Reconstruir resumen» con cambios a mitad, copia de lo guardado sin confirmar y su aviso |
| prueba56 | Versión 1.45.0, lote E: documentos que baja una sesión (topes), «hechos» por páginas con el mismo contenido, escuchas que se sueltan al salir, «más antiguos» sin releer, `versionMin`, «En proceso» con 350. `MEDIR=1` da la tabla |
| prueba57 | Cobertura: `guardarModelo`, `supDesdeSecciones`, mover y quitar lugares, mover, activar, unir y cambiar elementos y tipos, separar detalle, `menuNoLibera` y avisos con guardado rechazado. `HTML=ruta` prueba otro index |
| prueba58 | Versión 1.45.0, revisión: un cambio masivo de 2.000 registros no relee de más (tope de documentos) y la migración de `visto` no pisa el «Enterado» de otra persona aunque la primera entrega venga de la caché |
| prueba59 | Versión 1.45.1, lote H: capas y frentes de segundo nivel con dos sesiones, unir elementos con un tipo agregado a mitad, edición sin señal rechazada y recuperada, aviso de versión nueva temprano, aviso de tamaño del resumen y la clave `u` del resumen (campo sí, gabinete no) |
| prueba60 | Versión 1.45.2, lote F2: textos de `errGuardar` por código y por rol, un diálogo cuyo guardado falla avisa, rango con Mayús en Aspas y Levantamientos, y foco y cursor que se conservan en los buscadores de seguimiento, Capas y capas del Modelo cuando llegan datos |
| prueba61 | Versión 1.46.0, «Entregado hoy»: la entrega en grupo abre el resumen y la de una no (botón en el aviso); botón «Entregado hoy (N)» de la Bandeja sin contar lo de otra persona ni lo de ayer; texto exacto por frente; Copiar con y sin portapapeles, correo corto y largo, WhatsApp; sin señal; una sola lectura por `entregadoEn`; campos guardados; celular |
| prueba62 | Versión 1.47.0, «Validado por CQA»: validar uno y en grupo (también filas resumidas), enlace obligatorio y mal escrito, fecha futura, lo que se escribe (seis campos, fila del resumen, historial), corregir, quitar la validación, que cuenta como liberado en el Panel con su color y leyenda, filtro de Registros, acciones bloqueadas sobre un validado, topógrafo sin acciones, Excel y celular |
| prueba63 | Versión 1.47.0, exportación: columnas fijas y opcionales que se recuerdan, filtros de Ajustes → Exportar con sus cuentas, diálogo de Registros, hojas del libro (datos, Dashboard, Tabla dinámica, Resumen), valores del Dashboard contra los datos, 1, 120 y 5.000 registros, celular. `excel-com.ps1` revisa a mano los archivos en Excel real |
| prueba64 | Versión 1.47.0, colores por tipo en el Modelo 2D: color por defecto estable y sin repetir, cambiarlo en Ajustes → Tipos («↺», renombrar, unir y deshacer), conmutador Tipo/Estado recordado, «Observado» rayado y con línea cortada, con «Estado» el dibujo idéntico al anterior, celular |
| prueba65 | Versión 1.48.0, Modelo 2D: panel «Liberaciones (XML)» con recuentos, ojos de liberación, capa y tipo (estado intermedio), Mostrar/Ocultar todas y «Solo»; vista combinada entre capas en planta y sección y vuelta a la capa; resaltar desde panel, planta, sección y lista (atenuado, barra, ✕ y Esc, «no pasa por esta sección»); «Cada una» con colores distintos y recordados; color del tipo editable para jefe y no para gabinete; frente con y sin superficies de diseño; cruces solo dentro del mismo grupo; lista con buscador y páginas; 300 liberaciones; celular |
| prueba66 | Versión 1.48.2, XML lejos del eje: en la entrega se acepta con nota de aviso (distancia y frente), se entrega y la superficie queda sin progresiva y con `dEje`; uno cercano sigue igual; en el Modelo 2D entra con la nota, la barra de la resaltada lo explica y no ofrece «Ir a su sección»; planta, desarrollada, lista y sección sin errores; celular |
| prueba10 | Ficha en pantallas medianas, «atrás», búsqueda por capa, aceptar sin señal, gabinete sin «Editar» (solo cambiar capa), superposición, depuración de fotos, jefe en Modelo 2D |

`capturas.js` toma fotos de las pantallas principales en celular y computadora (`node pruebas/capturas.js <carpeta>`), útil para comparar antes y después de un cambio de diseño. `filtros.js` reúne las ayudas que usan las pruebas para manejar los filtros del panel.

## Reglas de Firebase (emulador)

`pruebas/reglas/reglas.test.js` prueba `firestore.rules` en el emulador (no toca la base real): código SKT-TOP, entrega con XML y carpeta opcional, permisos del jefe (renombrar capa, mover frente, el atajo «excel» cerrado), superficies y bases, quitar un frente, listas, correlativo, resumen, archivos y usuarios. Hace falta Java 21 y, una vez, `npm i --no-save firebase-tools@14 @firebase/rules-unit-testing@4 firebase@11`. Desde la raíz:

```
node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-lib --config pruebas/reglas/firebase.json "node pruebas/reglas/reglas.test.js"
```
