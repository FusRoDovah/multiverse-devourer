@echo off
rem ==========================================================================
rem  code-size.bat - shows how much code is in each part of the game.
rem
rem  Usage (from the repo folder, or just double-click it):
rem     code-size.bat            breakdown, sections of files with 800+ lines
rem     code-size.bat 400        also break down files with 400+ lines
rem     code-size.bat 0          section breakdown of every file that has sections
rem
rem  Needs nothing but Windows (it runs the PowerShell part below).
rem  Counts only files tracked by git when git is installed, otherwise every
rem  file except node_modules, .git and tests/shots.
rem ==========================================================================
setlocal
cd /d "%~dp0"
set "CS_SELF=%~f0"
set "CS_MIN=%~1"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText($env:CS_SELF); $m='#'+'#PS#'+'#'; iex $s.Substring($s.LastIndexOf($m)+$m.Length)"
set "CS_RC=%ERRORLEVEL%"
rem Keep the window open when started by double-click from Explorer.
echo %CMDCMDLINE% | find /i "/c" >nul && pause
exit /b %CS_RC%

##PS##
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
$minLines = 800
if ($env:CS_MIN -match '^\d+$') { $minLines = [int]$env:CS_MIN }

$root = (Get-Location).Path
$textExt = @('.js', '.css', '.html', '.htm', '.md', '.json')
$skipFiles = @('package-lock.json')   # generated, not written by hand

# ---------- collect files ----------
$paths = $null
if (Get-Command git -ErrorAction SilentlyContinue) {
  try { $paths = & git ls-files 2>$null; if ($LASTEXITCODE -ne 0) { $paths = $null } } catch { $paths = $null }
}
if (-not $paths) {
  $paths = Get-ChildItem -Recurse -File | ForEach-Object {
    $_.FullName.Substring($root.Length + 1).Replace('\', '/')
  } | Where-Object { $_ -notmatch '^(node_modules|\.git|tests/shots)/' }
}

function Get-Area([string]$p) {
  if ($p -like 'scripts/*') { return 'Game logic   (scripts/)' }
  if ($p -like 'data/*')    { return 'Game data    (data/)' }
  if ($p -like 'styles/*')  { return 'Styles       (styles/)' }
  if ($p -like 'tests/*')   { return 'Tests & sims (tests/)' }
  if ($p -match '^[^/]+\.html?$') { return 'Pages        (*.html)' }
  if ($p -like '*.md')      { return 'Docs         (*.md)' }
  return 'Other'
}

$files = foreach ($p in $paths) {
  $ext = [IO.Path]::GetExtension($p).ToLower()
  if ($textExt -notcontains $ext) { continue }
  if ($skipFiles -contains [IO.Path]::GetFileName($p)) { continue }
  $full = Join-Path $root $p
  if (-not (Test-Path -LiteralPath $full)) { continue }
  $lines = [IO.File]::ReadAllLines($full)
  $blank = 0; $comment = 0; $inBlock = $false; $chars = 0
  foreach ($l in $lines) {
    $chars += $l.Length
    $t = $l.Trim()
    if ($t -eq '') { $blank++; continue }
    if ($inBlock) { $comment++; if ($t.Contains('*/')) { $inBlock = $false }; continue }
    if ($t.StartsWith('//')) { $comment++; continue }
    if ($t.StartsWith('/*')) { $comment++; if (-not $t.Contains('*/')) { $inBlock = $true }; continue }
    if ($t.StartsWith('<!--') -and $t.EndsWith('-->')) { $comment++; continue }
  }
  [pscustomobject]@{
    Path    = $p
    Area    = Get-Area $p
    Lines   = $lines.Count
    Code    = $lines.Count - $blank - $comment
    Chars   = $chars
    Bytes   = (Get-Item -LiteralPath $full).Length
    Text    = $lines
  }
}

if (-not $files) { Write-Host 'No source files found. Run this from the game''s folder.'; exit 1 }

function Fmt([long]$n) { return $n.ToString('N0', [Globalization.CultureInfo]::InvariantCulture) }
function KB([long]$b)  { return ((Fmt ([Math]::Round($b / 1KB))) + ' KB') }
function Pct([double]$a, [double]$b) { if ($b -eq 0) { return '' }; return ('{0,5:N1}%' -f (100 * $a / $b)) }
function Bar([double]$a, [double]$max, [int]$w) { if ($max -le 0) { return '' }; return ('#' * [Math]::Max(0, [Math]::Round($w * $a / $max))) }
function Line { Write-Host ('-' * 104) }

# Headline numbers are for code only; the docs (*.md) are listed but not counted.
$codeFiles = @($files | Where-Object { $_.Path -notlike '*.md' })
$totLines = ($codeFiles | Measure-Object Lines -Sum).Sum
$totCode  = ($codeFiles | Measure-Object Code  -Sum).Sum
$totChars = ($codeFiles | Measure-Object Chars -Sum).Sum
$totBytes = ($codeFiles | Measure-Object Bytes -Sum).Sum

Write-Host ''
Write-Host '  MULTIVERSE DEVOURER - CODE SIZE'
Write-Host ("  {0} code files, {1} lines ({2} of them code, not blank or comment), {3} characters, {4}" -f `
  (Fmt $codeFiles.Count), (Fmt $totLines), (Fmt $totCode), (Fmt $totChars), (KB $totBytes))
Write-Host ''

# ---------- 1. by area ----------
Write-Host '  1. BY AREA'
Line
Write-Host ('  {0,-26}{1,7}{2,10}{3,10}{4,13}{5,10}{6,8}  {7}' -f 'Area', 'Files', 'Lines', 'Code', 'Characters', 'Size', 'Code%', '')
Line
$areas = $files | Group-Object Area | ForEach-Object {
  [pscustomobject]@{
    Name  = $_.Name; Files = $_.Count
    Lines = ($_.Group | Measure-Object Lines -Sum).Sum
    Code  = ($_.Group | Measure-Object Code  -Sum).Sum
    Chars = ($_.Group | Measure-Object Chars -Sum).Sum
    Bytes = ($_.Group | Measure-Object Bytes -Sum).Sum
  }
} | Sort-Object Code -Descending
$areas = @($areas | Where-Object { $_.Name -notlike 'Docs*' }) + @($areas | Where-Object { $_.Name -like 'Docs*' })
$maxA = ($areas | Measure-Object Code -Maximum).Maximum
foreach ($a in $areas) {
  $isDoc = $a.Name -like 'Docs*'
  $pc = if ($isDoc) { '     -' } else { Pct $a.Code $totCode }
  $bar = if ($isDoc) { '(not code, not in totals)' } else { Bar $a.Code $maxA 20 }
  Write-Host ('  {0,-26}{1,7}{2,10}{3,10}{4,13}{5,10}{6,8}  {7}' -f $a.Name, $a.Files, (Fmt $a.Lines), (Fmt $a.Code), (Fmt $a.Chars), (KB $a.Bytes), $pc, $bar)
}
Line
Write-Host ('  {0,-26}{1,7}{2,10}{3,10}{4,13}{5,10}' -f 'Total (code)', $codeFiles.Count, (Fmt $totLines), (Fmt $totCode), (Fmt $totChars), (KB $totBytes))
Write-Host ''

# ---------- 2. by game system (scripts/X.js + data/X.js) ----------
# Files that belong to another system's name.
$alias = @{ 'adminui' = 'admin'; 'adminpresets' = 'admin'; 'fpsview' = 'fps'; 'slimedashview' = 'slimedash'; 'dengames' = 'den'; 'labpage' = 'lab' }
$sys = @{}
foreach ($f in $files | Where-Object { $_.Path -like 'scripts/*' -or $_.Path -like 'data/*' }) {
  $parts = $f.Path.Split('/')
  $name = if ($parts.Count -gt 2) { $parts[1] } else { [IO.Path]::GetFileNameWithoutExtension($f.Path) }
  if ($alias.ContainsKey($name)) { $name = $alias[$name] }
  if (-not $sys.ContainsKey($name)) { $sys[$name] = [pscustomobject]@{ Name = $name; Logic = 0; Data = 0; Code = 0; Chars = 0 } }
  $e = $sys[$name]
  if ($f.Path -like 'scripts/*') { $e.Logic += $f.Code } else { $e.Data += $f.Code }
  $e.Code += $f.Code
  $e.Chars += $f.Chars
}
$sysTotal = ($sys.Values | Measure-Object Code -Sum).Sum
Write-Host '  2. BY GAME SYSTEM   (scripts/<name>.js + data/<name>.js; Logic/Data/Total are code lines)'
Line
Write-Host ('  {0,-20}{1,10}{2,10}{3,10}{4,13}{5,8}  {6}' -f 'System', 'Logic', 'Data', 'Total', 'Characters', 'Share', '')
Line
$sorted = $sys.Values | Sort-Object Code -Descending
$maxS = ($sorted | Select-Object -First 1).Code
foreach ($e in $sorted) {
  $lg = if ($e.Logic) { Fmt $e.Logic } else { '-' }
  $dt = if ($e.Data)  { Fmt $e.Data }  else { '-' }
  Write-Host ('  {0,-20}{1,10}{2,10}{3,10}{4,13}{5,8}  {6}' -f $e.Name, $lg, $dt, (Fmt $e.Code), (Fmt $e.Chars), (Pct $e.Code $sysTotal), (Bar $e.Code $maxS 30))
}
Line
Write-Host ('  {0,-20}{1,10}{2,10}{3,10}{4,13}' -f "$($sys.Count) systems", (Fmt (($sys.Values | Measure-Object Logic -Sum).Sum)), (Fmt (($sys.Values | Measure-Object Data -Sum).Sum)), (Fmt $sysTotal), (Fmt (($sys.Values | Measure-Object Chars -Sum).Sum)))
Write-Host ''

# ---------- 3. other files ----------
Write-Host '  3. OTHER FILES      (styles, pages, tests, docs)'
Line
Write-Host ('  {0,-40}{1,10}{2,10}{3,13}{4,10}' -f 'File', 'Lines', 'Code', 'Characters', 'Size')
Line
foreach ($f in $files | Where-Object { $_.Path -notlike 'scripts/*' -and $_.Path -notlike 'data/*' } | Sort-Object Lines -Descending) {
  Write-Host ('  {0,-40}{1,10}{2,10}{3,13}{4,10}' -f $f.Path, (Fmt $f.Lines), (Fmt $f.Code), (Fmt $f.Chars), (KB $f.Bytes))
}
Line
Write-Host ''

# ---------- 4. sections inside big files ----------
# A section starts at a comment marker such as
#   /* ---------- Combat ---------- */      // ---- Phase 3a ----
#   /* ======================================
#      Actions (click) and changes
#      ====================================== */
# '=' markers rank above '-' markers, and deeper indentation means a subsection.
$markerRx = '^(\s*)(?:/\*|//)\s*([-=])[-=]{2,}\s*(.*)$'
Write-Host ("  4. SECTIONS INSIDE BIG FILES   (game files with {0}+ lines, split at their section comments)" -f $minLines)
$big = $files | Where-Object { $_.Lines -ge $minLines -and $_.Path -match '\.(js|css|html?)$' -and $_.Path -notlike 'tests/*' } | Sort-Object Lines -Descending
$shown = 0
foreach ($f in $big) {
  $text = $f.Text
  $marks = @()
  for ($i = 0; $i -lt $text.Count; $i++) {
    $m = [regex]::Match($text[$i], $markerRx)
    if (-not $m.Success) { continue }
    $rest = $m.Groups[3].Value
    $name = $null
    if ($rest -match '^(\*/)?\s*$') {
      # Banner style: the title is on the next line.
      if ($i + 1 -lt $text.Count) { $name = $text[$i + 1].Trim() }
      if ($name -match '^[-=*/\s]*$') { $name = $null }
    } elseif ($rest -match '^(.*?)\s*[-=]{2,}\s*(\*/)?\s*$') {
      $name = $Matches[1]
    }
    if (-not $name) { continue }
    # Plain ASCII so the Windows console shows it correctly.
    $name = $name.Replace([string][char]0x2013, '-').Replace([string][char]0x2014, '-').Replace([string][char]0x2192, '->').Replace([string][char]0xD7, 'x')
    $name = $name.Replace([string][char]0x2018, "'").Replace([string][char]0x2019, "'").Replace([string][char]0x201C, '"').Replace([string][char]0x201D, '"')
    if ($name.Length -gt 54) { $name = $name.Substring(0, 51) + '...' }
    $weight = $m.Groups[1].Value.Replace("`t", '    ').Length * 2 + $(if ($m.Groups[2].Value -eq '-') { 1 } else { 0 })
    $marks += [pscustomobject]@{ Line = $i; Name = $name; Weight = $weight }
  }
  if ($marks.Count -lt 2) { continue }
  $shown++
  # charsBefore[i] = characters in lines 0..i-1, so a section's characters are a difference.
  $charsBefore = New-Object 'long[]' ($text.Count + 1)
  for ($i = 0; $i -lt $text.Count; $i++) { $charsBefore[$i + 1] = $charsBefore[$i] + $text[$i].Length }
  Write-Host ''
  Write-Host ("  {0}   ({1} lines, {2} characters, {3} sections)" -f $f.Path, (Fmt $f.Lines), (Fmt $f.Chars), $marks.Count)
  Line
  Write-Host ('  {0,-62}{1,8}{2,8}{3,12}' -f 'Section', 'Lines', 'Share', 'Characters')
  Line
  $first = $marks[0].Line
  if ($first -gt 0) {
    Write-Host ('  {0,-62}{1,8}{2,8}{3,12}  {4}' -f '(top of file)', (Fmt $first), (Pct $first $f.Lines), (Fmt $charsBefore[$first]), (Bar $first $f.Lines 12))
  }
  $open = New-Object System.Collections.ArrayList   # weights of the sections this one sits inside
  for ($k = 0; $k -lt $marks.Count; $k++) {
    $end = $text.Count
    for ($j = $k + 1; $j -lt $marks.Count; $j++) {
      if ($marks[$j].Weight -le $marks[$k].Weight) { $end = $marks[$j].Line; break }
    }
    $len = $end - $marks[$k].Line
    while ($open.Count -gt 0 -and $open[$open.Count - 1] -ge $marks[$k].Weight) { $open.RemoveAt($open.Count - 1) }
    $depth = $open.Count
    [void]$open.Add($marks[$k].Weight)
    $label = ('  ' * $depth) + $marks[$k].Name
    if ($label.Length -gt 60) { $label = $label.Substring(0, 57) + '...' }
    $ch = $charsBefore[$end] - $charsBefore[$marks[$k].Line]
    Write-Host ('  {0,-62}{1,8}{2,8}{3,12}  {4}' -f $label, (Fmt $len), (Pct $len $f.Lines), (Fmt $ch), (Bar $len $f.Lines 12))
  }
  Line
}
if ($shown -eq 0) { Write-Host '  (no big file has section comments)' }
Write-Host ''
Write-Host '  Lines = every line. Code = lines that are not blank and not only a comment.'
Write-Host '  Characters = every character on every line (spaces and comments too, line breaks not).'
Write-Host '  In section 4 a subsection is indented, and its lines also count in its parent.'
Write-Host ''
