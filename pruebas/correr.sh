#!/usr/bin/env bash
# Corre todas las pruebas de la app en un navegador real (Playwright) con Firebase simulado.
# Requisitos: Node.js y Playwright con Chromium (npm i -D playwright && npx playwright install chromium).
# Uso, desde la raíz del repositorio:  bash pruebas/correr.sh   (o una sola: bash pruebas/correr.sh prueba5)
cd "$(dirname "$0")/.."
node pruebas/servidor.js 8765 >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1
FALLAS=0
for t in ${@:-prueba prueba2 prueba3 prueba4 prueba5 prueba6 prueba7 prueba8 prueba9 prueba10 prueba11 prueba12 prueba13 prueba14 prueba15 prueba16 prueba17 prueba18 prueba19 prueba20 prueba21 prueba22 prueba23 prueba24 prueba25 prueba26 prueba27 prueba28 prueba29 prueba30 prueba31 prueba32 prueba33 prueba34 prueba35 prueba36 prueba37 prueba38 prueba39 prueba40 prueba41 prueba42 prueba43 prueba44 prueba45 prueba46 prueba47 prueba48 prueba49 prueba50 prueba51 prueba52 prueba53 prueba54 prueba55 prueba56 prueba57 prueba58 prueba59 prueba60 prueba61 prueba62 prueba63 prueba64 prueba65 prueba66 prueba67 prueba68 prueba69 prueba70}; do
  echo "=== $t"
  salida=$(node "pruebas/$t.js" 2>&1); code=$?
  echo "$salida" | grep -E "^FALLA|Errores|Error|PAGEERROR" ; echo "$salida" | grep -c "^ok" | xargs -I{} echo "{} revisiones correctas"
  [ $code -ne 0 ] && FALLAS=$((FALLAS+1))
done
echo; [ $FALLAS -eq 0 ] && echo "Todas las pruebas pasaron." || { echo "$FALLAS prueba(s) con fallas."; exit 1; }
