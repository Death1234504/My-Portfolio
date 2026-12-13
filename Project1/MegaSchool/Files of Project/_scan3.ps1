$p = Join-Path (Get-Location) 'index12.html'
$c = Get-Content $p -Encoding UTF8
$scriptStart = 0
for ($i=0; $i -lt $c.Count; $i++) { if ($c[$i] -match '^\s*<script>\s*$') { $scriptStart = $i; break } }
$htmlPart = ($c[0..($scriptStart-1)]) -join "`n"
$jsPart = ($c[$scriptStart..($c.Count-1)]) -join "`n"
$out = @()

# Set D: inner texts of HTML fragments inside JS templates (no {} interpolation)
$out += "=== JS TEMPLATE INNER TEXTS (unique, no interpolation) ==="
$m = [regex]::Matches($jsPart, '>([^<>{}]*[\u0600-\u06FF][^<>{}]*)<')
$set = New-Object System.Collections.Generic.HashSet[string]
foreach ($x in $m) { [void]$set.Add($x.Groups[1].Value.Trim()) }
$set | Sort-Object | ForEach-Object { $out += $_ }
$out += "COUNT: $($set.Count)"

# Set E: JS literals with Arabic AND interpolation
$out += "`n=== JS LITERALS WITH INTERPOLATION (need ti) ==="
$allStrPattern = '(?:''([^''\n]*[\u0600-\u06FF][^''\n]*)''|"([^"\n]*[\u0600-\u06FF][^"\n]*)"|`([^`\n]*[\u0600-\u06FF][^`\n]*)`)'
$allStr = [regex]::Matches($jsPart, $allStrPattern)
$setE = New-Object System.Collections.Generic.HashSet[string]
foreach ($x in $allStr) {
  $v = $x.Groups[1].Value; if ($v -eq '') { $v = $x.Groups[2].Value }; if ($v -eq '') { $v = $x.Groups[3].Value }
  if ($v -match '\$\{') { [void]$setE.Add($v) }
}
$setE | Sort-Object | ForEach-Object { $out += $_ }
$out += "COUNT: $($setE.Count)"

# textContent / .text / innerText reads (data risk)
$out += "`n=== textContent/.text/innerText READS (assignments to vars or comparisons) ==="
for ($i=$scriptStart; $i -lt $c.Count; $i++) {
  if ($c[$i] -match '\.textContent\s*[!=]==|=\s*\w+\.textContent|\.innerText|\.text\b\s*[!=]=|selectedOptions|\.options\[') { $out += "$($i+1): $($c[$i].Trim())" }
}

# value attr contexts in HTML
$out += "`n=== value= ATTR LINE CONTEXTS (HTML) ==="
for ($i=0; $i -lt $scriptStart; $i++) {
  if ($c[$i] -match 'value="[^"]*[\u0600-\u06FF]' -and $c[$i] -match '<(option|input|button)') { $out += "$($i+1): $($c[$i].Trim())" }
}

$out -join "`n" | Set-Content -Path (Join-Path (Get-Location) '_strings2.txt') -Encoding UTF8
"done"