# Fills closed white areas with scribbled black pencil strokes.
# scribble.ps1 <in> <out> "x,y[,angle];x,y" ["x1,y1,x2,y2;..." invisible walls that close open areas]
param($in,$out,$seeds,$walls="")
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;using System.Drawing;using System.Drawing.Imaging;using System.Runtime.InteropServices;using System.Collections.Generic;
public class Scr{
 static int H(int x,int y,int s){unchecked{int h=x*374761393+y*668265263+s*1274126177;h=(h^(h>>13))*1274126177;return (h^(h>>16))&0xffff;}}
 static float N(float x,float y,int s){int a=(int)Math.Floor(x),b=(int)Math.Floor(y);float u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);float p=H(a,b,s),q=H(a+1,b,s),r=H(a,b+1,s),t=H(a+1,b+1,s);return ((p+(q-p)*u)*(1-v)+(r+(t-r)*u)*v)/65535f;}
 public static string Run(string fi,string fo,string seeds,string walls){
  var src=new Bitmap(fi);int w=src.Width,h=src.Height;var b=new Bitmap(w,h,PixelFormat.Format32bppArgb);using(var g=Graphics.FromImage(b))g.DrawImage(src,0,0,w,h);
  var bd=b.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadWrite,PixelFormat.Format32bppArgb);var px=new int[w*h];Marshal.Copy(bd.Scan0,px,0,w*h);
  var wall=new bool[w*h];for(int i=0;i<w*h;i++)wall[i]=(px[i]>>8&255)<150;
  foreach(var s in walls.Split(new[]{';'},StringSplitOptions.RemoveEmptyEntries)){var p=Array.ConvertAll(s.Split(','),float.Parse);int n=(int)(Math.Abs(p[2]-p[0])+Math.Abs(p[3]-p[1]))+1;for(int k=0;k<=n;k++)for(int e=0;e<2;e++){int x=(int)(p[0]+(p[2]-p[0])*k/n)+e,y=(int)(p[1]+(p[3]-p[1])*k/n)+e;if(x>=0&&y>=0&&x<w&&y<h)wall[y*w+x]=true;}}
  string log="";int id=0;
  foreach(var s in seeds.Split(';')){id++;var p=Array.ConvertAll(s.Split(','),float.Parse);double a=(p.Length>2?p[2]:65)*Math.PI/180;float ca=(float)Math.Cos(a),sa=(float)Math.Sin(a);
   var m=new bool[w*h];var q=new Queue<int>();int st=(int)p[1]*w+(int)p[0];if(wall[st]){log+=id+":on a line ";continue;}m[st]=true;q.Enqueue(st);var l=new List<int>();
   while(q.Count>0){int i=q.Dequeue();l.Add(i);int x=i%w,y=i/w;for(int k=0;k<4;k++){int X=x+(k==0?1:k==1?-1:0),Y=y+(k==2?1:k==3?-1:0);if(X<0||Y<0||X>=w||Y>=h)continue;int j=Y*w+X;if(!wall[j]&&!m[j]){m[j]=true;q.Enqueue(j);}}}
   if(l.Count>w*h/9){log+=id+":LEAK "+l.Count+" ";continue;}
   foreach(int i in l){int x=i%w,y=i/w;float al=x*ca+y*sa,ac=-x*sa+y*ca;ac+=(N(al/160f,ac/160f,id)-.5f)*26;
    float v=N(ac/7.5f,al/150f,30+id)*.62f+N(ac/15f,al/210f,60+id)*.38f;if(v>.36f)px[i]=unchecked((int)0xff1c1c1c);}
   // the edge of the area stays closed
   log+=id+":"+l.Count+" ";}
  Marshal.Copy(px,0,bd.Scan0,w*h);b.UnlockBits(bd);b.Save(fo,ImageFormat.Png);return log;}
}
"@
[Scr]::Run($in,$out,$seeds,$walls)
