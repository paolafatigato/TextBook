# sym.ps1 in out "leaf,x,y,size,angle;star,..."   small clumsy hand-drawn badges
param($in,$out,$list)
Add-Type -AssemblyName System.Drawing
$src=[Drawing.Image]::FromFile($in);$b=New-Object Drawing.Bitmap $src.Width,$src.Height;$g=[Drawing.Graphics]::FromImage($b);$g.DrawImage($src,0,0,$src.Width,$src.Height);$g.SmoothingMode='AntiAlias'
$leaf=@(@(-6,46,-30,28,-34,-4,-20,-34,4,-52,27,-26,31,6,18,32,-6,46),@(-6,72,-3,44,3,10,5,-22),@(0,20,-17,6),@(2,8,18,-8))
$star=,@(-5,-52,11,-17,49,-19,20,7,33,45,-2,22,-37,41,-22,6,-50,-12,-15,-16,-3,-55)
$i=0
foreach($e in $list.Split(';')){$p=$e.Split(',');$st=$g.Save();$g.TranslateTransform([float]$p[1],[float]$p[2]);$g.RotateTransform([float]$p[4]);$k=[float]$p[3]/100;$g.ScaleTransform($k,$k*(0.94+0.05*($i%3)))
 $sh=if($p[0] -eq 'leaf'){$leaf}else{,$star};$n=0
 foreach($s in $sh){$pts=New-Object 'Drawing.PointF[]' ($s.Length/2);for($j=0;$j -lt $pts.Length;$j++){$pts[$j]=New-Object Drawing.PointF ($s[2*$j]+(($i*7+$j*5)%5-2)),($s[2*$j+1]+(($i*3+$j*7)%5-2))}
  $pen=New-Object Drawing.Pen ([Drawing.Color]::FromArgb(25,25,25)),(8/$k);$pen.StartCap='Round';$pen.EndCap='Round';$pen.LineJoin='Round'
  if($n -eq 0){$gp=New-Object Drawing.Drawing2D.GraphicsPath;if($p[0] -eq 'leaf'){$gp.AddCurve($pts,0.5)}else{$gp.AddLines($pts)};$g.FillPath([Drawing.Brushes]::White,$gp);$g.DrawPath($pen,$gp)}else{$g.DrawCurve($pen,$pts,0.5)};$n++}
 $g.Restore($st);$i++}
$b.Save($out)
