# Cuts a sheet of separate pencil drawings into transparent PNGs: outside clear, inside white.
# powershell -ExecutionPolicy Bypass -File tools/cut-sheet.ps1 <sheet.png> <outDir> "name1,name2,name3,name4" [cols] [rows] [maxSize] ["x,y;x,y" closed holes to clear] [gap] ["x1,y1,x2,y2;..." invisible closing lines]
param($in,$dir,$names,[int]$cols=2,[int]$rows=2,[int]$max=900,$holes="",[int]$gap=6,$walls="")
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;using System.Drawing;using System.Drawing.Imaging;using System.Drawing.Drawing2D;using System.Runtime.InteropServices;using System.Collections.Generic;
public class Cut{
 static bool[] Dil(bool[] m,int w,int h,int R){var t=new bool[w*h];var o=new bool[w*h];
  for(int y=0;y<h;y++){int last=-99999;for(int x=0;x<w;x++){if(m[y*w+x])last=x;if(x-last<=R)t[y*w+x]=true;}last=99999;for(int x=w-1;x>=0;x--){if(m[y*w+x])last=x;if(last-x<=R)t[y*w+x]=true;}}
  for(int x=0;x<w;x++){int last=-99999;for(int y=0;y<h;y++){if(t[y*w+x])last=y;if(y-last<=R)o[y*w+x]=true;}last=99999;for(int y=h-1;y>=0;y--){if(t[y*w+x])last=y;if(last-y<=R)o[y*w+x]=true;}}return o;}
 static void Flood(bool[] wall,bool[] seen,Queue<int> q,int w,int h){while(q.Count>0){int i=q.Dequeue(),x=i%w,y=i/w;for(int k=0;k<4;k++){int a=x+(k==0?1:k==1?-1:0),b=y+(k==2?1:k==3?-1:0);if(a<0||b<0||a>=w||b>=h)continue;int j=b*w+a;if(!wall[j]&&!seen[j]){seen[j]=true;q.Enqueue(j);}}}}
 public static string Run(string fi,string dir,string[] names,int cols,int rows,int max,string holes,int gap,string walls){
  var b=new Bitmap(fi);int w=b.Width,h=b.Height;var bd=b.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);var px=new int[w*h];Marshal.Copy(bd.Scan0,px,0,w*h);b.UnlockBits(bd);
  var ink=new bool[w*h];for(int i=0;i<w*h;i++)ink[i]=(px[i]>>8&255)<190;
  // open drawings (a bust without a bottom line) are closed with invisible segments "x1,y1,x2,y2;..."
  foreach(var s in walls.Split(new[]{';'},StringSplitOptions.RemoveEmptyEntries)){var p=Array.ConvertAll(s.Split(','),float.Parse);int n0=(int)(Math.Abs(p[2]-p[0])+Math.Abs(p[3]-p[1]))+1;for(int k=0;k<=n0;k++){int x=(int)(p[0]+(p[2]-p[0])*k/n0),y=(int)(p[1]+(p[3]-p[1])*k/n0);if(x>=0&&y>=0&&x<w&&y<h)ink[y*w+x]=true;}}
  var wall=Dil(ink,w,h,gap);var seen=new bool[w*h];var q=new Queue<int>();
  for(int x=0;x<w;x++)foreach(int j in new[]{x,(h-1)*w+x})if(!wall[j]&&!seen[j]){seen[j]=true;q.Enqueue(j);}
  for(int y=0;y<h;y++)foreach(int j in new[]{y*w,y*w+w-1})if(!wall[j]&&!seen[j]){seen[j]=true;q.Enqueue(j);}
  foreach(var s in holes.Split(new[]{';'},StringSplitOptions.RemoveEmptyEntries)){var p=s.Split(',');int j=int.Parse(p[1])*w+int.Parse(p[0]);if(!wall[j]&&!seen[j]){seen[j]=true;q.Enqueue(j);}}
  Flood(wall,seen,q,w,h);var grow=Dil(seen,w,h,gap+1);var outs=new bool[w*h];for(int i=0;i<w*h;i++)outs[i]=grow[i]&&!ink[i];
  // pieces, each given to the cell where its centre falls
  var lab=new int[w*h];var cell=new List<int>{-1};int n=0;
  for(int s=0;s<w*h;s++)if(!outs[s]&&lab[s]==0){n++;long sx=0,sy=0,c=0;q.Enqueue(s);lab[s]=n;while(q.Count>0){int i=q.Dequeue(),x=i%w,y=i/w;sx+=x;sy+=y;c++;for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int a=x+dx,e=y+dy;if(a<0||e<0||a>=w||e>=h)continue;int j=e*w+a;if(!outs[j]&&lab[j]==0){lab[j]=n;q.Enqueue(j);}}}
   cell.Add(c<40?-1:(int)(sy/c*rows/h)*cols+(int)(sx/c*cols/w));}
  string log="";
  for(int k=0;k<names.Length;k++){if(names[k]=="-")continue;var m=new bool[w*h];int x0=w,y0=h,x1=-1,y1=-1;for(int i=0;i<w*h;i++)if(lab[i]>0&&cell[lab[i]]==k){m[i]=true;int x=i%w,y=i/w;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
   if(x1<0)continue;var near=Dil(m,w,h,10);x0=Math.Max(0,x0-10);y0=Math.Max(0,y0-10);x1=Math.Min(w-1,x1+10);y1=Math.Min(h-1,y1+10);int W=x1-x0+1,H=y1-y0+1;var o=new int[W*H];
   for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=(y+y0)*w+x+x0,g=px[i]>>8&255;if(m[i])o[y*W+x]=(255<<24)|(g<<16)|(g<<8)|g;else if(near[i]&&outs[i]){int a=Math.Min(255,Math.Max(0,(255-g)*255/217));o[y*W+x]=(a<<24)|(38<<16)|(38<<8)|38;}else o[y*W+x]=0x00ffffff;}
   var r=new Bitmap(W,H,PixelFormat.Format32bppArgb);var rd=r.LockBits(new Rectangle(0,0,W,H),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);Marshal.Copy(o,0,rd.Scan0,W*H);r.UnlockBits(rd);
   double f=Math.Min(1.0,max/(double)Math.Max(W,H));var z=new Bitmap((int)(W*f),(int)(H*f),PixelFormat.Format32bppArgb);using(var g=Graphics.FromImage(z)){g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.PixelOffsetMode=PixelOffsetMode.HighQuality;g.DrawImage(r,0,0,z.Width,z.Height);}
   z.Save(dir+"/"+names[k]+".png",ImageFormat.Png);log+=names[k]+" "+z.Width+"x"+z.Height+"  ";}
  return log;}
}
"@
[Cut]::Run($in,$dir,$names.Split(','),$cols,$rows,$max,$holes,$gap,$walls)
