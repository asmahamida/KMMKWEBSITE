$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
$updates = @(
  @{ Path = 'about.html'; Script = '<script type="module" src="js/public-about.js"></script>' },
  @{ Path = 'dept.html'; Script = '<script type="module" src="js/public-dept.js"></script>' },
  @{ Path = 'prestasi.html'; Script = '<script type="module" src="js/public-prestasi.js"></script>' }
)
foreach ($item in $updates) {
  $path = Join-Path $root $item.Path
  if (!(Test-Path $path)) { throw "File tidak ditemukan: $($item.Path). Jalankan script dari folder utama repository." }
  $html = Get-Content $path -Raw
  $fileName = [IO.Path]::GetFileNameWithoutExtension($item.Path)
  if ($html -notmatch [regex]::Escape($item.Script)) {
    $html = $html -replace '(?i)</body>', "    $($item.Script)`r`n</body>"
    Set-Content -Path $path -Value $html -Encoding UTF8
  }
}
$programPath = Join-Path $root 'admin/program.html'
if (Test-Path $programPath) {
  $html = Get-Content $programPath -Raw
  if ($html -notmatch 'id="fotoProgram"') {
    $html = $html -replace '(<textarea id="deskripsiProgram"[^>]*></textarea>)', '$1' + "`r`n                <label>Foto Program (opsional)</label>`r`n                <input type=`"file`" id=`"fotoProgram`" accept=`"image/jpeg,image/png,image/webp`">"
    Set-Content -Path $programPath -Value $html -Encoding UTF8
  }
}
$staffPath = Join-Path $root 'admin/staff.html'
if (Test-Path $staffPath) {
  $html = Get-Content $staffPath -Raw
  $staffScript = '<script type="module" src="../js/staff-bulk.js"></script>'
  if ($html -notmatch [regex]::Escape($staffScript)) {
    $html = $html -replace '(?i)</body>', "    $staffScript`r`n</body>"
    Set-Content -Path $staffPath -Value $html -Encoding UTF8
  }
}
Write-Host 'HTML berhasil diperbarui. Integrasi halaman publik, input foto program, dan impor staff massal sudah ditambahkan.' -ForegroundColor Green
