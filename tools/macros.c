// Beyond the Horizon · the lie of the land at places nobody has mapped finely enough to walk on: built from what orbiters and
// landers did measure (heights, widths, slopes, spacing). 1024² heights in metres, north at the top.
//   gcc -O3 -march=native -ffast-math -o macros macros.c -lm && ./macros europa out.f32
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define N 1024
typedef float F; static F H[N][N], M[N][N]; static F SZ;
static unsigned hsh(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);} static F hf(int x,int y,int s){return(hsh(x,y,s)&0xffffff)/16777216.f;}
static F mx(F a,F b,F k){return a+(b-a)*k;} static F cl(F x,F a,F b){return x<a?a:x>b?b:x;} static F ss(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static F gn(F x,F y,int s){int xi=floorf(x),yi=floorf(y);F fx=x-xi,fy=y-yi,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),q[4];for(int j=0;j<2;j++)for(int i=0;i<2;i++){F t=hf(xi+i,yi+j,s)*6.2831853f;q[j*2+i]=cosf(t)*(fx-i)+sinf(t)*(fy-j);}return mx(mx(q[0],q[1],u),mx(q[2],q[3],u),v)*1.5f;}
static F fb(F x,F y,F l,int o,F g,int s){x/=l;y/=l;F a=1,v=0,n=0;for(int i=0;i<o;i++){v+=a*gn(x,y,s+i*17);n+=a;a*=g;x*=2.03f;y*=2.03f;}return v/n;}      // l: metres of the largest wave
static F rg(F x,F y,F l,int o,F g,int s){x/=l;y/=l;F a=1,v=0,n=0,p=1;for(int i=0;i<o;i++){F r=1-fabsf(gn(x,y,s+i*17));r*=r;v+=a*r*p;p=cl(r*1.4f,0,1);n+=a;a*=g;x*=2.03f;y*=2.03f;}return v/n;}
static F vedge(F x,F y,F l,int s,F jit,int*id,F*cx,F*cy){x/=l;y/=l;int xi=floorf(x),yi=floorf(y);F b=1e9,bx=0,by=0;int bi=0,bj=0;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){int a=xi+i,c=yi+j;F px=a+.5f+jit*(hf(a,c,s)-.5f)-x,py=c+.5f+jit*(hf(a,c,s+1)-.5f)-y,d=px*px+py*py;if(d<b){b=d;bx=px;by=py;bi=i;bj=j;*id=hsh(a,c,s+5)&0xffff;}}*cx=(x+bx)*l;*cy=(y+by)*l;F e=1e9;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){int a=xi+bi+i,c=yi+bj+j;if(!i&&!j)continue;F px=a+.5f+jit*(hf(a,c,s)-.5f)-x,py=c+.5f+jit*(hf(a,c,s+1)-.5f)-y,dx=px-bx,dy=py-by,L=hypotf(dx,dy);if(L<1e-5f)continue;F q=(.5f*(px+bx)*dx+.5f*(py+by)*dy)/L;if(q<e)e=q;}return e*l;}
static F crater(F d,F r,F dep){F x=d/r;if(x>3)return 0;F rim=dep*.22f;return x<1?-dep+(dep+rim)*powf(x,2.4f):rim*(powf(x,-3.f)-.037f*ss(1,3,x));}
// distance from a point to a wandering line through (ax,ay) with direction an; *t runs along it
static F line(F x,F y,F ax,F ay,F an,F wig,F wl,int s,F*t){F c=cosf(an),q=sinf(an),u=(x-ax)*c+(y-ay)*q,v=-(x-ax)*q+(y-ay)*c;*t=u;return v-wig*fb(u,0,wl,4,.5f,s);}
#define EACH for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=((i+.5f)/N-.5f)*SZ,y=((j+.5f)/N-.5f)*SZ;
#define END }
static void mercury(void){SZ=40000;EACH F t,d=line(x,y,-5200,0,1.35f,3800,17000,3,&t);F front=ss(-700,350,-d),back=mx(1,.35f,ss(600,16000,-d));F h=980*front*back*(.8f+.35f*fb(t,0,9000,3,.5f,9));h+=60*fb(x,y,9000,5,.5f,11)+14*fb(x,y,1600,5,.55f,12);h+=-55*rg(x,y,5200,3,.5f,30)*(1-front);h+=crater(hypotf(x-7600,y+9300),4100,1050)+crater(hypotf(x+13800,y-11000),2600,760)+crater(hypotf(x-3400,y-6100),900,330)+crater(hypotf(x-1500,y+2300),420,150);H[j][i]=h;END}
static void venus(void){SZ=30000;EACH F h=0;for(int k=0;k<6;k++){F l=5200*powf(.72f,k);F f=fb(x+k*911,y-k*377,l,6,.55f,40+k*7);h+=(9-1.0f*k)*ss(-.02f,.035f,f-.05f*k);}h+=30*fb(x,y,8000,5,.5f,3);F w=rg(x,y,4300,4,.5f,70);h+=22*ss(.80f,.98f,w);F d=hypotf(x+5200,(y+3600)*1.05f)*(1+.05f*fb(x,y,2500,3,.5f,8));h+=430*(1-ss(3300,4300,d))*(1+.04f*fb(x,y,1500,4,.5f,18))-ss(2300,500,d)*22;d=hypotf(x-9000,y+8800);h+=1500*powf(cl(1-d/9000,0,1),1.35f)-ss(900,500,d)*180;H[j][i]=h;END}
static void io(void){SZ=60000;EACH F q=fb(x,y,14000,6,.55f,3);F lx=x+16500+2600*q+3*0,ly=y-1500+3600*fb(x,y,16000,5,.55f,5);F d=hypotf(lx/1.0f,ly/1.35f)-15200;d+=700*fb(x,y,3000,5,.55f,8);       // the patera: a steep-walled lake basin to the west
  F isl=hypotf(x+15500,(y+3500)*1.2f)-3200+900*fb(x,y,3500,4,.5f,33);F wall=ss(-160,60,d)+.0f;F h=mx(-180,0,wall);h+=ss(0,3500,d)*40+26*fb(x,y,7000,5,.5f,11)*ss(0,900,d);h+=45*ss(.45f,.62f,fb(x,y,5200,5,.5f,21)+.35f)*ss(200,1600,d);h=mx(h,-110+30*fb(x,y,2500,4,.5f,34),1-ss(-150,80,isl));
  // a tilted block of crust, thrust up: one long slope, one great cliff
  F ax=x-15500+2600*fb(x,y,6500,5,.55f,151),ay=y+13500+2600*fb(x,y,6500,5,.55f,152),u=ax*.82f+ay*.57f,v=-ax*.57f+ay*.82f;F b=1-ss(.30f,1.f,fabsf(v)/9400+.30f*fb(x,y,4200,5,.55f,51));F prof=u>-3800&&u<8600?(u<-2600?ss(-3800,-2600,u):1-powf((u+2600)/11200,.85f)):0;F mt=5200*cl(prof,0,1)*b;mt*=1+.22f*fb(x,y,3000,6,.55f,52);mt-=520*rg(x,y,2100,5,.5f,57)*ss(200,2500,mt);h+=fmaxf(mt,0);H[j][i]=h;M[j][i]=d<-60&&isl>40?1:0;END}
static void europa(void){SZ=24000;EACH F wx=x+420*fb(x,y,3000,4,.5f,3),wy=y+420*fb(x,y,3000,4,.5f,4);int id;F cx,cy,e=vedge(wx,wy,2900,21,.95f,&id,&cx,&cy);F r1=(id&255)/255.f,r2=((id>>5)&255)/255.f,r3=((id>>8)&255)/255.f;
  F raft=r1>.34f?ss(150+130*r2,235+130*r2,e+60*fb(x,y,500,4,.55f,31)):0;F tilt=((wx-cx)*(r2-.5f)+(wy-cy)*(r3-.5f))*.055f;F gro=0;{F a=r3*3.14f+.4f,u=(wx-cx)*cosf(a)+(wy-cy)*sinf(a);gro=9*sinf(u/38)*(.5f+.5f*gn(u/300,r1*9,5))+13*sinf(u/97+r2*6);}
  F mat=38*fb(x,y,620,6,.6f,41)+24*rg(x,y,260,4,.55f,47)-20;F h=mx(mat,55+75*r3+tilt+gro,raft);
  // the plain east of the chaos: older ridged ice; one great double ridge crosses everything
  F t,pl=ss(-1500,1300,x-1500*fb(x,y,6000,3,.5f,60)-600);F pr=18*sinf(line(x,y,0,0,.5f,400,5000,61,&t)/120)*.4f+22*fb(x,y,1500,5,.55f,63)+30;h=mx(h,pr,pl);
  for(int k=0;k<4;k++){F an=(F[]){1.05f,-.35f,.42f,1.9f}[k],ax=(F[]){2600,4600,7800,-6000}[k],ay=(F[]){0,-2600,3500,7000}[k],wd=(F[]){760,330,430,520}[k],hh=(F[]){235,95,120,150}[k];F d=fabsf(line(x,y,ax,ay,an,500,9000,70+k*5,&t))/wd;if(d<1.7f){F rough=1+.35f*fb(x,y,420,5,.6f,80+k);F pf=hh*(expf(-powf((d-.40f)/.27f,2))*rough-.42f*expf(-powf(d/.13f,2)));h=mx(h,h*.3f+20,ss(1.3f,.6f,d))+pf;}}
  H[j][i]=h;END}
static void enceladus(void){SZ=16000;EACH F h=26*fb(x,y,2600,6,.55f,3)+16*rg(x,y,900,5,.55f,8);F t;for(int k=0;k<5;k++){F an=(F[]){.62f,.62f,.70f,.55f,.60f}[k],ax=(F[]){-1500,3600,-6700,1500,-3900}[k],w=(F[]){950,430,700,190,230}[k],dp=(F[]){430,150,260,48,60}[k],rh=(F[]){125,50,80,18,20}[k];F d=fabsf(line(x,y,ax,0,an,420,4200,20+k*7,&t))/w;d*=1+.16f*fb(x,y,700,4,.55f,90+k);
    if(d<3){F v=-dp*(1-ss(.05f,.86f,d))+rh*expf(-powf((d-1.08f)/.26f,2))*(1+.6f*fb(x,y,420,5,.6f,50+k));h=mx(h,h*.35f,ss(1.3f,.7f,d))+v;}}
  F d2=line(x,y,0,0,.62f+1.35f,700,3000,77,&t);h+=9*sinf(d2/85)*ss(-.2f,.4f,fb(x,y,3000,3,.5f,79));H[j][i]=h;END}
static void triton(void){SZ=36000;EACH F wx=x+2300*fb(x,y,4600,6,.55f,3),wy=y+2300*fb(x,y,4600,6,.55f,4);int id;F cx,cy,e=vedge(wx,wy,5600,31,.75f,&id,&cx,&cy);F rim=ss(1500,150,e);F h=230*rim*(.8f+.4f*fb(x,y,1300,5,.55f,9))-90*(1-rim)+18*fb(x,y,1700,6,.55f,12);F t,d=fabsf(line(x,y,3500,0,.95f,1500,14000,40,&t))/900;h=mx(h,h*.3f,ss(1.4f,.6f,d))+170*(expf(-powf((d-.45f)/.25f,2))-.5f*expf(-powf(d/.15f,2)))*(1+.3f*fb(x,y,600,4,.6f,44));
  F cap=ss(-1500,2500,y+2500*fb(x,y,9000,4,.5f,50)-2500);h=mx(h,h*.22f+20*fb(x,y,3000,5,.5f,55),cap);H[j][i]=h;M[j][i]=cap;END}
static void titan(void){SZ=16000;static F A[N][N],B[N][N];EACH F n=fb(x,y,7000,5,.5f,3);F hill=ss(-.05f,.35f,n+(-y-900)/6500);H[j][i]=hill*(150+46*fb(x,y,2600,4,.45f,7)+fmaxf(0,-y-900)*.026f)+3.5f*fb(x,y,2200,5,.5f,9)-10;END
  // rain: many drops run downhill and cut, never below the ground just ahead of them, until the hills are veined with channels
  memset(A,0,sizeof A);unsigned s=77;for(int it=0;it<420000;it++){s=s*1664525u+1013904223u;F px=(s>>8)%(N-4)+2;s=s*1664525u+1013904223u;F py=(s>>8)%(N*2/3)+2;F vx=0,vy=0,w=1;for(int k=0;k<420;k++){int a=(int)px,b=(int)py;if(a<2||b<2||a>=N-3||b>=N-3)break;F fx=px-a,fy=py-b;
#define HH(q,r,f,g) ((H[r][q]*(1-(f))+H[r][(q)+1]*(f))*(1-(g))+(H[(r)+1][q]*(1-(f))+H[(r)+1][(q)+1]*(f))*(g))
    F gx=(H[b][a+1]-H[b][a])*(1-fy)+(H[b+1][a+1]-H[b+1][a])*fy,gy=(H[b+1][a]-H[b][a])*(1-fx)+(H[b+1][a+1]-H[b][a+1])*fx,h0=HH(a,b,fx,fy);vx=vx*.35f-gx*.65f;vy=vy*.35f-gy*.65f;F l=hypotf(vx,vy);if(l<1e-3f)break;px+=vx/l;py+=vy/l;int c=(int)px,d=(int)py;if(c<2||d<2||c>=N-3||d>=N-3)break;F dh=h0-HH(c,d,px-c,py-d);if(dh<=0||h0<-7)break;F e=fminf(dh*.42f,.055f*w*sqrtf(dh)*2.2f);H[b][a]-=e*(1-fx)*(1-fy);H[b][a+1]-=e*fx*(1-fy);H[b+1][a]-=e*(1-fx)*fy;H[b+1][a+1]-=e*fx*fy;A[b][a]+=1;}}
  for(int r=0;r<3;r++){memcpy(B,H,sizeof H);for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++)H[j][i]=B[j][i]+.14f*(B[j][i+1]+B[j][i-1]+B[j+1][i]+B[j-1][i]-4*B[j][i]);}EACH M[j][i]=cl(A[j][i]/140,0,1);END}
static void kraken(void){SZ=14000;EACH F n=fb(x,y,6200,7,.55f,3)*1.0f+.30f*fb(x,y,1500,6,.6f,8);F d=(y+350)/2600-n*1.25f;F sh=d;F h=sh>0?-60*ss(0,1.6f,sh)-3*ss(0,.15f,sh):0;F l=-sh;h+=l>0?(9*ss(0,.10f,l)+34*ss(.05f,.9f,l)+95*ss(.6f,2.2f,l)*(.6f+.8f*rg(x,y,2300,6,.55f,15))+10*fb(x,y,900,6,.6f,18)*ss(.02f,.5f,l)):0;F is=hypotf(x-2300,y-2500)-520+260*fb(x,y,900,5,.55f,25);h=fmaxf(h,is<0?26*ss(0,-260,is)+3:h);H[j][i]=h-1.2f;END}
static void ganymede(void){SZ=30000;EACH F h=0,t;for(int k=0;k<5;k++){F an=(F[]){.5f,-.75f,1.7f,.15f,2.5f}[k];F d=line(x,y,(F[]){0,5000,-9000,3000,-4000}[k],(F[]){0,-3000,4000,9000,-9000}[k],an,900,15000,20+k*5,&t);F w=(F[]){5200,3600,4200,2600,3000}[k];F in=ss(w,w-500,fabsf(d));F gr=0;for(int m=0;m<3;m++)gr+=(F[]){70,34,18}[m]*powf(.5f+.5f*sinf(d/(F[]){150,71,37}[m]+2*fb(t,k*99,2600,3,.5f,60+m)),1.6f);h=mx(h,gr-60,in);}h+=20*fb(x,y,3000,6,.55f,3);h+=crater(hypotf(x+7000,y-6000),1900,480)+crater(hypotf(x-9800,y-2500),1100,330)+crater(hypotf(x-2600,y+2100),340,95);H[j][i]=h;END}
static void callisto(void){SZ=30000;EACH F t,h=60*fb(x,y,5000,6,.55f,3);for(int k=0;k<3;k++){F r=hypotf(x+30000,y-14000)-26000-k*5200+900*fb(x,y,6000,4,.5f,9+k);h+=-190*expf(-powf(r/620,2))+110*ss(-300,500,r)*ss(4200,900,r);}h+=crater(hypotf(x-6400,y+5200),3300,560)+crater(hypotf(x+2600,y+9900),2300,430)+crater(hypotf(x-9800,y-8300),2700,480);(void)t;H[j][i]=h;END}
int main(int c,char**v){const char*k=v[1];
#define R(n) if(!strcmp(k,#n))n();
R(mercury)R(venus)R(io)R(europa)R(enceladus)R(triton)R(titan)R(kraken)R(ganymede)R(callisto)
// datum: the middle of the map is height 0
F z=0;int n=0;for(int j=N/2-3;j<N/2+3;j++)for(int i=N/2-3;i<N/2+3;i++){z+=H[j][i];n++;}z/=n;if(strcmp(k,"kraken")&&strcmp(k,"io"))for(int j=0;j<N;j++)for(int i=0;i<N;i++)H[j][i]-=z;printf("%s size %.0f mid %.1f\n",k,SZ,z);
FILE*f=fopen(v[2],"wb");fwrite(H,1,sizeof H,f);fclose(f);static unsigned char B[N][N];for(int j=0;j<N;j++)for(int i=0;i<N;i++)B[j][i]=cl(M[j][i],0,1)*255;f=fopen(v[3],"wb");fwrite(B,1,sizeof B,f);fclose(f);return 0;}
