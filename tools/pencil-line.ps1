# Turns a clean black line drawing (from Gemini) into a soft grainy pencil line: shaky outline, changing pressure, paper tooth, scribbled blacks.
# powershell -ExecutionPolicy Bypass -File tools/pencil-line.ps1 <in.jpg> <out.png>   (absolute paths, input about 2048 px)
# third argument, optional: 1 = normal, 1.5-2 = keeps the lines of a drawing with a thin outline
param($in,$out,[float]$thin=1)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;using System.Drawing;using System.Drawing.Imaging;using System.Runtime.InteropServices;
public class Pen{
 static int H(int x,int y,int s){unchecked{int h=x*374761393+y*668265263+s*1274126177;h=(h^(h>>13))*1274126177;return (h^(h>>16))&0xffff;}}
 static float N(float x,float y,int s){int a=(int)Math.Floor(x),b=(int)Math.Floor(y);float u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);
  float p=H(a,b,s),q=H(a+1,b,s),r=H(a,b+1,s),t=H(a+1,b+1,s);return ((p+(q-p)*u)*(1-v)+(r+(t-r)*u)*v)/65535f;}
 static float C(float v){return v<0?0:v>1?1:v;}
 static float S(float[] d,int w,int h,float x,float y){if(x<0||y<0||x>w-2||y>h-2)return 0;int a=(int)x,b=(int)y;float u=x-a,v=y-b;int i=b*w+a;return (d[i]*(1-u)+d[i+1]*u)*(1-v)+(d[i+w]*(1-u)+d[i+w+1]*u)*v;}
 static float[] Blur(float[] d,int w,int h,int R){float[] t=new float[w*h],e=new float[w*h];
  for(int y=0;y<h;y++){float s=0;for(int k=-R;k<=R;k++)s+=d[y*w+Math.Max(0,k)];for(int x=0;x<w;x++){t[y*w+x]=s/(2*R+1);s+=d[y*w+Math.Min(w-1,x+R+1)]-d[y*w+Math.Max(0,x-R)];}}
  for(int x=0;x<w;x++){float s=0;for(int k=-R;k<=R;k++)s+=t[Math.Max(0,k)*w+x];for(int y=0;y<h;y++){e[y*w+x]=s/(2*R+1);s+=t[Math.Min(h-1,y+R+1)*w+x]-t[Math.Max(0,y-R)*w+x];}}
  return e;}
 public static void Run(string fi,string fo,float ghost,float thin){
  Bitmap b=new Bitmap(fi);int w=b.Width,h=b.Height;BitmapData bd=b.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
  int[] px=new int[w*h];Marshal.Copy(bd.Scan0,px,0,w*h);b.UnlockBits(bd);
  float[] d=new float[w*h];for(int i=0;i<w*h;i++){float l=((px[i]>>16&255)*.3f+(px[i]>>8&255)*.59f+(px[i]&255)*.11f)/255f;d[i]=C((.93f-l)/.75f);}
  // blurred copy: lets the pressure thin or swell the line
  float[] e=Blur(d,w,h,4),big=Blur(Blur(d,w,h,11),w,h,6);
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
   float a=0;
   for(int p=0;p<2;p++){int z=p*50;
    float ox=(N(x/85f,y/85f,1+z)-.5f)*(p==0?13:26)+(N(x/21f,y/21f,2+z)-.5f)*4.5f, oy=(N(x/85f,y/85f,3+z)-.5f)*(p==0?13:26)+(N(x/21f,y/21f,4+z)-.5f)*4.5f;
    float sx=x+ox,sy=y+oy,raw=S(d,w,h,sx,sy),bl=S(e,w,h,sx,sy)*thin;
    float pr=N(x/70f,y/70f,5+z)*.65f+N(x/24f,y/24f,6+z)*.35f;           // pressure of the hand 0..1
    float r1=N(x/1.4f,y/1.4f,7),r2=N(x/3.0f,y/3.0f,8),r3=H(x,y,9)/65535f;
    float tooth=r1*.45f+r2*.35f+r3*.20f;                                  // tooth of the paper
    // strokes of the scribble: long noise along a slanted direction
    float u=x*.94f+y*.34f, q=-x*.34f+y*.94f; float st=N(u/5.5f,q/75f,20)*.6f+N(u/11f,q/120f,21)*.4f;
    float inside=C((S(big,w,h,sx,sy)-.80f)/.14f);                                       // 1 deep inside a dark area
    float cut=(p==0?.66f:.86f)-.32f*pr+(tooth-.5f)*.34f;                  // light hand = thinner, rough edge
    float body=C((bl-cut)/.10f)*C(raw*1.5f);
    float press=(p==0?.60f:.40f)+.42f*pr;
    press-=inside*C((st-.42f)*2.2f)*.40f;                                 // lighter passes in the blacks
    float v=body*C((press*1.30f-tooth*.95f)/.50f+.12f);
    if(raw<.5f)v=Math.Max(v,C((raw*1.25f-tooth*.75f)/.25f)*.65f);         // light hatches
    v*=.82f+.16f*pr;
    if(p==1){float on=C((N(x/150f,y/150f,60)-.57f)/.08f);v*=on*ghost;}
    a=1-(1-a)*(1-v);
   }
   int g=(int)(255-a*(255-38));px[y*w+x]=unchecked((int)0xff000000)|(g<<16)|(g<<8)|g;}
  Bitmap o=new Bitmap(w,h,PixelFormat.Format32bppArgb);bd=o.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);Marshal.Copy(px,0,bd.Scan0,w*h);o.UnlockBits(bd);o.Save(fo,ImageFormat.Png);}
}
"@
[Pen]::Run($in,$out,0.6,$thin)
