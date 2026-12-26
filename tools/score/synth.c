// Beyond the Horizon · the instruments of the score. Reads notes on stdin, writes dry + send buses (float32, 4 channels: L R sL sR).
// note: inst start dur midi vel pan send [a b c]
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define SR 44100
#define PI 3.14159265358979
static float *out; static long N; static unsigned rs=12345;
static inline float rnd(){ rs^=rs<<13; rs^=rs>>17; rs^=rs<<5; return (rs>>8)/8388608.0f-1.0f; }        // -1..1
static inline float r01(){ return rnd()*0.5f+0.5f; }
static double hz(double m){ return 440.0*pow(2.0,(m-69.0)/12.0); }
static inline void put(long i,float v,float gl,float gr,float s){ if(i<0||i>=N) return; float*o=out+i*4; o[0]+=v*gl; o[1]+=v*gr; o[2]+=v*gl*s; o[3]+=v*gr*s; }
static void pan(float p,float*l,float*r){ double a=(p+1)*PI/4; *l=cos(a)*1.414f; *r=sin(a)*1.414f; }
static inline float ss(float a,float b,float x){ x=(x-a)/(b-a); if(x<0)x=0; if(x>1)x=1; return x*x*(3-2*x); }
typedef struct{ float a,b,c,y1,y2,g; } Res; // resonator
static void rset(Res*r,double f,double t60,double g){ double R=exp(-6.91/(t60*SR)); r->b=2*R*cos(2*PI*f/SR); r->c=-R*R; r->g=g*(1-R*R)*sin(2*PI*f/SR); r->y1=r->y2=0; }
static inline float rgo(Res*r,float x){ float y=r->g*x+r->b*r->y1+r->c*r->y2; r->y2=r->y1; r->y1=y; return y; }

// one pipe: the upper harmonics speak first, a breath of chiff at the mouth, the wind never quite still
static void pipe(double t,double dur,double f,float vel,float p,float send,int kind){
  if(f>9000||f<14) return; int H=(int)(9000/f); if(H>40)H=40; if(H<1)H=1; float A[41]={0}; 
  for(int h=1;h<=H;h++){ double a; if(kind==0) a=pow(h,-1.18)*(h%2?1:0.82)*exp(-h*f/6200.0); else if(kind==1) a=(h==1?1:h==2?0.10:h==3?0.13:h==4?0.02:h==5?0.02:0.004/h); else if(kind==2){ double fh=h*f; a=pow(h,-0.62)*exp(-fh/3000.0)*(0.55+1.2*exp(-pow((fh-560)/330,2))+0.7*exp(-pow((fh-1350)/500,2))); } else a=pow(h,-0.95)*exp(-h*f/4200.0)*(h%2?0.9:1); A[h]=a; }
  double e=0; for(int h=1;h<=H;h++) e+=A[h]*A[h]; e=sqrt(e); long n0=t*SR, n=(dur+0.35)*SR; double at=0.02+0.9/pow(f,0.55); if(at>0.16)at=0.16; if(kind==1)at*=1.4; double rel=0.07+3.0/f; if(rel>0.22) rel=0.22;
  double det=pow(2,rnd()*1.6/1200.0), w=2*PI*f*det/SR; float gl,gr; pan(p,&gl,&gr); double lfo=r01()*6.28, lw=2*PI*(0.6+r01()*0.8)/SR, ph0=r01()*6.28; Res nz; rset(&nz,f*(kind==1?2.0:3.1)>9000?9000:f*(kind==1?2.0:3.1),0.02,1); Res br; rset(&br,f*1.0,0.05,1);
  double c[41],s[41],cw[41],sw[41]; for(int h=1;h<=H;h++){ double q=ph0*h+rnd()*0.7; c[h]=cos(q); s[h]=sin(q); }
  double drift=0; 
  for(long i=0;i<n;i++){ double tt=(double)i/SR; float env= tt<dur?1:exp(-(tt-dur)/ (rel*0.45)); if(env<1e-4) break;
    if((i&63)==0){ drift=(sin(lfo+i*lw)*0.6+rnd()*0.25)/1200.0*0.9; double ww=w*pow(2,drift); for(int h=1;h<=H;h++){ cw[h]=cos(ww*h); sw[h]=sin(ww*h); double m=1.5-0.5*(c[h]*c[h]+s[h]*s[h]); c[h]*=m; s[h]*=m; } }
    float v=0; for(int h=1;h<=H;h++){ double cc=c[h]*cw[h]-s[h]*sw[h]; s[h]=s[h]*cw[h]+c[h]*sw[h]; c[h]=cc; double ah=at*(h==1?1.0:0.35+0.5/h); double g=1-exp(-tt/(ah*0.5)); if(h==2||h==3) g*=1+0.5*exp(-tt/(at*0.8)); v+=A[h]*g*s[h]; }
    float x=rnd(); float ch=rgo(&nz,x)*9.0f*exp(-tt/(at*0.55))*(kind==1?1.6f:0.9f)+rgo(&br,x)*0.55f*(kind==1?1.2f:0.5f)*(1-exp(-tt/at)); v=v/e+ch*0.10f; float lvl=vel*(1+0.012f*(float)sin(lfo*1.7+i*lw*1.3)); put(n0+i,v*lvl*env*0.10f,gl,gr,send); }
}
// ranks of pipes drawn for one key
static void organ(double t,double d,double m,float v,float p,float s,int reg){ double f=hz(m); float q=p; 
  #define P(r,g,k) pipe(t+r01()*0.006,d,f*(r),v*(g),q+rnd()*0.30f,s,k)
  if(reg==0){ P(1,1.0f,1); P(2,0.30f,1); }                                                   // flutes 8' 4'
  else if(reg==1){ P(1,0.75f,0); P(1,0.55f,1); P(2,0.42f,0); P(4,0.16f,1); }                  // principals, quiet
  else if(reg==2){ P(0.5,0.45f,1); P(1,0.85f,0); P(1.0017,0.45f,3); P(2,0.55f,0); P(3,0.24f,0); P(4,0.42f,0); P(6,0.18f,0); P(8,0.22f,0); P(12,0.07f,0); }   // full
  else if(reg==3){ P(0.5,1.0f,1); P(1,0.7f,1); P(1,0.25f,0); }                                // pedal, soft 16'
  else { P(0.5,1.0f,2); P(1,0.9f,0); P(0.5,0.8f,0); P(2,0.4f,0); P(0.25,0.55f,1); }           // pedal, full with the reed
}
// felt piano: three strings a hair apart, a soft hammer, the wood of the action
static void piano(double t,double dur,double m,float vel,float p,float send,float bright){
  double f=hz(m), B=0.00022*pow(2,(m-48)/14.0); int H=(int)(7000/f); if(H>28)H=28; if(H<1)H=1; long n0=t*SR; double T=9.5*pow(2,-(m-48)/17.0); if(T>13)T=13; double tail=T*1.2; if(tail>dur+3)tail=dur+3; long n=tail*SR; float gl,gr; pan(p,&gl,&gr); double fc=(980+3300*vel*vel)*(0.7+bright)+f*1.5;
  for(int h=1;h<=H;h++){ double fh=h*f*sqrt(1+B*h*h); if(fh>9000) break; double a=pow(h,-0.55)*exp(-fh/fc)*(0.25+fabs(sin(PI*h*0.118)))*(h==1?1.05:1); double Th=T/(1+0.33*(h-1)+fh*fh*4e-8); 
    for(int k=0;k<2;k++){ double w=2*PI*fh*pow(2,(k?0.55:-0.45)*(1+rnd()*0.4)/1200.0)/SR, c=cos(r01()*0.6),s=0,cw=cos(w),sw=sin(w), g1=exp(-6.91/(Th*0.30*SR)), g2=exp(-6.91/(Th*SR)), e1=0.72,e2=0.28; float amp=a*vel*0.075f; double at=0.0016+0.0022*(1-vel), ka=exp(-1/(at*SR)), en=0; double L=gl*(1+(k?0.16:-0.16)),R=gr*(1-(k?0.16:-0.16)); double dg=exp(-1/(0.09*SR)); long nd=dur*SR; double dd=1;
      for(long i=0;i<n;i++){ double cc=c*cw-s*sw; s=s*cw+c*sw; c=cc; en=1-(1-en)*ka; e1*=g1; e2*=g2; if(i>nd) dd*=dg; double v=s*(e1+e2)*en*dd; if((i&1023)==1023){ if((e1+e2)*dd<2e-5) break; double q=1.5-0.5*(c*c+s*s); c*=q; s*=q; } put(n0+i,v*amp,L,R,send); } } }
  Res a,b,d; rset(&a,95,0.09,1); rset(&b,210,0.06,1); rset(&d,900+400*vel,0.012,1); long nn=0.22*SR; for(long i=0;i<nn;i++){ float x=i<130?rnd()*(1-i/130.0f):0; put(n0+i,(rgo(&a,x)*2.4f+rgo(&b,x)*1.5f+rgo(&d,x)*0.6f)*vel*0.55f,gl,gr,send*0.8f); }
}
#define TB 2048
static float tab[8][TB+1]; 
static void table(double f,int kind,int k){ // band-limited wave for bowed strings (0) / voices (1,2)
  int H=(int)(8500/f); if(H>120)H=120; for(int i=0;i<=TB;i++) tab[k][i]=0; for(int h=1;h<=H;h++){ double fh=h*f,a; if(kind==0){ a=1.0/h*(0.35+1.0*exp(-pow((fh-290)/130,2))+0.9*exp(-pow((fh-480)/160,2))+0.7*exp(-pow((fh-1100)/420,2))+0.55*exp(-pow((fh-2500)/900,2)))*exp(-fh/4200); } else { double F1=kind==1?360:620,F2=kind==1?780:1080,F3=2700; a=pow(h,-0.7)*(1.0*exp(-pow((fh-F1)/110,2))+0.6*exp(-pow((fh-F2)/140,2))+0.12*exp(-pow((fh-F3)/300,2))+0.03+(h==1?0.35:0)); } double ph=r01()*6.283*(kind==0?0.35:1); for(int i=0;i<=TB;i++) tab[k][i]+=a*sin(2*PI*h*i/TB+ph); }
  double e=0; for(int i=0;i<TB;i++) e+=tab[k][i]*tab[k][i]; e=sqrt(e/TB); for(int i=0;i<=TB;i++) tab[k][i]/=e; }
// a section: many players, each a little early or late, a little sharp or flat, with their own vibrato
static void section(double t,double dur,double m,float vel,float p,float send,int kind,float att,float rel){
  double f=hz(m); int V=kind==0?9:11; if(att<=0)att=0.7; if(rel<=0)rel=0.9; table(f,kind,0); table(f,kind,1); 
  for(int k=0;k<V;k++){ double det=rnd()*(kind==0?7:9)/1200.0, vr=4.6+r01()*1.5, vd=(kind==0?9:13)*(0.6+0.7*r01())/1200.0, vp=r01()*6.28, ph=r01()*TB, t0=t+r01()*0.09, a=att*(0.75+0.5*r01()); float gl,gr; pan(p+((k+0.5)/V*2-1)*0.55f,&gl,&gr); long n0=t0*SR,n=(dur+rel*2.2)*SR; float lp=0,lp2=0; double inc=f/SR*TB, cur=inc; double sw=r01()*6.28; const float*T=tab[k&1]; float br=0;
    for(long i=0;i<n;i++){ double tt=(double)i/SR; if((i&31)==0){ double vk=ss(0.25,1.4,tt); cur=inc*pow(2,det+vd*vk*sin(vp+2*PI*vr*tt)+rnd()*0.6/1200); } ph+=cur; if(ph>=TB) ph-=TB; int j=(int)ph; float fr=ph-j, v=T[j]+(T[j+1]-T[j])*fr; float env=ss(0,a,tt); if(tt>dur) env*=exp(-(tt-dur)/(rel*0.42)); if(tt>dur&&env<1e-4) break; env*=0.86f+0.14f*(float)sin(sw+tt*0.9); float cf=kind==0?0.16f+0.42f*env*vel:0.24f; float x=rnd(); br+=(x-br)*0.25f; v+=(x-br)*(kind==0?0.05f:0.07f)*env; lp+=(v-lp)*cf*1.6f; lp2+=(lp-lp2)*cf*2.1f; put(n0+i,lp2*env*vel*0.034f,gl,gr,send); } }
}
// bowed glass
static void glass(double t,double dur,double m,float vel,float p,float send){ double f=hz(m); static const double R[5]={1,2.32,4.25,6.63,9.38}; static const double A[5]={1,0.16,0.07,0.02,0.008}; float gl,gr; pan(p,&gl,&gr); long n0=t*SR; double at=0.35+0.25*r01(), rel=1.8; long n=(dur+rel*2.5)*SR; for(int k=0;k<5;k++) for(int q=0;q<2;q++){ double fh=f*R[k]*pow(2,(q?1.1:-1.0)*(1+0.5*r01())/1200); if(fh>9000) continue; double w=2*PI*fh/SR,c=1,s=0,cw=cos(w),sw=sin(w),lf=r01()*6.28; for(long i=0;i<n;i++){ double tt=(double)i/SR; double cc=c*cw-s*sw; s=s*cw+c*sw; c=cc; if((i&1023)==0){ double g=1.5-0.5*(c*c+s*s); c*=g; s*=g; } double env=ss(0,at*(1+k*0.4),tt); if(tt>dur) env*=exp(-(tt-dur)/(rel/(1+k*0.5))); put(n0+i,s*A[k]*env*vel*0.055*(1+0.10*sin(lf+tt*(1.1+k*0.3))),gl*(q?1.2:0.8),gr*(q?0.8:1.2),send); } } }
static void modes(double t,const double*F,const double*T,const double*A,int n,float vel,float p,float send,double excite,double noiseg){ Res r[8]; for(int k=0;k<n;k++) rset(&r[k],F[k]*(1+rnd()*0.004),T[k],A[k]); float gl,gr; pan(p,&gl,&gr); long n0=t*SR, L=0; double tm=0; for(int k=0;k<n;k++) if(T[k]>tm) tm=T[k]; L=tm*1.2*SR; long ex=excite*SR; float lp=0; for(long i=0;i<L;i++){ float x=i<ex?rnd()*(1-(float)i/ex):0; float v=0; for(int k=0;k<n;k++) v+=rgo(&r[k],x); lp+=(x-lp)*0.3f; put(n0+i,(v*8.0f+lp*noiseg)*vel,gl,gr,send); } }
static void clockk(double t,int tock,float vel,float p,float send){ static const double F0[5]={1820,2960,4710,7300,410},F1[5]={1490,2510,4020,6200,350},T[5]={0.030,0.022,0.014,0.008,0.05},A[5]={1,0.8,0.55,0.35,0.5}; modes(t,tock?F1:F0,T,A,5,vel*0.34f,p,send,0.0007,0.25); modes(t+0.052+rnd()*0.001,tock?F1:F0,T,A,5,vel*0.10f,p,send,0.0005,0.2); }
static void door(double t,float vel,float p,float send,double k){ double F[6]={58*k,103*k,161*k,247*k,392*k,610*k},T[6]={0.55,0.34,0.22,0.14,0.08,0.05},A[6]={1.3,0.9,0.55,0.32,0.16,0.09}; modes(t,F,T,A,6,vel*0.42f,p,send,0.004,0.05); }
static void sub(double t,double dur,double m,float vel,float p,float send,float att){ double f=hz(m),w=2*PI*f/SR,ph=0; if(att<=0)att=2; long n0=t*SR,n=(dur+att*1.5)*SR; float gl,gr; pan(p,&gl,&gr); double l=r01()*6; for(long i=0;i<n;i++){ double tt=(double)i/SR; ph+=w*(1+0.0012*sin(l+tt*0.7)); double env=ss(0,att,tt); if(tt>dur) env*=1-ss(dur,dur+att*1.4,tt); double v=sin(ph)+0.22*sin(2*ph+0.4)+0.08*sin(3*ph); put(n0+i,tanh(v*1.1)*env*vel*0.16*(1+0.15*sin(l+tt*0.31)),gl,gr,send); } }
// a long voice that slides: a = second pitch, b = shape of the bend
static void call(double t,double dur,double m,float vel,float p,float send,double m2,double bend){ double f0=hz(m),f1=hz(m2),ph=0,ph2=0; float gl,gr; pan(p,&gl,&gr); long n0=t*SR,n=dur*SR; double vp=r01()*6; Res a,b; rset(&a,420,0.006,1); rset(&b,980,0.005,1); for(long i=0;i<n;i++){ double u=(double)i/n, tt=(double)i/SR, k=pow(u,bend<=0?1:bend); double f=f0*pow(f1/f0,k*k*(3-2*k))*pow(2,(18*sin(vp+tt*4.1)*ss(0.3,1.2,tt)+rnd()*3)/1200); ph+=2*PI*f/SR; ph2+=2*PI*f*1.498/SR; double env=ss(0,0.28,u)*(1-ss(0.62,1,u)); double v=sin(ph+0.9*env*sin(ph))+0.30*sin(2*ph+1)+0.10*sin(ph2)*env; put(n0+i,v*env*vel*0.07,gl*(1-0.25*sin(tt*0.8)),gr*(1+0.25*sin(tt*0.8)),send); } }
static void wind(double t,double dur,double fc,float vel,float p,float send,double q){ Res a,b; long n0=t*SR,n=dur*SR; float gl,gr; pan(p,&gl,&gr); double l=r01()*6; float lp=0; for(long i=0;i<n;i++){ double u=(double)i/n,tt=(double)i/SR; if((i&255)==0){ double f=fc*pow(2,0.6*sin(l+tt*0.37)+0.3*sin(l*2+tt*0.83)); double ya=a.y1,yb=a.y2,yc=b.y1,yd=b.y2; rset(&a,f,q>0?q:0.004,1); rset(&b,f*1.9,0.003,0.5); if(i){a.y1=ya;a.y2=yb;b.y1=yc;b.y2=yd;} } float x=rnd(); lp+=(x-lp)*0.2f; float v=rgo(&a,lp)+rgo(&b,lp); double env=ss(0,0.3,u)*(1-ss(0.6,1,u)); put(n0+i,v*env*vel*6.0,gl*(1+0.3*sin(tt*0.5+l)),gr*(1-0.3*sin(tt*0.5+l)),send); } }
int main(int c,char**v){ double len=atof(v[1]); N=(long)(len*SR); out=calloc(N*4,sizeof(float)); if(c>2) rs=atoi(v[2])*2654435761u+7; char in[16],ln[512]; 
  while(fgets(ln,512,stdin)){ double t,d,m,ve,p,s,a=0,b=0,q=0; if(sscanf(ln,"%15s %lf %lf %lf %lf %lf %lf %lf %lf %lf",in,&t,&d,&m,&ve,&p,&s,&a,&b,&q)<7) continue;
    if(in[0]=='o') organ(t,d,m,ve,p,s,in[1]-'0'); else if(!strcmp(in,"pn")) piano(t,d,m,ve,p,s,a); else if(!strcmp(in,"st")) section(t,d,m,ve,p,s,0,a,b); else if(!strcmp(in,"ch")) section(t,d,m,ve,p,s,1,a,b); else if(!strcmp(in,"ah")) section(t,d,m,ve,p,s,2,a,b); else if(!strcmp(in,"gl")) glass(t,d,m,ve,p,s); else if(!strcmp(in,"tk")) clockk(t,(int)m,ve,p,s); else if(!strcmp(in,"dr")) door(t,ve,p,s,m>0?m:1); else if(!strcmp(in,"sb")) sub(t,d,m,ve,p,s,a); else if(!strcmp(in,"wh")) call(t,d,m,ve,p,s,a,b); else if(!strcmp(in,"wd")) wind(t,d,m,ve,p,s,a); }
  fwrite(out,sizeof(float),N*4,stdout); return 0; }
