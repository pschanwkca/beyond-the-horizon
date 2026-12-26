// An 8-bit height picture has steps of 12 m in it. The true surface lies somewhere inside each step: find the smoothest one that does.
// unquant in.u8 W H step out.f32      (metres above level 0; level 0 = no data where mask is 0)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
int main(int c,char**v){int W=atoi(v[2]),H=atoi(v[3]);float st=atof(v[4]);size_t n=(size_t)W*H;unsigned char*q=malloc(n);FILE*f=fopen(v[1],"rb");if(fread(q,1,n,f)!=n)return 1;fclose(f);
  float*u=malloc(n*4),*t=malloc(n*4);for(size_t i=0;i<n;i++)u[i]=q[i];const float S=0.62f;
  // 1. membrane: straight ramps between the places where the level changes
  for(int it=0;it<700;it++)for(int rb=0;rb<2;rb++){
    #pragma omp parallel for schedule(static)
    for(int y=1;y<H-1;y++)for(int x=1+((y+rb)&1);x<W-1;x+=2){size_t i=(size_t)y*W+x;float a=(u[i-1]+u[i+1]+u[i-W]+u[i+W])*0.25f;a=u[i]+1.90f*(a-u[i]);u[i]=cl(a,q[i]-S,q[i]+S);}}
  // 2. plate: round the creases it leaves
  for(int it=0;it<500;it++){
    #pragma omp parallel for schedule(static)
    for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){size_t i=(size_t)y*W+x;t[i]=u[i-1]+u[i+1]+u[i-W]+u[i+W]-4*u[i];}
    #pragma omp parallel for schedule(static)
    for(int y=2;y<H-2;y++)for(int x=2;x<W-2;x++){size_t i=(size_t)y*W+x;float b=t[i-1]+t[i+1]+t[i-W]+t[i+W]-4*t[i];u[i]=cl(u[i]-0.030f*b,q[i]-S,q[i]+S);}}
  for(size_t i=0;i<n;i++)u[i]*=st;f=fopen(v[5],"wb");fwrite(u,4,n,f);fclose(f);return 0;}
