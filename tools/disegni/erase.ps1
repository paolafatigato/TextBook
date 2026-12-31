# Erases an area of a sheet (white polygon). erase.ps1 <in> <out.png> "x,y;x,y;x,y..."
param($in,$out,$pts)
Add-Type -AssemblyName System.Drawing
$b=New-Object Drawing.Bitmap (New-Object Drawing.Bitmap $in); $g=[Drawing.Graphics]::FromImage($b)
$p=[Drawing.PointF[]]($pts.Split(';')|%{$a=$_.Split(',');New-Object Drawing.PointF ([single]$a[0]),([single]$a[1])})
$g.FillPolygon([Drawing.Brushes]::White,$p); $b.Save($out)
