$p = Join-Path (Get-Location) 'index12.html'
$c = Get-Content $p -Encoding UTF8
$all = $c -join "`n"

$scriptStart = 0
for ($i=0; $i -lt $c.Count; $i++) { if ($c[$i] -match '^\s*<script>\s*$') { $scriptStart = $i; break } }
$htmlPart = ($c[0..($scriptStart-1)]) -join "`n"
$jsPart = ($c[$scriptStart..($c.Count-1)]) -join "`n"

$out = @()
$out += "SCRIPT_START_LINE=$($scriptStart+1)"

$out += "`n=== HTML TEXT NODES (unique) ==="
$htmlText = [regex]::Matches($htmlPart, '>([^<>]*[\u0600-\u06FF][^<>]*)<')
$set = New-Object System.Collections.Generic.HashSet[string]
foreach ($m in $htmlText) { [void]$set.Add($m.Groups[1].Value.Trim()) }
$set | Sort-Object | ForEach-Object { $out += $_ }

$out += "`n=== HTML ATTR VALUES (unique) ==="
$attrs = [regex]::Matches($htmlPart, '(placeholder|title|value|alt|aria-label)="([^"]*[\u0600-\u06FF][^"]*)"')
$set2 = New-Object System.Collections.Generic.HashSet[string]
foreach ($m in $attrs) { [void]$set2.Add($m.Groups[1].Value + '||' + $m.Groups[2].Value) }
$set2 | Sort-Object | ForEach-Object { $out += $_ }

$out += "`n=== JS STRING LITERALS (unique) ==="
$jsPattern = '(?:''([^''\n]*[\u0600-\u06FF][^''\n]*)''|"([^"\n]*[\u0600-\u06FF][^"\n]*)"|`([^`\n]*[\u0600-\u06FF][^`\n]*)`)'
$jsStr = [regex]::Matches($jsPart, $jsPattern)
$set3 = New-Object System.Collections.Generic.HashSet[string]
foreach ($m in $jsStr) {
  $v = $m.Groups[1].Value; if ($v -eq '') { $v = $m.Groups[2].Value }; if ($v -eq '') { $v = $m.Groups[3].Value }
  if ($v -ne '') { [void]$set3.Add($v) }
}
$set3 | Sort-Object | ForEach-Object { $out += $_ }

$out += "`n=== COUNTS ==="
$out += "htmlText: $($set.Count) attrs: $($set2.Count) jsStr: $($set3.Count) total: $($set.Count + $set2.Count + $set3.Count)"

$out += "`n=== HTML TEXT NODES LATIN (unique) ==="
$lat = [regex]::Matches($htmlPart, '>([A-Za-z][A-Za-z0-9 ,''&;:!?\.\-/()]{2,})<')
$set4 = New-Object System.Collections.Generic.HashSet[string]
foreach ($m in $lat) { [void]$set4.Add($m.Groups[1].Value.Trim()) }
$set4 | Sort-Object | ForEach-Object { $out += $_ }

$out += "`n=== DATE/DAY USAGE LINES ==="
for ($i=$scriptStart; $i -lt $c.Count; $i++) {
  if ($c[$i] -match 'toLocale|dayNames|monthNames|getDay\(|months|days\b') { $out += "$($i+1): $($c[$i].Trim())" }
}

$out -join "`n" | Set-Content -Path (Join-Path (Get-Location) '_strings.txt') -Encoding UTF8
"done: $($out.Count) lines"