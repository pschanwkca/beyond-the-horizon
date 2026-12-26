// Beyond the Horizon · ground tiles. Every tile is a seamless 1024² height field in units of its own width, so one
// tile can be laid at any size: a crater field looks the same at 3 km and at 100 m, which is how real ones behave.
//   gcc -O3 -march=native -ffast-math -o tiles tiles.c -lm && ./tiles crater out.f32 mask.u8
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define N 1024
#define M (N-1)
typedef float F;
static F H[N][N], T[N][N], K[N][N];              // height (texels while working), scratch, mask 0..1
static unsigned long long S = 88172645463325252ull;
static unsigned rnd(void){ S ^= S<<13; S ^= S>>7; S ^= S<<17; return (unsigned)(S>>16); }
static F R(void){ return (rnd() & 0xffffff) / 16777216.0f; }
static F RR(F a, F b){ return a + (b-a)*R(); }
static F gau(void){ F u = R()+1e-7f, v = R(); return sqrtf(-2*logf(u))*cosf(6.2831853f*v); }
static F cl(F x, F a, F b){ return x<a?a:x>b?b:x; }
static F ss(F a, F b, F x){ x = cl((x-a)/(b-a),0,1); return x*x*(3-2*x); }
static F mixf(F a, F b, F k){ return a+(b-a)*k; }
static unsigned hsh(int x, int y, int s){ unsigned h = x*374761393u + y*668265263u + s*2246822519u; h = (h^(h>>13))*1274126177u; return h^(h>>16); }
static F hf(int x, int y, int s){ return (hsh(x,y,s)&0xffffff)/16777216.0f; }
// tiling value/gradient noise with period p cells over the tile
static F gn(F x, F y, int p, int s){                 // gradient noise, x,y in tile units 0..1
  x *= p; y *= p; int xi = floorf(x), yi = floorf(y); F fx = x-xi, fy = y-yi, ux = fx*fx*fx*(fx*(fx*6-15)+10), uy = fy*fy*fy*(fy*(fy*6-15)+10), v[4];
  for (int j=0;j<2;j++) for (int i=0;i<2;i++){ int a = ((xi+i)%p+p)%p, b = ((yi+j)%p+p)%p; F t = hf(a,b,s)*6.2831853f; v[j*2+i] = cosf(t)*(fx-i)+sinf(t)*(fy-j); }
  return mixf(mixf(v[0],v[1],ux),mixf(v[2],v[3],ux),uy)*1.5f; }
static F fb(F x, F y, int p, int o, F g, int s){ F a = 1, v = 0, n = 0; for (int i=0;i<o;i++){ v += a*gn(x,y,p,s+i*17); n += a; a *= g; p *= 2; if (p > N/2) break; } return v/n; }
static void diffuse(int it, F k){ for (int t=0;t<it;t++){
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) T[y][x] = H[y][x] + k*(H[y][(x+1)&M]+H[y][(x-1)&M]+H[(y+1)&M][x]+H[(y-1)&M][x]-4*H[y][x]);
  memcpy(H,T,sizeof H); } }
static F bil(F A[N][N], F x, F y){ int xi = floorf(x), yi = floorf(y); F fx = x-xi, fy = y-yi; return mixf(mixf(A[yi&M][xi&M],A[yi&M][(xi+1)&M],fx),mixf(A[(yi+1)&M][xi&M],A[(yi+1)&M][(xi+1)&M],fx),fy); }
static void warp(F amp, int p, int s){ for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F u=(F)x/N, v=(F)y/N; T[y][x] = bil(H, x+amp*fb(u,v,p,4,.5f,s), y+amp*fb(u,v,p,4,.5f,s+99)); } memcpy(H,T,sizeof H); }

// ---- one impact: fresh depth/diameter 0.2, raised rim, ejecta falling as r^-3, everything inside reset ----
static void crater(F cx, F cy, F r, F age, int seed){
  F depth = 0.38f*r*mixf(1,0.20f,powf(age,.7f)), rim = 0.080f*r*mixf(1,0.30f,age); int e = (int)(r*3.2f)+2; F mean = 0; int n = 0;
  for (int j=-4;j<=4;j++) for (int i=-4;i<=4;i++){ mean += bil(H,cx+i*r*0.25f,cy+j*r*0.25f); n++; } mean /= n;
  F gx = (bil(H,cx+r,cy)-bil(H,cx-r,cy))/(2*r), gy = (bil(H,cx,cy+r)-bil(H,cx,cy-r))/(2*r); gx = cl(gx,-.25f,.25f); gy = cl(gy,-.25f,.25f);
  F p1 = R()*6.28f, p2 = R()*6.28f, p3 = R()*6.28f, wob = 0.05f, soft = mixf(0.04f,0.22f,age);
  for (int j=-e;j<=e;j++) for (int i=-e;i<=e;i++){
    F dx = i-(cx-floorf(cx)), dy = j-(cy-floorf(cy)); int X = ((int)floorf(cx)+i)&M, Y = ((int)floorf(cy)+j)&M; F d = sqrtf(dx*dx+dy*dy), a = atan2f(dy,dx);
    F rr = r*(1+wob*(sinf(2*a+p1)+0.7f*sinf(3*a+p2)+0.5f*sinf(5*a+p3))), x = d/rr; if (x > 3.1f) continue;
    F in = -depth + (depth+rim)*powf(cl(x,0,1),mixf(2.6f,2.0f,age)), out = rim*(powf(x<1?1:x,-3.2f)-0.027f*ss(1,3,x));
    F w = ss(1+soft,1-soft,x), prof = mixf(out,in,w); F ray = 1+0.35f*sinf(a*7+p1*3)*ss(1,1.6f,x)*(1-age);
    if (x > 1) prof *= ray;
    F base = mixf(H[Y][X], mean+gx*dx+gy*dy, ss(1.15f,0.72f,x)*mixf(0.95f,0.5f,age));
    H[Y][X] = base + prof;
    K[Y][X] = mixf(K[Y][X], 1-age, ss(1.5f,0.9f,x)*(1-age)*0.9f);
  } }
static void craterField(F dmin, F dmax, F cover, int epochs, F relax){
  // equal area covered per octave of size: the equilibrium law of old surfaces
  int oct = (int)ceilf(log2f(dmax/dmin)); int tot = 0; int cnt[16];
  for (int o=0;o<oct;o++){ F d = dmax*powf(0.5f,o+0.5f), area = 0.7854f*d*d; cnt[o] = (int)(cover*N*N/area+0.5f); tot += cnt[o]; }
  for (int e=0;e<epochs;e++){ for (int o=0;o<oct;o++){ int n = cnt[o]/epochs + (R() < (cnt[o]%epochs)/(F)epochs); for (int k=0;k<n;k++){ F d = dmax*powf(0.5f,o+R()); F age = powf(R(),.35f); if (e < epochs-1) age = mixf(age,1,.45f); else if (R() < 0.05f) age = RR(0,0.12f); crater(R()*N,R()*N,d*0.5f,age,e); } }
    if (e < epochs-1) diffuse((int)relax,0.2f); }
  fprintf(stderr,"craters %d\n",tot); }

// ---- stones: a convex block cut by random planes, half sunk, soil banked against it ----
static void stone(F cx, F cy, F r, F flat, F bury, F round_, F mask, F bank){
  F nx[14],ny[14],nz[14],nd[14]; int np = 9+(rnd()%5); F az = R()*6.28f;
  for (int i=0;i<np;i++){ F t = az+6.2831853f*(i+RR(-.35f,.35f))/np*1.0f*((i%2)?1:1.7f), z = RR(0.15f,0.95f); F q = sqrtf(1-z*z); nx[i]=cosf(t)*q; ny[i]=sinf(t)*q; nz[i]=z; nd[i]=RR(0.72f,1.0f); }
  F ell = RR(0.62f,1), ca = cosf(az), sa = sinf(az); int e = (int)(r*1.9f)+2; F base = bil(H,cx,cy);
  for (int j=-e;j<=e;j++) for (int i=-e;i<=e;i++){
    F dx = i-(cx-floorf(cx)), dy = j-(cy-floorf(cy)); int X = ((int)floorf(cx)+i)&M, Y = ((int)floorf(cy)+j)&M; F u = (dx*ca+dy*sa)/r, v = (-dx*sa+dy*ca)/(r*ell), q = u*u+v*v;
    F top = 1e9f; for (int k=0;k<np;k++){ F z = (nd[k]-nx[k]*u-ny[k]*v)/nz[k]; if (z < top) top = z; }
    F sph = q < 1 ? sqrtf(1-q) : -1; top = mixf(top, sph, round_); if (top > 0.98f) top = 0.98f+0.15f*(top-0.98f);
    F h = base + (top*flat - bury*flat)*r; F bk = bank*r*0.22f*expf(-powf(fmaxf(0,sqrtf(q)-0.75f)/0.38f,2));
    F soil = H[Y][X] + bk; if (h > soil){ F k = cl((h-soil)/1.2f,0,1); H[Y][X] = mixf(soil,h,k); K[Y][X] = mixf(K[Y][X],mask,k); } else H[Y][X] = soil;
  } }
static void norm0(void){ double m = 0; for (int y=0;y<N;y++) for (int x=0;x<N;x++) m += H[y][x]; m /= (double)N*N; for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] -= m; }

// ---------------- the tiles ----------------
static void t_crater(void){ for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] = 9*fb((F)x/N,(F)y/N,3,7,.52f,5); craterField(5,200,0.62f,6,26); 
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += 0.9f*fb((F)x/N,(F)y/N,48,4,.6f,77); }
static void t_regolith(void){
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] = 7*fb((F)x/N,(F)y/N,4,6,.5f,15);
  craterField(9,130,0.30f,4,22); diffuse(5,.2f);
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) K[y][x] = 0;
  for (int k=0;k<34000;k++){ F r = 1.4f*powf(1-R()*0.985f,-0.42f); if (r > 8) r = 8; stone(R()*N,R()*N,r,RR(.5f,.9f),RR(.1f,.6f),0.55f,0.15f,0.5f); }     // clods
  for (int k=0;k<900;k++){ F r = 3.2f*powf(1-R()*0.97f,-0.40f); stone(R()*N,R()*N,r,RR(.55f,.95f),RR(0,.5f),0.12f,1,1); }                               // stones
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += 0.55f*fb((F)x/N,(F)y/N,128,3,.7f,31); }
static void vor(F x, F y, int p, int s, F jit, F *f1, F *f2, int *id, F *cx, F *cy){ x*=p; y*=p; int xi=floorf(x), yi=floorf(y); *f1=9;*f2=9;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ int a=((xi+i)%p+p)%p,b=((yi+j)%p+p)%p; F px=xi+i+.5f+jit*(hf(a,b,s)-.5f),py=yi+j+.5f+jit*(hf(a,b,s+1)-.5f),d=hypotf(px-x,py-y); if(d<*f1){*f2=*f1;*f1=d;*id=a+b*p;*cx=px/p;*cy=py/p;} else if(d<*f2)*f2=d; } }
static F vedge(F x, F y, int p, int s, F jit, int *id, F *cx, F *cy){       // true distance to the nearest cell wall
  x*=p; y*=p; int xi=floorf(x), yi=floorf(y); F b=1e9,bx=0,by=0; int bi=0,bj=0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ int a=((xi+i)%p+p)%p,c=((yi+j)%p+p)%p; F px=xi+i+.5f+jit*(hf(a,c,s)-.5f)-x,py=yi+j+.5f+jit*(hf(a,c,s+1)-.5f)-y,d=px*px+py*py; if(d<b){b=d;bx=px;by=py;bi=i;bj=j;*id=a+c*p;} }
  *cx=(x+bx)/p;*cy=(y+by)/p; F e=1e9; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ int I=bi+i,J=bj+j; if(!i&&!j)continue; int a=((xi+I)%p+p)%p,c=((yi+J)%p+p)%p; F px=xi+I+.5f+jit*(hf(a,c,s)-.5f)-x,py=yi+J+.5f+jit*(hf(a,c,s+1)-.5f)-y,dx=px-bx,dy=py-by,l=hypotf(dx,dy); if(l<1e-5f)continue; F q=(.5f*(px+bx)*dx+.5f*(py+by)*dy)/l; if(q<e)e=q; } return e/p; }
static void t_slab(void){                                       // Venera's ground: thin basalt plates, broken, dark grit in the gaps
  for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F U=(F)x/N,V=(F)y/N; F u=U+.085f*fb(U,V,4,8,.56f,3), v=V+.085f*fb(U,V,4,8,.56f,4);
    int id; F cx,cy,e = vedge(u,v,6,40,.98f,&id,&cx,&cy)*N; F r1=hf(id,1,1),r2=hf(id,2,1),r3=hf(id,3,1),r4=hf(id,4,1);
    F tilt = ((u-cx)*(r1-.5f)+(v-cy)*(r2-.5f))*N*0.09f, top = r4 < .10f ? -4 : 3.0f+8*r3*r3+tilt; F lay = 0;
    for (int k=0;k<4;k++){ F w = 3+k*(5+13*hf(id,5+k,2)) + 5*fb(U,V,9+3*k,6,.6f,80+k*7)*k; lay += ss(w-1.4f,w+1.4f,e)*(k==0?.40f:.20f); }   // stepped edges: thin layers, each set back a little
    F rd = fabsf(fb(U,V,11,6,.55f,60)), crack = r2 > .35f ? ss(.030f,.004f,rd)*2.4f*ss(4,14,e) : 0; F pit = ss(.30f,.52f,fb(U,V,30,4,.6f,66))*1.6f;
    F slab = -5+(top+5)*lay - crack - pit + 1.7f*fb(U,V,14,6,.62f,21)+.5f*fb(U,V,90,3,.7f,22);
    F soil = -2.0f+3.2f*fb(U,V,4,5,.5f,9)+.35f*fb(U,V,120,3,.7f,23), k = cl((slab-soil)*.9f+.5f,0,1); H[y][x] = mixf(soil,fmaxf(slab,soil),k); K[y][x] = k*(.6f+.4f*r3); }
  for (int k=0;k<6400;k++){ F x=R()*N,y=R()*N; if (bil(K,x,y) > .5f && R() < .74f) continue; F r = 1.6f*powf(1-R()*.985f,-.44f); if (r > 22) r = 22; stone(x,y,r,RR(.30f,.62f),RR(0,.4f),.05f,.75f,.4f); }
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += .28f*fb((F)x/N,(F)y/N,200,2,.7f,33); }
static void t_cobble(void){                                     // Huygens' ground: rounded ice pebbles on damp, dark, fine sand
  for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F u=(F)x/N,v=(F)y/N; H[y][x] = 5*fb(u,v,3,5,.5f,2)+.9f*sinf(6.2831853f*(26*v+2*fb(u,v,4,4,.5f,6)))*ss(-.2f,.35f,fb(u,v,3,3,.5f,8))+.35f*fb(u,v,140,3,.7f,9); }
  for (int k=0;k<4300;k++){ F x=R()*N,y=R()*N; F den = fb(x/N,y/N,4,4,.55f,12); if (R() > ss(-.45f,.5f,den)) continue; F r = 3.0f*powf(1-R()*.975f,-.47f); if (r > 24) r = 24;
    int e=(int)(r*2.6f)+2; for(int j=-e;j<=e;j++) for(int i=-e;i<=e;i++){ F d=hypotf(i,j)/r; int X=((int)x+i)&M,Y=((int)y+j)&M; H[Y][X] -= .20f*r*expf(-powf((d-1.15f)/.36f,2))*.55f; }   // scour ring where the liquid ran round it
    stone(x,y,r,RR(.55f,.85f),RR(.05f,.45f),RR(.86f,.97f),1,0); }
  for (int k=0;k<9000;k++) stone(R()*N,R()*N,RR(1.1f,2.4f),.7f,.2f,.9f,.6f,0); }
static void ridgeLine(int p, int q, F c, F w, F a, int dbl, F wig, int s){  // a double ridge along winding (p,q): newer than all it crosses
  F L = sqrtf((F)(p*p+q*q)), ph = R()*6.28f; int kk = 1+(rnd()%2);
  for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F u=(F)x/N,v=(F)y/N; F t = q*u-p*v-c + wig*sinf(6.2831853f*kk*(p*u+q*v)+ph) + .012f*fb(u,v,7,4,.55f,s); t -= roundf(t); F d = fabsf(t)/L*N/w; if (d > 1.6f) continue;
    F side = t > 0 ? 1 : -1, rough = 1+.55f*fb(u,v,30,5,.62f,s+3)*1.0f; F h = dbl ? a*(expf(-powf((d-.46f)/.20f,2))*rough - .35f*expf(-powf(d/.16f,2))) : a*(-1.0f*expf(-powf(d/.42f,2)) + .35f*expf(-powf((d-.95f)/.24f,2))*rough);
    F base = mixf(H[y][x], H[y][x]*.25f, ss(1.15f,.55f,d)); (void)side; H[y][x] = base+h; K[y][x] = mixf(K[y][x], .5f+.5f*ss(.9f,.3f,d), ss(1.5f,.8f,d)); } }
static void t_ridge(void){                                      // Europa: ridges over ridges over ridges
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] = 2.4f*fb((F)x/N,(F)y/N,5,7,.55f,2);
  for (int k=0;k<54;k++){ int p=(rnd()%7)-3,q=(rnd()%7)-3; if(!p&&!q) p=1; { int a=abs(p),b=abs(q); while(b){int t=a%b;a=b;b=t;} p/=a; q/=a; } F g = k/54.0f, w = k%9==8 ? RR(40,64) : RR(5,22)*mixf(1,.8f,g); ridgeLine(p,q,R(),w,w*RR(.13f,.21f),R()<.78f,R()<.3f?RR(.01f,.05f):0,k*31); if (k%14==13) diffuse(6,.2f); }
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += .5f*fb((F)x/N,(F)y/N,60,4,.62f,71); }
static void t_ice(void){                                        // old sintered snow and shattered ice: blocks, hollows, crust
  for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F u=(F)x/N,v=(F)y/N; F b = fb(u,v,4,6,.5f,2), rd = 1-fabsf(fb(u,v,9,5,.55f,5)); H[y][x] = 9*b + 5*rd*rd; }
  warp(16,6,50); diffuse(4,.2f);
  for (int k=0;k<560;k++){ F r = 6*powf(1-R()*.98f,-.46f); if (r > 46) r = 46; stone(R()*N,R()*N,r,RR(.5f,1.0f),RR(.15f,.6f),.03f,1,.9f); }
  for (int k=0;k<6000;k++) stone(R()*N,R()*N,1.5f*powf(1-R()*.97f,-.4f),RR(.5f,.9f),RR(.1f,.5f),.2f,.8f,.5f);
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += .6f*fb((F)x/N,(F)y/N,100,3,.65f,33); }
static void t_frost(void){                                      // frost plain: contraction polygons, shallow pits, drifts
  for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F u=(F)x/N,v=(F)y/N, uu=u+.018f*fb(u,v,6,4,.55f,3), vv=v+.018f*fb(u,v,6,4,.55f,4); int id; F a,b,e=vedge(uu,vv,9,11,.95f,&id,&a,&b)*N; int id2; F e2=vedge(uu+.3f,vv+.7f,31,12,.95f,&id2,&a,&b)*N;
    F dome = 5.0f*(1-expf(-e/16)) + 1.5f*(1-expf(-e2/5)); H[y][x] = dome + 7*fb(u,v,3,6,.5f,7) + 1.6f*fb(u,v,22,5,.6f,9); K[y][x] = ss(0,9,e); }
  for (int k=0;k<260;k++) crater(R()*N,R()*N,RR(4,16),RR(.6f,1),0); diffuse(2,.2f);
  for (int k=0;k<2600;k++) stone(R()*N,R()*N,1.5f*powf(1-R()*.97f,-.4f),RR(.4f,.8f),RR(.1f,.5f),.3f,.5f,.6f);
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += .4f*fb((F)x/N,(F)y/N,130,3,.65f,33); }
static void t_lava(void){                                       // cooled crust: rafted plates, pressure ridges, ropes
  for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F U=(F)x/N,V=(F)y/N; F u=U+.075f*fb(U,V,4,8,.55f,3), v=V+.075f*fb(U,V,4,8,.55f,4); int id; F a,b,e=vedge(u,v,5,21,.95f,&id,&a,&b)*N;
    F r1=hf(id,1,3),r2=hf(id,2,3),r3=hf(id,3,3); F tilt=((u-a)*(r1-.5f)+(v-b)*(r2-.5f))*N*.10f, ph=r3*6.28f, w=fb(U,V,6,5,.6f,9); F rope=sinf(6.2831853f*((u-a)*cosf(ph)+(v-b)*sinf(ph))*30+7*w)*ss(-.05f,.4f,fb(U,V,4,3,.5f,14));
    F rd=fabsf(fb(U,V,8,6,.55f,60)), cr=ss(.028f,.003f,rd)*5*ss(5,16,e), rim=4.0f*expf(-powf((e-8)/7,2))*(1+.8f*fb(U,V,24,4,.6f,30));
    H[y][x]=tilt+5*r1+rim*(.4f+r2)-9*expf(-e/3.2f)-cr+1.5f*rope+3.2f*fb(U,V,12,7,.62f,17); K[y][x]=cl(1-expf(-e/3.4f)-.8f*ss(.02f,.002f,rd)*ss(5,16,e),0,1); }
  for (int k=0;k<3600;k++) stone(R()*N,R()*N,1.8f*powf(1-R()*.97f,-.44f),RR(.5f,.9f),RR(0,.4f),.05f,.9f,.2f);
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += .5f*fb((F)x/N,(F)y/N,110,3,.7f,33); }

static void t_ripple(void){                                     // wind ripples: long crests with forks, a gentle and a steep side, finer ripples between, grit in the troughs
  for (int y=0;y<N;y++) for (int x=0;x<N;x++){ F u=(F)x/N,v=(F)y/N; F w = 1.05f*fb(u,v,2,4,.5f,3)+.42f*fb(u,v,6,4,.5f,9), ph = 9*(u+0.0f)+2*v + w; ph -= floorf(ph); F s = ph < .68f ? ph/.68f : (1-ph)/.32f; s = powf(s,1.35f); F am = .45f+.9f*ss(-.45f,.5f,fb(u,v,3,4,.5f,31)); H[y][x] = 15*am*s + 4*fb(u,v,3,6,.5f,17);
    F w2 = 2.2f*fb(u,v,5,4,.5f,41); H[y][x] += .85f*sinf(6.2831853f*(15*v+59*u*.0f+61*(u*.15f)*0+ 44*u + w2*1.3f))*ss(.15f,.6f,fb(u,v,4,4,.55f,43)+.3f); K[y][x] = ss(.30f,.02f,s)*ss(-.2f,.3f,fb(u,v,5,4,.55f,51)); }
  diffuse(3,.2f); for (int k=0;k<9000;k++){ F x=R()*N,y=R()*N; if (R() > bil(K,x,y)+.05f) continue; stone(x,y,RR(1.0f,2.2f),RR(.6f,1),RR(0,.4f),.85f,.8f,.2f); }
  for (int k=0;k<260;k++){ F x=R()*N,y=R()*N; if (R() > bil(K,x,y)+.04f) continue; stone(x,y,2.4f*powf(1-R()*.97f,-.42f),RR(.3f,.6f),RR(.1f,.5f),.1f,1,.8f); }
  for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] += .30f*fb((F)x/N,(F)y/N,170,2,.7f,33); }

int main(int c, char **v){ const char *k = v[1]; if (c > 4) S ^= (unsigned long long)atoi(v[4])*2654435761ull;
  if (!strcmp(k,"crater")) t_crater(); else if (!strcmp(k,"regolith")) t_regolith(); else if (!strcmp(k,"slab")) t_slab(); else if (!strcmp(k,"cobble")) t_cobble(); else if (!strcmp(k,"ridge")) t_ridge(); else if (!strcmp(k,"ice")) t_ice(); else if (!strcmp(k,"frost")) t_frost(); else if (!strcmp(k,"lava")) t_lava(); else if (!strcmp(k,"ripple")) t_ripple(); else return 1;
  norm0(); for (int y=0;y<N;y++) for (int x=0;x<N;x++) H[y][x] /= N;
  FILE *f = fopen(v[2],"wb"); fwrite(H,1,sizeof H,f); fclose(f); f = fopen(v[3],"wb"); static unsigned char B[N][N]; for (int y=0;y<N;y++) for (int x=0;x<N;x++) B[y][x] = (unsigned char)(cl(K[y][x],0,1)*255+.5f); fwrite(B,1,sizeof B,f); fclose(f); return 0; }
