# Revisa en Excel de verdad los .xlsx que exporta la app (no es parte de la bateria automatica; se corre a mano en una PC con Excel).
# Abre cada archivo en una instancia NUEVA y oculta de Excel (no toca los Excel que tengas abiertos) y revisa:
#   - que abra sin reparar: CorruptLoad normal (un archivo danado da error) y sin registro de reparacion nuevo en %TEMP%
#   - las hojas (datos, Dashboard, Tabla dinamica, Resumen), que las formulas del Dashboard recalculadas den lo guardado en el archivo
#   - la tabla dinamica (RefreshTable sin error y su total = filas de datos) y los 2 graficos (se exportan a PNG para mirarlos)
#   - que el Dashboard siga al filtro: filtra la hoja de datos por un estado y el total del Dashboard pasa a contar solo eso
# Al final cierra esa instancia (Quit + liberar el objeto y, si quedara viva, se cierra SOLO su proceso).
# Uso:  powershell -ExecutionPolicy Bypass -File pruebas\excel-com.ps1 pruebas\capturas\prueba63\todo-120.xlsx [otro.xlsx ...]
#       (sin archivos revisa los .xlsx de pruebas\capturas\prueba63, que deja "PUERTO=8771 node pruebas/prueba63.js")
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Archivos)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);'
if (-not $Archivos -or $Archivos.Count -eq 0) { $Archivos = Get-ChildItem (Join-Path $PSScriptRoot 'capturas\prueba63') -Filter *.xlsx | ForEach-Object FullName }
$fallas = 0
function Ok($c, $m) { if ($c) { Write-Host "ok  - $m" } else { Write-Host "FALLA: $m"; $script:fallas++ } }
# Formulas y valores guardados de una hoja del zip: @{ 'B8' = @{ f = '...'; v = '...' } }
function Formulas($ruta, $parte) {
  $z = [IO.Compression.ZipFile]::OpenRead($ruta); try { $e = $z.GetEntry($parte); $sr = New-Object IO.StreamReader($e.Open()); $x = $sr.ReadToEnd(); $sr.Close() } finally { $z.Dispose() }
  $o = @{}; foreach ($m in [regex]::Matches($x, '<c r="([A-Z]+\d+)"[^>]*?>(<f>(.*?)</f>)(<v>(.*?)</v>)?</c>')) { $o[$m.Groups[1].Value] = @{ f = [Net.WebUtility]::HtmlDecode($m.Groups[3].Value); v = [Net.WebUtility]::HtmlDecode($m.Groups[5].Value) } }
  return $o
}
$xl = $null; $pidXl = 0
try {
  $xl = New-Object -ComObject Excel.Application
  $xl.Visible = $false; $xl.DisplayAlerts = $false; $xl.ScreenUpdating = $false; $xl.AskToUpdateLinks = $false
  $null = [W.U]::GetWindowThreadProcessId([IntPtr]$xl.Hwnd, [ref]$pidXl)
  Write-Host "Excel $($xl.Version) (instancia nueva, proceso $pidXl)"
  foreach ($a in $Archivos) {
    $ruta = (Resolve-Path $a).Path; $nom = Split-Path $ruta -Leaf; Write-Host "`n== $nom"
    $antes = Get-Date; $wb = $null
    try {
      # Open(Filename, UpdateLinks, ReadOnly, Format, Password, WriteResPassword, IgnoreReadOnlyRecommended, Origin, Delimiter, Editable, Notify, Converter, AddToMru, Local, CorruptLoad=0 normal)
      $m = [Type]::Missing
      $wb = $xl.Workbooks.Open.Invoke(@($ruta, 0, $true, $m, $m, $m, $true, $m, $m, $false, $false, $m, $false, $m, 0))
      $rep = Get-ChildItem $env:TEMP -Filter 'error*.xml' -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -ge $antes.AddSeconds(-1) }
      Ok (-not $rep) "abre sin reparar$(if ($rep) { ': registro de reparacion ' + ($rep | Select-Object -First 1).FullName })"
      $hojas = @(); foreach ($h in $wb.Worksheets) { $hojas += $h.Name }
      Ok ($hojas.Count -eq 4 -and $hojas[1] -eq 'Dashboard' -and $hojas[3] -eq 'Resumen') "hojas: $($hojas -join ' | ') (abre en: $($wb.ActiveSheet.Name))"
      $datos = $wb.Worksheets.Item(1); $dash = $wb.Worksheets.Item('Dashboard'); $piv = $wb.Worksheets.Item(3)
      # Formulas: Excel recalcula todo y debe dar lo mismo que lo guardado
      $xl.CalculateFull(); $t0 = Get-Date; while ($xl.CalculationState -ne 0 -and ((Get-Date) - $t0).TotalSeconds -lt 60) { Start-Sleep -Milliseconds 200 }
      $fs = Formulas $ruta 'xl/worksheets/sheet2.xml'; $mal = @()
      foreach ($k in $fs.Keys) { $c = $dash.Range($k); $g = $fs[$k].v; $e = $c.Value2
        if ($c.HasFormula -ne $true) { $mal += "$k sin formula"; continue }
        if ($e -is [double]) { if ([math]::Abs($e - [double]$g) -gt 1e-6 * [math]::Max(1, [math]::Abs($e))) { $mal += "$k excel=$e guardado=$g" } }
        elseif ("$e" -ne $g) { $mal += "$k excel='$e' guardado='$g'" } }
      Ok ($fs.Count -gt 10 -and $mal.Count -eq 0) "Dashboard: $($fs.Count) formulas recalculadas iguales a lo guardado$(if ($mal) { ': ' + ($mal | Select-Object -First 5) -join '; ' })"
      $errs = 0; foreach ($c in $dash.UsedRange.Cells) { if ($c.Value2 -is [int]) { $errs++ } }
      Ok ($errs -eq 0) "Dashboard sin errores (#N/A, #VALOR!...)"
      # Hoja de datos: filas y columna de estado
      $ur = $datos.AutoFilter.Range; $nFil = $ur.Rows.Count - 1; $cab = $ur.Rows.Item(1)
      $iEst = 0; for ($j = 1; $j -le $cab.Columns.Count; $j++) { if ($cab.Cells.Item(1, $j).Value2 -eq 'Estado') { $iEst = $j } }
      # Tabla dinamica
      $pts = $piv.PivotTables(); Ok ($pts.Count -eq 1) "tabla dinamica: $($pts.Count)"
      if ($pts.Count -eq 1) { $pt = $pts.Item(1); $okR = $true; try { $null = $pt.RefreshTable() } catch { $okR = $false }
        $tr = $pt.TableRange1; $gran = $tr.Cells.Item($tr.Rows.Count, $tr.Columns.Count).Value2
        Ok ($okR -and $gran -eq $nFil) "tabla dinamica: RefreshTable sin error, $($pt.RowFields().Count) campo de filas ($($pt.RowFields().Item(1).Name)), $($pt.ColumnFields().Count) de columnas ($($pt.ColumnFields().Item(1).Name)) y total general $gran = $nFil filas" }
      # Graficos
      $cos = $dash.ChartObjects(); Ok ($cos.Count -eq 2) "graficos en el Dashboard: $($cos.Count)"
      for ($i = 1; $i -le $cos.Count; $i++) { $ch = $cos.Item($i).Chart; $png = [IO.Path]::ChangeExtension($ruta, ".grafico$i.png"); $null = $ch.Export($png)
        Write-Host "     grafico ${i}: '$($ch.ChartTitle.Text)', $($ch.SeriesCollection().Count) serie(s), $($ch.SeriesCollection(1).Points().Count) puntos -> $png" }
      # El Dashboard sigue al filtro de la hoja de datos
      $rTot = 0; for ($r = 1; $r -le 30; $r++) { if ($dash.Cells.Item($r, 1).Value2 -eq 'General') { $rTot = $r + 1; break } }
      $est = $null; foreach ($c in $datos.Range($ur.Cells.Item(2, $iEst), $ur.Cells.Item($ur.Rows.Count, $iEst)).Cells) { if ($c.Value2) { $est = $c.Value2; break } }
      $nEst = $xl.WorksheetFunction.CountIf($datos.Range($ur.Cells.Item(2, $iEst), $ur.Cells.Item($ur.Rows.Count, $iEst)), $est)
      $null = $ur.AutoFilter($iEst, $est); $xl.Calculate()
      $tf = $dash.Cells.Item($rTot, 2).Value2
      Ok ($tf -eq $nEst) "con la hoja filtrada por '$est' el total del Dashboard pasa a $tf (filas con ese estado: $nEst)"
      $null = $datos.ShowAllData(); $xl.Calculate()
      Ok ($dash.Cells.Item($rTot, 2).Value2 -eq $nFil) "sin filtro vuelve a $($dash.Cells.Item($rTot, 2).Value2)"
    } catch { Ok $false "no se pudo abrir o revisar: $($_.Exception.Message)" }
    finally { if ($wb) { $wb.Close($false); $null = [Runtime.InteropServices.Marshal]::ReleaseComObject($wb) } }
  }
} finally {
  if ($xl) { try { $xl.Quit() } catch {} ; $null = [Runtime.InteropServices.Marshal]::ReleaseComObject($xl) }
  $xl = $null; [GC]::Collect(); [GC]::WaitForPendingFinalizers()
  if ($pidXl) { Start-Sleep -Milliseconds 800; $pr = Get-Process -Id $pidXl -ErrorAction SilentlyContinue; if ($pr) { Stop-Process -Id $pidXl -Force -ErrorAction SilentlyContinue; Write-Host "(se cerro el proceso $pidXl que quedo abierto)" } }
}
Write-Host "`n$(if ($fallas) { "$fallas FALLA(S)" } else { 'Todo bien' })"
exit $fallas
