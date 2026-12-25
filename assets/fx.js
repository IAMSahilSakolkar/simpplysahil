const N=`float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.3)*.3+ns(p*5.1)*.15;}\n`;
export default function(o){const{Q,T,cam,world,dome,sun,mobile:mb,track,len,C3}=o,{Mesh,Geo,Attr,Plane,Basic,Std,V3}=C3,
U={uT:{value:0},uFill:{value:.1},tR:{value:null},uLW:{value:Array.from({length:6},()=>new V3)},uRes:{value:[1,1]}},E=T.userData.RT,RT=E.isWebGLCubeRenderTarget?Object.getPrototypeOf(E.constructor):E.constructor,cars=[],ground=[],lamps=[];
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
float pud=smoothstep(.61-uFill*.17,.7-uFill*.13,n)*${k?'.4':'1.'};float dry=smoothstep(.62,.8,fb(q*.047+31.));
float line=${k?'0.':'exp(-pow((vU.x-.5-.16*sin(vU.y*.21))*9.,2.))'};float tyre=${k?'0.':'(exp(-pow((abs(vU.x-.5-.16*sin(vU.y*.21))-.07)*55.,2.)))*ns(q*.7)'};
roughnessFactor=mix(mix(.3,.62,dry),.04,max(pud,line*.55));diffuseColor.rgb*=(.55+.4*fb(q*2.7))*(1.-pud*.12)*(1.-tyre*.55);
float grit=ns(q*38.);diffuseColor.rgb*=mix(.7+.65*grit*grit,1.,pud);diffuseColor.rgb*=1.-.3*step(.68,fb(floor(q*.45)*.37));
#ifdef USE_MAP
vec2 bend=vec2(ns(q*2.+uT*1.3),ns(q*2.3-uT))-.5;diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vMapUv+bend*.018).rgb*diffuse*vec3(.8,.95,1.05),pud);
#endif
`)
.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec2 e=vec2(.03,0),gp=vW.xz*9.;vec2 g=vec2(fb(gp+e.xy)-fb(gp-e.xy),fb(gp+e.yx)-fb(gp-e.yx))*${k===1?'8.':'4.5'}*(1.-smoothstep(.62,.74,fb(vW.xz*.11)))*exp(-length(vViewPosition)*.04);
normal=normalize(normal+(viewMatrix*vec4(g.x+tyre*sin(vW.x*140.)*.22,0,g.y,0)).xyz${k===1?'+(viewMatrix*vec4(0,0,sin(vU.y*50.)*.12,0)).xyz':''});`)
.replace('#include <opaque_fragment>',`vec2 rp=vW.xz*2.2,c=floor(rp);float ph=fract(uT*1.4+h(c)),d=length(fract(rp)-.5);
float ring=sin((d-ph*.5)*45.)*smoothstep(.07,0.,abs(d-ph*.5))*(1.-ph);
vec2 wob=vec2(ns(vW.xz*1.7+uT)-.5,ns(vW.xz*1.9-uT*1.3)-.5)*.022+ring*.05*pud+g*.02;
vec2 su=gl_FragCoord.xy/uRes;su.y=1.-su.y;su+=wob;float bl=roughnessFactor*.025;
vec3 rf=(texture2D(tR,su).rgb*2.+texture2D(tR,su+vec2(0,bl)).rgb+texture2D(tR,su-vec2(0,bl*2.)).rgb)*.25;
float fr=.03+.97*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
outgoingLight+=rf*fr*(1.-roughnessFactor)*(1.15-.2*pud)*(${k===2?'.35':'.8'}+pud*.7+line*.95);
vec2 cp=vW.xz*3.2+vec2(ns(vW.xz*2.+uT),ns(vW.xz*2.-uT))*1.4;float ca=pow(1.-abs(ns(cp+uT*.5)-ns(cp*1.3-uT*.6)),18.)*2.2;outgoingLight+=vec3(.16,.32,.46)*ca*pud;
vec3 Vw=normalize(cameraPosition-vW),wn=normalize((vec4(normal,0.)*viewMatrix).xyz);
for(int i=0;i<6;i++){vec3 l=uLW[i]-vW;float d2=dot(l,l);l/=sqrt(d2);float nh=max(dot(wn,normalize(l+Vw)),0.);
outgoingLight+=vec3(.75,.84,1.)*max(l.y,0.)*(diffuseColor.rgb*55./d2+pow(nh,mix(900.,30.,roughnessFactor))*(1.-roughnessFactor)*260./(d2+60.));}
float mist=smoothstep(8.,110.,length(vViewPosition))*smoothstep(.3,.8,fb(vW.xz*.06+vec2(uT*.5,uT*.2)));outgoingLight=mix(outgoingLight,vec3(.09,.12,.19),mist*.45);
#include <opaque_fragment>`)});
/* translucency for foliage */
const sss=m=>patch(m,'sss',{},s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.8,.35)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.)*1.1;`)});
world.children.forEach((c,i)=>{const m=c.material;if(c.isInstancedMesh){if(m.vertexColors)sss(m);else if(m.map)m.color.setScalar(2.3);return}
if(!c.isMesh||!m.isMeshStandardMaterial)return;const terr=c.geometry.attributes.position.count>1000&&!c.receiveShadow;
if(terr||c.receiveShadow&&m.metalness!==.5){ground.push(c);m.metalness=0;wet(m,i===0?0:m.vertexColors?1:2)}});
dome.material.fog=false;patch(dome.material,'sky',{},s=>{s.vertexShader='varying vec3 vD;\n'+s.vertexShader.replace('#include <fog_vertex>','vD=position;');
s.fragmentShader='varying vec3 vD;uniform float uT;\n'+N+s.fragmentShader.replace('#include <opaque_fragment>',`vec3 d=normalize(vD);vec2 p=d.xz/(abs(d.y)+.18);float c=fb(p*1.6+uT*.025+fb(p*3.-uT*.04));
float fl=step(.95,h(vec2(floor(uT*.35),3.)))*pow(max(0.,sin(fract(uT*.35)*40.)),4.)*(1.-fract(uT*.35));
gl_FragColor=vec4(mix(vec3(.006,.01,.02),vec3(.09,.11,.16),smoothstep(.3,.8,c))+fl*c*c*vec3(.7,.75,1.),1.);float bx=atan(d.z,d.x)-h(vec2(floor(uT*.35),9.))*6.2+3.1+(fb(vec2(d.y*16.,floor(uT*.35)))-.5)*.4;gl_FragColor.rgb+=fl*exp(-abs(bx)*200.)*step(.03,d.y)*vec3(5.,6.,9.);`)});
/* floodlights */
const lm=new Basic({fog:false});lm.color.setRGB(9,9.6,11);const pm=new Std({color:0x222830,metalness:.8,roughness:.35});
for(let s=0,i=0;s<len;s+=55,i++){const v=new V3;track(s,(i%2?1:-1)*13.2,v);const p=new Mesh(new Plane(.22,11),pm);p.position.set(v.x,v.y+5.5,v.z);const l=new Mesh(new Plane(1.8,.55),lm);l.position.set(v.x,v.y+11,v.z);const a=track(s,0,new V3);p.rotation.y=l.rotation.y=Math.atan2(a.x-v.x,a.z-v.z);world.add(p,l);lamps.push(l.position)}
sun.shadow.mapSize.set(mb?2048:4096,mb?2048:4096);sun.shadow.radius=7;sun.intensity=2.6;
/* extra trackside assets */
{const{Cyl,Tor,Inst,Obj}=C3,o3=new Obj,at=(s,d,y)=>{const h=track(s,d,o3.position);o3.position.y+=y;o3.rotation.set(0,h,0);return h};
const bulk=(geo,mat,n,f)=>{const m=new Inst(geo,mat,n);for(let i=0;i<n;i++){f(i);o3.updateMatrix();m.setMatrixAt(i,o3.matrix)}world.add(m);return m};
/* tyre barriers */
const n=Math.floor(len/6);for(let k=0;k<3;k++)bulk(new Tor(.42,.2,8,14).rotateX(Math.PI/2),new Std({color:k===1?0xc01020:0x14161a,roughness:.25,metalness:.2}),n*2,i=>at((i>>1)*6,(i&1?1:-1)*12.4,.2+k*.38));
/* volumetric light cones */
const cm=new Basic({transparent:true,depthWrite:false,blending:2,side:2,fog:false});
patch(cm,'cone',{},s=>{wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float a=pow(vU.y,1.6)*(.55+.45*ns(vec2(vU.x*40.,vU.y*9.+uT*5.)))*smoothstep(3.,14.,distance(vW,cameraPosition));gl_FragColor=vec4(.45,.58,.9,a*.11);`)});
const cg=new Cyl(.35,4.5,11,24,1,true);lamps.forEach(l=>{const c=new Mesh(cg,cm);c.position.set(l.x,l.y-5.5,l.z);world.add(c)});
/* neon arches */
const steel=new Std({color:0x1a1f28,metalness:.9,roughness:.25});
[0xff1430,0x18b4ff,0xffa010,0xb430ff].forEach((col,i)=>{const s=len*(i*.25+.13),neon=new Basic({fog:false});neon.color.set(col).multiplyScalar(5);
for(const d of[-12,12]){at(s,d,3.6);for(const[w,m,z]of[[.5,steel,0],[.1,neon,-.3]]){const p=new Mesh(new Cyl(w/2,w/2,7.2,8),m);p.position.copy(o3.position);p.position.y+=z*.1;world.add(p)}}
const h=at(s,0,7.3);for(const[y,t,m]of[[0,.5,steel],[-.35,.09,neon],[.35,.09,neon]]){const b=new Mesh(new Cyl(t,t,24.5,8).rotateZ(Math.PI/2),m);b.position.copy(o3.position);b.position.y+=y;b.rotation.y=h;world.add(b)}});
/* backlit waving flags (translucency) */
const fm=new Std({color:0xd0182c,side:2,roughness:.6});patch(fm,'flag',{},s=>{wpos(s);s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
transformed.z+=sin(uv.x*7.-uT*6.)*.28*uv.x;`);
s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*(.35+.5*pow(.5+.5*sin(vU.x*7.-uT*6.),3.));`)});
const nf=Math.floor(len/28);bulk(new Plane(1.9,1.1,16,4).translate(.95,0,0),fm,nf,i=>at(i*28+9,(i%2?1:-1)*11.6,3.4));
bulk(new Cyl(.04,.04,4,6),steel,nf,i=>at(i*28+9,(i%2?1:-1)*11.6,2));
/* catch fence */
const wire=new Std({color:0x3c4350,metalness:.8,roughness:.3,side:2});patch(wire,'fence',{},s=>{wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`if(fract((vU.x*6.+vU.y*2.6)*3.)>.045&&fract((vU.x*6.-vU.y*2.6)*3.)>.045&&vU.y<.96)discard;`)});
const nw=Math.floor(len/6);bulk(new Plane(6.1,2.6),wire,nw*2,i=>{const h=at((i>>1)*6,(i&1?1:-1)*13.7,2.3);o3.rotation.y=h+Math.PI/2});
bulk(new Cyl(.06,.06,3.8,6),steel,nw*2,i=>at((i>>1)*6,(i&1?1:-1)*13.7,1.9));
/* marshal posts with strobes */
const amber=new Basic({fog:false}),np=Math.floor(len/110);bulk(new Cyl(.9,.9,1.3,10),new Std({color:0xe86a10,roughness:.4}),np,i=>at(i*110+60,-12.9,.65));
bulk(new Cyl(.16,.16,.3,8),amber,np,i=>at(i*110+60,-12.9,2.2));amber.onBeforeRender=()=>amber.color.setRGB(9,4.5,0).multiplyScalar(Math.sin(U.uT.value*9)>0?1:.05);
/* pit complex and giant screens */
const glass=new Std({color:0x10151f,metalness:.9,roughness:.12});patch(glass,'pit',{},s=>{wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`vec2 w=vec2((vW.x+vW.z)*.8,vW.y*1.1),c=floor(w),f=fract(w);totalEmissiveRadiance+=step(.08,f.x)*step(.2,f.y)*step(.62,h(c))*mix(vec3(1.,.72,.4),vec3(.45,.7,1.),step(.75,h(c+4.)))*(.15+.3*h(c+9.))+step(.93,fract(vW.y*.28))*vec3(.9,.02,.05);`)});
for(let i=-4;i<=4;i++){const hd=at(i*11,23,2),b=new Mesh(new Cyl(7.4,7.4,13,4,1).rotateY(Math.PI/4),glass);b.position.copy(o3.position);b.rotation.y=hd;world.add(b)}
const scr=new Basic({fog:false,side:2});patch(scr,'screen',{},s=>{wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float b=step(.5,fract(vU.x*6.-uT*.8+vU.y*1.5));vec3 c=mix(vec3(.9,.02,.08),vec3(.02,.2,.9),b)*(1.+.8*step(.86,vU.y));c*=.75+.25*sin(vU.y*300.);gl_FragColor=vec4(c*1.1,1.);`)});
[.2,.45,.7,.92].forEach((k,i)=>{const d=i%2?17:-17,hd=at(len*k,d,7),m=new Mesh(new Plane(10,5),scr);m.position.copy(o3.position);m.rotation.y=hd+Math.PI*.85;world.add(m)});
/* alpine skyline with village lights */
const c0=new V3,v0=new V3,pts=[];for(let s=0;s<len;s+=40){track(s,0,v0);pts.push(v0.clone());c0.add(v0)}c0.divideScalar(pts.length);const rad=Math.min(1800,Math.max(...pts.map(p=>p.distanceTo(c0)))+420);
[[rad,230,0x07101c],[rad+420,380,0x101c30]].forEach(([rr,ht,col],k)=>{const geo=new Cyl(rr,rr,1,180,1,true),p=geo.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i));p.setY(i,p.getY(i)>0?ht*(.55+.25*Math.sin(a*5+k*2)+.14*Math.sin(a*13+k)+.07*Math.sin(a*41)):-90)}
const m=new Mesh(geo,new Basic({color:col,side:1,fog:false}));m.position.set(c0.x,c0.y,c0.z);world.add(m)});
bulk(new Plane(3,2),new Basic({color:0xffc878,fog:false,side:2}),260,i=>{const a=i*2.39996,y=(i*37%70);o3.position.set(c0.x+Math.cos(a)*(rad-8),c0.y+y,c0.z+Math.sin(a)*(rad-8));o3.rotation.set(0,-a-Math.PI/2,0)});
/* see-through pools with planar reflection */
const water=new Basic({transparent:true,depthWrite:false,toneMapped:false});patch(water,'pool',{},s=>{wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`vec2 w=vW.xz,wv=vec2(ns(w*1.6+uT),ns(w*1.9-uT*1.2))-.5;vec2 c=floor(w*1.8);float ph=fract(uT*1.6+h(c)),dd=length(fract(w*1.8)-.5),rg=smoothstep(.05,0.,abs(dd-ph*.5))*(1.-ph);
vec2 su=gl_FragCoord.xy/uRes;su.y=1.-su.y;vec3 rf=texture2D(tR,su+wv*.03+rg*.01).rgb;float fr=.06+.94*pow(1.-clamp(normalize(cameraPosition-vW).y,0.,1.),4.);
float ca=pow(1.-abs(ns(w*3.+wv*2.+uT*.5)-ns(w*3.9-uT*.6)),16.);float edge=smoothstep(.5,.3,length(vU-.5)+(fb(w)-.5)*.25);
gl_FragColor=vec4(rf*1.3+vec3(.1,.3,.4)*ca+rg*.35,edge*clamp(.12+fr*.7+ca*.3+rg*.4,0.,.85));`)});
ground.push(bulk(new Plane(3.4,11).rotateX(-Math.PI/2),water,Math.floor(len/34),i=>at(i*34+17,(i%2?1:-1)*10.2,.04)));
const tent=new Std({color:0xf2e6d0,side:2,roughness:.6});patch(tent,'tent',{},s=>{wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vec3(1.,.55,.2)*(.25+1.1*pow(1.-vU.y,2.))*(.8+.2*step(.5,fract(vU.x*8.)));`)});
const nt=Math.floor(len/90);bulk(new Cyl(.05,2.4,1.5,8,1,true),tent,nt,i=>at(i*90+30,(i%2?1:-1)*15.6,3));bulk(new Cyl(.07,.07,5,6),steel,nt,i=>at(i*90+30,(i%2?1:-1)*15.6,0));
world.children.forEach(m=>{if(m.isInstancedMesh&&m.material!==water&&m.material!==amber&&m.material.isMeshStandardMaterial)m.castShadow=true})}
/* cars: fresnel rim, team livery, brake lamp */
const dress=(root,col)=>{root.traverse(e=>{if(!e.isMesh)return;e.castShadow=true;let m=e.material;const paint=col!=null&&/paints|carbon1_white|generics|driver_color/.test(m.name);if(col!=null)m=e.material=m.clone();if(!m.isMeshStandardMaterial)return;m.envMapIntensity=1.8;if(!/tyre|black/.test(m.name))m.roughness*=.7;
let uc;if(paint){const c=new m.color.constructor(col);uc={value:c};if(m.name==='driver_color')m.color.copy(c)}
patch(m,paint?'liv':'rim',paint?{uC:uc}:{},s=>{if(paint)s.fragmentShader='uniform vec3 uC;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float red=clamp((diffuseColor.r-max(diffuseColor.g,diffuseColor.b))*4.,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,uC*(diffuseColor.r*1.3),red);`);
s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(.22,.38,.7)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);`)})})};
const brake=g=>{const m=new Basic({color:0}),b=new Mesh(new Plane(.16,.12),m);b.rotation.y=Math.PI;b.position.set(0,.4,-2.42);g.add(b);return m};
/* GPU tyre spray */
const K=mb?60:240,a=[],pos=[];for(let c=0;c<6;c++)for(let i=0;i<K;i++){const s=Math.random();for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){a.push(c,s,x,y);pos.push(0,0,0)}}
const sg=new Geo;sg.setAttribute('position',new Attr(pos,3));sg.setAttribute('a',new Attr(a,4));
const uP={value:new Float32Array(24)},uD={value:new Float32Array(12)},sm=new Basic({transparent:true,depthWrite:false});
patch(sm,'spray',{uP,uD},s=>{s.vertexShader=`attribute vec4 a;uniform vec4 uP[6];uniform vec2 uD[6];uniform float uT;varying vec3 q;
void main(){int i=int(a.x);float t=fract(uT*1.7+a.y*13.),sp=clamp(uP[i].w/60.,0.,1.);vec2 f=uD[i],r=vec2(f.y,-f.x);
float side=(fract(a.y*7.)>.5?.8:-.8)+(fract(a.y*31.)-.5)*(.3+t*2.5);vec3 p=uP[i].xyz;
p.xz+=-f*(1.9+t*11.*sp)+r*side;p.y+=.2+sin(t*2.6)*(.3+fract(a.y*53.))*1.5*sp;
vec4 mv=viewMatrix*vec4(p,1.);mv.xy+=a.zw*(.14+t*1.35)*sp;q=vec3(a.zw,(1.-t)*sp*smoothstep(1.5,5.,-mv.z));gl_Position=projectionMatrix*mv;}`;
s.fragmentShader=`varying vec3 q;void main(){float d=length(q.xy),al=(smoothstep(1.,.7,d)*(.25+.75*d*d*d))*q.z*.17;gl_FragColor=vec4(.45,.55,.7,al);}`});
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
const rn=[],rp=[];for(let i=0,n=mb?2600:11000;i<n;i++){const a=Math.random(),b=Math.random(),c=Math.random();for(const[x,y]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){rn.push(a,b,c);rp.push(x,y,0)}}
const rg=new Geo;rg.setAttribute('position',new Attr(rp,3));rg.setAttribute('s',new Attr(rn,3));
const uCv={value:new V3},rm=new Basic({transparent:true,depthWrite:false,side:2});
patch(rm,'rain',{uCv},f=>{f.vertexShader=`attribute vec3 s;uniform float uT;uniform vec3 uCv;varying float al,ex;
void main(){vec3 B=vec3(36.,18.,36.),p=mod(s*B-vec3(-2.,22.,0.)*uT-cameraPosition+B*.5,B)-B*.5+cameraPosition;
vec3 vel=vec3(2.,-22.,0.)-uCv,q=p-vel*.022*position.y,side=normalize(cross(vel,p-cameraPosition));q+=side*position.x*.01;ex=position.x;
float d=distance(p,cameraPosition);al=smoothstep(1.2,4.,d)*(1.-smoothstep(9.,18.,d))*(1.-position.y)*.42;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
f.fragmentShader=`varying float al,ex;void main(){float e=abs(ex),a=al*(.08+.9*e*e*e)+al*smoothstep(.25,0.,abs(ex+.4))*.7;gl_FragColor=vec4(.75,.86,1.,a);}`});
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
vec2 f=fract(g)-.5-(vec2(hs(cl+3.),hs(cl+7.))-.5)*.6;float drop=step(.8,r)*smoothstep(.13,.04,length(f))*(1.-fract(uT*.22+r*9.));uv-=f*drop*.17;
float z=ao>0.?-vp(uv).z:20.;vec2 dir=(uv-vec2(.5,.55))*spd*smoothstep(3.,18.,z)*.07,ab=(uv-.5)*.0007;vec3 c=vec3(0);
for(int i=0;i<8;i++){vec2 u=uv-dir*float(i)/8.;c+=vec3(texture2D(t,u+ab).r,texture2D(t,u).g,texture2D(t,u-ab).b);}c/=8.;c+=drop*.07;float dist=80.;vec3 ray=normalize(vec3((v*2.-1.)*tn,-1.));
if(ao>0.){vec3 p=vp(v),n=normalize(cross(dFdx(p),dFdy(p)));dist=min(-p.z/-ray.z,400.);
if(-p.z<60.){float occ=0.,rot=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.0058))));
for(int i=0;i<6;i++){float an=(float(i)+rot)*.524;vec2 d=vec2(cos(an),sin(an))*.7/(-p.z*tn*2.);
for(int s=-1;s<=1;s+=2){float hz=0.;for(int j=1;j<=3;j++){vec3 q=vp(v+d*float(s*j)/3.)-p;float l=length(q);hz=max(hz,(dot(q/(l+1e-4),n)-.12)*max(0.,1.-l*l));}occ+=hz;}}
c*=pow(clamp(1.-occ/9.,0.,1.),2.7);}}
for(int i=0;i<6;i++){float t0=dot(ray,L[i]),hh=sqrt(max(dot(L[i],L[i])-t0*t0,.6));c+=vec3(.5,.6,.85)*.18*(atan((dist-t0)/hh)+atan(t0/hh))/hh*exp(-max(t0,0.)*.012);}
c=mix(c,vec3(.025,.035,.06),(1.-exp(-dist*.006))*.6);
c+=texture2D(b1,v).rgb*.65+texture2D(b2,v).rgb*.85;
for(int i=-7;i<=7;i++)c+=texture2D(b2,v+vec2(float(i)*.017,0.)).rgb*exp(-abs(float(i))*.42)*vec3(.04,.07,.16);
c=aces(c*1.08);c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.12);c+=vec3(-.006,.003,.016)*(1.-c);c=clamp(mix(c,c*c*(3.-2.*c),.34),0.,1.);c*=mix(vec3(.9,1.02,1.12),vec3(1.1,1.,.9),smoothstep(.2,.8,dot(c,vec3(.33))));c=pow(c,vec3(1./2.2));c*=1.-.28*pow(length(v-.5)*1.35,3.);
gl_FragColor=vec4(c+(fract(sin(dot(v+uT,vec2(12.9,78.2)))*43758.5)-.5)/128.,1.);}`);
let W=0,H=0,main,ref,a1,a2,mir,prev=[];
const size=()=>{const w=Q.domElement.width,h=Q.domElement.height;if(w===W&&h===H)return;W=w;H=h;[main,ref,a1,a2].forEach(r=>r?.dispose());
const D=sun.shadow.map?.depthTexture?.constructor,opt={type:1016};main=new RT(w,h,{...opt,samples:mb?0:4});if(D){main.depthTexture=new D(w,h)}
ref=new RT(w>>(mb?2:1),h>>(mb?2:1),opt);a1=new RT(w>>2,h>>2,opt);a2=new RT(w>>3,h>>3,opt);U.tR.value=ref.texture;U.uRes.value=[w,h]};
const draw=(m,target)=>{quad.material=m;Q.setRenderTarget(target);Q.render(quad,cam)};
return{
model(src,list){list.forEach(e=>{const g=src.clone(true);dress(g,e.color);e.mesh.add(g);e.hi=g;e.low=e.mesh.material});dress(src,null)},
frame(dt,speed,player,list){U.uT.value+=dt;T.children.forEach(c=>{if(c.isLineSegments)c.visible=false});
uCv.value.copy(cam.position).sub(last).divideScalar(Math.max(dt,.001)).clampLength(0,95);last.copy(cam.position);cu.spd.value=Math.pow(Math.min(1,speed/86),1.5);
acc+=dt;if(++cnt===90){const a=acc/cnt,r=Q.getPixelRatio();if(a>.022&&r>.7)Q.setPixelRatio(Math.max(.7,r-.15));else if(a<.0175&&r<top)Q.setPixelRatio(Math.min(top,r+.1));acc=cnt=0}U.uFill.value=Math.min(1,U.uFill.value+dt/50);
const all=[{mesh:player,v:speed},...list];
all.forEach((e,i)=>{const p=e.mesh.position,r=e.mesh.rotation.y;cars[i]||=brake(e.mesh);const br=e.v<(prev[i]??0)-dt*3;prev[i]=e.v;cars[i].color.setRGB(br?14:1.6,0,0);
uP.value.set([p.x,p.y,p.z,e.v],i*4);uD.value.set([Math.sin(r),Math.cos(r)],i*2);
if(e.hi){const near=p.distanceToSquared(cam.position)<(mb?900:6400);e.hi.visible=near;e.low.visible=!near}});
if(!sun.shadow.map&&Q.shadowMap.enabled)Q.render(T,cam);size();
const y=player.position.y;mir||=cam.clone();mir.copy(cam);const d=cam.getWorldDirection(new V3);mir.position.y=2*y-cam.position.y;mir.lookAt(cam.position.x+d.x,2*y-cam.position.y-d.y,cam.position.z+d.z);mir.updateMatrixWorld();
ground.forEach(g=>g.visible=false);spray.visible=rain.visible=false;const sh=Q.shadowMap.autoUpdate;Q.shadowMap.autoUpdate=false;Q.setRenderTarget(ref);Q.render(T,mir);
Q.shadowMap.autoUpdate=sh;ground.forEach(g=>g.visible=true);spray.visible=rain.visible=true;
Q.setRenderTarget(main);Q.render(T,cam);
bu.t.value=main.texture;bu.px.value=[1/a1.width,1/a1.height];bu.th.value=1.15;draw(blur,a1);
bu.t.value=a1.texture;bu.px.value=[1/a2.width,1/a2.height];bu.th.value=0;draw(blur,a2);
const th=Math.tan(cam.fov*Math.PI/360);cu.tn.value=[th*cam.aspect,th];cu.t.value=main.texture;cu.b1.value=a1.texture;cu.b2.value=a2.texture;cu.tD.value=main.depthTexture;cu.ao.value=main.depthTexture?1:0;
lamps.slice().sort((a,b)=>a.distanceToSquared(cam.position)-b.distanceToSquared(cam.position)).slice(0,6).forEach((l,i)=>{U.uLW.value[i].copy(l);L[i].copy(l).applyMatrix4(cam.matrixWorldInverse)});
draw(comp,null)}}}
