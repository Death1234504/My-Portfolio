$p = Join-Path (Get-Location) 'index12.html'
$c = Get-Content $p -Encoding UTF8
$all = $c -join "`n"
$out = @()
$out += "=== alert/confirm/toast counts ==="
$out += "alert: " + [regex]::Matches($all, 'alert\(').Count
$out += "confirm: " + [regex]::Matches($all, 'confirm\(').Count
$out += "showToast/showNotification/showAlert: " + [regex]::Matches($all, 'showToast|showNotification|showAlert').Count
$out += "=== notification/show function definitions ==="
foreach ($m in [regex]::Matches($all, 'function\s+(\w+)\s*\([^)]*\)\s*\{[^]{0,200}')) {
  if ($m.Value -match 'notif|toast|alert|message') { $out += $m.Value.Substring(0, [Math]::Min(300, $m.Value.Length)) }
}
$out += "=== lines with showToast( or showNotification( ==="
for ($i=0; $i -lt $c.Count; $i++) { if ($c[$i] -match 'function\s+showToast|function\s+showNotification|function\s+showAlert|function\s+showMessage') { $out += "$($i+1): $($c[$i].Trim())" } }
$out += "=== header area (lines 2320-2460) ==="
$out += $c[2319..2459] -join "`n"
$out -join "`n" | Set-Content -Path (Join-Path (Get-Location) '_scan1.txt') -Encoding UTF8
"done"