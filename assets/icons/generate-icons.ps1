Add-Type -AssemblyName System.Drawing

function New-RoundedRectPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function Draw-Icon([string]$path, [int]$size, [bool]$maskable) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::FromArgb(255, 15, 19, 24))

  $scale = $size / 512.0
  $g.ScaleTransform($scale, $scale)

  if (-not $maskable) {
    $bg = New-RoundedRectPath 8 8 496 496 108
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush ([System.Drawing.PointF]::new(0, 0)), ([System.Drawing.PointF]::new(0, 512)), ([System.Drawing.Color]::FromArgb(255, 31, 38, 47)), ([System.Drawing.Color]::FromArgb(255, 15, 19, 24))
    $g.FillPath($brush, $bg)
    $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(40, 255, 255, 255)), 3
    $g.DrawPath($pen, $bg)
  } else {
    $g.Clear([System.Drawing.Color]::FromArgb(255, 18, 22, 27))
  }

  # subtle amber glow circle
  $glow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(22, 242, 194, 48))
  $g.FillEllipse($glow, 80, 70, 352, 352)

  # tape-yellow diagonal accents
  $amber = [System.Drawing.Color]::FromArgb(255, 242, 194, 48)
  $tape = New-Object System.Drawing.SolidBrush $amber
  $g.TranslateTransform(256, 256); $g.RotateTransform(-32); $g.TranslateTransform(-256, -256)
  $g.FillRectangle($tape, -60, 392, 640, 26)
  $g.FillRectangle($tape, 160, 432, 280, 12)
  $g.ResetTransform()
  $g.ScaleTransform($scale, $scale)

  # car body
  $body = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pts = @(
    [System.Drawing.PointF]::new(82, 306),
    [System.Drawing.PointF]::new(96, 268),
    [System.Drawing.PointF]::new(142, 252),
    [System.Drawing.PointF]::new(176, 186),
    [System.Drawing.PointF]::new(206, 164),
    [System.Drawing.PointF]::new(322, 164),
    [System.Drawing.PointF]::new(356, 186),
    [System.Drawing.PointF]::new(394, 250),
    [System.Drawing.PointF]::new(424, 264),
    [System.Drawing.PointF]::new(432, 296),
    [System.Drawing.PointF]::new(426, 322),
    [System.Drawing.PointF]::new(392, 326),
    [System.Drawing.PointF]::new(386, 300),
    [System.Drawing.PointF]::new(142, 300),
    [System.Drawing.PointF]::new(134, 326),
    [System.Drawing.PointF]::new(92, 322)
  )
  $body.AddPolygon($pts)
  $g.FillPath($tape, $body)

  # windows cutout (dark)
  $dark = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 20, 25, 31))
  $win = New-Object System.Drawing.Drawing2D.GraphicsPath
  $win.AddPolygon(@(
    [System.Drawing.PointF]::new(196, 242),
    [System.Drawing.PointF]::new(222, 188),
    [System.Drawing.PointF]::new(262, 188),
    [System.Drawing.PointF]::new(262, 242)
  ))
  $g.FillPath($dark, $win)
  $win2 = New-Object System.Drawing.Drawing2D.GraphicsPath
  $win2.AddPolygon(@(
    [System.Drawing.PointF]::new(276, 242),
    [System.Drawing.PointF]::new(276, 188),
    [System.Drawing.PointF]::new(318, 188),
    [System.Drawing.PointF]::new(346, 242)
  ))
  $g.FillPath($dark, $win2)

  # wheels
  $wheelBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 17, 21, 27))
  $hubBrush = New-Object System.Drawing.SolidBrush $amber
  foreach ($wx in 164, 356) {
    $g.FillEllipse($wheelBrush, $wx - 46, 286, 92, 92)
    $g.FillEllipse($hubBrush, $wx - 24, 308, 48, 48)
    $g.FillEllipse($wheelBrush, $wx - 11, 321, 22, 22)
  }

  # headlight hint
  $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(230, 255, 245, 214))
  $g.FillEllipse($white, 404, 266, 20, 12)

  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$out = Join-Path $PSScriptRoot 'icons'
New-Item -ItemType Directory -Force -Path $out | Out-Null
Draw-Icon (Join-Path $out 'icon-512.png') 512 $false
Draw-Icon (Join-Path $out 'icon-192.png') 192 $false
Draw-Icon (Join-Path $out 'icon-maskable-512.png') 512 $true
Draw-Icon (Join-Path $out 'apple-touch-icon.png') 180 $false
Draw-Icon (Join-Path $out 'favicon-32.png') 32 $false
Write-Output "Icones gerados em $out"
Get-ChildItem $out | Select-Object Name, Length

