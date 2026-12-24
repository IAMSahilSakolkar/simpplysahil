const N=`float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.3)*.3+ns(p*5.1)*.15;}\n`;
export default function(o){const{Q,T,cam,world,dome,sun,mobile:mb,track,len,C3}=o,{Mesh,Geo,Attr,Plane,Basic,Std,V3}=C3,
U={uT:{value:0},uFill:{value:.35},tR:{value:null},uLW:{value:Array.from({length:6},()=>new V3)},uRes:{value:[1,1]}},E=T.userData.RT,RT=E.isWebGLCubeRenderTarget?Object.getPrototypeOf(E.constructor):E.constructor,cars=[],ground=[],lamps=[];
const patch=(m,key,u,f)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,u);f(s)};m.customProgramCacheKey=()=>key;m.needsUpdate=true};
const wpos=s=>{s.vertexShader='varying vec3 vW;varying vec2 vU;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
vW=(modelMatrix*wp).xyz;vU=uv;`);s.fragmentShader='varying vec3 vW;varying vec2 vU;uniform float uT,uFill;uniform sampler2D tR;uniform vec2 uRes;uniform vec3 uLW[6];\n'+N+s.fragmentShader};
/* wet surfaces: kind 0 road, 1 kerb, 2 verge */
const wet=(m,k)=>patch(m,'wet'+k,{},s=>{wpos(s);s.fragmentShader=s.fragmentShader
.replace('#include <roughnessmap_fragment>',`float roughnessFactor;vec2 q=vW.xz;float n=fb(q*.11);
float pud=smoothstep(.66-uFill*.16,.74-uFill*.12,n)*${k?'.4':'1.'};float dry=smoothstep(.62,.8,fb(q*.047+31.));
float line=${k?'0.':'exp(-pow((vU.x-.5-.16*sin(vU.y*.21))*9.,2.))'};float tyre=${k?'0.':'(exp(-pow((abs(vU.x-.5-.16*sin(vU.y*.21))-.07)*55.,2.)))*ns(q*.7)'};
roughnessFactor=mix(mix(.3,.62,dry),.04,max(pud,line*.55));diffuseColor.rgb*=(.55+.4*fb(q*2.7))*(1.-pud*.5)*(1.-tyre*.55);`)
.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec2 e=vec2(.03,0),gp=vW.xz*9.;vec2 g=vec2(fb(gp+e.xy)-fb(gp-e.xy),fb(gp+e.yx)-fb(gp-e.yx))*${k===1?'3.':'1.6'}*(1.-smoothstep(.62,.74,fb(vW.xz*.11)))*exp(-length(vViewPosition)*.04);
normal=normalize(normal+(viewMatrix*vec4(g.x,0,g.y,0)).xyz${k===1?'+(viewMatrix*vec4(0,0,sin(vU.y*50.)*.12,0)).xyz':''});`)
.replace('#include <opaque_fragment>',`vec2 rp=vW.xz*2.2,c=floor(rp);float ph=fract(uT*1.4+h(c)),d=length(fract(rp)-.5);
float ring=sin((d-ph*.5)*45.)*smoothstep(.07,0.,abs(d-ph*.5))*(1.-ph);
vec2 wob=vec2(ns(vW.xz*1.7+uT)-.5,ns(vW.xz*1.9-uT*1.3)-.5)*.012+ring*.012*pud+g*.02;
vec2 su=gl_FragCoord.xy/uRes;su.y=1.-su.y;su+=wob;float bl=roughnessFactor*.025;
vec3 rf=(texture2D(tR,su).rgb*2.+texture2D(tR,su+vec2(0,bl)).rgb+texture2D(tR,su-vec2(0,bl*2.)).rgb)*.25;
float fr=.03+.97*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
outgoingLight+=rf*fr*(1.-roughnessFactor)*(${k===2?'.25':'.55'}+pud*.6+line*.2);
float ca=pow(1.-abs(ns(vW.xz*3.+uT*.6)-ns(vW.xz*3.4-uT*.5)),12.);outgoingLight+=vec3(.05,.09,.13)*ca*pud;
vec3 Vw=normalize(cameraPosition-vW),wn=normalize((vec4(normal,0.)*viewMatrix).xyz);
for(int i=0;i<6;i++){vec3 l=uLW[i]-vW;float d2=dot(l,l);l/=sqrt(d2);float nh=max(dot(wn,normalize(l+Vw)),0.);
outgoingLight+=vec3(.75,.84,1.)*max(l.y,0.)*(diffuseColor.rgb*55./d2+pow(nh,mix(900.,30.,roughnessFactor))*(1.-roughnessFactor)*260./(d2+60.));}
#include <opaque_fragment>`)});
/* translucency for foliage */
const sss=m=>patch(m,'sss',{},s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.8,.35)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.)*.55;`)});
world.children.forEach((c,i)=>{const m=c.material;if(c.isInstancedMesh){if(m.vertexColors)sss(m);else if(m.map)m.color.setScalar(1.35);return}
if(!c.isMesh||!m.isMeshStandardMaterial)return;const terr=c.geometry.attributes.position.count>1000&&!c.receiveShadow;
if(terr||c.receiveShadow&&m.metalness!==.5){ground.push(c);m.metalness=0;wet(m,i===0?0:m.vertexColors?1:2)}});
dome.material.fog=false;patch(dome.material,'sky',{},s=>{s.vertexShader='varying vec3 vD;\n'+s.vertexShader.replace('#include <fog_vertex>','vD=position;');
s.fragmentShader='varying vec3 vD;uniform float uT;\n'+N+s.fragmentShader.replace('#include <opaque_fragment>',`vec3 d=normalize(vD);vec2 p=d.xz/(abs(d.y)+.18);float c=fb(p*1.6+uT*.025+fb(p*3.-uT*.04));
float fl=step(.985,h(vec2(floor(uT*.35),3.)))*pow(max(0.,sin(fract(uT*.35)*40.)),4.)*(1.-fract(uT*.35));
gl_FragColor=vec4(mix(vec3(.006,.01,.02),vec3(.09,.11,.16),smoothstep(.3,.8,c))+fl*c*c*vec3(.7,.75,1.),1.);`)});
/* floodlights */
const lm=new Basic({fog:false});lm.color.setRGB(9,9.6,11);const pm=new Std({color:0x222830,metalness:.8,roughness:.35});
for(let s=0,i=0;s<len;s+=55,i++){const v=new V3;track(s,(i%2?1:-1)*13.2,v);const p=new Mesh(new Plane(.22,11),pm);p.position.set(v.x,v.y+5.5,v.z);const l=new Mesh(new Plane(1.8,.55),lm);l.position.set(v.x,v.y+11,v.z);const a=track(s,0,new V3);p.rotation.y=l.rotation.y=Math.atan2(a.x-v.x,a.z-v.z);world.add(p,l);lamps.push(l.position)}
sun.shadow.mapSize.set(mb?1024:2048,mb?1024:2048);sun.shadow.radius=3;
/* cars: fresnel rim, team livery, brake lamp */
const dress=(root,col)=>{root.traverse(e=>{if(!e.isMesh)return;e.castShadow=true;let m=e.material;const paint=col!=null&&/paints|carbon1_white|generics|driver_color/.test(m.name);if(col!=null)m=e.material=m.clone();if(!m.isMeshStandardMaterial)return;m.envMapIntensity=1.8;if(!/tyre|black/.test(m.name))m.roughness*=.7;
let uc;if(paint){const c=new m.color.constructor(col);uc={value:c};if(m.name==='driver_color')m.color.copy(c)}
patch(m,paint?'liv':'rim',paint?{uC:uc}:{},s=>{if(paint)s.fragmentShader='uniform vec3 uC;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float red=clamp((diffuseColor.r-max(diffuseColor.g,diffuseColor.b))*4.,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,uC*(diffuseColor.r*1.3),red);`);
s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(.12,.2,.34)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);`)})})};
const brake=g=>{const m=new Basic({color:0}),b=new Mesh(new Plane(.16,.12),m);b.rotation.y=Math.PI;b.position.set(0,.4,-2.42);g.add(b);return m};
/* GPU tyre spray */
const K=mb?40:110,a=[],pos=[];for(let c=0;c<6;c++)for(let i=0;i<K;i++){const s=Math.random();for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){a.push(c,s,x,y);pos.push(0,0,0)}}
const sg=new Geo;sg.setAttribute('position',new Attr(pos,3));sg.setAttribute('a',new Attr(a,4));
const uP={value:new Float32Array(24)},uD={value:new Float32Array(12)},sm=new Basic({transparent:true,depthWrite:false});
patch(sm,'spray',{uP,uD},s=>{s.vertexShader=`attribute vec4 a;uniform vec4 uP[6];uniform vec2 uD[6];uniform float uT;varying vec3 q;
void main(){int i=int(a.x);float t=fract(uT*1.7+a.y*13.),sp=clamp(uP[i].w/60.,0.,1.);vec2 f=uD[i],r=vec2(f.y,-f.x);
float side=(fract(a.y*7.)>.5?.8:-.8)+(fract(a.y*31.)-.5)*(.3+t*2.5);vec3 p=uP[i].xyz;
p.xz+=-f*(1.9+t*11.*sp)+r*side;p.y+=.2+sin(t*2.6)*(.3+fract(a.y*53.))*1.5*sp;
vec4 mv=viewMatrix*vec4(p,1.);mv.xy+=a.zw*(.12+t*.9)*sp;q=vec3(a.zw,(1.-t)*sp*smoothstep(1.5,5.,-mv.z));gl_Position=projectionMatrix*mv;}`;
s.fragmentShader=`varying vec3 q;void main(){float al=max(0.,1.-length(q.xy))*q.z*.16;gl_FragColor=vec4(.45,.55,.7,al);}`});
const spray=new Mesh(sg,sm);spray.frustumCulled=false;T.add(spray);

/* grandstand crowd */
const done=new Set;world.traverse(e=>{const m=e.material,i=m?.map?.image;if(!i||i.width!==256||i.height!==128||done.has(m))return;done.add(m);
const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),R=Math.random,dot=(a,b,r,f)=>{x.fillStyle=f;x.beginPath();x.arc(a,b,r,0,7);x.fill()};
x.fillStyle='#0a0c11';x.fillRect(0,0,1024,512);
for(let y=18;y<512;y+=22){x.fillStyle='#2b313b';x.fillRect(0,y+9,1024,3);for(let a=4;a<1024;a+=8+R()*3){if(a%170<12||R()<.08)continue;const h=R()*360,col=`hsl(${h},${25+R()*40}%,${14+R()*26}%)`,j=R()*3;
x.fillStyle=col;x.fillRect(a-3,y-2+j,7,11);dot(a+.5,y-5+j,2.6,`hsl(22,35%,${18+R()*30}%)`);if(R()<.05)dot(a,y-9,7,col);if(R()<.012)dot(a+3,y,1.3,'#fff')}}
m.map.image=c;m.map.needsUpdate=true;m.emissiveMap=m.map;m.emissive.setScalar(.45);m.needsUpdate=true});
/* trackside LED walls */
world.children.forEach(c=>{const m=c.material;if(c.isInstancedMesh||!c.isMesh||m.metalness!==.5||m.userData.led)return;m.userData.led=1;m.map=null;m.color.set(0x565d68);
patch(m,'led',{},f=>{wpos(f);f.fragmentShader=f.fragmentShader.replace('#include <map_fragment>',`diffuseColor.rgb*=.55+.6*fb(vec2(vU.y*2.,vU.x*3.))-.25*smoothstep(.45,0.,vU.x);`)
.replace('#include <emissivemap_fragment>',`float band=step(.5,vU.x)*step(vU.x,.86),k=mod(floor(vU.y/14.),3.);
vec3 hue=k<1.?vec3(1.,.04,.07):k<2.?vec3(.12,.4,1.):vec3(1.,.5,.05);
float ch=step(.55,fract(vU.y*.35-abs(vU.x-.68)*1.6-uT*.7));
totalEmissiveRadiance+=band*hue*(.12+ch*1.5)*(.8+.2*sin(vU.x*260.));`)})});
/* GPU rain streaks aligned to relative velocity */
const rn=[],rp=[];for(let i=0,n=mb?1800:7000;i<n;i++){const a=Math.random(),b=Math.random(),c=Math.random();for(const[x,y]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){rn.push(a,b,c);rp.push(x,y,0)}}
const rg=new Geo;rg.setAttribute('position',new Attr(rp,3));rg.setAttribute('s',new Attr(rn,3));
const uCv={value:new V3},rm=new Basic({transparent:true,depthWrite:false,side:2});
patch(rm,'rain',{uCv},f=>{f.vertexShader=`attribute vec3 s;uniform float uT;uniform vec3 uCv;varying float al;
void main(){vec3 B=vec3(36.,18.,36.),p=mod(s*B-vec3(-2.,22.,0.)*uT-cameraPosition+B*.5,B)-B*.5+cameraPosition;
vec3 vel=vec3(2.,-22.,0.)-uCv,q=p-vel*.022*position.y,side=normalize(cross(vel,p-cameraPosition));q+=side*position.x*.007;
float d=distance(p,cameraPosition);al=smoothstep(1.2,4.,d)*(1.-smoothstep(9.,18.,d))*(1.-position.y)*.42;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
f.fragmentShader=`varying float al;void main(){gl_FragColor=vec4(.6,.72,.95,al);}`});
const rain=new Mesh(rg,rm);rain.frustumCulled=false;T.add(rain);const last=new V3;let acc=0,cnt=0;const top=Q.getPixelRatio();
/* post: bloom, GTAO, volumetric fog, ACES */
const quad=new Mesh(new Plane(2,2));quad.frustumCulled=false;
const pass=(u,f)=>{const m=new Basic({depthTest:false,depthWrite:false,toneMapped:false});patch(m,f,u,s=>{s.uniforms=Object.assign(s.uniforms,u);s.vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';s.fragmentShader='varying vec2 v;\n'+f});return m};
const bu={t:{value:null},px:{value:[0,0]},th:{value:1}},blur=pass(bu,`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0);for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec3 c=texture2D(t,v+vec2(i,j)*px*1.5).rgb;s+=max(c-th,0.)*exp(-float(i*i+j*j)*.28);}gl_FragColor=vec4(s/10.,1.);}`);
const L=Array.from({length:6},()=>new V3),cu={t:{value:null},tD:{value:null},b1:{value:null},b2:{value:null},tn:{value:[1,1]},L:{value:L},spd:{value:0},ao:{value:0},uT:U.uT};
const comp=pass(cu,`uniform sampler2D t,tD,b1,b2;uniform vec2 tn;uniform vec3 L[6];uniform float ao,uT,spd;
vec3 vp(vec2 u){float z=.08*4000./(4000.-texture2D(tD,u).x*3999.92);return vec3((u*2.-1.)*tn*z,-z);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){vec2 uv=v,g=v*vec2(tn.x/tn.y,1.)*7.,cl=floor(g);float r=hs(cl);
vec2 f=fract(g)-.5-(vec2(hs(cl+3.),hs(cl+7.))-.5)*.6;float drop=step(.86,r)*smoothstep(.13,.04,length(f))*(1.-fract(uT*.22+r*9.));uv-=f*drop*.09;
float z=ao>0.?-vp(uv).z:20.;vec2 dir=(uv-vec2(.5,.55))*spd*smoothstep(3.,18.,z)*.07,ab=(uv-.5)*.0022;vec3 c=vec3(0);
for(int i=0;i<8;i++){vec2 u=uv-dir*float(i)/8.;c+=vec3(texture2D(t,u+ab).r,texture2D(t,u).g,texture2D(t,u-ab).b);}c/=8.;c+=drop*.025;float dist=80.;vec3 ray=normalize(vec3((v*2.-1.)*tn,-1.));
if(ao>0.){vec3 p=vp(v),n=normalize(cross(dFdx(p),dFdy(p)));dist=min(-p.z/-ray.z,400.);
if(-p.z<60.){float occ=0.,rot=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.0058))));
for(int i=0;i<4;i++){float an=(float(i)+rot)*.785;vec2 d=vec2(cos(an),sin(an))*.45/(-p.z*tn*2.);
for(int s=-1;s<=1;s+=2){float hz=0.;for(int j=1;j<=3;j++){vec3 q=vp(v+d*float(s*j)/3.)-p;float l=length(q);hz=max(hz,(dot(q/(l+1e-4),n)-.12)*max(0.,1.-l*l));}occ+=hz;}}
c*=pow(clamp(1.-occ/6.,0.,1.),1.5);}}
for(int i=0;i<6;i++){float t0=dot(ray,L[i]),hh=sqrt(max(dot(L[i],L[i])-t0*t0,.6));c+=vec3(.5,.6,.85)*.11*(atan((dist-t0)/hh)+atan(t0/hh))/hh*exp(-max(t0,0.)*.012);}
c=mix(c,vec3(.025,.035,.06),(1.-exp(-dist*.004))*.55);
c+=texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.8;
for(int i=-7;i<=7;i++)c+=texture2D(b2,v+vec2(float(i)*.017,0.)).rgb*exp(-abs(float(i))*.42)*vec3(.04,.07,.16);
c=aces(c*1.18);c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.12);c+=vec3(-.006,.003,.016)*(1.-c);c=clamp(mix(c,c*c*(3.-2.*c),.22),0.,1.);c=pow(c,vec3(1./2.2));c*=1.-.28*pow(length(v-.5)*1.35,3.);
gl_FragColor=vec4(c+(fract(sin(dot(v+uT,vec2(12.9,78.2)))*43758.5)-.5)/128.,1.);}`);
let W=0,H=0,main,ref,a1,a2,mir,prev=[];
const size=()=>{const w=Q.domElement.width,h=Q.domElement.height;if(w===W&&h===H)return;W=w;H=h;[main,ref,a1,a2].forEach(r=>r?.dispose());
const D=sun.shadow.map?.depthTexture?.constructor,opt={type:1016};main=new RT(w,h,{...opt,samples:mb?0:4});if(D&&!mb){main.depthTexture=new D(w,h)}
ref=new RT(w>>(mb?2:1),h>>(mb?2:1),opt);a1=new RT(w>>2,h>>2,opt);a2=new RT(w>>3,h>>3,opt);U.tR.value=ref.texture;U.uRes.value=[w,h]};
const draw=(m,target)=>{quad.material=m;Q.setRenderTarget(target);Q.render(quad,cam)};
return{
model(src,list){list.forEach(e=>{const g=src.clone(true);dress(g,e.color);e.mesh.add(g);e.hi=g;e.low=e.mesh.material});dress(src,null)},
frame(dt,speed,player,list){U.uT.value+=dt;T.children.forEach(c=>{if(c.isLineSegments)c.visible=false});
uCv.value.copy(cam.position).sub(last).divideScalar(Math.max(dt,.001)).clampLength(0,95);last.copy(cam.position);cu.spd.value=Math.pow(Math.min(1,speed/86),1.5);
acc+=dt;if(++cnt===90){const a=acc/cnt,r=Q.getPixelRatio();if(a>.022&&r>.7)Q.setPixelRatio(Math.max(.7,r-.15));else if(a<.0175&&r<top)Q.setPixelRatio(Math.min(top,r+.1));acc=cnt=0}U.uFill.value=Math.min(1,U.uFill.value+dt/90);
const all=[{mesh:player,v:speed},...list];
all.forEach((e,i)=>{const p=e.mesh.position,r=e.mesh.rotation.y;cars[i]||=brake(e.mesh);const br=e.v<(prev[i]??0)-dt*3;prev[i]=e.v;cars[i].color.setRGB(br?14:1.6,0,0);
uP.value.set([p.x,p.y,p.z,e.v],i*4);uD.value.set([Math.sin(r),Math.cos(r)],i*2);
if(e.hi){const near=p.distanceToSquared(cam.position)<(mb?900:6400);e.hi.visible=near;e.low.visible=!near}});
if(!sun.shadow.map&&Q.shadowMap.enabled)Q.render(T,cam);size();
const y=player.position.y;mir||=cam.clone();mir.copy(cam);const d=cam.getWorldDirection(new V3);mir.position.y=2*y-cam.position.y;mir.lookAt(cam.position.x+d.x,2*y-cam.position.y-d.y,cam.position.z+d.z);mir.updateMatrixWorld();
ground.forEach(g=>g.visible=false);spray.visible=rain.visible=false;const sh=Q.shadowMap.autoUpdate;Q.shadowMap.autoUpdate=false;Q.setRenderTarget(ref);Q.render(T,mir);
Q.shadowMap.autoUpdate=sh;ground.forEach(g=>g.visible=true);spray.visible=rain.visible=true;
Q.setRenderTarget(main);Q.render(T,cam);
bu.t.value=main.texture;bu.px.value=[1/a1.width,1/a1.height];bu.th.value=1.1;draw(blur,a1);
bu.t.value=a1.texture;bu.px.value=[1/a2.width,1/a2.height];bu.th.value=0;draw(blur,a2);
const th=Math.tan(cam.fov*Math.PI/360);cu.tn.value=[th*cam.aspect,th];cu.t.value=main.texture;cu.b1.value=a1.texture;cu.b2.value=a2.texture;cu.tD.value=main.depthTexture;cu.ao.value=main.depthTexture?1:0;
lamps.slice().sort((a,b)=>a.distanceToSquared(cam.position)-b.distanceToSquared(cam.position)).slice(0,6).forEach((l,i)=>{U.uLW.value[i].copy(l);L[i].copy(l).applyMatrix4(cam.matrixWorldInverse)});
draw(comp,null)}}}
