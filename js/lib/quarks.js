/* three.quarks and quarks.core 0.18.0, MIT licence, (c) Alchemist0823, github.com/Alchemist0823/three.quarks: the part js/particles.js uses. Made by tools/lib/build.mjs */
import*as Bi from"three";import{Triangle as bs,Vector3 as ri,Object3D as Di,Mesh as Ts,Layers as ke,PlaneGeometry as Os,MeshBasicMaterial as Fi,DoubleSide as Ii,AdditiveBlending as Gi,InstancedInterleavedBuffer as As,DynamicDrawUsage as ai,InterleavedBufferAttribute as qi,InstancedBufferGeometry as Ns,BufferGeometry as Es,BufferAttribute as Ps,InterleavedBuffer as Cs,MeshPhysicalMaterial as Us,MeshStandardMaterial as Rs,Uniform as at,ShaderMaterial as hi,Group as or,Clock as ar,AnimationMixer as hr,LoopOnce as lr,ObjectLoader as cr,Bone as ur,Sprite as dr,Points as mr,LineSegments as fr,LineLoop as pr,Line as yr,LOD as gr,BatchedMesh as xr,Box3 as Sr,Sphere as vr,InstancedMesh as Mr,InstancedBufferAttribute as wr,SkinnedMesh as _r,LightProbe as zr,SphericalHarmonics3 as br,HemisphereLight as Tr,SpotLight as Or,RectAreaLight as Ar,PointLight as Nr,DirectionalLight as Er,AmbientLight as Pr,OrthographicCamera as Cr,PerspectiveCamera as Ur,Scene as Rr,Color as kr,Fog as Fr,FogExp2 as Ir}from"three";var $=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],wi=1234567,Ai=Math.PI/180,Ni=180/Math.PI;function Xi(){let r=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return($[r&255]+$[r>>8&255]+$[r>>16&255]+$[r>>24&255]+"-"+$[t&255]+$[t>>8&255]+"-"+$[t>>16&15|64]+$[t>>24&255]+"-"+$[e&63|128]+$[e>>8&255]+"-"+$[e>>16&255]+$[e>>24&255]+$[i&255]+$[i>>8&255]+$[i>>16&255]+$[i>>24&255]).toLowerCase()}function ut(r,t,e){return Math.max(t,Math.min(e,r))}function Ei(r,t){return(r%t+t)%t}function Yi(r,t,e,i,s){return i+(r-t)*(s-i)/(e-t)}function Zi(r,t,e){return r!==t?(e-r)/(t-r):0}function Pi(r,t,e){return(1-e)*r+e*t}function Wi(r,t,e,i){return Pi(r,t,1-Math.exp(-e*i))}function Qi(r,t=1){return t-Math.abs(Ei(r,t*2)-t)}function Ki(r,t,e){return r<=t?0:r>=e?1:(r=(r-t)/(e-t),r*r*(3-2*r))}function $i(r,t,e){return r<=t?0:r>=e?1:(r=(r-t)/(e-t),r*r*r*(r*(r*6-15)+10))}function ji(r,t){return r+Math.floor(Math.random()*(t-r+1))}function ts(r,t){return r+Math.random()*(t-r)}function es(r){return r*(.5-Math.random())}function is(r){r!==void 0&&(wi=r);let t=wi+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function ss(r){return r*Ai}function rs(r){return r*Ni}function ns(r){return(r&r-1)===0&&r!==0}function os(r){return Math.pow(2,Math.ceil(Math.log(r)/Math.LN2))}function as(r){return Math.pow(2,Math.floor(Math.log(r)/Math.LN2))}function hs(r,t,e,i,s){let n=Math.cos,o=Math.sin,h=n(e/2),a=o(e/2),l=n((t+i)/2),c=o((t+i)/2),d=n((t-i)/2),u=o((t-i)/2),m=n((i-t)/2),f=o((i-t)/2);switch(s){case"XYX":r.set(h*c,a*d,a*u,h*l);break;case"YZY":r.set(a*u,h*c,a*d,h*l);break;case"ZXZ":r.set(a*d,a*u,h*c,h*l);break;case"XZX":r.set(h*c,a*f,a*m,h*l);break;case"YXY":r.set(a*m,h*c,a*f,h*l);break;case"ZYZ":r.set(a*f,a*m,h*c,h*l);break;default:console.warn("../math.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function ls(r,t){switch(t.constructor){case Float32Array:return r;case Uint32Array:return r/4294967295;case Uint16Array:return r/65535;case Uint8Array:return r/255;case Int32Array:return Math.max(r/2147483647,-1);case Int16Array:return Math.max(r/32767,-1);case Int8Array:return Math.max(r/127,-1);default:throw new Error("Invalid component type.")}}function cs(r,t){switch(t.constructor){case Float32Array:return r;case Uint32Array:return Math.round(r*4294967295);case Uint16Array:return Math.round(r*65535);case Uint8Array:return Math.round(r*255);case Int32Array:return Math.round(r*2147483647);case Int16Array:return Math.round(r*32767);case Int8Array:return Math.round(r*127);default:throw new Error("Invalid component type.")}}var At={DEG2RAD:Ai,RAD2DEG:Ni,generateUUID:Xi,clamp:ut,euclideanModulo:Ei,mapLinear:Yi,inverseLerp:Zi,lerp:Pi,damp:Wi,pingpong:Qi,smoothstep:Ki,smootherstep:$i,randInt:ji,randFloat:ts,randFloatSpread:es,seededRandom:is,degToRad:ss,radToDeg:rs,isPowerOfTwo:ns,ceilPowerOfTwo:os,floorPowerOfTwo:as,setQuaternionFromProperEuler:hs,normalize:cs,denormalize:ls},C=class r{constructor(t=0,e=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=s}static slerpFlat(t,e,i,s,n,o,h){let a=i[s+0],l=i[s+1],c=i[s+2],d=i[s+3],u=n[o+0],m=n[o+1],f=n[o+2],p=n[o+3];if(h===0){t[e+0]=a,t[e+1]=l,t[e+2]=c,t[e+3]=d;return}if(h===1){t[e+0]=u,t[e+1]=m,t[e+2]=f,t[e+3]=p;return}if(d!==p||a!==u||l!==m||c!==f){let g=1-h,y=a*u+l*m+c*f+d*p,O=y>=0?1:-1,T=1-y*y;if(T>Number.EPSILON){let x=Math.sqrt(T),M=Math.atan2(x,y*O);g=Math.sin(g*M)/x,h=Math.sin(h*M)/x}let _=h*O;if(a=a*g+u*_,l=l*g+m*_,c=c*g+f*_,d=d*g+p*_,g===1-h){let x=1/Math.sqrt(a*a+l*l+c*c+d*d);a*=x,l*=x,c*=x,d*=x}}t[e]=a,t[e+1]=l,t[e+2]=c,t[e+3]=d}static multiplyQuaternionsFlat(t,e,i,s,n,o){let h=i[s],a=i[s+1],l=i[s+2],c=i[s+3],d=n[o],u=n[o+1],m=n[o+2],f=n[o+3];return t[e]=h*f+c*d+a*m-l*u,t[e+1]=a*f+c*u+l*d-h*m,t[e+2]=l*f+c*m+h*u-a*d,t[e+3]=c*f-h*d-a*u-l*m,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,s){return this._x=t,this._y=e,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new r(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,s=t._y,n=t._z,o=t._order,h=Math.cos,a=Math.sin,l=h(i/2),c=h(s/2),d=h(n/2),u=a(i/2),m=a(s/2),f=a(n/2);switch(o){case"XYZ":this._x=u*c*d+l*m*f,this._y=l*m*d-u*c*f,this._z=l*c*f+u*m*d,this._w=l*c*d-u*m*f;break;case"YXZ":this._x=u*c*d+l*m*f,this._y=l*m*d-u*c*f,this._z=l*c*f-u*m*d,this._w=l*c*d+u*m*f;break;case"ZXY":this._x=u*c*d-l*m*f,this._y=l*m*d+u*c*f,this._z=l*c*f+u*m*d,this._w=l*c*d-u*m*f;break;case"ZYX":this._x=u*c*d-l*m*f,this._y=l*m*d+u*c*f,this._z=l*c*f-u*m*d,this._w=l*c*d+u*m*f;break;case"YZX":this._x=u*c*d+l*m*f,this._y=l*m*d+u*c*f,this._z=l*c*f-u*m*d,this._w=l*c*d-u*m*f;break;case"XZY":this._x=u*c*d-l*m*f,this._y=l*m*d-u*c*f,this._z=l*c*f+u*m*d,this._w=l*c*d+u*m*f;break;default:console.warn("../math.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],s=e[4],n=e[8],o=e[1],h=e[5],a=e[9],l=e[2],c=e[6],d=e[10],u=i+h+d;if(u>0){let m=.5/Math.sqrt(u+1);this._w=.25/m,this._x=(c-a)*m,this._y=(n-l)*m,this._z=(o-s)*m}else if(i>h&&i>d){let m=2*Math.sqrt(1+i-h-d);this._w=(c-a)/m,this._x=.25*m,this._y=(s+o)/m,this._z=(n+l)/m}else if(h>d){let m=2*Math.sqrt(1+h-i-d);this._w=(n-l)/m,this._x=(s+o)/m,this._y=.25*m,this._z=(a+c)/m}else{let m=2*Math.sqrt(1+d-i-h);this._w=(o-s)/m,this._x=(n+l)/m,this._y=(a+c)/m,this._z=.25*m}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ut(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let s=Math.min(1,e/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,s=t._y,n=t._z,o=t._w,h=e._x,a=e._y,l=e._z,c=e._w;return this._x=i*c+o*h+s*l-n*a,this._y=s*c+o*a+n*h-i*l,this._z=n*c+o*l+i*a-s*h,this._w=o*c-i*h-s*a-n*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let i=this._x,s=this._y,n=this._z,o=this._w,h=o*t._w+i*t._x+s*t._y+n*t._z;if(h<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,h=-h):this.copy(t),h>=1)return this._w=o,this._x=i,this._y=s,this._z=n,this;let a=1-h*h;if(a<=Number.EPSILON){let m=1-e;return this._w=m*o+e*this._w,this._x=m*i+e*this._x,this._y=m*s+e*this._y,this._z=m*n+e*this._z,this.normalize(),this}let l=Math.sqrt(a),c=Math.atan2(l,h),d=Math.sin((1-e)*c)/l,u=Math.sin(e*c)/l;return this._w=o*d+this._w*u,this._x=i*d+this._x*u,this._y=s*d+this._y*u,this._z=n*d+this._z*u,this._onChangeCallback(),this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),n=Math.sqrt(i);return this.set(s*Math.sin(t),s*Math.cos(t),n*Math.sin(e),n*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},S=class r{constructor(t=0,e=0,i=0){this.isVector3=!0,r.prototype.isVector3=!0,this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new r(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(_i.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(_i.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,s=this.z,n=t.elements;return this.x=n[0]*e+n[3]*i+n[6]*s,this.y=n[1]*e+n[4]*i+n[7]*s,this.z=n[2]*e+n[5]*i+n[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,n=t.elements,o=1/(n[3]*e+n[7]*i+n[11]*s+n[15]);return this.x=(n[0]*e+n[4]*i+n[8]*s+n[12])*o,this.y=(n[1]*e+n[5]*i+n[9]*s+n[13])*o,this.z=(n[2]*e+n[6]*i+n[10]*s+n[14])*o,this}applyQuaternion(t){let e=this.x,i=this.y,s=this.z,n=t.x,o=t.y,h=t.z,a=t.w,l=2*(o*s-h*i),c=2*(h*e-n*s),d=2*(n*i-o*e);return this.x=e+a*l+o*d-h*c,this.y=i+a*c+h*l-n*d,this.z=s+a*d+n*c-o*l,this}transformDirection(t){let e=this.x,i=this.y,s=this.z,n=t.elements;return this.x=n[0]*e+n[4]*i+n[8]*s,this.y=n[1]*e+n[5]*i+n[9]*s,this.z=n[2]*e+n[6]*i+n[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,s=t.y,n=t.z,o=e.x,h=e.y,a=e.z;return this.x=s*a-n*h,this.y=n*o-i*a,this.z=i*h-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return He.copy(this).projectOnVector(t),this.sub(He)}reflect(t){return this.sub(He.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ut(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return e*e+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSphericalCoords(t,e,i){let s=Math.sin(e)*t;return this.x=s*Math.sin(i),this.y=Math.cos(e)*t,this.z=s*Math.cos(i),this}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}abs(){return this.x=Math.abs(this.x),this.y=Math.abs(this.y),this.z=Math.abs(this.z),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},He=new S,_i=new C,re=2e3,zi=2001,dt=class r{constructor(t,e,i,s,n,o,h,a,l,c,d,u,m,f,p,g){this.isMatrix4=!0,r.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,s,n,o,h,a,l,c,d,u,m,f,p,g)}extractPosition(t){return console.warn("THREE.Matrix4: .extractPosition() has been renamed to .copyPosition()."),this.copyPosition(t)}multiplyToArray(t,e,i){return console.error("THREE.Matrix4: .multiplyToArray() has been removed."),this}setRotationFromQuaternion(t){return this.makeRotationFromQuaternion(t)}set(t,e,i,s,n,o,h,a,l,c,d,u,m,f,p,g){let y=this.elements;return y[0]=t,y[4]=e,y[8]=i,y[12]=s,y[1]=n,y[5]=o,y[9]=h,y[13]=a,y[2]=l,y[6]=c,y[10]=d,y[14]=u,y[3]=m,y[7]=f,y[11]=p,y[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new r().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,i=t.elements,s=1/vt.setFromMatrixColumn(t,0).length(),n=1/vt.setFromMatrixColumn(t,1).length(),o=1/vt.setFromMatrixColumn(t,2).length();return e[0]=i[0]*s,e[1]=i[1]*s,e[2]=i[2]*s,e[3]=0,e[4]=i[4]*n,e[5]=i[5]*n,e[6]=i[6]*n,e[7]=0,e[8]=i[8]*o,e[9]=i[9]*o,e[10]=i[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,s=t.y,n=t.z,o=Math.cos(i),h=Math.sin(i),a=Math.cos(s),l=Math.sin(s),c=Math.cos(n),d=Math.sin(n);if(t.order==="XYZ"){let u=o*c,m=o*d,f=h*c,p=h*d;e[0]=a*c,e[4]=-a*d,e[8]=l,e[1]=m+f*l,e[5]=u-p*l,e[9]=-h*a,e[2]=p-u*l,e[6]=f+m*l,e[10]=o*a}else if(t.order==="YXZ"){let u=a*c,m=a*d,f=l*c,p=l*d;e[0]=u+p*h,e[4]=f*h-m,e[8]=o*l,e[1]=o*d,e[5]=o*c,e[9]=-h,e[2]=m*h-f,e[6]=p+u*h,e[10]=o*a}else if(t.order==="ZXY"){let u=a*c,m=a*d,f=l*c,p=l*d;e[0]=u-p*h,e[4]=-o*d,e[8]=f+m*h,e[1]=m+f*h,e[5]=o*c,e[9]=p-u*h,e[2]=-o*l,e[6]=h,e[10]=o*a}else if(t.order==="ZYX"){let u=o*c,m=o*d,f=h*c,p=h*d;e[0]=a*c,e[4]=f*l-m,e[8]=u*l+p,e[1]=a*d,e[5]=p*l+u,e[9]=m*l-f,e[2]=-l,e[6]=h*a,e[10]=o*a}else if(t.order==="YZX"){let u=o*a,m=o*l,f=h*a,p=h*l;e[0]=a*c,e[4]=p-u*d,e[8]=f*d+m,e[1]=d,e[5]=o*c,e[9]=-h*c,e[2]=-l*c,e[6]=m*d+f,e[10]=u-p*d}else if(t.order==="XZY"){let u=o*a,m=o*l,f=h*a,p=h*l;e[0]=a*c,e[4]=-d,e[8]=l*c,e[1]=u*d+p,e[5]=o*c,e[9]=m*d-f,e[2]=f*d-m,e[6]=h*c,e[10]=p*d+u}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(us,t,ds)}lookAt(t,e,i){let s=this.elements;return st.subVectors(t,e),st.lengthSq()===0&&(st.z=1),st.normalize(),pt.crossVectors(i,st),pt.lengthSq()===0&&(Math.abs(i.z)===1?st.x+=1e-4:st.z+=1e-4,st.normalize(),pt.crossVectors(i,st)),pt.normalize(),ne.crossVectors(st,pt),s[0]=pt.x,s[4]=ne.x,s[8]=st.x,s[1]=pt.y,s[5]=ne.y,s[9]=st.y,s[2]=pt.z,s[6]=ne.z,s[10]=st.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,n=this.elements,o=i[0],h=i[4],a=i[8],l=i[12],c=i[1],d=i[5],u=i[9],m=i[13],f=i[2],p=i[6],g=i[10],y=i[14],O=i[3],T=i[7],_=i[11],x=i[15],M=s[0],v=s[4],N=s[8],P=s[12],k=s[1],E=s[5],G=s[9],Y=s[13],U=s[2],b=s[6],F=s[10],L=s[14],H=s[3],z=s[7],J=s[11],D=s[15];return n[0]=o*M+h*k+a*U+l*H,n[4]=o*v+h*E+a*b+l*z,n[8]=o*N+h*G+a*F+l*J,n[12]=o*P+h*Y+a*L+l*D,n[1]=c*M+d*k+u*U+m*H,n[5]=c*v+d*E+u*b+m*z,n[9]=c*N+d*G+u*F+m*J,n[13]=c*P+d*Y+u*L+m*D,n[2]=f*M+p*k+g*U+y*H,n[6]=f*v+p*E+g*b+y*z,n[10]=f*N+p*G+g*F+y*J,n[14]=f*P+p*Y+g*L+y*D,n[3]=O*M+T*k+_*U+x*H,n[7]=O*v+T*E+_*b+x*z,n[11]=O*N+T*G+_*F+x*J,n[15]=O*P+T*Y+_*L+x*D,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],s=t[8],n=t[12],o=t[1],h=t[5],a=t[9],l=t[13],c=t[2],d=t[6],u=t[10],m=t[14],f=t[3],p=t[7],g=t[11],y=t[15];return f*(+n*a*d-s*l*d-n*h*u+i*l*u+s*h*m-i*a*m)+p*(+e*a*m-e*l*u+n*o*u-s*o*m+s*l*c-n*a*c)+g*(+e*l*d-e*h*m-n*o*d+i*o*m+n*h*c-i*l*c)+y*(-s*h*c-e*a*d+e*h*u+s*o*d-i*o*u+i*a*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],n=t[3],o=t[4],h=t[5],a=t[6],l=t[7],c=t[8],d=t[9],u=t[10],m=t[11],f=t[12],p=t[13],g=t[14],y=t[15],O=d*g*l-p*u*l+p*a*m-h*g*m-d*a*y+h*u*y,T=f*u*l-c*g*l-f*a*m+o*g*m+c*a*y-o*u*y,_=c*p*l-f*d*l+f*h*m-o*p*m-c*h*y+o*d*y,x=f*d*a-c*p*a-f*h*u+o*p*u+c*h*g-o*d*g,M=e*O+i*T+s*_+n*x;if(M===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let v=1/M;return t[0]=O*v,t[1]=(p*u*n-d*g*n-p*s*m+i*g*m+d*s*y-i*u*y)*v,t[2]=(h*g*n-p*a*n+p*s*l-i*g*l-h*s*y+i*a*y)*v,t[3]=(d*a*n-h*u*n-d*s*l+i*u*l+h*s*m-i*a*m)*v,t[4]=T*v,t[5]=(c*g*n-f*u*n+f*s*m-e*g*m-c*s*y+e*u*y)*v,t[6]=(f*a*n-o*g*n-f*s*l+e*g*l+o*s*y-e*a*y)*v,t[7]=(o*u*n-c*a*n+c*s*l-e*u*l-o*s*m+e*a*m)*v,t[8]=_*v,t[9]=(f*d*n-c*p*n-f*i*m+e*p*m+c*i*y-e*d*y)*v,t[10]=(o*p*n-f*h*n+f*i*l-e*p*l-o*i*y+e*h*y)*v,t[11]=(c*h*n-o*d*n-c*i*l+e*d*l+o*i*m-e*h*m)*v,t[12]=x*v,t[13]=(c*p*s-f*d*s+f*i*u-e*p*u-c*i*g+e*d*g)*v,t[14]=(f*h*s-o*p*s-f*i*a+e*p*a+o*i*g-e*h*g)*v,t[15]=(o*d*s-c*h*s+c*i*a-e*d*a-o*i*u+e*h*u)*v,this}scale(t){let e=this.elements,i=t.x,s=t.y,n=t.z;return e[0]*=i,e[4]*=s,e[8]*=n,e[1]*=i,e[5]*=s,e[9]*=n,e[2]*=i,e[6]*=s,e[10]*=n,e[3]*=i,e[7]*=s,e[11]*=n,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,s))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),s=Math.sin(e),n=1-i,o=t.x,h=t.y,a=t.z,l=n*o,c=n*h;return this.set(l*o+i,l*h-s*a,l*a+s*h,0,l*h+s*a,c*h+i,c*a-s*o,0,l*a-s*h,c*a+s*o,n*a*a+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,s,n,o){return this.set(1,i,n,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,i){let s=this.elements,n=e._x,o=e._y,h=e._z,a=e._w,l=n+n,c=o+o,d=h+h,u=n*l,m=n*c,f=n*d,p=o*c,g=o*d,y=h*d,O=a*l,T=a*c,_=a*d,x=i.x,M=i.y,v=i.z;return s[0]=(1-(p+y))*x,s[1]=(m+_)*x,s[2]=(f-T)*x,s[3]=0,s[4]=(m-_)*M,s[5]=(1-(u+y))*M,s[6]=(g+O)*M,s[7]=0,s[8]=(f+T)*v,s[9]=(g-O)*v,s[10]=(1-(u+p))*v,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,i){let s=this.elements,n=vt.set(s[0],s[1],s[2]).length(),o=vt.set(s[4],s[5],s[6]).length(),h=vt.set(s[8],s[9],s[10]).length();this.determinant()<0&&(n=-n),t.x=s[12],t.y=s[13],t.z=s[14],ot.copy(this);let l=1/n,c=1/o,d=1/h;return ot.elements[0]*=l,ot.elements[1]*=l,ot.elements[2]*=l,ot.elements[4]*=c,ot.elements[5]*=c,ot.elements[6]*=c,ot.elements[8]*=d,ot.elements[9]*=d,ot.elements[10]*=d,e.setFromRotationMatrix(ot),i.x=n,i.y=o,i.z=h,this}makePerspective(t,e,i,s,n,o,h=re){let a=this.elements,l=2*n/(e-t),c=2*n/(i-s),d=(e+t)/(e-t),u=(i+s)/(i-s),m,f;if(h===re)m=-(o+n)/(o-n),f=-2*o*n/(o-n);else if(h===zi)m=-o/(o-n),f=-o*n/(o-n);else throw new Error("Matrix4.makePerspective(): Invalid coordinate system: "+h);return a[0]=l,a[4]=0,a[8]=d,a[12]=0,a[1]=0,a[5]=c,a[9]=u,a[13]=0,a[2]=0,a[6]=0,a[10]=m,a[14]=f,a[3]=0,a[7]=0,a[11]=-1,a[15]=0,this}makeOrthographic(t,e,i,s,n,o,h=re){let a=this.elements,l=1/(e-t),c=1/(i-s),d=1/(o-n),u=(e+t)*l,m=(i+s)*c,f,p;if(h===re)f=(o+n)*d,p=-2*d;else if(h===zi)f=n*d,p=-1*d;else throw new Error("../math.Matrix4.makeOrthographic(): Invalid coordinate system: "+h);return a[0]=2*l,a[4]=0,a[8]=0,a[12]=-u,a[1]=0,a[5]=2*c,a[9]=0,a[13]=-m,a[2]=0,a[6]=0,a[10]=p,a[14]=-f,a[3]=0,a[7]=0,a[11]=0,a[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<16;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},vt=new S,ot=new dt,us=new S(0,0,0),ds=new S(1,1,1),pt=new S,ne=new S,st=new S,bi=new dt,Ti=new C,he=class r{constructor(t=0,e=0,i=0,s=r.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,s=this._order){return this._x=t,this._y=e,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new r(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let s=t.elements,n=s[0],o=s[4],h=s[8],a=s[1],l=s[5],c=s[9],d=s[2],u=s[6],m=s[10];switch(e){case"XYZ":this._y=Math.asin(ut(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(-c,m),this._z=Math.atan2(-o,n)):(this._x=Math.atan2(u,l),this._z=0);break;case"YXZ":this._x=Math.asin(-ut(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(h,m),this._z=Math.atan2(a,l)):(this._y=Math.atan2(-d,n),this._z=0);break;case"ZXY":this._x=Math.asin(ut(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,m),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(a,n));break;case"ZYX":this._y=Math.asin(-ut(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,m),this._z=Math.atan2(a,n)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(ut(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-c,l),this._y=Math.atan2(-d,n)):(this._x=0,this._y=Math.atan2(h,m));break;case"XZY":this._z=Math.asin(-ut(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(u,l),this._y=Math.atan2(h,n)):(this._x=Math.atan2(-c,m),this._y=0);break;default:console.warn("../math.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return bi.makeRotationFromQuaternion(t),this.setFromRotationMatrix(bi,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Ti.setFromEuler(this),this.setFromQuaternion(Ti,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(t){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};he.DEFAULT_ORDER="XYZ";var ft=class r{constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new r(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6],this.y=s[1]*e+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ut(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}rotateAround(t,e){let i=Math.cos(e),s=Math.sin(e),n=this.x-t.x,o=this.y-t.y;return this.x=n*i-o*s+t.x,this.y=n*s+o*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};ft.isVector2=!0;var it=class r{constructor(t=0,e=0,i=0,s=1){r.prototype.isVector4=!0,this.x=t,this.y=e,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,s){return this.x=t,this.y=e,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new r(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,n=this.w,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*s+o[12]*n,this.y=o[1]*e+o[5]*i+o[9]*s+o[13]*n,this.z=o[2]*e+o[6]*i+o[10]*s+o[14]*n,this.w=o[3]*e+o[7]*i+o[11]*s+o[15]*n,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,s,n,a=t.elements,l=a[0],c=a[4],d=a[8],u=a[1],m=a[5],f=a[9],p=a[2],g=a[6],y=a[10];if(Math.abs(c-u)<.01&&Math.abs(d-p)<.01&&Math.abs(f-g)<.01){if(Math.abs(c+u)<.1&&Math.abs(d+p)<.1&&Math.abs(f+g)<.1&&Math.abs(l+m+y-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let T=(l+1)/2,_=(m+1)/2,x=(y+1)/2,M=(c+u)/4,v=(d+p)/4,N=(f+g)/4;return T>_&&T>x?T<.01?(i=0,s=.707106781,n=.707106781):(i=Math.sqrt(T),s=M/i,n=v/i):_>x?_<.01?(i=.707106781,s=0,n=.707106781):(s=Math.sqrt(_),i=M/s,n=N/s):x<.01?(i=.707106781,s=.707106781,n=0):(n=Math.sqrt(x),i=v/n,s=N/n),this.set(i,s,n,e),this}let O=Math.sqrt((g-f)*(g-f)+(d-p)*(d-p)+(u-c)*(u-c));return Math.abs(O)<.001&&(O=1),this.x=(g-f)/O,this.y=(d-p)/O,this.z=(u-c)/O,this.w=Math.acos((l+m+y-1)/2),this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},mt=class r{constructor(t,e,i,s,n,o,h,a,l){r.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,s,n,o,h,a,l)}set(t,e,i,s,n,o,h,a,l){let c=this.elements;return c[0]=t,c[1]=s,c[2]=h,c[3]=e,c[4]=n,c[5]=a,c[6]=i,c[7]=o,c[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,n=this.elements,o=i[0],h=i[3],a=i[6],l=i[1],c=i[4],d=i[7],u=i[2],m=i[5],f=i[8],p=s[0],g=s[3],y=s[6],O=s[1],T=s[4],_=s[7],x=s[2],M=s[5],v=s[8];return n[0]=o*p+h*O+a*x,n[3]=o*g+h*T+a*M,n[6]=o*y+h*_+a*v,n[1]=l*p+c*O+d*x,n[4]=l*g+c*T+d*M,n[7]=l*y+c*_+d*v,n[2]=u*p+m*O+f*x,n[5]=u*g+m*T+f*M,n[8]=u*y+m*_+f*v,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],s=t[2],n=t[3],o=t[4],h=t[5],a=t[6],l=t[7],c=t[8];return e*o*c-e*h*l-i*n*c+i*h*a+s*n*l-s*o*a}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],n=t[3],o=t[4],h=t[5],a=t[6],l=t[7],c=t[8],d=c*o-h*l,u=h*a-c*n,m=l*n-o*a,f=e*d+i*u+s*m;if(f===0)return this.set(0,0,0,0,0,0,0,0,0);let p=1/f;return t[0]=d*p,t[1]=(s*l-c*i)*p,t[2]=(h*i-s*o)*p,t[3]=u*p,t[4]=(c*e-s*a)*p,t[5]=(s*n-h*e)*p,t[6]=m*p,t[7]=(i*a-l*e)*p,t[8]=(o*e-i*n)*p,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,s,n,o,h){let a=Math.cos(n),l=Math.sin(n);return this.set(i*a,i*l,-i*(a*o+l*h)+o+t,-s*l,s*a,-s*(-l*o+a*h)+h+e,0,0,1),this}scale(t,e){return this.premultiply(Xe.makeScale(t,e)),this}rotate(t){return this.premultiply(Xe.makeRotation(-t)),this}translate(t,e){return this.premultiply(Xe.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<9;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new r().fromArray(this.elements)}},Xe=new mt,j;(function(r){r[r.Random=0]="Random",r[r.Loop=1]="Loop",r[r.PingPong=2]="PingPong",r[r.Burst=3]="Burst"})(j||(j={}));function Nt(r,t,e,i){let s;switch(j.Random===r?t=Math.random():j.Burst===r&&i.isBursting&&(t=i.burstParticleIndex/i.burstParticleCount),e>0?s=Math.floor(t/e)*e:s=t,r){case j.Loop:s=s%1;break;case j.PingPong:s=Math.abs(s%2-1);break}return s}var _t=class r{constructor(t,e,i,s){this.p=[t,e,i,s]}genValue(t){let e=t*t,i=t*t*t,s=1-t,n=s*s,o=n*s;return this.p[0]*o+this.p[1]*n*t*3+this.p[2]*s*e*3+this.p[3]*i}derivativeCoefficients(t){let e=[];for(let i=t,s=i.length-1;s>0;s--){let n=[];for(let o=0;o<s;o++){let h=s*(i[o+1]-i[o]);n.push(h)}e.push(n),i=n}return e}getSlope(t){let e=this.derivativeCoefficients(this.p)[0],i=1-t,s=i*i,n=i*t*2,o=t*t;return s*e[0]+n*e[1]+o*e[2]}controlCurve(t,e){this.p[1]=t/3+this.p[0],this.p[2]=this.p[3]-e/3}hull(t){let e=this.p,i=[],s,n=0,o=0,h=0,a=[];for(a[n++]=e[0],a[n++]=e[1],a[n++]=e[2],a[n++]=e[3];e.length>1;){for(i=[],o=0,h=e.length-1;o<h;o++)s=t*e[o]+(1-t)*e[o+1],a[n++]=s,i.push(s);e=i}return a}split(t){let e=this.hull(t);return{left:new r(e[0],e[4],e[7],e[9]),right:new r(e[9],e[8],e[6],e[3]),span:e}}clone(){return new r(this.p[0],this.p[1],this.p[2],this.p[3])}toJSON(){return{p0:this.p[0],p1:this.p[1],p2:this.p[2],p3:this.p[3]}}static fromJSON(t){return new r(t.p0,t.p1,t.p2,t.p3)}},Dt=r=>({r:r.x,g:r.y,b:r.z,a:r.w}),Gt=r=>new it(r.r,r.g,r.b,r.a),ms=(r,t)=>{switch(t){case"Vector3":return new S(r.x,r.y,r.z);case"Vector4":return new it(r.x,r.y,r.z,r.w);case"Color":return new S(r.r,r.g,r.b);case"Number":return r;default:return r}},fs=(r,t)=>{switch(t){case"Vector3":return{x:r.x,y:r.y,z:r.z};case"Vector4":return{x:r.x,y:r.y,z:r.z,w:r.w};case"Color":return{r:r.x,g:r.y,b:r.z};case"Number":return r;default:return r}},Qe=class r{constructor(t,e){this.a=t,this.b=e,this.type="value"}startGen(t){}genColor(t,e){let i=Math.random();return e.copy(this.a).lerp(this.b,i)}toJSON(){return{type:"RandomColor",a:Dt(this.a),b:Dt(this.b)}}static fromJSON(t){return new r(Gt(t.a),Gt(t.b))}clone(){return new r(this.a.clone(),this.b.clone())}},qt=class r{constructor(t,e){this.a=t,this.b=e,this.indexCount=-1,this.type="value"}startGen(t){this.indexCount=t.length,t.push(Math.random())}genColor(t,e){return this.indexCount===-1&&this.startGen(t),e.copy(this.a).lerp(this.b,t[this.indexCount])}toJSON(){return{type:"ColorRange",a:Dt(this.a),b:Dt(this.b)}}static fromJSON(t){return new r(Gt(t.a),Gt(t.b))}clone(){return new r(this.a.clone(),this.b.clone())}},Mt=class r{constructor(t,e){this.subType=e,this.type="function",this.keys=t}findKey(t){let e=0,i=0,s=this.keys.length-1;for(;i+1<s;)if(e=Math.floor((i+s)/2),t<this.getStartX(e))s=e-1;else if(t>this.getEndX(e))i=e+1;else return e;for(let n=i;n<=s;n++)if(t>=this.getStartX(n)&&t<=this.getEndX(n))return n;return-1}getStartX(t){return this.keys[t][1]}getEndX(t){return t+1<this.keys.length?this.keys[t+1][1]:1}genValue(t,e){let i=this.findKey(e);return this.subType==="Number"?i===-1?this.keys[0][0]:i+1>=this.keys.length?this.keys[this.keys.length-1][0]:(this.keys[i+1][0]-this.keys[i][0])*((e-this.getStartX(i))/(this.getEndX(i)-this.getStartX(i)))+this.keys[i][0]:i===-1?t.copy(this.keys[0][0]):i+1>=this.keys.length?t.copy(this.keys[this.keys.length-1][0]):t.copy(this.keys[i][0]).lerp(this.keys[i+1][0],(e-this.getStartX(i))/(this.getEndX(i)-this.getStartX(i)))}toJSON(){return this.keys[0][0].constructor.name,{type:"CLinearFunction",subType:this.subType,keys:this.keys.map(([t,e])=>({value:fs(t,this.subType),pos:e}))}}static fromJSON(t){return new r(t.keys.map(e=>[ms(e.value,t.subType),e.pos]),t.subType)}clone(){return this.subType==="Number"?new r(this.keys.map(([t,e])=>[t,e]),this.subType):new r(this.keys.map(([t,e])=>[t.clone(),e]),this.subType)}},oe=new S,zt=class r{constructor(t=[[new S(0,0,0),0],[new S(1,1,1),0]],e=[[1,0],[1,1]]){this.type="function",this.color=new Mt(t,"Color"),this.alpha=new Mt(e,"Number")}genColor(t,e,i){return this.color.genValue(oe,i),e.set(oe.x,oe.y,oe.z,this.alpha.genValue(1,i))}toJSON(){return{type:"Gradient",color:this.color.toJSON(),alpha:this.alpha.toJSON()}}static fromJSON(t){if(t.functions){let e=t.functions.map(i=>[qt.fromJSON(i.function).a,i.start]);return t.functions.length>0&&e.push([qt.fromJSON(t.functions[t.functions.length-1].function).b,1]),new r(e.map(i=>[new S(i[0].x,i[0].y,i[0].z),i[1]]),e.map(i=>[i[0].w,i[1]]))}else{let e=new r;return e.alpha=Mt.fromJSON(t.alpha),e.color=Mt.fromJSON(t.color),e}}clone(){let t=new r;return t.alpha=this.alpha.clone(),t.color=this.color.clone(),t}startGen(t){}},Ye=new it,Ke=class r{constructor(t,e){this.indexCount=0,this.type="function",this.gradient1=t,this.gradient2=e}startGen(t){this.indexCount=t.length,t.push(Math.random())}genColor(t,e,i){return this.gradient1.genColor(t,e,i),this.gradient2.genColor(t,Ye,i),t&&t[this.indexCount]!==void 0?e.lerp(Ye,t[this.indexCount]):e.lerp(Ye,Math.random()),e}toJSON(){return{type:"RandomColorBetweenGradient",gradient1:this.gradient1.toJSON(),gradient2:this.gradient2.toJSON()}}static fromJSON(t){return new r(zt.fromJSON(t.gradient1),zt.fromJSON(t.gradient2))}clone(){return new r(this.gradient1.clone(),this.gradient2.clone())}},yt=class r{constructor(t){this.color=t,this.type="value"}startGen(t){}genColor(t,e){return e.copy(this.color)}toJSON(){return{type:"ConstantColor",color:Dt(this.color)}}static fromJSON(t){return new r(Gt(t.color))}clone(){return new r(this.color.clone())}};function Ce(r){switch(r.type){case"ConstantColor":return yt.fromJSON(r);case"ColorRange":return qt.fromJSON(r);case"RandomColor":return Qe.fromJSON(r);case"Gradient":return zt.fromJSON(r);case"RandomColorBetweenGradient":return Ke.fromJSON(r);default:return new yt(new it(1,1,1,1))}}var R=class r{constructor(t){this.value=t,this.type="value"}startGen(t){}genValue(t){return this.value}toJSON(){return{type:"ConstantValue",value:this.value}}static fromJSON(t){return new r(t.value)}clone(){return new r(this.value)}},gt=class r{constructor(t,e){this.a=t,this.b=e,this.indexCount=-1,this.type="value"}startGen(t){this.indexCount=t.length,t.push(Math.random())}genValue(t){return this.indexCount===-1&&this.startGen(t),At.lerp(this.a,this.b,t[this.indexCount])}toJSON(){return{type:"IntervalValue",a:this.a,b:this.b}}static fromJSON(t){return new r(t.a,t.b)}clone(){return new r(this.a,this.b)}},$e=class{constructor(){this.functions=new Array}findFunction(t){let e=0,i=0,s=this.functions.length-1;for(;i+1<s;)if(e=Math.floor((i+s)/2),t<this.getStartX(e))s=e-1;else if(t>this.getEndX(e))i=e+1;else return e;for(let n=i;n<=s;n++)if(t>=this.functions[n][1]&&t<=this.getEndX(n))return n;return-1}getStartX(t){return this.functions[t][1]}setStartX(t,e){t>0&&(this.functions[t][1]=e)}getEndX(t){return t+1<this.functions.length?this.functions[t+1][1]:1}setEndX(t,e){t+1<this.functions.length&&(this.functions[t+1][1]=e)}insertFunction(t,e){let i=this.findFunction(t);this.functions.splice(i+1,0,[e,t])}removeFunction(t){return this.functions.splice(t,1)[0][0]}getFunction(t){return this.functions[t][0]}setFunction(t,e){this.functions[t][0]=e}get numOfFunctions(){return this.functions.length}},Ht=class r extends $e{constructor(t=[[new _t(0,1/3,1/3*2,1),0]]){super(),this.type="function",this.functions=t}genValue(t,e=0){let i=this.findFunction(e);return i===-1?0:this.functions[i][0].genValue((e-this.getStartX(i))/(this.getEndX(i)-this.getStartX(i)))}toSVG(t,e){if(e<1)return"";let i=["M",0,this.functions[0][0].p[0]].join(" ");for(let s=1/e;s<=1;s+=1/e)i=[i,"L",s*t,this.genValue(void 0,s)].join(" ");return i}toJSON(){return{type:"PiecewiseBezier",functions:this.functions.map(([t,e])=>({function:t.toJSON(),start:e}))}}static fromJSON(t){return new r(t.functions.map(e=>[_t.fromJSON(e.function),e.start]))}clone(){return new r(this.functions.map(([t,e])=>[t.clone(),e]))}startGen(t){}};function A(r){switch(r.type){case"ConstantValue":return R.fromJSON(r);case"IntervalValue":return gt.fromJSON(r);case"PiecewiseBezier":return Ht.fromJSON(r);default:return new R(0)}}var Xt=class r{constructor(){this.indexCount=0,this.type="rotation"}startGen(t){this.indexCount=t.length,t.push(new C);let e,i,s,n,o,h;do e=Math.random()*2-1,i=Math.random()*2-1,s=e*e+i*i;while(s>1);do n=Math.random()*2-1,o=Math.random()*2-1,h=n*n+o*o;while(h>1);let a=Math.sqrt((1-s)/h);t[this.indexCount].set(e,i,a*n,a*o)}genValue(t,e,i,s){return this.indexCount===-1&&this.startGen(t),e.copy(t[this.indexCount]),e}toJSON(){return{type:"RandomQuat"}}static fromJSON(t){return new r}clone(){return new r}},Yt=class r{constructor(t,e){this.axis=t,this.angle=e,this.type="rotation"}startGen(t){this.angle.startGen(t)}genValue(t,e,i,s){return e.setFromAxisAngle(this.axis,this.angle.genValue(t,s)*i)}toJSON(){return{type:"AxisAngle",axis:{x:this.axis.x,y:this.axis.y,z:this.axis.z},angle:this.angle.toJSON()}}static fromJSON(t){return new r(new S(t.axis.x,t.axis.y,t.axis.z),A(t.angle))}clone(){return new r(this.axis.clone(),this.angle.clone())}},je=class r{constructor(t,e,i,s){this.angleX=t,this.angleY=e,this.angleZ=i,this.type="rotation",this.eular=new he(0,0,0,s)}startGen(t){this.angleX.startGen(t),this.angleY.startGen(t),this.angleZ.startGen(t)}genValue(t,e,i,s){return this.eular.set(this.angleX.genValue(t,s)*i,this.angleY.genValue(t,s)*i,this.angleZ.genValue(t,s)*i),e.setFromEuler(this.eular)}toJSON(){return{type:"Euler",angleX:this.angleX.toJSON(),angleY:this.angleY.toJSON(),angleZ:this.angleZ.toJSON(),eulerOrder:this.eular.order}}static fromJSON(t){return new r(A(t.angleX),A(t.angleY),A(t.angleZ),t.eulerOrder)}clone(){return new r(this.angleX,this.angleY,this.angleZ,this.eular.order)}};function Ci(r){switch(r.type){case"AxisAngle":return Yt.fromJSON(r);case"Euler":return je.fromJSON(r);case"RandomQuat":return Xt.fromJSON(r);default:return new Xt}}var bt=class r{constructor(t,e,i){this.x=t,this.y=e,this.z=i,this.type="vec3function"}startGen(t){this.x.startGen(t),this.y.startGen(t),this.z.startGen(t)}genValue(t,e,i){return e.set(this.x.genValue(t,i),this.y.genValue(t,i),this.z.genValue(t,i))}toJSON(){return{type:"Vector3Function",x:this.x.toJSON(),y:this.y.toJSON(),z:this.z.toJSON()}}static fromJSON(t){return new r(A(t.x),A(t.y),A(t.z))}clone(){return new r(this.x,this.y,this.z)}};function ps(r){return r.type==="Vector3Function"?bt.fromJSON(r):new bt(new R(0),new R(0),new R(0))}function ee(r){switch(r.type){case"ConstantValue":case"IntervalValue":case"PiecewiseBezier":return A(r);case"AxisAngle":case"RandomQuat":case"Euler":return Ci(r);case"Vector3Function":return ps(r);default:return new R(0)}}var le=class r{constructor(t={}){this.type="cone",this.currentValue=0,this.radius=t.radius??10,this.arc=t.arc??2*Math.PI,this.thickness=t.thickness??1,this.angle=t.angle??Math.PI/6,this.mode=t.mode??j.Random,this.spread=t.spread??0,this.speed=t.speed??new R(1),this.memory=[]}update(t,e){j.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,t.emissionState.time/t.duration)*e)}initialize(t,e){let i=Nt(this.mode,this.currentValue,this.spread,e),s=At.lerp(1-this.thickness,1,Math.random()),n=i*this.arc,o=Math.sqrt(s),h=Math.sin(n),a=Math.cos(n);t.position.x=o*a,t.position.y=o*h,t.position.z=0;let l=this.angle*o;t.velocity.set(0,0,Math.cos(l)).addScaledVector(t.position,Math.sin(l)).multiplyScalar(t.startSpeed),t.position.multiplyScalar(this.radius)}toJSON(){return{type:"cone",radius:this.radius,arc:this.arc,thickness:this.thickness,angle:this.angle,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new r({radius:t.radius,arc:t.arc,thickness:t.thickness,angle:t.angle,mode:t.mode,speed:t.speed?A(t.speed):void 0,spread:t.spread})}clone(){return new r({radius:this.radius,arc:this.arc,thickness:this.thickness,angle:this.angle,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},ce=class r{constructor(t={}){this.type="circle",this.currentValue=0,this.radius=t.radius??10,this.arc=t.arc??2*Math.PI,this.thickness=t.thickness??1,this.mode=t.mode??j.Random,this.spread=t.spread??0,this.speed=t.speed??new R(1),this.memory=[]}update(t,e){this.currentValue+=this.speed.genValue(this.memory,t.emissionState.time/t.duration)*e}initialize(t,e){let i=Nt(this.mode,this.currentValue,this.spread,e),s=At.lerp(1-this.thickness,1,Math.random()),n=i*this.arc;t.position.x=Math.cos(n),t.position.y=Math.sin(n),t.position.z=0,t.velocity.copy(t.position).multiplyScalar(t.startSpeed),t.position.multiplyScalar(this.radius*s)}toJSON(){return{type:"circle",radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new r({radius:t.radius,arc:t.arc,thickness:t.thickness,mode:t.mode,speed:t.speed?A(t.speed):void 0,spread:t.spread})}clone(){return new r({radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}};function ae(r,t){return Math.floor(Math.random()*(t-r))+r}var ie=new S(0,1,0),se=new S(0,0,0),ys=new S(1,1,1),Oi=new S(0,0,1),ue=class r{constructor(t={}){this.type="donut",this.currentValue=0,this.radius=t.radius??10,this.arc=t.arc??2*Math.PI,this.thickness=t.thickness??1,this.donutRadius=t.donutRadius??this.radius*.2,this.mode=t.mode??j.Random,this.spread=t.spread??0,this.speed=t.speed??new R(1),this.memory=[],this._m1=new dt}update(t,e){j.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,t.emissionState.time/t.duration)*e)}initialize(t,e){let i=Nt(this.mode,this.currentValue,this.spread,e),s=Math.random(),n=At.lerp(1-this.thickness,1,Math.random()),o=i*this.arc,h=s*Math.PI*2,a=Math.sin(o),l=Math.cos(o);if(t.position.x=this.radius*l,t.position.y=this.radius*a,t.position.z=0,t.velocity.z=this.donutRadius*n*Math.sin(h),t.velocity.x=this.donutRadius*n*Math.cos(h)*l,t.velocity.y=this.donutRadius*n*Math.cos(h)*a,t.position.add(t.velocity),t.velocity.normalize().multiplyScalar(t.startSpeed),t.rotation instanceof C){let c=t.rotation;c.x===0&&c.y===0&&c.z===0&&c.w===1&&(this._m1.lookAt(se,t.velocity,ie),t.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:"donut",radius:this.radius,arc:this.arc,thickness:this.thickness,donutRadius:this.donutRadius,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new r({radius:t.radius,arc:t.arc,thickness:t.thickness,donutRadius:t.donutRadius,mode:t.mode,speed:t.speed?A(t.speed):void 0,spread:t.spread})}clone(){return new r({radius:this.radius,arc:this.arc,thickness:this.thickness,donutRadius:this.donutRadius,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},Zt=class r{constructor(){this.type="point",this._m1=new dt}update(t,e){}initialize(t){let e=Math.random(),i=Math.random(),s=e*Math.PI*2,n=Math.acos(2*i-1),o=Math.cbrt(Math.random()),h=Math.sin(s),a=Math.cos(s),l=Math.sin(n),c=Math.cos(n);if(t.velocity.x=o*l*a,t.velocity.y=o*l*h,t.velocity.z=o*c,t.velocity.multiplyScalar(t.startSpeed),t.position.setScalar(0),t.rotation instanceof C){let d=t.rotation;d.x===0&&d.y===0&&d.z===0&&d.w===1&&(this._m1.lookAt(se,t.velocity,ie),t.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:"point"}}static fromJSON(t){return new r}clone(){return new r}},Tt=class r{constructor(t={}){this.type="sphere",this.currentValue=0,this.radius=t.radius??10,this.arc=t.arc??2*Math.PI,this.thickness=t.thickness??1,this.mode=t.mode??j.Random,this.spread=t.spread??0,this.speed=t.speed??new R(1),this.memory=[],this._m1=new dt}update(t,e){j.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,t.emissionState.time/t.duration)*e)}initialize(t,e){let i=Nt(this.mode,this.currentValue,this.spread,e),s=Math.random(),n=At.lerp(1-this.thickness,1,Math.random()),o=i*this.arc,h=Math.acos(2*s-1),a=Math.sin(o),l=Math.cos(o),c=Math.sin(h),d=Math.cos(h);if(t.position.x=c*l,t.position.y=c*a,t.position.z=d,t.velocity.copy(t.position).multiplyScalar(t.startSpeed),t.position.multiplyScalar(this.radius*n),t.rotation instanceof C){let u=t.rotation;u.x===0&&u.y===0&&u.z===0&&u.w===1&&(this._m1.lookAt(se,t.position,ie),t.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:"sphere",radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new r({radius:t.radius,arc:t.arc,thickness:t.thickness,mode:t.mode,speed:t.speed?A(t.speed):void 0,spread:t.spread})}clone(){return new r({radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},de=class r{constructor(t={}){this.type="hemisphere",this.currentValue=0,this.radius=t.radius??10,this.arc=t.arc??2*Math.PI,this.thickness=t.thickness??1,this.mode=t.mode??j.Random,this.spread=t.spread??0,this.speed=t.speed??new R(1),this.memory=[],this._m1=new dt}update(t,e){j.Random!=this.mode&&(this.currentValue+=this.speed.genValue(this.memory,t.emissionState.time/t.duration)*e)}initialize(t,e){let i=Nt(this.mode,this.currentValue,this.spread,e),s=Math.random(),n=At.lerp(1-this.thickness,1,Math.random()),o=i*this.arc,h=Math.acos(s),a=Math.sin(o),l=Math.cos(o),c=Math.sin(h),d=Math.cos(h);if(t.position.x=c*l,t.position.y=c*a,t.position.z=d,t.velocity.copy(t.position).multiplyScalar(t.startSpeed),t.position.multiplyScalar(this.radius*n),t.rotation instanceof C){let u=t.rotation;u.x===0&&u.y===0&&u.z===0&&u.w===1&&(this._m1.lookAt(se,t.position,ie),t.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:"hemisphere",radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new r({radius:t.radius,arc:t.arc,thickness:t.thickness,mode:t.mode,speed:t.speed?A(t.speed):void 0,spread:t.spread})}clone(){return new r({radius:this.radius,arc:this.arc,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},me=class r{constructor(t={}){this.type="grid",this.width=t.width??1,this.height=t.height??1,this.column=t.column??10,this.row=t.row??10}initialize(t){let e=Math.floor(Math.random()*this.row),i=Math.floor(Math.random()*this.column);t.position.x=i*this.width/this.column-this.width/2,t.position.y=e*this.height/this.row-this.height/2,t.position.z=0,t.velocity.set(0,0,t.startSpeed)}toJSON(){return{type:"grid",width:this.width,height:this.height,column:this.column,row:this.row}}static fromJSON(t){return new r(t)}clone(){return new r({width:this.width,height:this.height,column:this.column,row:this.row})}update(t,e){}},fe=class r{constructor(t={}){this.type="rectangle",this.currentValue=0,this.width=t.width??10,this.height=t.height??10,this.thickness=t.thickness??1,this.mode=t.mode??j.Random,this.spread=t.spread??0,this.speed=t.speed??new R(1),this.memory=[],this._m1=new dt}update(t,e){this.currentValue+=this.speed.genValue(this.memory,t.emissionState.time/t.duration)*e}initialize(t,e){let i=Nt(this.mode,this.currentValue,this.spread,e),s=2*(this.width+this.height),n=i*s,o,h;n<this.width?(o=n-this.width/2,h=-this.height/2):n<this.width+this.height?(o=this.width/2,h=n-this.width-this.height/2):n<2*this.width+this.height?(o=this.width/2-(n-this.width-this.height),h=this.height/2):(o=-this.width/2,h=this.height/2-(n-2*this.width-this.height));let a=Math.random(),l=1-this.thickness*a;if(t.position.x=o*l,t.position.y=h*l,t.position.z=0,t.velocity.x=o,t.velocity.y=h,t.velocity.z=0,t.velocity.normalize().multiplyScalar(t.startSpeed),t.rotation instanceof C){let c=t.rotation;c.x===0&&c.y===0&&c.z===0&&c.w===1&&(this._m1.lookAt(se,t.velocity,ie),t.rotation.setFromRotationMatrix(this._m1))}}toJSON(){return{type:"rectangle",width:this.width,height:this.height,thickness:this.thickness,mode:this.mode,spread:this.spread,speed:this.speed.toJSON()}}static fromJSON(t){return new r({width:t.width,height:t.height,thickness:t.thickness,mode:t.mode,speed:t.speed?A(t.speed):void 0,spread:t.spread})}clone(){return new r({width:this.width,height:this.height,thickness:this.thickness,mode:this.mode,speed:this.speed.clone(),spread:this.spread})}},ti={circle:{type:"circle",params:[["radius",["number"]],["arc",["radian"]],["thickness",["number"]],["mode",["emitterMode"]],["spread",["number"]],["speed",["valueFunc","value"]]],constructor:ce,loadJSON:ce.fromJSON},cone:{type:"cone",params:[["radius",["number"]],["arc",["radian"]],["thickness",["number"]],["angle",["radian"]],["mode",["emitterMode"]],["spread",["number"]],["speed",["valueFunc","value"]]],constructor:le,loadJSON:le.fromJSON},donut:{type:"donut",params:[["radius",["number"]],["arc",["radian"]],["thickness",["number"]],["donutRadius",["number"]],["mode",["emitterMode"]],["spread",["number"]],["speed",["valueFunc","value"]]],constructor:ue,loadJSON:ue.fromJSON},point:{type:"point",params:[],constructor:Zt,loadJSON:Zt.fromJSON},sphere:{type:"sphere",params:[["radius",["number"]],["arc",["radian"]],["thickness",["number"]],["angle",["radian"]],["mode",["emitterMode"]],["spread",["number"]],["speed",["valueFunc","value"]]],constructor:Tt,loadJSON:Tt.fromJSON},hemisphere:{type:"hemisphere",params:[["radius",["number"]],["arc",["radian"]],["thickness",["number"]],["angle",["radian"]],["mode",["emitterMode"]],["spread",["number"]],["speed",["valueFunc","value"]]],constructor:de,loadJSON:de.fromJSON},grid:{type:"grid",params:[["width",["number"]],["height",["number"]],["rows",["number"]],["column",["number"]]],constructor:me,loadJSON:me.fromJSON},rectangle:{type:"rectangle",params:[["width",["number"]],["height",["number"]],["thickness",["number"]],["mode",["emitterMode"]],["spread",["number"]],["speed",["valueFunc","value"]]],constructor:fe,loadJSON:fe.fromJSON}};function Ui(r,t){return ti[r.type].loadJSON(r,t)}var Wt=class r{constructor(t){this.color=t,this.type="ColorOverLife"}initialize(t){this.color.startGen(t.memory)}update(t,e){this.color.genColor(t.memory,t.color,t.age/t.life),t.color.x*=t.startColor.x,t.color.y*=t.startColor.y,t.color.z*=t.startColor.z,t.color.w*=t.startColor.w}frameUpdate(t){}toJSON(){return{type:this.type,color:this.color.toJSON()}}static fromJSON(t){return new r(Ce(t.color))}clone(){return new r(this.color.clone())}reset(){}},Qt=class r{constructor(t){this.angularVelocity=t,this.type="RotationOverLife"}initialize(t){typeof t.rotation=="number"&&this.angularVelocity.startGen(t.memory)}update(t,e){typeof t.rotation=="number"&&(t.rotation+=e*this.angularVelocity.genValue(t.memory,t.age/t.life))}toJSON(){return{type:this.type,angularVelocity:this.angularVelocity.toJSON()}}static fromJSON(t){return new r(A(t.angularVelocity))}frameUpdate(t){}clone(){return new r(this.angularVelocity.clone())}reset(){}},pe=class r{constructor(t){this.angularVelocity=t,this.type="Rotation3DOverLife",this.tempQuat=new C,this.tempQuat2=new C}initialize(t){t.rotation instanceof C&&(t.angularVelocity=new C,this.angularVelocity.startGen(t.memory))}update(t,e){t.rotation instanceof C&&(this.angularVelocity.genValue(t.memory,this.tempQuat,e,t.age/t.life),t.rotation.multiply(this.tempQuat))}toJSON(){return{type:this.type,angularVelocity:this.angularVelocity.toJSON()}}static fromJSON(t){return new r(Ci(t.angularVelocity))}frameUpdate(t){}clone(){return new r(this.angularVelocity.clone())}reset(){}},ye=class r{initialize(t,e){this.ps=e,this.x.startGen(t.memory),this.y.startGen(t.memory),this.z.startGen(t.memory)}constructor(t,e,i){this.x=t,this.y=e,this.z=i,this.type="ForceOverLife",this._temp=new S,this._tempScale=new S,this._tempQ=new C}update(t,e){this._temp.set(this.x.genValue(t.memory,t.age/t.life),this.y.genValue(t.memory,t.age/t.life),this.z.genValue(t.memory,t.age/t.life)),this.ps.worldSpace?t.velocity.addScaledVector(this._temp,e):(this._temp.multiply(this._tempScale).applyQuaternion(this._tempQ),t.velocity.addScaledVector(this._temp,e))}toJSON(){return{type:this.type,x:this.x.toJSON(),y:this.y.toJSON(),z:this.z.toJSON()}}static fromJSON(t){return new r(A(t.x),A(t.y),A(t.z))}frameUpdate(t){if(this.ps&&!this.ps.worldSpace){let e=this._temp,i=this._tempQ,s=this._tempScale;this.ps.emitter.matrixWorld.decompose(e,i,s),i.invert(),s.set(1/s.x,1/s.y,1/s.z)}}clone(){return new r(this.x.clone(),this.y.clone(),this.z.clone())}reset(){}},Kt=class r{initialize(t){this.size.startGen(t.memory)}constructor(t){this.size=t,this.type="SizeOverLife"}update(t){this.size instanceof bt?this.size.genValue(t.memory,t.size,t.age/t.life).multiply(t.startSize):t.size.copy(t.startSize).multiplyScalar(this.size.genValue(t.memory,t.age/t.life))}toJSON(){return{type:this.type,size:this.size.toJSON()}}static fromJSON(t){return new r(ee(t.size))}frameUpdate(t){}clone(){return new r(this.size.clone())}reset(){}},$t=class r{initialize(t){this.speed.startGen(t.memory)}constructor(t){this.speed=t,this.type="SpeedOverLife"}update(t){t.speedModifier=this.speed.genValue(t.memory,t.age/t.life)}toJSON(){return{type:this.type,speed:this.speed.toJSON()}}static fromJSON(t){return new r(A(t.speed))}frameUpdate(t){}clone(){return new r(this.speed.clone())}reset(){}},ge=class r{constructor(t){this.frame=t,this.type="FrameOverLife"}initialize(t){this.frame.startGen(t.memory)}update(t,e){this.frame instanceof Ht&&(t.uvTile=this.frame.genValue(t.memory,t.age/t.life))}frameUpdate(t){}toJSON(){return{type:this.type,frame:this.frame.toJSON()}}static fromJSON(t){return new r(A(t.frame))}clone(){return new r(this.frame.clone())}reset(){}},xe=class r{constructor(t,e=new S(0,1,0)){this.orbitSpeed=t,this.axis=e,this.type="OrbitOverLife",this.temp=new S,this.rotation=new C}initialize(t){this.orbitSpeed.startGen(t.memory)}update(t,e){this.temp.copy(t.position).projectOnVector(this.axis),this.rotation.setFromAxisAngle(this.axis,this.orbitSpeed.genValue(t.memory,t.age/t.life)*e),t.position.sub(this.temp),t.position.applyQuaternion(this.rotation),t.position.add(this.temp)}frameUpdate(t){}toJSON(){return{type:this.type,orbitSpeed:this.orbitSpeed.toJSON(),axis:[this.axis.x,this.axis.y,this.axis.z]}}static fromJSON(t){return new r(A(t.orbitSpeed),t.axis?new S(t.axis[0],t.axis[1],t.axis[2]):void 0)}clone(){return new r(this.orbitSpeed.clone())}reset(){}},Bt=class{constructor(t){this.data=t,this.next=null,this.prev=null}hasPrev(){return this.prev!==null}hasNext(){return this.next!==null}},ei=class{constructor(){this.length=0,this.head=this.tail=null}isEmpty(){return this.head===null}clear(){this.length=0,this.head=this.tail=null}front(){return this.head===null?null:this.head.data}back(){return this.tail===null?null:this.tail.data}dequeue(){if(this.head){let t=this.head.data;return this.head=this.head.next,this.head?this.head.prev=null:this.tail=null,this.length--,t}}pop(){if(this.tail){let t=this.tail.data;return this.tail=this.tail.prev,this.tail?this.tail.next=null:this.head=null,this.length--,t}}queue(t){let e=new Bt(t);this.tail||(this.tail=e),this.head&&(this.head.prev=e,e.next=this.head),this.head=e,this.length++}push(t){let e=new Bt(t);this.head||(this.head=e),this.tail&&(this.tail.next=e,e.prev=this.tail),this.tail=e,this.length++}insertBefore(t,e){let i=new Bt(e);i.next=t,i.prev=t.prev,i.prev!==null&&(i.prev.next=i),i.next.prev=i,t==this.head&&(this.head=i),this.length++}remove(t){if(this.head===null||this.tail===null)return;let e=this.head;for(t===this.head.data&&(this.head=this.head.next),t===this.tail.data&&(this.tail=this.tail.prev);e.next!==null&&e.data!==t;)e=e.next;e.data===t&&(e.prev!==null&&(e.prev.next=e.next),e.next!==null&&(e.next.prev=e.prev),this.length--)}*values(){let t=this.head;for(;t!==null;)yield t.data,t=t.next}};var Se=class{constructor(){this.startSpeed=0,this.startColor=new it,this.startSize=new S(1,1,1),this.position=new S,this.velocity=new S,this.age=0,this.life=1,this.size=new S(1,1,1),this.speedModifier=1,this.rotation=0,this.color=new it,this.uvTile=0,this.memory=[]}get died(){return this.age>=this.life}reset(){this.memory.length=0}},ii=class{constructor(t,e,i){this.position=t,this.size=e,this.color=i}},Ot=class{constructor(){this.startSpeed=0,this.startColor=new it,this.startSize=new S(1,1,1),this.position=new S,this.velocity=new S,this.age=0,this.life=1,this.size=new S(1,1,1),this.length=100,this.speedModifier=1,this.color=new it,this.previous=new ei,this.uvTile=0,this.memory=[]}update(){for(this.age<=this.life?this.previous.push(new ii(this.position.clone(),this.size.x,this.color.clone())):this.previous.length>0&&this.previous.dequeue();this.previous.length>this.length;)this.previous.dequeue()}get died(){return this.age>=this.life}reset(){this.memory.length=0,this.previous.clear()}},ve=class r{initialize(t){this.width.startGen(t.memory)}constructor(t){this.width=t,this.type="WidthOverLength"}update(t){if(t instanceof Ot){let e=t.previous.values();for(let i=0;i<t.previous.length;i++){let s=e.next();s.value.size=this.width.genValue(t.memory,(t.previous.length-i)/t.length)}}}frameUpdate(t){}toJSON(){return{type:this.type,width:this.width.toJSON()}}static fromJSON(t){return new r(A(t.width))}clone(){return new r(this.width.clone())}reset(){}},jt=class r{constructor(t,e){this.direction=t,this.magnitude=e,this.type="ApplyForce",this.memory={data:[],dataCount:0},this.magnitudeValue=this.magnitude.genValue(this.memory)}initialize(t){}update(t,e){t.velocity.addScaledVector(this.direction,this.magnitudeValue*e)}frameUpdate(t){this.magnitudeValue=this.magnitude.genValue(this.memory)}toJSON(){return{type:this.type,direction:[this.direction.x,this.direction.y,this.direction.z],magnitude:this.magnitude.toJSON()}}static fromJSON(t){return new r(new S(t.direction[0],t.direction[1],t.direction[2]),A(t.magnitude??t.force))}clone(){return new r(this.direction.clone(),this.magnitude.clone())}reset(){}},Me=class r{constructor(t,e){this.center=t,this.magnitude=e,this.type="GravityForce",this.temp=new S}initialize(t){}update(t,e){this.temp.copy(this.center).sub(t.position).normalize(),t.velocity.addScaledVector(this.temp,this.magnitude/t.position.distanceToSquared(this.center)*e)}frameUpdate(t){}toJSON(){return{type:this.type,center:[this.center.x,this.center.y,this.center.z],magnitude:this.magnitude}}static fromJSON(t){return new r(new S(t.center[0],t.center[1],t.center[2]),t.magnitude)}clone(){return new r(this.center.clone(),this.magnitude)}reset(){}},we=class r{constructor(t){this.angle=t,this.type="ChangeEmitDirection",this._temp=new S,this._q=new C,this.memory={data:[],dataCount:0}}initialize(t){let e=t.velocity.length();e!=0&&(t.velocity.normalize(),t.velocity.x===0&&t.velocity.y===0?this._temp.set(0,t.velocity.z,0):this._temp.set(-t.velocity.y,t.velocity.x,0),this.angle.startGen(this.memory),this._q.setFromAxisAngle(this._temp.normalize(),this.angle.genValue(this.memory)),this._temp.copy(t.velocity),t.velocity.applyQuaternion(this._q),this._q.setFromAxisAngle(this._temp,Math.random()*Math.PI*2),t.velocity.applyQuaternion(this._q),t.velocity.setLength(e))}update(t,e){}frameUpdate(t){}toJSON(){return{type:this.type,angle:this.angle.toJSON()}}static fromJSON(t){return new r(A(t.angle))}clone(){return new r(this.angle)}reset(){}},wt;(function(r){r[r.Death=0]="Death",r[r.Birth=1]="Birth",r[r.Frame=2]="Frame"})(wt||(wt={}));var te=class r{constructor(t,e,i,s=wt.Frame,n=1){this.particleSystem=t,this.useVelocityAsBasis=e,this.subParticleSystem=i,this.mode=s,this.emitProbability=n,this.type="EmitSubParticleSystem",this.q_=new C,this.v_=new S,this.v2_=new S,this.subEmissions=new Array,this.subParticleSystem&&this.subParticleSystem.system&&(this.subParticleSystem.system.onlyUsedByOther=!0)}initialize(t){}update(t,e){this.mode===wt.Frame?this.emit(t,e):this.mode===wt.Birth&&t.age===0?this.emit(t,e):this.mode===wt.Death&&t.age+e>=t.life&&this.emit(t,e)}emit(t,e){if(!this.subParticleSystem||Math.random()>this.emitProbability)return;let i=new dt;this.setMatrixFromParticle(i,t),this.subEmissions.push({burstParticleCount:0,burstParticleIndex:0,isBursting:!1,burstIndex:0,burstWaveIndex:0,time:0,waitEmiting:0,matrix:i,travelDistance:0,particle:t})}frameUpdate(t){if(this.subParticleSystem)for(let e=0;e<this.subEmissions.length;e++)if(this.subEmissions[e].time>=this.subParticleSystem.system.duration)this.subEmissions[e]=this.subEmissions[this.subEmissions.length-1],this.subEmissions.length=this.subEmissions.length-1,e--;else{let i=this.subEmissions[e];i.particle&&i.particle.age<i.particle.life?this.setMatrixFromParticle(i.matrix,i.particle):i.particle=void 0,this.subParticleSystem.system.emit(t,i,i.matrix)}}toJSON(){return{type:this.type,subParticleSystem:this.subParticleSystem?this.subParticleSystem.uuid:"",useVelocityAsBasis:this.useVelocityAsBasis,mode:this.mode,emitProbability:this.emitProbability}}static fromJSON(t,e){return new r(e,t.useVelocityAsBasis,t.subParticleSystem,t.mode,t.emitProbability)}clone(){return new r(this.particleSystem,this.useVelocityAsBasis,this.subParticleSystem,this.mode,this.emitProbability)}reset(){}setMatrixFromParticle(t,e){let i;if(e.rotation===void 0||this.useVelocityAsBasis)if(e.velocity.x===0&&e.velocity.y===0&&(e.velocity.z===1||e.velocity.z===0))t.set(1,0,0,e.position.x,0,1,0,e.position.y,0,0,1,e.position.z,0,0,0,1);else{this.v_.copy(Oi).cross(e.velocity),this.v2_.copy(e.velocity).cross(this.v_);let s=this.v_.length(),n=this.v2_.length();t.set(this.v_.x/s,this.v2_.x/n,e.velocity.x,e.position.x,this.v_.y/s,this.v2_.y/n,e.velocity.y,e.position.y,this.v_.z/s,this.v2_.z/n,e.velocity.z,e.position.z,0,0,0,1)}else e.rotation instanceof C?i=e.rotation:(this.q_.setFromAxisAngle(Oi,e.rotation),i=this.q_),t.compose(e.position,i,ys);this.particleSystem.worldSpace||t.multiplyMatrices(this.particleSystem.emitter.matrixWorld,t)}},gs=.5*(Math.sqrt(3)-1),Jt=(3-Math.sqrt(3))/6,xs=1/3,lt=1/6,Ss=(Math.sqrt(5)-1)/4,Z=(5-Math.sqrt(5))/20,X=new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]),q=new Float32Array([0,1,1,1,0,1,1,-1,0,1,-1,1,0,1,-1,-1,0,-1,1,1,0,-1,1,-1,0,-1,-1,1,0,-1,-1,-1,1,0,1,1,1,0,1,-1,1,0,-1,1,1,0,-1,-1,-1,0,1,1,-1,0,1,-1,-1,0,-1,1,-1,0,-1,-1,1,1,0,1,1,1,0,-1,1,-1,0,1,1,-1,0,-1,-1,1,0,1,-1,1,0,-1,-1,-1,0,1,-1,-1,0,-1,1,1,1,0,1,1,-1,0,1,-1,1,0,1,-1,-1,0,-1,1,1,0,-1,1,-1,0,-1,-1,1,0,-1,-1,-1,0]),_e=class{constructor(t=Math.random){let e=typeof t=="function"?t:Ms(t);this.p=vs(e),this.perm=new Uint8Array(512),this.permMod12=new Uint8Array(512);for(let i=0;i<512;i++)this.perm[i]=this.p[i&255],this.permMod12[i]=this.perm[i]%12}noise2D(t,e){let i=this.permMod12,s=this.perm,n=0,o=0,h=0,a=(t+e)*gs,l=Math.floor(t+a),c=Math.floor(e+a),d=(l+c)*Jt,u=l-d,m=c-d,f=t-u,p=e-m,g,y;f>p?(g=1,y=0):(g=0,y=1);let O=f-g+Jt,T=p-y+Jt,_=f-1+2*Jt,x=p-1+2*Jt,M=l&255,v=c&255,N=.5-f*f-p*p;if(N>=0){let E=i[M+s[v]]*3;N*=N,n=N*N*(X[E]*f+X[E+1]*p)}let P=.5-O*O-T*T;if(P>=0){let E=i[M+g+s[v+y]]*3;P*=P,o=P*P*(X[E]*O+X[E+1]*T)}let k=.5-_*_-x*x;if(k>=0){let E=i[M+1+s[v+1]]*3;k*=k,h=k*k*(X[E]*_+X[E+1]*x)}return 70*(n+o+h)}noise3D(t,e,i){let s=this.permMod12,n=this.perm,o,h,a,l,c=(t+e+i)*xs,d=Math.floor(t+c),u=Math.floor(e+c),m=Math.floor(i+c),f=(d+u+m)*lt,p=d-f,g=u-f,y=m-f,O=t-p,T=e-g,_=i-y,x,M,v,N,P,k;O>=T?T>=_?(x=1,M=0,v=0,N=1,P=1,k=0):O>=_?(x=1,M=0,v=0,N=1,P=0,k=1):(x=0,M=0,v=1,N=1,P=0,k=1):T<_?(x=0,M=0,v=1,N=0,P=1,k=1):O<_?(x=0,M=1,v=0,N=0,P=1,k=1):(x=0,M=1,v=0,N=1,P=1,k=0);let E=O-x+lt,G=T-M+lt,Y=_-v+lt,U=O-N+2*lt,b=T-P+2*lt,F=_-k+2*lt,L=O-1+3*lt,H=T-1+3*lt,z=_-1+3*lt,J=d&255,D=u&255,W=m&255,B=.6-O*O-T*T-_*_;if(B<0)o=0;else{let I=s[J+n[D+n[W]]]*3;B*=B,o=B*B*(X[I]*O+X[I+1]*T+X[I+2]*_)}let rt=.6-E*E-G*G-Y*Y;if(rt<0)h=0;else{let I=s[J+x+n[D+M+n[W+v]]]*3;rt*=rt,h=rt*rt*(X[I]*E+X[I+1]*G+X[I+2]*Y)}let Q=.6-U*U-b*b-F*F;if(Q<0)a=0;else{let I=s[J+N+n[D+P+n[W+k]]]*3;Q*=Q,a=Q*Q*(X[I]*U+X[I+1]*b+X[I+2]*F)}let tt=.6-L*L-H*H-z*z;if(tt<0)l=0;else{let I=s[J+1+n[D+1+n[W+1]]]*3;tt*=tt,l=tt*tt*(X[I]*L+X[I+1]*H+X[I+2]*z)}return 32*(o+h+a+l)}noise4D(t,e,i,s){let n=this.perm,o,h,a,l,c,d=(t+e+i+s)*Ss,u=Math.floor(t+d),m=Math.floor(e+d),f=Math.floor(i+d),p=Math.floor(s+d),g=(u+m+f+p)*Z,y=u-g,O=m-g,T=f-g,_=p-g,x=t-y,M=e-O,v=i-T,N=s-_,P=0,k=0,E=0,G=0;x>M?P++:k++,x>v?P++:E++,x>N?P++:G++,M>v?k++:E++,M>N?k++:G++,v>N?E++:G++;let Y=P>=3?1:0,U=k>=3?1:0,b=E>=3?1:0,F=G>=3?1:0,L=P>=2?1:0,H=k>=2?1:0,z=E>=2?1:0,J=G>=2?1:0,D=P>=1?1:0,W=k>=1?1:0,B=E>=1?1:0,rt=G>=1?1:0,Q=x-Y+Z,tt=M-U+Z,I=v-b+Z,K=N-F+Z,et=x-L+2*Z,xt=M-H+2*Z,St=v-z+2*Z,nt=N-J+2*Z,ht=x-D+3*Z,Ve=M-W+3*Z,Le=v-B+3*Z,Je=N-rt+3*Z,Be=x-1+4*Z,De=M-1+4*Z,Ge=v-1+4*Z,qe=N-1+4*Z,Pt=u&255,Ct=m&255,Ut=f&255,Rt=p&255,kt=.6-x*x-M*M-v*v-N*N;if(kt<0)o=0;else{let V=n[Pt+n[Ct+n[Ut+n[Rt]]]]%32*4;kt*=kt,o=kt*kt*(q[V]*x+q[V+1]*M+q[V+2]*v+q[V+3]*N)}let Ft=.6-Q*Q-tt*tt-I*I-K*K;if(Ft<0)h=0;else{let V=n[Pt+Y+n[Ct+U+n[Ut+b+n[Rt+F]]]]%32*4;Ft*=Ft,h=Ft*Ft*(q[V]*Q+q[V+1]*tt+q[V+2]*I+q[V+3]*K)}let It=.6-et*et-xt*xt-St*St-nt*nt;if(It<0)a=0;else{let V=n[Pt+L+n[Ct+H+n[Ut+z+n[Rt+J]]]]%32*4;It*=It,a=It*It*(q[V]*et+q[V+1]*xt+q[V+2]*St+q[V+3]*nt)}let Vt=.6-ht*ht-Ve*Ve-Le*Le-Je*Je;if(Vt<0)l=0;else{let V=n[Pt+D+n[Ct+W+n[Ut+B+n[Rt+rt]]]]%32*4;Vt*=Vt,l=Vt*Vt*(q[V]*ht+q[V+1]*Ve+q[V+2]*Le+q[V+3]*Je)}let Lt=.6-Be*Be-De*De-Ge*Ge-qe*qe;if(Lt<0)c=0;else{let V=n[Pt+1+n[Ct+1+n[Ut+1+n[Rt+1]]]]%32*4;Lt*=Lt,c=Lt*Lt*(q[V]*Be+q[V+1]*De+q[V+2]*Ge+q[V+3]*qe)}return 27*(o+h+a+l+c)}};function vs(r){let t=new Uint8Array(256);for(let e=0;e<256;e++)t[e]=e;for(let e=0;e<255;e++){let i=e+~~(r()*(256-e)),s=t[e];t[e]=t[i],t[i]=s}return t}function Ms(r){let t=0,e=0,i=0,s=1,n=ws();return t=n(" "),e=n(" "),i=n(" "),t-=n(r),t<0&&(t+=1),e-=n(r),e<0&&(e+=1),i-=n(r),i<0&&(i+=1),function(){let o=2091639*t+s*23283064365386963e-26;return t=e,e=i,i=o-(s=o|0)}}function ws(){let r=4022871197;return function(t){t=t.toString();for(let e=0;e<t.length;e++){r+=t.charCodeAt(e);let i=.02519603282416938*r;r=i>>>0,i-=r,i*=r,r=i>>>0,i-=r,r+=i*4294967296}return(r>>>0)*23283064365386963e-26}}var ze=class r{constructor(t,e,i,s){this.scale=t,this.octaves=e,this.velocityMultiplier=i,this.timeScale=s,this.type="TurbulenceField",this.generator=new _e,this.timeOffset=new S,this.temp=new S,this.temp2=new S,this.timeOffset.x=Math.random()/this.scale.x*this.timeScale.x,this.timeOffset.y=Math.random()/this.scale.y*this.timeScale.y,this.timeOffset.z=Math.random()/this.scale.z*this.timeScale.z}initialize(t){}update(t,e){let i=t.position.x/this.scale.x,s=t.position.y/this.scale.y,n=t.position.z/this.scale.z;this.temp.set(0,0,0);let o=1;for(let h=0;h<this.octaves;h++)this.temp2.set(this.generator.noise4D(i*o,s*o,n*o,this.timeOffset.x*o)/o,this.generator.noise4D(i*o,s*o,n*o,this.timeOffset.y*o)/o,this.generator.noise4D(i*o,s*o,n*o,this.timeOffset.z*o)/o),this.temp.add(this.temp2),o*=2;this.temp.multiply(this.velocityMultiplier),t.velocity.addScaledVector(this.temp,e)}toJSON(){return{type:this.type,scale:[this.scale.x,this.scale.y,this.scale.z],octaves:this.octaves,velocityMultiplier:[this.velocityMultiplier.x,this.velocityMultiplier.y,this.velocityMultiplier.z],timeScale:[this.timeScale.x,this.timeScale.y,this.timeScale.z]}}frameUpdate(t){this.timeOffset.x+=t*this.timeScale.x,this.timeOffset.y+=t*this.timeScale.y,this.timeOffset.z+=t*this.timeScale.z}static fromJSON(t){return new r(new S(t.scale[0],t.scale[1],t.scale[2]),t.octaves,new S(t.velocityMultiplier[0],t.velocityMultiplier[1],t.velocityMultiplier[2]),new S(t.timeScale[0],t.timeScale[1],t.timeScale[2]))}clone(){return new r(this.scale.clone(),this.octaves,this.velocityMultiplier.clone(),this.timeScale.clone())}reset(){}},ct=[],Ze=new S,We=new C,be=class r{constructor(t,e,i=new R(1),s=new R(0)){if(this.frequency=t,this.power=e,this.positionAmount=i,this.rotationAmount=s,this.type="Noise",this.duration=0,ct.length===0)for(let n=0;n<100;n++)ct.push(new _e)}initialize(t){t.lastPosNoise=new S,typeof t.rotation=="number"?t.lastRotNoise=0:t.lastRotNoise=new C,t.generatorIndex=[ae(0,100),ae(0,100),ae(0,100),ae(0,100)],this.positionAmount.startGen(t.memory),this.rotationAmount.startGen(t.memory),this.frequency.startGen(t.memory),this.power.startGen(t.memory)}update(t,e){let i=this.frequency.genValue(t.memory,t.age/t.life),s=this.power.genValue(t.memory,t.age/t.life),n=this.positionAmount.genValue(t.memory,t.age/t.life),o=this.rotationAmount.genValue(t.memory,t.age/t.life);n>0&&t.lastPosNoise!==void 0&&(t.position.sub(t.lastPosNoise),Ze.set(ct[t.generatorIndex[0]].noise2D(0,t.age*i)*s*n,ct[t.generatorIndex[1]].noise2D(0,t.age*i)*s*n,ct[t.generatorIndex[2]].noise2D(0,t.age*i)*s*n),t.position.add(Ze),t.lastPosNoise.copy(Ze)),o>0&&t.lastRotNoise!==void 0&&(typeof t.rotation=="number"?(t.rotation-=t.lastRotNoise,t.rotation+=ct[t.generatorIndex[3]].noise2D(0,t.age*i)*Math.PI*s*o):(t.lastRotNoise.invert(),t.rotation.multiply(t.lastRotNoise),We.set(ct[t.generatorIndex[0]].noise2D(0,t.age*i)*s*o,ct[t.generatorIndex[1]].noise2D(0,t.age*i)*s*o,ct[t.generatorIndex[2]].noise2D(0,t.age*i)*s*o,ct[t.generatorIndex[3]].noise2D(0,t.age*i)*s*o).normalize(),t.rotation.multiply(We),t.lastRotNoise.copy(We)))}toJSON(){return{type:this.type,frequency:this.frequency.toJSON(),power:this.power.toJSON(),positionAmount:this.positionAmount.toJSON(),rotationAmount:this.rotationAmount.toJSON()}}frameUpdate(t){this.duration+=t}static fromJSON(t){return new r(A(t.frequency),A(t.power),A(t.positionAmount),A(t.rotationAmount))}clone(){return new r(this.frequency.clone(),this.power.clone(),this.positionAmount.clone(),this.rotationAmount.clone())}reset(){}},Te=class r{constructor(t=0,e=0,i=new S){this.scaleX=t,this.scaleY=e,this.position=i,this.locations=[]}transform(t,e){t.x=this.locations[e%this.locations.length].x*this.scaleX+this.position.x,t.y=this.locations[e%this.locations.length].y*this.scaleY+this.position.y,t.z=this.position.z}static fromJSON(t){let e=new r(t.scaleX,t.scaleY,new S(t.position[0],t.position[1],t.position[2]));return e.locations=t.locations.map(i=>new ft(i.x,i.y)),e}clone(){let t=new r(this.scaleX,this.scaleY,this.position.clone());return t.locations=this.locations.map(e=>e.clone()),t}toJSON(){return{scaleX:this.scaleX,scaleY:this.scaleY,position:this.position,locations:this.locations.map(t=>({x:t.x,y:t.y}))}}fromImage(t,e){let i=document.createElement("canvas");i.width=t.width,i.height=t.height;let s=i.getContext("2d");if(!s)return;s.drawImage(t,0,0);let n=s.getImageData(0,0,i.width,i.height,{colorSpace:"srgb"});i.remove(),this.locations.length=0;for(let o=0;o<n.height;o++)for(let h=0;h<n.width;h++)n.data[(o*n.width+h)*4+3]>e&&this.locations.push(new ft(h,n.height-o))}};function _s(r){return r.type==="TextureSequencer"?Te.fromJSON(r):new Te}var si=class r{constructor(t){this.type="ApplySequences",this.sequencers=[],this.time=0,this.index=0,this.pCount=0,this.tempV=new S,this.delay=t}initialize(t){t.id=this.pCount,t.dst=new S,t.begin=new S,t.inMotion=!1,this.pCount++}reset(){this.time=0,this.index=0,this.pCount=0}update(t,e){let i=this.sequencers[this.index],s=t.id*this.delay;this.time>=i[0].a+s&&this.time<=i[0].b+s?(t.inMotion||(t.inMotion=!0,t.begin.copy(t.position),i[1].transform(t.dst,t.id)),t.position.lerpVectors(t.begin,t.dst,r.BEZIER.genValue((this.time-i[0].a-s)/(i[0].b-i[0].a)))):this.time>i[0].b+s&&(t.inMotion=!1)}frameUpdate(t){for(;this.index+1<this.sequencers.length&&this.time>=this.sequencers[this.index+1][0].a;)this.index++;this.time+=t}appendSequencer(t,e){this.sequencers.push([t,e])}toJSON(){return{type:this.type,delay:this.delay,sequencers:this.sequencers.map(([t,e])=>({range:t.toJSON(),sequencer:e.toJSON()}))}}static fromJSON(t){let e=new r(t.delay);return t.sequencers.forEach(i=>{e.sequencers.push([A(i.range),_s(i.sequencer)])}),e}clone(){let t=new r(this.delay);return t.sequencers=this.sequencers.map(e=>[e[0].clone(),e[1].clone()]),t}};si.BEZIER=new _t(0,0,1,1);var Oe=class r{constructor(t,e){this.color=t,this.speedRange=e,this.type="ColorBySpeed"}initialize(t){this.color.startGen(t.memory)}update(t,e){let i=(t.startSpeed-this.speedRange.a)/(this.speedRange.b-this.speedRange.a);this.color.genColor(t.memory,t.color,i),t.color.x*=t.startColor.x,t.color.y*=t.startColor.y,t.color.z*=t.startColor.z,t.color.w*=t.startColor.w}frameUpdate(t){}toJSON(){return{type:this.type,color:this.color.toJSON(),speedRange:this.speedRange.toJSON()}}static fromJSON(t){return new r(Ce(t.color),gt.fromJSON(t.speedRange))}clone(){return new r(this.color.clone(),this.speedRange.clone())}reset(){}},Ae=class r{initialize(t){this.size.startGen(t.memory)}constructor(t,e){this.size=t,this.speedRange=e,this.type="SizeBySpeed"}update(t){let e=(t.startSpeed-this.speedRange.a)/(this.speedRange.b-this.speedRange.a);this.size instanceof bt?this.size.genValue(t.memory,t.size,e).multiply(t.startSize):t.size.copy(t.startSize).multiplyScalar(this.size.genValue(t.memory,e))}toJSON(){return{type:this.type,size:this.size.toJSON(),speedRange:this.speedRange.toJSON()}}static fromJSON(t){return new r(ee(t.size),gt.fromJSON(t.speedRange))}frameUpdate(t){}clone(){return new r(this.size.clone(),this.speedRange.clone())}reset(){}},Ne=class r{constructor(t,e){this.angularVelocity=t,this.speedRange=e,this.type="RotationBySpeed",this.tempQuat=new C}initialize(t){typeof t.rotation=="number"&&this.angularVelocity.startGen(t.memory)}update(t,e){if(typeof t.rotation=="number"){let i=(t.startSpeed-this.speedRange.a)/(this.speedRange.b-this.speedRange.a);t.rotation+=e*this.angularVelocity.genValue(t.memory,i)}}toJSON(){return{type:this.type,angularVelocity:this.angularVelocity.toJSON(),speedRange:this.speedRange.toJSON()}}static fromJSON(t){return new r(A(t.angularVelocity),gt.fromJSON(t.speedRange))}frameUpdate(t){}clone(){return new r(this.angularVelocity.clone(),this.speedRange.clone())}reset(){}},Ee=class r{initialize(t){this.speed.startGen(t.memory)}constructor(t,e){this.speed=t,this.dampen=e,this.type="LimitSpeedOverLife"}update(t,e){let i=t.velocity.length(),s=this.speed.genValue(t.memory,t.age/t.life);if(i>s){let n=(i-s)/i;t.velocity.multiplyScalar(1-n*this.dampen*e*20)}}toJSON(){return{type:this.type,speed:this.speed.toJSON(),dampen:this.dampen}}static fromJSON(t){return new r(A(t.speed),t.dampen)}frameUpdate(t){}clone(){return new r(this.speed.clone(),this.dampen)}reset(){}},Pe={ApplyForce:{type:"ApplyForce",constructor:jt,params:[["direction",["vec3"]],["magnitude",["value"]]],loadJSON:jt.fromJSON},Noise:{type:"Noise",constructor:be,params:[["frequency",["value"]],["power",["value"]],["positionAmount",["value"]],["rotationAmount",["value"]]],loadJSON:be.fromJSON},TurbulenceField:{type:"TurbulenceField",constructor:ze,params:[["scale",["vec3"]],["octaves",["number"]],["velocityMultiplier",["vec3"]],["timeScale",["vec3"]]],loadJSON:ze.fromJSON},GravityForce:{type:"GravityForce",constructor:Me,params:[["center",["vec3"]],["magnitude",["number"]]],loadJSON:Me.fromJSON},ColorOverLife:{type:"ColorOverLife",constructor:Wt,params:[["color",["colorFunc"]]],loadJSON:Wt.fromJSON},RotationOverLife:{type:"RotationOverLife",constructor:Qt,params:[["angularVelocity",["value","valueFunc"]]],loadJSON:Qt.fromJSON},Rotation3DOverLife:{type:"Rotation3DOverLife",constructor:pe,params:[["angularVelocity",["rotationFunc"]]],loadJSON:pe.fromJSON},SizeOverLife:{type:"SizeOverLife",constructor:Kt,params:[["size",["value","valueFunc","vec3Func"]]],loadJSON:Kt.fromJSON},ColorBySpeed:{type:"ColorBySpeed",constructor:Oe,params:[["color",["colorFunc"]],["speedRange",["range"]]],loadJSON:Oe.fromJSON},RotationBySpeed:{type:"RotationBySpeed",constructor:Ne,params:[["angularVelocity",["value","valueFunc"]],["speedRange",["range"]]],loadJSON:Ne.fromJSON},SizeBySpeed:{type:"SizeBySpeed",constructor:Ae,params:[["size",["value","valueFunc","vec3Func"]],["speedRange",["range"]]],loadJSON:Ae.fromJSON},SpeedOverLife:{type:"SpeedOverLife",constructor:$t,params:[["speed",["value","valueFunc"]]],loadJSON:$t.fromJSON},FrameOverLife:{type:"FrameOverLife",constructor:ge,params:[["frame",["value","valueFunc"]]],loadJSON:ge.fromJSON},ForceOverLife:{type:"ForceOverLife",constructor:ye,params:[["x",["value","valueFunc"]],["y",["value","valueFunc"]],["z",["value","valueFunc"]]],loadJSON:ye.fromJSON},OrbitOverLife:{type:"OrbitOverLife",constructor:xe,params:[["orbitSpeed",["value","valueFunc"]],["axis",["vec3"]]],loadJSON:xe.fromJSON},WidthOverLength:{type:"WidthOverLength",constructor:ve,params:[["width",["value","valueFunc"]]],loadJSON:ve.fromJSON},ChangeEmitDirection:{type:"ChangeEmitDirection",constructor:we,params:[["angle",["value"]]],loadJSON:we.fromJSON},EmitSubParticleSystem:{type:"EmitSubParticleSystem",constructor:te,params:[["particleSystem",["self"]],["useVelocityAsBasis",["boolean"]],["subParticleSystem",["particleSystem"]],["mode",["number"]],["emitProbability",["number"]]],loadJSON:te.fromJSON},LimitSpeedOverLife:{type:"LimitSpeedOverLife",constructor:Ee,params:[["speed",["value","valueFunc"]],["dampen",["number"]]],loadJSON:Ee.fromJSON}};function Ri(r,t){return Pe[r.type]?Pe[r.type].loadJSON(r,t):null}var zs=[];function ki(r){if(!zs.find(e=>e.id===r.id)){r.initialize();for(let e of r.emitterShapes)ti[e.type]||(ti[e.type]=e);for(let e of r.behaviors)Pe[e.type]||(Pe[e.type]=e)}}var Fe=class r{get geometry(){return this._geometry}set geometry(t){if(this._geometry=t,t===void 0||typeof t=="string")return;let e=new bs;this._triangleIndexToArea.length=0;let i=0;if(!t.getIndex())return;let s=t.getIndex().array,n=s.length/3;this._triangleIndexToArea.push(0);for(let o=0;o<n;o++)e.setFromAttributeAndIndices(t.getAttribute("position"),s[o*3],s[o*3+1],s[o*3+2]),i+=e.getArea(),this._triangleIndexToArea.push(i);t.userData.triangleIndexToArea=this._triangleIndexToArea}constructor(t){this.type="mesh_surface",this._triangleIndexToArea=[],this._tempA=new ri,this._tempB=new ri,this._tempC=new ri,t&&(this.geometry=t)}initialize(t){let e=this._geometry;if(!e||e.getIndex()===null){t.position.set(0,0,0),t.velocity.set(0,0,1).multiplyScalar(t.startSpeed);return}let i=this._triangleIndexToArea.length-1,s=0,n=i,o=Math.random()*this._triangleIndexToArea[i];for(;s+1<n;){let m=Math.floor((s+n)/2);o<this._triangleIndexToArea[m]?n=m:s=m}let h=Math.random(),a=Math.random();h+a>1&&(h=1-h,a=1-a);let l=e.getIndex().array[s*3],c=e.getIndex().array[s*3+1],d=e.getIndex().array[s*3+2],u=e.getAttribute("position");this._tempA.fromBufferAttribute(u,l),this._tempB.fromBufferAttribute(u,c),this._tempC.fromBufferAttribute(u,d),this._tempB.sub(this._tempA),this._tempC.sub(this._tempA),this._tempA.addScaledVector(this._tempB,h).addScaledVector(this._tempC,a),t.position.copy(this._tempA),this._tempA.copy(this._tempB).cross(this._tempC).normalize(),t.velocity.copy(this._tempA).normalize().multiplyScalar(t.startSpeed)}toJSON(){return{type:"mesh_surface",mesh:this._geometry?this._geometry.uuid:""}}static fromJSON(t,e){return new r(e.geometries[t.geometry])}clone(){return new r(this._geometry)}update(t,e){}},ks={id:"three.quarks",initialize:()=>{},emitterShapes:[{type:"mesh_surface",params:[["geometry",["geometry"]]],constructor:Fe,loadJSON:Fe.fromJSON}],behaviors:[]},Fs=`
#ifdef SOFT_PARTICLES

    /* #ifdef LOGDEPTH
    float distSample = linearize_depth_log(sampleDepth, near, far);
    #else
    float distSample = ortho ? linearize_depth_ortho(sampleDepth, near, far) : linearize_depth(sampleDepth, near, far);
    #endif */

    vec2 p2 = projPosition.xy / projPosition.w;
    
    p2 = 0.5 * p2 + 0.5;

    float readDepth = texture2D(depthTexture, p2.xy).r;
    float viewDepth = linearize_depth(readDepth);

    float softParticlesFade = saturate(SOFT_INV_FADE_DISTANCE * ((viewDepth - SOFT_NEAR_FADE) - linearDepth));
    
    gl_FragColor *= softParticlesFade;

    //gl_FragColor = vec4(softParticlesFade , 0, 0, 1);
#endif
`,Is=`
#ifdef SOFT_PARTICLES

    uniform sampler2D depthTexture;
    uniform vec4 projParams;
    uniform vec2 softParams;

    varying vec4 projPosition;
    varying float linearDepth;

    #define SOFT_NEAR_FADE softParams.x
    #define SOFT_INV_FADE_DISTANCE softParams.y

    #define zNear projParams.x
    #define zFar projParams.y

    float linearize_depth(float d)
    {
        return (zFar * zNear) / (zFar - d * (zFar - zNear));
    }

#endif
`,Vs=`
#ifdef SOFT_PARTICLES
    varying vec4 projPosition;
    varying float linearDepth;
#endif
`,Ls=`
#ifdef SOFT_PARTICLES
    projPosition = gl_Position;
    linearDepth = -mvPosition.z;
#endif
`,Js=`
#ifdef USE_MAP
    vec4 texelColor = texture2D( map, vUv);
    #ifdef TILE_BLEND
        texelColor = mix( texelColor, texture2D( map, vUvNext ), vUvBlend );
    #endif
    diffuseColor *= texelColor;
#endif
`,Bs=`
#if defined( USE_UV ) || defined( USE_ANISOTROPY )

	varying vec2 vUv;
#ifdef TILE_BLEND
    varying vec2 vUvNext;
    varying float vUvBlend;
#endif

#endif
#ifdef USE_MAP

	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#ifdef TILE_BLEND
    varying vec2 vMapUvNext;
#endif

#endif
#ifdef USE_ALPHAMAP

	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;

#endif
#ifdef USE_LIGHTMAP

	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;

#endif
#ifdef USE_AOMAP

	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;

#endif
#ifdef USE_BUMPMAP

	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;

#endif
#ifdef USE_NORMALMAP

	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;

#endif
#ifdef USE_DISPLACEMENTMAP

	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;

#endif
#ifdef USE_EMISSIVEMAP

	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;

#endif
#ifdef USE_METALNESSMAP

	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;

#endif
#ifdef USE_ROUGHNESSMAP

	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;

#endif
#ifdef USE_ANISOTROPYMAP

	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;

#endif
#ifdef USE_CLEARCOATMAP

	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;

#endif
#ifdef USE_CLEARCOAT_NORMALMAP

	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;

#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP

	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;

#endif
#ifdef USE_SHEEN_COLORMAP

	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;

#endif
#ifdef USE_SHEEN_ROUGHNESSMAP

	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;

#endif
#ifdef USE_IRIDESCENCEMAP

	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;

#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP

	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;

#endif
#ifdef USE_SPECULARMAP

	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;

#endif
#ifdef USE_SPECULAR_COLORMAP

	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;

#endif
#ifdef USE_SPECULAR_INTENSITYMAP

	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;

#endif
#ifdef USE_TRANSMISSIONMAP

	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;

#endif
#ifdef USE_THICKNESSMAP

	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;

#endif
`,Ds=`
#ifdef UV_TILE
    attribute float uvTile;
    uniform vec2 tileCount;
    
    mat3 makeTileTransform(float uvTile) {
        float col = mod(uvTile, tileCount.x);
        float row = (tileCount.y - floor(uvTile / tileCount.x) - 1.0);
        
        return mat3(
          1.0 / tileCount.x, 0.0, 0.0,
          0.0, 1.0 / tileCount.y, 0.0, 
          col / tileCount.x, row / tileCount.y, 1.0);
    }
#else
    mat3 makeTileTransform(float uvTile) {
        return mat3(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0);
    }
#endif

#if defined( USE_UV ) || defined( USE_ANISOTROPY )

	varying vec2 vUv;
#ifdef TILE_BLEND
    varying vec2 vUvNext;
    varying float vUvBlend;
#endif

#endif
#ifdef USE_MAP

	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#ifdef TILE_BLEND
    varying vec2 vMapUvNext;
#endif

#endif
#ifdef USE_ALPHAMAP

	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;

#endif
#ifdef USE_LIGHTMAP

	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;

#endif
#ifdef USE_AOMAP

	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;

#endif
#ifdef USE_BUMPMAP

	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;

#endif
#ifdef USE_NORMALMAP

	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;

#endif
#ifdef USE_DISPLACEMENTMAP

	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;

#endif
#ifdef USE_EMISSIVEMAP

	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;

#endif
#ifdef USE_METALNESSMAP

	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;

#endif
#ifdef USE_ROUGHNESSMAP

	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;

#endif
#ifdef USE_ANISOTROPYMAP

	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;

#endif
#ifdef USE_CLEARCOATMAP

	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;

#endif
#ifdef USE_CLEARCOAT_NORMALMAP

	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;

#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP

	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;

#endif
#ifdef USE_SHEEN_COLORMAP

	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;

#endif
#ifdef USE_SHEEN_ROUGHNESSMAP

	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;

#endif
#ifdef USE_IRIDESCENCEMAP

	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;

#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP

	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;

#endif
#ifdef USE_SPECULARMAP

	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;

#endif
#ifdef USE_SPECULAR_COLORMAP

	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;

#endif
#ifdef USE_SPECULAR_INTENSITYMAP

	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;

#endif
#ifdef USE_TRANSMISSIONMAP

	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;

#endif
#ifdef USE_THICKNESSMAP

	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;

#endif
`,Gs=`
#ifdef UV_TILE
    mat3 tileTransform = makeTileTransform(floor(uvTile));
    #ifdef TILE_BLEND
        mat3 nextTileTransform = makeTileTransform(ceil(uvTile));
        vUvBlend = fract(uvTile);
    #endif
#else
    mat3 tileTransform = makeTileTransform(0.0);
#endif

#if defined( USE_UV ) || defined( USE_ANISOTROPY )

vUv = (tileTransform *vec3( uv, 1 )).xy;
#if defined( TILE_BLEND ) && defined( UV_TILE )
    vUvNext = (nextTileTransform *vec3( uv, 1 )).xy;
#endif

#endif
#ifdef USE_MAP

vMapUv = ( tileTransform * (mapTransform * vec3( MAP_UV, 1 ) )).xy;
#if defined( TILE_BLEND ) && defined( UV_TILE )
    vMapUvNext = (nextTileTransform * (mapTransform * vec3( MAP_UV, 1 ))).xy;
#endif

#endif
#ifdef USE_ALPHAMAP

vAlphaMapUv = ( tileTransform * (alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) )).xy;
    
#endif
#ifdef USE_LIGHTMAP

vLightMapUv = ( tileTransform * (lightMapTransform * vec3( LIGHTMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_AOMAP

vAoMapUv = ( tileTransform * (aoMapTransform * vec3( AOMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_BUMPMAP

vBumpMapUv = ( tileTransform * (bumpMapTransform * vec3( BUMPMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_NORMALMAP

vNormalMapUv = ( tileTransform * (normalMapTransform * vec3( NORMALMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_DISPLACEMENTMAP

vDisplacementMapUv = ( tileTransform * (displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_EMISSIVEMAP

vEmissiveMapUv = ( tileTransform * (emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_METALNESSMAP

vMetalnessMapUv = ( tileTransform * (metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_ROUGHNESSMAP

vRoughnessMapUv = ( tileTransform * (roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_ANISOTROPYMAP

vAnisotropyMapUv = ( tileTransform * (anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_CLEARCOATMAP

vClearcoatMapUv = ( tileTransform * (clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_CLEARCOAT_NORMALMAP

vClearcoatNormalMapUv = ( tileTransform * (clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP

vClearcoatRoughnessMapUv = ( tileTransform * (clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_IRIDESCENCEMAP

vIridescenceMapUv = ( tileTransform * (iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP

vIridescenceThicknessMapUv = ( tileTransform * (iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SHEEN_COLORMAP

vSheenColorMapUv = ( tileTransform * (sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SHEEN_ROUGHNESSMAP

vSheenRoughnessMapUv = ( tileTransform * (sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SPECULARMAP

vSpecularMapUv = ( tileTransform * (specularMapTransform * vec3( SPECULARMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SPECULAR_COLORMAP

vSpecularColorMapUv = ( tileTransform * (specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_SPECULAR_INTENSITYMAP

vSpecularIntensityMapUv = ( tileTransform * (specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_TRANSMISSIONMAP

vTransmissionMapUv = ( tileTransform * transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) )).xy;

#endif
#ifdef USE_THICKNESSMAP

vThicknessMapUv = ( tileTransform * thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) )).xy;

#endif

`;function qs(){let r=Bi.ShaderChunk;r&&(r.tile_pars_vertex=Ds,r.tile_vertex=Gs,r.tile_pars_fragment=Bs,r.tile_fragment=Js,r.soft_pars_vertex=Vs,r.soft_vertex=Ls,r.soft_pars_fragment=Is,r.soft_fragment=Fs)}var li=class extends Di{constructor(t){super(),this.type="ParticleEmitter",this.system=t}clone(){let t=this.system.clone();return t.emitter.copy(this,!0),t.emitter}dispose(){}extractFromCache(t){let e=[];for(let i in t){let s=t[i];delete s.metadata,e.push(s)}return e}toJSON(t,e={}){let i=this.children;this.children=this.children.filter(n=>n.type!=="ParticleSystemPreview");let s=super.toJSON(t);return this.children=i,this.system!==null&&(s.object.ps=this.system.toJSON(t,e)),s}},w;(function(r){r[r.BillBoard=0]="BillBoard",r[r.StretchedBillBoard=1]="StretchedBillBoard",r[r.Mesh=2]="Mesh",r[r.Trail=3]="Trail",r[r.HorizontalBillBoard=4]="HorizontalBillBoard",r[r.VerticalBillBoard=5]="VerticalBillBoard"})(w||(w={}));var Ie=class extends Ts{constructor(t){super(),this.type="VFXBatch",this.visibleSystems_=[],this.maxParticles=1e3,this.systems=new Set;let e=new ke;e.mask=t.layers.mask;let i=t.material.clone();i.defines={},Object.assign(i.defines,t.material.defines),this.settings={instancingGeometry:t.instancingGeometry,renderMode:t.renderMode,renderOrder:t.renderOrder,material:i,uTileCount:t.uTileCount,vTileCount:t.vTileCount,blendTiles:t.blendTiles,softParticles:t.softParticles,softNearFade:t.softNearFade,softFarFade:t.softFarFade,layers:e},this.frustumCulled=!1,this.renderOrder=this.settings.renderOrder}addSystem(t){this.systems.add(t)}removeSystem(t){this.systems.delete(t)}applyDepthTexture(t){let e=this.material.uniforms.depthTexture;e&&e.value!==t&&(e.value=t,this.material.needsUpdate=!0)}getVisibleSystems(){return Array.from(this.systems).filter(t=>t.emitter.visible)}collectVisibleSystems(){let t=this.visibleSystems_;t.length=0;for(let e of this.systems)e.emitter.visible&&t.push(e);return t}},Hs=new S(0,0,1),ni=new C,Xs=new S,Ys=new S;new S;var Vi=60,Ue=new Os(1,1,1,1),ci=class r{set time(t){this.emissionState.time=t}get time(){return this.emissionState.time}get layers(){return this.rendererSettings.layers}get texture(){return this.rendererSettings.material.map}set texture(t){this.rendererSettings.material.map=t,this.neededToUpdateRender=!0}get material(){return this.rendererSettings.material}set material(t){this.rendererSettings.material=t,this.neededToUpdateRender=!0}get uTileCount(){return this.rendererSettings.uTileCount}set uTileCount(t){this.rendererSettings.uTileCount=t,this.neededToUpdateRender=!0}get vTileCount(){return this.rendererSettings.vTileCount}set vTileCount(t){this.rendererSettings.vTileCount=t,this.neededToUpdateRender=!0}get blendTiles(){return this.rendererSettings.blendTiles}set blendTiles(t){this.rendererSettings.blendTiles=t,this.neededToUpdateRender=!0}get softParticles(){return this.rendererSettings.softParticles}set softParticles(t){this.rendererSettings.softParticles=t,this.neededToUpdateRender=!0}get softNearFade(){return this.rendererSettings.softNearFade}set softNearFade(t){this.rendererSettings.softNearFade=t,this.neededToUpdateRender=!0}get softFarFade(){return this.rendererSettings.softFarFade}set softFarFade(t){this.rendererSettings.softFarFade=t,this.neededToUpdateRender=!0}get instancingGeometry(){return this.rendererSettings.instancingGeometry}set instancingGeometry(t){this.restart(),this.particles.length=0,this.rendererSettings.instancingGeometry=t,this.neededToUpdateRender=!0}get renderMode(){return this.rendererSettings.renderMode}set renderMode(t){if(this.rendererSettings.renderMode!==t){let e=!1;switch(this.rendererSettings.renderMode===w.Trail&&(e=!0),this.rendererSettings.renderMode===w.Mesh&&(this.startRotation=new R(0)),t){case w.Trail:this.rendererEmitterSettings={startLength:new R(30),followLocalOrigin:!1},e=!0;break;case w.Mesh:this.rendererEmitterSettings={geometry:Ue},this.startRotation=new Yt(new S(0,1,0),new R(0));break;case w.StretchedBillBoard:this.rendererEmitterSettings={speedFactor:0,lengthFactor:2},this.rendererSettings.instancingGeometry=Ue;break;case w.BillBoard:case w.VerticalBillBoard:case w.HorizontalBillBoard:this.rendererEmitterSettings={},this.rendererSettings.instancingGeometry=Ue;break}this.rendererSettings.renderMode=t,e&&(this.restart(),this.particles.length=0),this.neededToUpdateRender=!0}}get renderOrder(){return this.rendererSettings.renderOrder}set renderOrder(t){this.rendererSettings.renderOrder=t,this.neededToUpdateRender=!0}get blending(){return this.rendererSettings.material.blending}set blending(t){this.rendererSettings.material.blending=t,this.neededToUpdateRender=!0}constructor(t){if(this.temp=new S,this.travelDistance=0,this.normalMatrix=new mt,this.memory=[],this.listeners={},this.firstTimeUpdate=!0,this.autoDestroy=t.autoDestroy===void 0?!1:t.autoDestroy,this.duration=t.duration??1,this.looping=t.looping===void 0?!0:t.looping,this.prewarm=t.prewarm===void 0?!1:t.prewarm,this.startLife=t.startLife??new R(5),this.startSpeed=t.startSpeed??new R(0),this.startRotation=t.startRotation??new R(0),this.startSize=t.startSize??new R(1),this.startColor=t.startColor??new yt(new it(1,1,1,1)),this.emissionOverTime=t.emissionOverTime??new R(10),this.emissionOverDistance=t.emissionOverDistance??new R(0),this.emissionBursts=t.emissionBursts??[],this.onlyUsedByOther=t.onlyUsedByOther??!1,this.emitterShape=t.shape??new Tt,this.behaviors=t.behaviors??new Array,this.worldSpace=t.worldSpace??!1,this.rendererEmitterSettings=t.rendererEmitterSettings??{},t.renderMode===w.StretchedBillBoard){let e=this.rendererEmitterSettings;t.speedFactor!==void 0&&(e.speedFactor=t.speedFactor),e.speedFactor=e.speedFactor??0,e.lengthFactor=e.lengthFactor??0}this.rendererSettings={instancingGeometry:t.instancingGeometry??Ue,renderMode:t.renderMode??w.BillBoard,renderOrder:t.renderOrder??0,material:t.material,uTileCount:t.uTileCount??1,vTileCount:t.vTileCount??1,blendTiles:t.blendTiles??!1,softParticles:t.softParticles??!1,softNearFade:t.softNearFade??0,softFarFade:t.softFarFade??0,layers:t.layers??new ke},this.neededToUpdateRender=!0,this.particles=new Array,this.startTileIndex=t.startTileIndex||new R(0),this.emitter=new li(this),this.paused=!1,this.particleNum=0,this.emissionState={isBursting:!1,burstParticleIndex:0,burstParticleCount:0,burstIndex:0,burstWaveIndex:0,time:0,waitEmiting:0,travelDistance:0},this.emissionBursts.forEach(e=>e.count.startGen(this.memory)),this.emissionOverDistance.startGen(this.memory),this.emitEnded=!1,this.markForDestroy=!1,this.prewarmed=!1}pause(){this.paused=!0}play(){this.paused=!1}stop(){this.restart(),this.pause()}spawn(t,e,i){ni.setFromRotationMatrix(i);let s=Xs,n=ni,o=Ys;i.decompose(s,n,o);for(let h=0;h<t;h++){for(e.burstParticleIndex=h,this.particleNum++;this.particles.length<this.particleNum;)this.rendererSettings.renderMode===w.Trail?this.particles.push(new Ot):this.particles.push(new Se);let a=this.particles[this.particleNum-1];if(a.reset(),a.speedModifier=1,this.startColor.startGen(a.memory),this.startColor.genColor(a.memory,a.startColor,this.emissionState.time),a.color.copy(a.startColor),this.startSpeed.startGen(a.memory),a.startSpeed=this.startSpeed.genValue(a.memory,e.time/this.duration),this.startLife.startGen(a.memory),a.life=this.startLife.genValue(a.memory,e.time/this.duration),a.age=0,this.startSize.startGen(a.memory),this.startSize.type==="vec3function")this.startSize.genValue(a.memory,a.startSize,e.time/this.duration);else{let l=this.startSize.genValue(a.memory,e.time/this.duration);a.startSize.set(l,l,l)}if(this.startTileIndex.startGen(a.memory),a.uvTile=this.startTileIndex.genValue(a.memory),a.size.copy(a.startSize),this.rendererSettings.renderMode===w.Mesh||this.rendererSettings.renderMode===w.BillBoard||this.rendererSettings.renderMode===w.VerticalBillBoard||this.rendererSettings.renderMode===w.HorizontalBillBoard||this.rendererSettings.renderMode===w.StretchedBillBoard){let l=a;this.startRotation.startGen(a.memory),this.rendererSettings.renderMode===w.Mesh?(l.rotation instanceof C||(l.rotation=new C),this.startRotation.type==="rotation"?this.startRotation.genValue(a.memory,l.rotation,1,e.time/this.duration):l.rotation.setFromAxisAngle(Hs,this.startRotation.genValue(l.memory,e.time/this.duration))):this.startRotation.type==="rotation"?l.rotation=0:l.rotation=this.startRotation.genValue(l.memory,e.time/this.duration)}else if(this.rendererSettings.renderMode===w.Trail){let l=a;this.rendererEmitterSettings.startLength.startGen(l.memory),l.length=this.rendererEmitterSettings.startLength.genValue(l.memory,e.time/this.duration)}if(this.emitterShape.initialize(a,e),this.rendererSettings.renderMode===w.Trail&&this.rendererEmitterSettings.followLocalOrigin){let l=a;l.localPosition=new S().copy(l.position)}this.worldSpace?(a.position.applyMatrix4(i),a.startSize.multiply(o).abs(),a.size.copy(a.startSize),a.velocity.multiply(o).applyMatrix3(this.normalMatrix),a.rotation&&a.rotation instanceof C&&a.rotation.multiplyQuaternions(ni,a.rotation)):this.onlyUsedByOther&&(a.parentMatrix=i);for(let l=0;l<this.behaviors.length;l++)this.behaviors[l].initialize(a,this)}}endEmit(){this.emitEnded=!0,this.autoDestroy&&(this.markForDestroy=!0),this.fire({type:"emitEnd",particleSystem:this})}dispose(){this._renderer&&this._renderer.deleteSystem(this),this.emitter.dispose(),this.emitter.parent&&this.emitter.parent.remove(this.emitter),this.fire({type:"destroy",particleSystem:this})}restart(){this.memory.length=0,this.paused=!1,this.particleNum=0,this.emissionState.isBursting=!1,this.emissionState.burstIndex=0,this.emissionState.burstWaveIndex=0,this.emissionState.time=0,this.emissionState.waitEmiting=0,this.behaviors.forEach(t=>{t.reset()}),this.emitEnded=!1,this.markForDestroy=!1,this.prewarmed=!1,this.emissionBursts.forEach(t=>t.count.startGen(this.memory)),this.emissionOverDistance.startGen(this.memory)}update(t){if(this.paused)return;let e=this.emitter;for(;e.parent;)e=e.parent;if(e.type!=="Scene"){this.dispose();return}if(this.firstTimeUpdate&&(this.firstTimeUpdate=!1,this.emitter.updateWorldMatrix(!0,!1)),this.emitEnded&&this.particleNum===0){this.markForDestroy&&this.emitter.parent&&this.dispose();return}if(this.looping&&this.prewarm&&!this.prewarmed){this.prewarmed=!0;for(let i=0;i<this.duration*Vi;i++)this.update(1/Vi)}t>.1&&(t=.1),this.neededToUpdateRender&&(this._renderer&&this._renderer.updateSystem(this),this.neededToUpdateRender=!1),this.onlyUsedByOther||this.emit(t,this.emissionState,this.emitter.matrixWorld),this.emitterShape.update(this,t);for(let i=0;i<this.behaviors.length;i++){this.behaviors[i].frameUpdate(t);for(let s=0;s<this.particleNum;s++)this.particles[s].died||this.behaviors[i].update(this.particles[s],t)}for(let i=0;i<this.particleNum;i++)this.rendererEmitterSettings.followLocalOrigin&&this.particles[i].localPosition?(this.particles[i].position.copy(this.particles[i].localPosition),this.particles[i].parentMatrix?this.particles[i].position.applyMatrix4(this.particles[i].parentMatrix):this.particles[i].position.applyMatrix4(this.emitter.matrixWorld)):this.particles[i].position.addScaledVector(this.particles[i].velocity,t*this.particles[i].speedModifier),this.particles[i].age+=t;if(this.rendererSettings.renderMode===w.Trail)for(let i=0;i<this.particleNum;i++)this.particles[i].update();for(let i=0;i<this.particleNum;i++){let s=this.particles[i];s.died&&(!(s instanceof Ot)||s.previous.length===0)&&(this.particles[i]=this.particles[this.particleNum-1],this.particles[this.particleNum-1]=s,this.particleNum--,i--,this.fire({type:"particleDied",particleSystem:this,particle:s}))}}emit(t,e,i){e.time>this.duration&&(this.looping?(e.time-=this.duration,e.burstIndex=0,this.behaviors.forEach(n=>{n.reset()})):!this.emitEnded&&!this.onlyUsedByOther&&this.endEmit()),this.normalMatrix.getNormalMatrix(i);let s=Math.ceil(e.waitEmiting);for(this.spawn(s,e,i),e.waitEmiting-=s;e.burstIndex<this.emissionBursts.length&&this.emissionBursts[e.burstIndex].time<=e.time;){if(Math.random()<this.emissionBursts[e.burstIndex].probability){let n=this.emissionBursts[e.burstIndex].count.genValue(this.memory,this.time);e.isBursting=!0,e.burstParticleCount=n,this.spawn(n,e,i),e.isBursting=!1}e.burstIndex++}if(!this.emitEnded&&(e.waitEmiting+=t*this.emissionOverTime.genValue(this.memory,e.time/this.duration),e.previousWorldPos!=null)){this.temp.set(i.elements[12],i.elements[13],i.elements[14]),e.travelDistance+=e.previousWorldPos.distanceTo(this.temp);let n=this.emissionOverDistance.genValue(this.memory,e.time/this.duration);if(e.travelDistance*n>0){let o=Math.floor(e.travelDistance*n);e.travelDistance-=o/n,e.waitEmiting+=o}}e.previousWorldPos===void 0&&(e.previousWorldPos=new S),e.previousWorldPos.set(i.elements[12],i.elements[13],i.elements[14]),e.time+=t}toJSON(t,e={}){if((t===void 0||typeof t=="string")&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}}),t.materials[this.rendererSettings.material.uuid]=this.rendererSettings.material.toJSON(t),e.useUrlForImage&&this.texture?.source!==void 0){let o=this.texture.source;t.images[o.uuid]={uuid:o.uuid,url:this.texture.image.url}}let s;this.renderMode===w.Trail?s={startLength:this.rendererEmitterSettings.startLength.toJSON(),followLocalOrigin:this.rendererEmitterSettings.followLocalOrigin}:this.renderMode===w.Mesh?s={}:this.renderMode===w.StretchedBillBoard?s={speedFactor:this.rendererEmitterSettings.speedFactor,lengthFactor:this.rendererEmitterSettings.lengthFactor}:s={};let n=this.rendererSettings.instancingGeometry;return t.geometries&&!t.geometries[n.uuid]&&(t.geometries[n.uuid]=n.toJSON()),{version:"3.0",autoDestroy:this.autoDestroy,looping:this.looping,prewarm:this.prewarm,duration:this.duration,shape:this.emitterShape.toJSON(),startLife:this.startLife.toJSON(),startSpeed:this.startSpeed.toJSON(),startRotation:this.startRotation.toJSON(),startSize:this.startSize.toJSON(),startColor:this.startColor.toJSON(),emissionOverTime:this.emissionOverTime.toJSON(),emissionOverDistance:this.emissionOverDistance.toJSON(),emissionBursts:this.emissionBursts.map(o=>({time:o.time,count:o.count.toJSON(),probability:o.probability,interval:o.interval,cycle:o.cycle})),onlyUsedByOther:this.onlyUsedByOther,instancingGeometry:this.rendererSettings.instancingGeometry.uuid,renderOrder:this.renderOrder,renderMode:this.renderMode,rendererEmitterSettings:s,material:this.rendererSettings.material.uuid,layers:this.layers.mask,startTileIndex:this.startTileIndex.toJSON(),uTileCount:this.uTileCount,vTileCount:this.vTileCount,blendTiles:this.blendTiles,softParticles:this.rendererSettings.softParticles,softFarFade:this.rendererSettings.softFarFade,softNearFade:this.rendererSettings.softNearFade,behaviors:this.behaviors.map(o=>o.toJSON()),worldSpace:this.worldSpace}}static fromJSON(t,e,i){let s=Ui(t.shape,e),n;if(t.renderMode===w.Trail){let a=t.rendererEmitterSettings;n={startLength:a.startLength!=null?A(a.startLength):new R(30),followLocalOrigin:a.followLocalOrigin}}else t.renderMode===w.Mesh?n={}:t.renderMode===w.StretchedBillBoard?(n=t.rendererEmitterSettings,t.speedFactor!=null&&(n.speedFactor=t.speedFactor)):n={};let o=new ke;t.layers&&(o.mask=t.layers);let h=new r({autoDestroy:t.autoDestroy,looping:t.looping,prewarm:t.prewarm,duration:t.duration,shape:s,startLife:A(t.startLife),startSpeed:A(t.startSpeed),startRotation:ee(t.startRotation),startSize:ee(t.startSize),startColor:Ce(t.startColor),emissionOverTime:A(t.emissionOverTime),emissionOverDistance:A(t.emissionOverDistance),emissionBursts:t.emissionBursts?.map(a=>({time:a.time,count:typeof a.count=="number"?new R(a.count):A(a.count),probability:a.probability??1,interval:a.interval??.1,cycle:a.cycle??1})),onlyUsedByOther:t.onlyUsedByOther,instancingGeometry:e.geometries[t.instancingGeometry],renderMode:t.renderMode,rendererEmitterSettings:n,renderOrder:t.renderOrder,layers:o,material:t.material?e.materials[t.material]:t.texture?new Fi({map:e.textures[t.texture],transparent:t.transparent??!0,blending:t.blending,side:Ii}):new Fi({color:16777215,transparent:!0,blending:Gi,side:Ii}),startTileIndex:typeof t.startTileIndex=="number"?new R(t.startTileIndex):A(t.startTileIndex),uTileCount:t.uTileCount,vTileCount:t.vTileCount,blendTiles:t.blendTiles,softParticles:t.softParticles,softFarFade:t.softFarFade,softNearFade:t.softNearFade,behaviors:[],worldSpace:t.worldSpace});return h.behaviors=t.behaviors.map(a=>{let l=Ri(a,h);return l&&l.type==="EmitSubParticleSystem"&&(i[a.subParticleSystem]=l),l}).filter(a=>a!==null),h}addBehavior(t){this.behaviors.push(t)}getRendererSettings(){return this.rendererSettings}addEventListener(t,e){this.listeners[t]||(this.listeners[t]=[]),this.listeners[t].push(e)}removeAllEventListeners(t){this.listeners[t]&&(this.listeners[t]=[])}removeEventListener(t,e){if(this.listeners[t]){let i=this.listeners[t].indexOf(e);i!==-1&&this.listeners[t].splice(i,1)}}fire(t){this.listeners[t.type]&&this.listeners[t.type].forEach(e=>e(t))}clone(){let t=[];for(let n of this.emissionBursts){let o={};Object.assign(o,n),t.push(o)}let e=[];for(let n of this.behaviors)e.push(n.clone());let i;this.renderMode===w.Trail?i={startLength:this.rendererEmitterSettings.startLength.clone(),followLocalOrigin:this.rendererEmitterSettings.followLocalOrigin}:this.renderMode===w.StretchedBillBoard?i={lengthFactor:this.rendererEmitterSettings.lengthFactor,speedFactor:this.rendererEmitterSettings.speedFactor}:i={};let s=new ke;return s.mask=this.layers.mask,new r({autoDestroy:this.autoDestroy,looping:this.looping,duration:this.duration,shape:this.emitterShape.clone(),startLife:this.startLife.clone(),startSpeed:this.startSpeed.clone(),startRotation:this.startRotation.clone(),startSize:this.startSize.clone(),startColor:this.startColor.clone(),emissionOverTime:this.emissionOverTime.clone(),emissionOverDistance:this.emissionOverDistance.clone(),emissionBursts:t,onlyUsedByOther:this.onlyUsedByOther,instancingGeometry:this.rendererSettings.instancingGeometry,renderMode:this.renderMode,renderOrder:this.renderOrder,rendererEmitterSettings:i,material:this.rendererSettings.material,startTileIndex:this.startTileIndex,uTileCount:this.uTileCount,vTileCount:this.vTileCount,blendTiles:this.blendTiles,softParticles:this.softParticles,softFarFade:this.softFarFade,softNearFade:this.softNearFade,behaviors:e,worldSpace:this.worldSpace,layers:s})}};function Et(r,t){let e=r.reduce((i,s)=>i+s.stride*(s.half?2:4),0);return{buffers:r,bytesPerInstance:e,...t}}var Hi=Et([{stride:12,half:!1,attributes:[{name:"offset",itemSize:3,offset:0},{name:"rotation",itemSize:1,offset:3},{name:"size",itemSize:3,offset:4},{name:"uvTile",itemSize:1,offset:7},{name:"color",itemSize:4,offset:8}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,size:{buffer:0,offset:4},uvTile:{buffer:0,offset:7},color:{buffer:0,offset:8},velocity:null}),Zs=Et([{stride:16,half:!1,attributes:[...Hi.buffers[0].attributes,{name:"velocity",itemSize:4,offset:12}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,size:{buffer:0,offset:4},uvTile:{buffer:0,offset:7},color:{buffer:0,offset:8},velocity:{buffer:0,offset:12}}),Ws=Et([{stride:16,half:!1,attributes:[{name:"offset",itemSize:3,offset:0},{name:"uvTile",itemSize:1,offset:3},{name:"rotation",itemSize:4,offset:4},{name:"size",itemSize:3,offset:8},{name:"color",itemSize:4,offset:12}]}],{offset:{buffer:0,offset:0},uvTile:{buffer:0,offset:3},rotation:{buffer:0,offset:4},rotationSize:4,size:{buffer:0,offset:8},color:{buffer:0,offset:12},velocity:null}),ui=Et([{stride:5,half:!1,attributes:[{name:"offset",itemSize:3,offset:0},{name:"rotation",itemSize:1,offset:3},{name:"uvTile",itemSize:1,offset:4}]},{stride:8,half:!0,attributes:[{name:"color",itemSize:4,offset:0},{name:"size",itemSize:4,offset:4}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,uvTile:{buffer:0,offset:4},color:{buffer:1,offset:0},size:{buffer:1,offset:4},velocity:null}),Qs=Et([ui.buffers[0],{stride:12,half:!0,attributes:[...ui.buffers[1].attributes,{name:"velocity",itemSize:4,offset:8}]}],{offset:{buffer:0,offset:0},rotation:{buffer:0,offset:3},rotationSize:1,uvTile:{buffer:0,offset:4},color:{buffer:1,offset:0},size:{buffer:1,offset:4},velocity:{buffer:1,offset:8}}),Ks=Et([{stride:4,half:!1,attributes:[{name:"offset",itemSize:3,offset:0},{name:"uvTile",itemSize:1,offset:3}]},{stride:12,half:!0,attributes:[{name:"rotation",itemSize:4,offset:0},{name:"color",itemSize:4,offset:4},{name:"size",itemSize:4,offset:8}]}],{offset:{buffer:0,offset:0},uvTile:{buffer:0,offset:3},rotation:{buffer:1,offset:0},rotationSize:4,color:{buffer:1,offset:4},size:{buffer:1,offset:8},velocity:null});function $s(){return typeof globalThis.Float16Array=="function"}function Li(r,t={}){let e=t.halfFloat===!0&&$s();switch(r){case w.Mesh:return e?Ks:Ws;case w.StretchedBillBoard:return e?Qs:Zs;case w.BillBoard:case w.HorizontalBillBoard:case w.VerticalBillBoard:return e?ui:Hi;default:throw new Error("render mode unavailable")}}var Ji={stride:17,position:0,previous:3,next:6,side:9,width:10,uv:11,color:13,attributes:[{name:"position",itemSize:3,offset:0},{name:"previous",itemSize:3,offset:3},{name:"next",itemSize:3,offset:6},{name:"side",itemSize:1,offset:9},{name:"width",itemSize:1,offset:10},{name:"uv",itemSize:2,offset:11},{name:"color",itemSize:4,offset:13}]};var di=class extends Ie{get instanceBuffer(){return this.instanceBuffers[0]}constructor(t){super(t),this.instanceBuffers=[],this.scratch_=null,this.repack_=null,this.vector_=new S,this.vector2_=new S,this.vector3_=new S,this.quaternion_=new C,this.quaternion2_=new C,this.quaternion3_=new C,this.rotationMat_=new mt,this.rotationMat2_=new mt,this.maxParticles=1e3,this.layout=Li(t.renderMode)}get fullLayout(){return Li(this.settings.renderMode)}buildExpandableBuffers(){this.instanceBuffers=this.layout.buffers.map(e=>{let i=this.maxParticles*e.stride,s=e.half?new globalThis.Float16Array(i):new Float32Array(i),n=new As(s,e.stride,1);n.setUsage(ai);for(let o of e.attributes)this.geometry.setAttribute(o.name,new qi(n,o.itemSize,o.offset));return n});let t=this.fullLayout;if(this.layout!==t){this.scratch_=new Float32Array(this.maxParticles*t.buffers[0].stride);let e=t.buffers[0].attributes,i=[];this.layout.buffers.forEach((s,n)=>{for(let o of s.attributes){let h=e.find(a=>a.name===o.name);i.push(n,o.offset,h.offset,Math.min(o.itemSize,h.itemSize))}}),this.repack_=new Int32Array(i)}else this.scratch_=null,this.repack_=null}setupBuffers(){this.geometry&&this.geometry.dispose(),this.geometry=new Ns,this.geometry.instanceCount=0,this.geometry.setIndex(this.settings.instancingGeometry.getIndex()),this.settings.instancingGeometry.hasAttribute("normal")&&this.geometry.setAttribute("normal",this.settings.instancingGeometry.getAttribute("normal")),this.geometry.setAttribute("position",this.settings.instancingGeometry.getAttribute("position")),this.settings.instancingGeometry.hasAttribute("uv")&&this.geometry.setAttribute("uv",this.settings.instancingGeometry.getAttribute("uv")),this.buildExpandableBuffers()}expandBuffers(t){for(;t>=this.maxParticles;)this.maxParticles*=2;this.setupBuffers()}update(){let t=this.collectVisibleSystems(),e=0;for(let f=0;f<t.length;f++)e+=t[f].particleNum;e>this.maxParticles&&this.expandBuffers(e);let i=this.fullLayout,s=i.buffers[0].stride,n=i.offset.offset,o=i.rotation.offset,h=i.size.offset,a=i.uvTile.offset,l=i.color.offset,c=i.velocity?i.velocity.offset:-1,d=this.settings.renderMode===w.Mesh,u=this.scratch_??this.instanceBuffers[0].array,m=0;for(let f=0;f<t.length;f++){let p=t[f],g=p.emitter;g.updateMatrixWorld&&(g.updateWorldMatrix(!0,!1),g.updateMatrixWorld(!0));let y=p.particles,O=p.particleNum,T=this.quaternion2_,_=this.vector2_,x=this.vector3_;p.emitter.matrixWorld.decompose(_,T,x),this.rotationMat_.setFromMatrix4(p.emitter.matrixWorld);let M=p.worldSpace,v=p.emitter.matrixWorld.elements,N=Math.abs(x.x),P=Math.abs(x.y),k=Math.abs(x.z),E=0,G=0;c>=0&&(E=p.rendererEmitterSettings.speedFactor,E===0&&(E=.001),G=p.rendererEmitterSettings.lengthFactor);for(let Y=0;Y<O;Y++,m++){let U=y[Y],b=m*s;if(d){let z;if(M)z=U.rotation;else{let J;U.parentMatrix?J=this.quaternion3_.setFromRotationMatrix(U.parentMatrix):J=T,z=this.quaternion_,z.copy(J).multiply(U.rotation)}u[b+o]=z.x,u[b+o+1]=z.y,u[b+o+2]=z.z,u[b+o+3]=z.w}else u[b+o]=U.rotation;let F=U.position,L=U.size;if(M)u[b+n]=F.x,u[b+n+1]=F.y,u[b+n+2]=F.z,u[b+h]=L.x,u[b+h+1]=L.y,u[b+h+2]=L.z;else{let z=U.parentMatrix?U.parentMatrix.elements:v,J=F.x,D=F.y,W=F.z,B=1/(z[3]*J+z[7]*D+z[11]*W+z[15]);u[b+n]=(z[0]*J+z[4]*D+z[8]*W+z[12])*B,u[b+n+1]=(z[1]*J+z[5]*D+z[9]*W+z[13])*B,u[b+n+2]=(z[2]*J+z[6]*D+z[10]*W+z[14])*B,U.parentMatrix?(u[b+h]=L.x,u[b+h+1]=L.y,u[b+h+2]=L.z):(u[b+h]=L.x*N,u[b+h+1]=L.y*P,u[b+h+2]=L.z*k)}let H=U.color;if(u[b+l]=H.x,u[b+l+1]=H.y,u[b+l+2]=H.z,u[b+l+3]=H.w,u[b+a]=U.uvTile,c>=0){let z;M?z=U.velocity:(z=this.vector_,U.parentMatrix?(this.rotationMat2_.setFromMatrix4(U.parentMatrix),z.copy(U.velocity).applyMatrix3(this.rotationMat2_)):z.copy(U.velocity).applyMatrix3(this.rotationMat_)),u[b+c]=z.x*E,u[b+c+1]=z.y*E,u[b+c+2]=z.z*E,u[b+c+3]=G}}}if(this.geometry.instanceCount=m,this.repack_!==null&&this.repack(m,s),m>0)for(let f=0;f<this.instanceBuffers.length;f++){let p=this.instanceBuffers[f];p.clearUpdateRanges(),p.addUpdateRange(0,m*this.layout.buffers[f].stride),p.needsUpdate=!0}}repack(t,e){let i=this.scratch_,s=this.repack_,n=this.layout.buffers;for(let o=0;o<s.length;o+=4){let h=s[o],a=this.instanceBuffers[h].array,l=n[h].stride,c=s[o+1],d=s[o+2],u=s[o+3];for(let m=0;m<t;m++){let f=m*l+c,p=m*e+d;for(let g=0;g<u;g++)a[f+g]=i[p+g]}}}dispose(){this.geometry.dispose()}},mi=class extends Ie{constructor(t){super(t),this.vector_=new S,this.vector2_=new S,this.vector3_=new S,this.quaternion_=new C,this.maxParticles=1e4}setupBuffers(){this.geometry&&this.geometry.dispose(),this.geometry=new Es,this.geometry.setDrawRange(0,0);let t=this.maxParticles*2,e=t<=65536?new Uint16Array(this.maxParticles*6):new Uint32Array(this.maxParticles*6);this.indexBuffer=new Ps(e,1),this.indexBuffer.setUsage(ai),this.geometry.setIndex(this.indexBuffer);let i=Ji;this.vertexBuffer=new Cs(new Float32Array(t*i.stride),i.stride),this.vertexBuffer.setUsage(ai);for(let s of i.attributes)this.geometry.setAttribute(s.name,new qi(this.vertexBuffer,s.itemSize,s.offset))}expandBuffers(t){for(;t>=this.maxParticles;)this.maxParticles*=2;this.setupBuffers()}update(){let t=0,e=0,i=0,s=this.collectVisibleSystems();for(let _=0;_<s.length;_++){let x=s[_];for(let M=0;M<x.particleNum;M++)i+=x.particles[M].previous.length*2}i>this.maxParticles&&this.expandBuffers(i);let n=Ji,o=n.stride,h=n.position,a=n.previous,l=n.next,c=n.side,d=n.width,u=n.uv,m=n.color,f=this.vertexBuffer.array,p=this.indexBuffer.array,g=this.settings.uTileCount,y=this.settings.vTileCount,O=1/g,T=1/y;for(let _=0;_<s.length;_++){let x=s[_],M=x.emitter;M.updateMatrixWorld&&(M.updateWorldMatrix(!0,!1),M.updateMatrixWorld(!0));let v=this.quaternion_,N=this.vector2_,P=this.vector3_;x.emitter.matrixWorld.decompose(N,v,P);let k=(Math.abs(P.x)+Math.abs(P.y)+Math.abs(P.z))/3,E=x.worldSpace,G=x.emitter.matrixWorld.elements,Y=x.particles,U=x.particleNum;for(let b=0;b<U;b++){let F=Y[b],L=F.uvTile%y,H=Math.floor(F.uvTile/y+.001),z=E?null:F.parentMatrix?F.parentMatrix.elements:G,J=E||F.parentMatrix?1:k,D=F.previous.length,W=F.previous.values(),B=W.next(),rt=B.value,Q=rt;B.done||(B=W.next());let tt;B.value!==void 0?tt=B.value:tt=Q;for(let I=0;I<D;I++,t+=2){let K=t*o,et=K+o;oi(f,K+h,et+h,Q.position,z),oi(f,K+a,et+a,rt.position,z),oi(f,K+l,et+l,tt.position,z),f[K+c]=1,f[et+c]=-1;let xt=Q.size*J;f[K+d]=xt,f[et+d]=xt;let St=(I/D+L)*O;f[K+u]=St,f[K+u+1]=(y-H-1)*T,f[et+u]=St,f[et+u+1]=(y-H)*T;let nt=Q.color;if(f[K+m]=nt.x,f[K+m+1]=nt.y,f[K+m+2]=nt.z,f[K+m+3]=nt.w,f[et+m]=nt.x,f[et+m+1]=nt.y,f[et+m+2]=nt.z,f[et+m+3]=nt.w,I+1<D){let ht=e*3;p[ht]=t,p[ht+1]=t+1,p[ht+2]=t+2,p[ht+3]=t+2,p[ht+4]=t+1,p[ht+5]=t+3,e+=2}rt=Q,Q=tt,B.done||(B=W.next(),B.value!==void 0&&(tt=B.value))}}}this.vertexBuffer.clearUpdateRanges(),this.vertexBuffer.addUpdateRange(0,t*o),this.vertexBuffer.needsUpdate=!0,this.indexBuffer.clearUpdateRanges(),this.indexBuffer.addUpdateRange(0,e*3),this.indexBuffer.needsUpdate=!0,this.geometry.setDrawRange(0,e*3)}dispose(){this.geometry.dispose()}};function oi(r,t,e,i,s){let n=i.x,o=i.y,h=i.z;if(s!==null){let a=1/(s[3]*n+s[7]*o+s[11]*h+s[15]),l=(s[0]*n+s[4]*o+s[8]*h+s[12])*a,c=(s[1]*n+s[5]*o+s[9]*h+s[13])*a,d=(s[2]*n+s[6]*o+s[10]*h+s[14])*a;n=l,o=c,h=d}r[t]=n,r[t+1]=o,r[t+2]=h,r[e]=n,r[e+1]=o,r[e+2]=h}var Re=`

#include <common>
#include <color_pars_fragment>
#include <map_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
#include <alphatest_pars_fragment>

#include <tile_pars_fragment>
#include <soft_pars_fragment>

void main() {

    #include <clipping_planes_fragment>
    
    vec3 outgoingLight = vec3( 0.0 );
    vec4 diffuseColor = vColor;
    
    #include <logdepthbuf_fragment>
    
    #include <tile_fragment>
    #include <alphatest_fragment>

    outgoingLight = diffuseColor.rgb;
    
    #ifdef USE_COLOR_AS_ALPHA
    gl_FragColor = vec4( outgoingLight, diffuseColor.r );
    #else
    gl_FragColor = vec4( outgoingLight, diffuseColor.a );
    #endif
    
    #include <soft_fragment>
    #include <tonemapping_fragment>
}
`,js=`
#include <common>
#include <color_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

#include <tile_pars_vertex>
#include <soft_pars_vertex>

attribute vec3 offset;
attribute float rotation;
attribute vec3 size;

void main() {
	
    vec2 alignedPosition = position.xy * size.xy;
    
    vec2 rotatedPosition;
    rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
    rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
#ifdef HORIZONTAL
    vec4 mvPosition = modelMatrix * vec4( offset, 1.0 );
    mvPosition.x += rotatedPosition.x;
    mvPosition.z -= rotatedPosition.y;
    mvPosition = viewMatrix * mvPosition;
#elif defined(VERTICAL)
    vec4 mvPosition = modelMatrix * vec4( offset, 1.0 );
    mvPosition.y += rotatedPosition.y;
    mvPosition = viewMatrix * mvPosition;
    mvPosition.x += rotatedPosition.x;
#else
    vec4 mvPosition = modelViewMatrix * vec4( offset, 1.0 );
    mvPosition.xy += rotatedPosition;
#endif

	vColor = color;

	gl_Position = projectionMatrix * mvPosition;

	#include <logdepthbuf_vertex>

	#include <clipping_planes_vertex>

	#include <tile_vertex>
	#include <soft_vertex>
}
`,tr=`
#include <common>
#include <color_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#include <tile_pars_vertex>
#include <soft_pars_vertex>

attribute vec3 offset;
attribute vec4 rotation;
attribute vec3 size;
// attribute vec4 color;

void main() {

    float x2 = rotation.x + rotation.x, y2 = rotation.y + rotation.y, z2 = rotation.z + rotation.z;
    float xx = rotation.x * x2, xy = rotation.x * y2, xz = rotation.x * z2;
    float yy = rotation.y * y2, yz = rotation.y * z2, zz = rotation.z * z2;
    float wx = rotation.w * x2, wy = rotation.w * y2, wz = rotation.w * z2;
    float sx = size.x, sy = size.y, sz = size.z;
    
    mat4 matrix = mat4(( 1.0 - ( yy + zz ) ) * sx, ( xy + wz ) * sx, ( xz - wy ) * sx, 0.0,  // 1. column
                      ( xy - wz ) * sy, ( 1.0 - ( xx + zz ) ) * sy, ( yz + wx ) * sy, 0.0,  // 2. column
                      ( xz + wy ) * sz, ( yz - wx ) * sz, ( 1.0 - ( xx + yy ) ) * sz, 0.0,  // 3. column
                      offset.x, offset.y, offset.z, 1.0);
    
    vec4 mvPosition = modelViewMatrix * (matrix * vec4( position, 1.0 ));

	vColor = color;

	gl_Position = projectionMatrix * mvPosition;

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
    #include <tile_vertex>
    #include <soft_vertex>
}
`,Mi=`
#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>

attribute vec3 offset;
attribute vec4 rotation;
attribute vec3 size;
#include <tile_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

void main() {

    #include <tile_vertex>
    float x2 = rotation.x + rotation.x, y2 = rotation.y + rotation.y, z2 = rotation.z + rotation.z;
    float xx = rotation.x * x2, xy = rotation.x * y2, xz = rotation.x * z2;
    float yy = rotation.y * y2, yz = rotation.y * z2, zz = rotation.z * z2;
    float wx = rotation.w * x2, wy = rotation.w * y2, wz = rotation.w * z2;
    float sx = size.x, sy = size.y, sz = size.z;

    mat4 particleMatrix = mat4(( 1.0 - ( yy + zz ) ) * sx, ( xy + wz ) * sx, ( xz - wy ) * sx, 0.0,  // 1. column
                      ( xy - wz ) * sy, ( 1.0 - ( xx + zz ) ) * sy, ( yz + wx ) * sy, 0.0,  // 2. column
                      ( xz + wy ) * sz, ( yz - wx ) * sz, ( 1.0 - ( xx + yy ) ) * sz, 0.0,  // 3. column
                      offset.x, offset.y, offset.z, 1.0);

#include <color_vertex>
#include <morphinstance_vertex>
#include <morphcolor_vertex>
#include <batching_vertex>

#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>

	// replace defaultnormal_vertex
	vec3 transformedNormal = objectNormal;
    mat3 m = mat3( particleMatrix );
    transformedNormal /= vec3( dot( m[ 0 ], m[ 0 ] ), dot( m[ 1 ], m[ 1 ] ), dot( m[ 2 ], m[ 2 ] ) );
    transformedNormal = m * transformedNormal;
    transformedNormal = normalMatrix * transformedNormal;
    #ifdef FLIP_SIDED
        transformedNormal = - transformedNormal;
    #endif
    #ifdef USE_TANGENT
        vec3 transformedTangent = ( modelViewMatrix * vec4( objectTangent, 0.0 ) ).xyz;
        #ifdef FLIP_SIDED
        transformedTangent = - transformedTangent;
        #endif
    #endif

	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>

	// replace include <project_vertex>
  vec4 mvPosition = vec4( transformed, 1.0 );
  mvPosition = modelViewMatrix * (particleMatrix * mvPosition);
	gl_Position = projectionMatrix * mvPosition;

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	
	vViewPosition = - mvPosition.xyz;
	
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
    vWorldPosition = worldPosition.xyz;
#endif
}
`,er=`
#include <common>
#include <color_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

#include <tile_pars_vertex>
#include <soft_pars_vertex>

attribute vec3 offset;
attribute float rotation;
attribute vec3 size;
attribute vec4 velocity;

uniform float speedFactor;

void main() {
    float lengthFactor = velocity.w;
    float avgSize = (size.x + size.y) * 0.5;
#ifdef USE_SKEW
    vec4 mvPosition = modelViewMatrix * vec4( offset, 1.0 );
    vec3 viewVelocity = normalMatrix * velocity.xyz;

    vec3 scaledPos = vec3(position.xy * size.xy, position.z);
    float vlength = length(viewVelocity);
    vec3 projVelocity =  dot(scaledPos, viewVelocity) * viewVelocity / vlength;
    mvPosition.xyz += scaledPos + projVelocity * (speedFactor / avgSize + lengthFactor / vlength);
#else
    vec4 mvPosition = modelViewMatrix * vec4( offset, 1.0 );
    vec3 viewVelocity = normalMatrix * velocity.xyz;
    float vlength = length(viewVelocity); 
    mvPosition.xyz += position.y * normalize(cross(mvPosition.xyz, viewVelocity)) * avgSize; // switch the cross to  match unity implementation
    mvPosition.xyz -= (position.x + 0.5) * viewVelocity * (1.0 + lengthFactor / vlength) * avgSize; // minus position.x to match unity implementation
#endif
	vColor = color;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <tile_vertex>
	#include <soft_vertex>
}
`;function fi(r){return r===0?"uv":`uv${r}`}var pi=class extends Rs{constructor(t){super(t)}onBeforeCompile(t,e){super.onBeforeCompile(t,e),t.vertexShader=Mi}},yi=class extends Us{constructor(t){super(t)}onBeforeCompile(t,e){super.onBeforeCompile(t,e),t.vertexShader=Mi}},gi=class extends di{constructor(t){super(t),this.setupBuffers(),this.rebuildMaterial()}rebuildMaterial(){this.layers.mask=this.settings.layers.mask;let t={},e={};this.settings.material.type!=="MeshStandardMaterial"&&this.settings.material.type!=="MeshPhysicalMaterial"&&(t.map=new at(this.settings.material.map)),this.settings.material.alphaTest&&(e.USE_ALPHATEST="",t.alphaTest=new at(this.settings.material.alphaTest)),e.USE_UV="";let i=this.settings.uTileCount,s=this.settings.vTileCount;(i>1||s>1)&&(e.UV_TILE="",t.tileCount=new at(new ft(i,s))),this.settings.material.defines&&this.settings.material.defines.USE_COLOR_AS_ALPHA!==void 0&&(e.USE_COLOR_AS_ALPHA=""),this.settings.material.normalMap&&(e.USE_NORMALMAP="",e.NORMALMAP_UV=fi(this.settings.material.normalMap.channel),t.normalMapTransform=new at(new mt().copy(this.settings.material.normalMap.matrix))),this.settings.material.map&&(e.USE_MAP="",this.settings.blendTiles&&(e.TILE_BLEND=""),e.MAP_UV=fi(this.settings.material.map.channel),t.mapTransform=new at(new mt().copy(this.settings.material.map.matrix))),e.USE_COLOR_ALPHA="";let n;if(this.settings.softParticles){e.SOFT_PARTICLES="";let h=this.settings.softNearFade,a=1/(this.settings.softFarFade-this.settings.softNearFade);t.softParams=new at(new ft(h,a)),t.depthTexture=new at(null);let l=t.projParams=new at(new it);n=(c,d,u)=>{l.value.set(u.near,u.far,0,0)}}let o=!1;if(this.settings.renderMode===w.BillBoard||this.settings.renderMode===w.VerticalBillBoard||this.settings.renderMode===w.HorizontalBillBoard||this.settings.renderMode===w.Mesh){let h,a;this.settings.renderMode===w.Mesh?this.settings.material.type==="MeshStandardMaterial"||this.settings.material.type==="MeshPhysicalMaterial"?(e.USE_COLOR="",h=Mi,a=Re,o=!0):(h=tr,a=Re):(h=js,a=Re),this.settings.renderMode===w.VerticalBillBoard?e.VERTICAL="":this.settings.renderMode===w.HorizontalBillBoard&&(e.HORIZONTAL="");let l=!1;this.settings.renderMode===w.Mesh&&(this.settings.material.type==="MeshStandardMaterial"?(this.material=new pi({}),this.material.copy(this.settings.material),this.material.uniforms=t,this.material.defines=e,l=!0):this.settings.material.type==="MeshPhysicalMaterial"&&(this.material=new yi({}),this.material.copy(this.settings.material),this.material.uniforms=t,this.material.defines=e,l=!0)),l||(this.material=new hi({uniforms:t,defines:e,vertexShader:h,fragmentShader:a,transparent:this.settings.material.transparent,depthWrite:!this.settings.material.transparent,blending:this.settings.material.blending,blendDst:this.settings.material.blendDst,blendSrc:this.settings.material.blendSrc,blendEquation:this.settings.material.blendEquation,premultipliedAlpha:this.settings.material.premultipliedAlpha,side:this.settings.material.side,alphaTest:this.settings.material.alphaTest,depthTest:this.settings.material.depthTest,lights:o}))}else if(this.settings.renderMode===w.StretchedBillBoard)t.speedFactor=new at(1),this.material=new hi({uniforms:t,defines:e,vertexShader:er,fragmentShader:Re,transparent:this.settings.material.transparent,depthWrite:!this.settings.material.transparent,blending:this.settings.material.blending,blendDst:this.settings.material.blendDst,blendSrc:this.settings.material.blendSrc,blendEquation:this.settings.material.blendEquation,premultipliedAlpha:this.settings.material.premultipliedAlpha,side:this.settings.material.side,alphaTest:this.settings.material.alphaTest,depthTest:this.settings.material.depthTest});else throw new Error("render mode unavailable");this.material&&n&&(this.material.onBeforeRender=n)}},ir=`

#include <common>
#include <tile_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

uniform sampler2D alphaMap;
uniform float useAlphaMap;
uniform float visibility;
uniform float alphaTest;

varying vec4 vColor;
    
void main() {
    #include <clipping_planes_fragment>
    #include <logdepthbuf_fragment>

    vec4 diffuseColor = vColor;
    
    #ifdef USE_MAP
    #include <tile_fragment>
    #ifndef USE_COLOR_AS_ALPHA
    #endif
    #endif
    if( useAlphaMap == 1. ) diffuseColor.a *= texture2D( alphaMap, vUv).a;
    if( diffuseColor.a < alphaTest ) discard;
    gl_FragColor = diffuseColor;

    #include <fog_fragment>
    #include <tonemapping_fragment>
}`,sr=`
#include <common>
#include <tile_pars_vertex>
#include <color_pars_vertex>
#include <clipping_planes_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <fog_pars_vertex>

attribute vec3 previous;
attribute vec3 next;
attribute float side;
attribute float width;

uniform vec2 resolution;
uniform float lineWidth;
uniform float sizeAttenuation;
    
vec2 fix(vec4 i, float aspect) {
    vec2 res = i.xy / i.w;
    res.x *= aspect;
    return res;
}
    
void main() {

    #include <tile_vertex>
    
    float aspect = resolution.x / resolution.y;

    vColor = color;

    mat4 m = projectionMatrix * modelViewMatrix;
    vec4 finalPosition = m * vec4( position, 1.0 );
    vec4 prevPos = m * vec4( previous, 1.0 );
    vec4 nextPos = m * vec4( next, 1.0 );

    vec2 currentP = fix( finalPosition, aspect );
    vec2 prevP = fix( prevPos, aspect );
    vec2 nextP = fix( nextPos, aspect );

    float w = lineWidth * width;

    vec2 dir;
    if( nextP == currentP ) dir = normalize( currentP - prevP );
    else if( prevP == currentP ) dir = normalize( nextP - currentP );
    else {
        vec2 dir1 = normalize( currentP - prevP );
        vec2 dir2 = normalize( nextP - currentP );
        dir = normalize( dir1 + dir2 );

        vec2 perp = vec2( -dir1.y, dir1.x );
        vec2 miter = vec2( -dir.y, dir.x );
        //w = clamp( w / dot( miter, perp ), 0., 4., * lineWidth * width );

    }

    //vec2 normal = ( cross( vec3( dir, 0. ) vec3( 0., 0., 1. ) ) ).xy;
    vec4 normal = vec4( -dir.y, dir.x, 0., 1. );
    normal.xy *= .5 * w;
    normal *= projectionMatrix;
    if( sizeAttenuation == 0. ) {
        normal.xy *= finalPosition.w;
        normal.xy /= ( vec4( resolution, 0., 1. ) * projectionMatrix ).xy;
    }

    finalPosition.xy += normal.xy * side;

    gl_Position = finalPosition;

    vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );

	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,xi=class extends mi{constructor(t){super(t),this.setupBuffers(),this.rebuildMaterial()}rebuildMaterial(){this.layers.mask=this.settings.layers.mask;let t={lineWidth:{value:1},map:{value:null},useMap:{value:0},alphaMap:{value:null},useAlphaMap:{value:0},resolution:{value:new ft(1,1)},sizeAttenuation:{value:1},visibility:{value:1},alphaTest:{value:0}},e={};if(e.USE_UV="",e.USE_COLOR_ALPHA="",this.settings.material.map&&(e.USE_MAP="",e.MAP_UV=fi(this.settings.material.map.channel),t.map=new at(this.settings.material.map),t.mapTransform=new at(new mt().copy(this.settings.material.map.matrix))),this.settings.material.defines&&this.settings.material.defines.USE_COLOR_AS_ALPHA!==void 0&&(e.USE_COLOR_AS_ALPHA=""),this.settings.renderMode===w.Trail)this.material=new hi({uniforms:t,defines:e,vertexShader:sr,fragmentShader:ir,transparent:this.settings.material.transparent,depthWrite:!this.settings.material.transparent,side:this.settings.material.side,blending:this.settings.material.blending||Gi,blendDst:this.settings.material.blendDst,blendSrc:this.settings.material.blendSrc,blendEquation:this.settings.material.blendEquation,premultipliedAlpha:this.settings.material.premultipliedAlpha});else throw new Error("render mode unavailable")}},Si=class r extends Di{constructor(){super(),this.batches=[],this.systemToBatchIndex=new Map,this.type="BatchedRenderer",this.depthTexture=null}static equals(t,e){return t.material.side===e.material.side&&t.material.blending===e.material.blending&&t.material.blendSrc===e.material.blendSrc&&t.material.blendDst===e.material.blendDst&&t.material.blendEquation===e.material.blendEquation&&t.material.premultipliedAlpha===e.material.premultipliedAlpha&&t.material.transparent===e.material.transparent&&t.material.depthTest===e.material.depthTest&&t.material.type===e.material.type&&t.material.alphaTest===e.material.alphaTest&&t.material.map===e.material.map&&t.renderMode===e.renderMode&&t.blendTiles===e.blendTiles&&t.softParticles===e.softParticles&&t.softFarFade===e.softFarFade&&t.softNearFade===e.softNearFade&&t.uTileCount===e.uTileCount&&t.vTileCount===e.vTileCount&&t.instancingGeometry===e.instancingGeometry&&t.renderOrder===e.renderOrder&&t.layers.mask===e.layers.mask}addSystem(t){t._renderer=this;let e=t.getRendererSettings();for(let s=0;s<this.batches.length;s++)if(r.equals(this.batches[s].settings,e)){this.batches[s].addSystem(t),this.systemToBatchIndex.set(t,s);return}let i=this.createBatch(e);this.depthTexture&&i.applyDepthTexture(this.depthTexture),i.addSystem(t),this.batches.push(i),this.systemToBatchIndex.set(t,this.batches.length-1),this.add(i)}deleteSystem(t){let e=this.systemToBatchIndex.get(t);e!=null&&(this.batches[e].removeSystem(t),this.systemToBatchIndex.delete(t))}setDepthTexture(t){this.depthTexture=t;for(let e of this.batches)e.applyDepthTexture(t)}updateSystem(t){this.deleteSystem(t),this.addSystem(t)}update(t){this.systemToBatchIndex.forEach((e,i)=>{i.update(t)});for(let e=0;e<this.batches.length;e++)this.batches[e].update()}},vi=class extends Si{constructor(){super()}createBatch(t){switch(t.renderMode){case w.Trail:return new xi(t);case w.Mesh:case w.BillBoard:case w.VerticalBillBoard:case w.HorizontalBillBoard:case w.StretchedBillBoard:return new gi(t)}throw new Error("render mode unavailable")}};qs();ki(ks);console.log("%c Particle system powered by three.quarks. https://quarks.art/","font-size: 14px; font-weight: bold;");export{jt as ApplyForce,vi as BatchedRenderer,_t as Bezier,Wt as ColorOverLife,yt as ConstantColor,R as ConstantValue,zt as Gradient,gt as IntervalValue,ci as ParticleSystem,Ht as PiecewiseBezier,Zt as PointEmitter,Xt as RandomQuatGenerator,w as RenderMode,Qt as RotationOverLife,Kt as SizeOverLife,$t as SpeedOverLife,S as Vector3,it as Vector4};
