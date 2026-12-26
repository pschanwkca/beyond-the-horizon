// Beyond the Horizon · the island where two children grew up. Two height maps, north up: 4096 m across, and the bay itself at 640 m.
//   gcc -O3 -march=native -ffast-math -w -o home home.c -lm && ./home a.f32 b.f32
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define N 1024
typedef float F; static F A[N][N],B[N][N],W0[N][N];
static unsigned hsh(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);} static F hf(int x,int y,int s){return(hsh(x,y,s)&0xffffff)/16777216.f;}
static F mx(F a,F b,F k){return a+(b-a)*k;} static F cl(F x,F a,F b){return x<a?a:x>b?b:x;} static F ss(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static F gn(F x,F y,int s){int xi=floorf(x),yi=floorf(y);F fx=x-xi,fy=y-yi,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),q[4];for(int j=0;j<2;j++)for(int i=0;i<2;i++){F t=hf(xi+i,yi+j,s)*6.2831853f;q[j*2+i]=cosf(t)*(fx-i)+sinf(t)*(fy-j);}return mx(mx(q[0],q[1],u),mx(q[2],q[3],u),v)*1.5f;}
static F fb(F x,F y,F l,int o,F g,int s){x/=l;y/=l;F a=1,v=0,n=0;for(int i=0;i<o;i++){v+=a*gn(x,y,s+i*17);n+=a;a*=g;x*=2.03f;y*=2.03f;}return v/n;}
static F rg(F x,F y,F l,int o,F g,int s){x/=l;y/=l;F a=1,v=0,n=0,p=1;for(int i=0;i<o;i++){F r=1-fabsf(gn(x,y,s+i*17));r*=r;v+=a*r*p;p=cl(r*1.4f,0,1);n+=a;a*=g;x*=2.03f;y*=2.03f;}return v/n;}
// metres inland (+) or out to sea (-); *bay: distance from the crescent beach only
static F seg(F x,F y,F ax,F ay,F bx,F by){F ux=bx-ax,uy=by-ay,t=cl(((x-ax)*ux+(y-ay)*uy)/(ux*ux+uy*uy),0,1);return hypotf(x-ax-ux*t,y-ay-uy*t);}
static F coast(F x,F y,F*bay){F wx=x+360*fb(x,y,1700,3,.5f,3)+120*fb(x,y,520,4,.55f,5),wy=y+360*fb(x,y,1700,3,.5f,4)+120*fb(x,y,520,4,.55f,6);F d0=(1-hypotf((wx+640)/1130,wy/1340))*1050;
  d0=fmaxf(d0,150-seg(wx,wy,100,-420,640,-520)-.14f*x*.5f);d0=fmaxf(d0,140-seg(wx,wy,60,470,560,640)-.05f*x);d0=fminf(d0,hypotf(wx+1500,wy+900)-420);                       // two arms and a cove on the far side
  d0=fmaxf(d0,(1-hypotf((wx-1450)/210,(wy+1250)/130))*170);d0=fmaxf(d0,(1-hypotf((wx-1620)/90,(wy-960)/130))*110);d0=fmaxf(d0,(1-hypotf((wx-1150)/60,(wy+1420)/70))*60);  // islets on the horizon
  F bx=x-560+30*fb(x,y,300,3,.5f,8)+1.6f*sinf(y/4.6f+2*sinf(y/31))*1.f,by=y-20;F b=hypotf(bx,by*.94f)-440;*bay=b;F k=ss(900,700,x);b=mx(1e4,b,k>0?1:0);return fminf(d0,b);}
static F land(F x,F y){F b,d=coast(x,y,&b);F in=fmaxf(d,0);F bw=ss(150,20,fabsf(d-b))*ss(410,300,fabsf(y-20))*ss(420,150,x);                      // where the coast is the beach
  F bea=d<0?d*.045f-(d<-60?(-60-d)*.02f:0):d<62?d*.050f:3.1f+.9f*ss(61,69,d)*expf(-powf((d-74)/11,2))+(d-62)*.052f*ss(62,110,d); if(d>110) bea=fminf(bea,5.6f+(d-110)*.105f);
  F roc=d<0?d*.55f*ss(0,-30,d)+d*.02f:17*ss(-2,26,d+8*fb(x,y,60,4,.55f,21))+in*.05f; roc+=d>0?9*rg(x,y,95,5,.55f,23)*ss(0,40,d):0; roc=fmaxf(roc,-46);
  F h=mx(roc,bea,bw); F hill=ss(150,860,in+110*fb(x,y,700,4,.5f,31))*ss(900,300,x); h+=hill*(210+120*fb(x,y,1200,4,.5f,33))+46*(rg(x,y,520,6,.52f,37)-.45f)*ss(170,420,in);
  F hn=expf(-powf((y+560-60*sinf(x/210))/150,2))*ss(-300,60,x)*ss(560,330,x),hs=expf(-powf((y-620+50*sinf(x/170+1))/150,2))*ss(-300,60,x)*ss(520,300,x);h+=(66*hn+50*hs)*ss(10,110,d);
  // stacks standing off the southern point
  static const F S[6][4]={{560,560,17,34},{612,600,12,21},{655,585,7,11},{600,-560,14,24},{520,470,9,8},{690,640,9,14}}; for(int k=0;k<6;k++){F r=hypotf(x-S[k][0],y-S[k][1])*(1+.35f*fb(x,y,34,4,.6f,60+k));F t=ss(S[k][2]*1.5f,S[k][2]*.75f,r);h=fmaxf(h,mx(-24,S[k][3]*(.8f+.35f*fb(x,y,15,4,.6f,70)),t));}
  return h;}
static void erode(F H[N][N],F res,int n,int life,F cap,F ero,F dep,unsigned sd){srand(sd);for(int k=0;k<n;k++){F x=1+rand()/(F)RAND_MAX*(N-3),y=1+rand()/(F)RAND_MAX*(N-3),dx=0,dy=0,v=1,w=1,s=0;for(int i=0;i<life;i++){int xi=x,yi=y;F fx=x-xi,fy=y-yi;F a=H[yi][xi],b=H[yi][xi+1],c=H[yi+1][xi],d=H[yi+1][xi+1];F gx=(b-a)*(1-fy)+(d-c)*fy,gy=(c-a)*(1-fx)+(d-b)*fx,h0=a*(1-fx)*(1-fy)+b*fx*(1-fy)+c*(1-fx)*fy+d*fx*fy;if(h0<1.5f)break;dx=dx*.12f-gx*.88f;dy=dy*.12f-gy*.88f;F l=hypotf(dx,dy);if(l<1e-6f)break;dx/=l;dy/=l;F nx=x+dx,ny=y+dy;if(nx<1||ny<1||nx>=N-2||ny>=N-2)break;int xj=nx,yj=ny;F gx2=nx-xj,gy2=ny-yj;F h1=H[yj][xj]*(1-gx2)*(1-gy2)+H[yj][xj+1]*gx2*(1-gy2)+H[yj+1][xj]*(1-gx2)*gy2+H[yj+1][xj+1]*gx2*gy2,dh=h1-h0;F c0=fmaxf(-dh/res,.01f)*v*w*cap;
  if(s>c0||dh>0){F q=dh>0?fminf(dh,s):(s-c0)*dep;s-=q;H[yi][xi]+=q*(1-fx)*(1-fy);H[yi][xi+1]+=q*fx*(1-fy);H[yi+1][xi]+=q*(1-fx)*fy;H[yi+1][xi+1]+=q*fx*fy;}else{F q=fminf((c0-s)*ero,-dh);s+=q;for(int j=-1;j<=2;j++)for(int i2=-1;i2<=2;i2++){F r=hypotf(j-fy,i2-fx);F wt=fmaxf(0,1.9f-r)/7.6f;H[yi+j][xi+i2]-=q*wt;}}
  v=sqrtf(fmaxf(0,v*v-dh/res*3.f));w*=.985f;x=nx;y=ny;}}}
static F bil(F x,F y){F u=(x/4096+.5f)*N-.5f,v=(y/4096+.5f)*N-.5f;int i=floorf(u),j=floorf(v);u-=i;v-=j;F r[4];for(int q=0;q<4;q++){F p[4];for(int k=0;k<4;k++)p[k]=A[(int)cl(j-1+q,0,N-1)][(int)cl(i-1+k,0,N-1)];r[q]=p[1]+.5f*u*(p[2]-p[0]+u*(2*p[0]-5*p[1]+4*p[2]-p[3]+u*(3*(p[1]-p[2])+p[3]-p[0])));}return r[1]+.5f*v*(r[2]-r[0]+v*(2*r[0]-5*r[1]+4*r[2]-r[3]+v*(3*(r[1]-r[2])+r[3]-r[0])));}
int main(int c,char**v){for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=((i+.5f)/N-.5f)*4096,y=((j+.5f)/N-.5f)*4096;A[j][i]=land(x,y);}
  memcpy(W0,A,sizeof A);erode(A,4,420000,90,5.f,.30f,.25f,5);for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=((i+.5f)/N-.5f)*4096,y=((j+.5f)/N-.5f)*4096,b,d=coast(x,y,&b);A[j][i]=mx(A[j][i],W0[j][i],ss(210,90,b)*ss(420,320,fabsf(y-20)));}
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=((i+.5f)/N-.5f)*640+40,y=((j+.5f)/N-.5f)*640+20,b,d=coast(x,y,&b);F h=bil(x,y),h2=land(x,y);F be=ss(140,60,d)*ss(400,330,fabsf(y-20))*ss(420,200,x);h=mx(h,h2,be);
    F grass=ss(66,84,d)*(1-0);h+=grass*(.55f*fb(x,y,24,4,.5f,81)+.16f*fb(x,y,5,3,.5f,83));h+=ss(45,68,d)*ss(100,76,d)*.55f*fb(x,y,13,4,.55f,85);h+=(1-grass)*.05f*fb(x,y,18,3,.5f,87);
    F sl=0;{F e=2;sl=hypotf(land(x+e,y)-land(x-e,y),land(x,y+e)-land(x,y-e))/(2*e);}h+=ss(.45f,1.0f,sl)*(3.4f*(rg(x,y,17,5,.55f,91)-.4f)+1.2f*fb(x,y,4,4,.6f,93));
    F t=ss(27,7.f,hypotf(x*.92f,y*.9f));h=mx(h,10.6f,t);                                                                    // the ground they levelled for the house
    {F u=cl(x/62,0,1),py=5.5f*sinf(u*4.2f)+2*sinf(u*9.3f)*u,pd=fabsf(y-py);F on=ss(1.5f,.7f,pd)*ss(5,8,x)*ss(74,60,x);h-=.10f*on;}                                     // feet have worn a path down to the beach
    {F yy=y+168-30*sinf(x/52)-9*sinf(x/17),w=ss(6.5f,1.8f,fabsf(yy))*ss(150,60,x);h-=w*mx(1.1f,.35f,ss(40,120,x));}                              // a stream
    B[j][i]=h;}
  for(int k=0;k<2;k++){F lo=1e9,hi=-1e9;F(*H)[N]=k?B:A;for(int i=0;i<N*N;i++){lo=fminf(lo,H[0][i]);hi=fmaxf(hi,H[0][i]);}printf("%s %.1f..%.1f\n",k?"bay":"island",lo,hi);FILE*f=fopen(v[1+k],"wb");fwrite(H,4,N*N,f);fclose(f);}printf("house %.2f shore ",B[512-32][512-64]);for(F x=60;x<140;x+=2){int i=((x-40)/640+.5f)*N,j=((0-20)/640.f+.5f)*N;if(B[j][i]<0){printf("%.0f\n",x);break;}}return 0;}
