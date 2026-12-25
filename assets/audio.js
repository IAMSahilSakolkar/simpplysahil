let c,out,music,fx,nz,E,R,last=0,prev={},step=0,next=0,timer,musicOn=true;
export let meter;
const BPM=128,S16=60/BPM/4,ROOT=[45,41,48,43],CH=[[0,3,7],[0,4,7],[0,4,7],[0,4,7]],hz=n=>440*2**((n-69)/12);
const G=(v,to)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g};
const F=(type,f,q,to)=>{const n=c.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n};
function env(node,t,peak,dur,att=.004){node.gain.setValueAtTime(.0001,t);node.gain.exponentialRampToValueAtTime(peak,t+att);node.gain.exponentialRampToValueAtTime(.0001,t+dur)}
function tone(type,f,t,dur,vol,to,f2,cut){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);env(g,t,vol,dur);g.connect(cut?F('lowpass',cut,4,to):to);o.connect(g);o.start(t);o.stop(t+dur+.05)}
function noise(t,dur,vol,type,f,to,f2,att){const s=c.createBufferSource(),g=c.createGain(),fl=F(type,f,1.2,g);s.buffer=nz;s.loop=true;if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);env(g,t,vol,dur,att);g.connect(to);s.connect(fl);s.start(t,Math.random());s.stop(t+dur+.05)}
function loop(type,f,q){const s=c.createBufferSource(),g=G(0,fx),fl=F(type,f,q,g);s.buffer=nz;s.loop=true;s.connect(fl);s.start();return{g,fl}}
function init(){
 c=new AudioContext();const comp=c.createDynamicsCompressor();meter=c.createAnalyser();out=G(0,comp);comp.connect(meter);meter.connect(c.destination);
 music=G(.55,out);fx=G(.9,out);nz=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 /* echo for the lead */const dl=c.createDelay(1),fb=G(.35,dl);dl.delayTime.value=S16*3;dl.connect(fb);dl.connect(music);E={echo:dl};
 /* engine: three oscillators through distortion */
 const eg=G(0,fx),lp=F('lowpass',900,3,eg),ws=c.createWaveShaper(),cur=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cur[i]=Math.tanh(3.5*x)}ws.curve=cur;ws.connect(lp);
 E.os=[['sawtooth',1,.5],['square',.5,.45],['sawtooth',2.01,.2]].map(([type,m,v])=>{const o=c.createOscillator();o.type=type;o.connect(G(v,ws));o.start();return[o,m]});E.g=eg;E.lp=lp;
 R={rain:loop('highpass',2600,.5),wind:loop('lowpass',500,.7),tyre:loop('bandpass',1500,9)};
 const wake=()=>c.resume();addEventListener('keydown',e=>{wake();if(e.code==='KeyM')musicOn=!musicOn});addEventListener('pointerdown',wake);
}
function seq(t,i,race){const bar=Math.floor(i/16)%4,s=i%16,root=ROOT[bar];
 if(s===0)CH[bar].forEach(n=>[-.08,.08].forEach(d=>tone('sawtooth',hz(root+12+n+d),t,S16*16,.035,music,0,1100)));
 if(!race){if(s%4===0)tone('sine',90,t,.25,.3,music,40);return}
 if(s%4===0){tone('sine',160,t,.3,.9,music,42);music.gain.setValueAtTime(.3,t);music.gain.linearRampToValueAtTime(.55,t+S16*2.5)}
 if(s%8===4){noise(t,.18,.4,'bandpass',1800,music);tone('triangle',220,t,.12,.25,music,110)}
 noise(t,s%4===2?.09:.03,s%4===2?.16:.08,'highpass',8000,music);
 if(s%4!==0)tone('sawtooth',hz(root-12+(s%8===7?12:0)),t,S16*.9,.22,music,0,650);
 tone('square',hz(root+24+CH[bar][[0,1,2,1][s%4]]+(s>7?12:0)),t,S16*.8,.045,music,0,2600);
 if(Math.floor(i/64)%2){const m={0:7,3:10,6:12,10:10,12:7}[s];if(m!==undefined){tone('sawtooth',hz(root+24+m),t,S16*2.4,.09,music,0,3200);tone('sawtooth',hz(root+24+m),t,S16*2,.05,E.echo,0,2400)}}}
export function S(s){
 if(!c){if(!s.on)return;init()}
 const t=c.currentTime,set=(p,v,k=.05)=>p.setTargetAtTime(v,t,k),race=s.p==='racing';
 set(out.gain,s.on?.8:0);clearTimeout(timer);timer=setTimeout(()=>out.gain.setTargetAtTime(0,c.currentTime,.05),300);
 if(!s.on){prev={};return}
 const f=48+s.r*215;E.os.forEach(([o,m])=>set(o.frequency,f*m,.03));set(E.lp.frequency,500+s.r*(s.gas?3200:1500));set(E.g.gain,s.p==='finished'?.05:.11+(s.gas?.07:0));
 set(R.rain.g.gain,.07,.3);set(R.wind.g.gain,Math.min(.5,s.v/160));set(R.wind.fl.frequency,300+s.v*14);
 set(R.tyre.g.gain,s.dr?.5:0,.08);set(R.tyre.fl.frequency,1100+Math.min(s.dt,3)*350+Math.sin(t*23)*90);
 if(musicOn){if(next<t)next=t+.05;while(next<t+.25){seq(next,step++,race);next+=S16}}
 if(s.G>(prev.G||0)&&s.p==='lights')tone('square',440,t,.22,.25,fx,0,2000);
 if(race&&prev.p==='lights'){tone('square',880,t,.6,.3,fx,0,3000);noise(t,1.4,.5,'lowpass',6000,fx,200);step=0;next=t+.02}
 if(s.dr&&!prev.dr)noise(t,.2,.3,'bandpass',900,fx,2400);
 if(s.dr&&Math.floor(s.dt+.4)>Math.floor((prev.dt||0)+.4)&&s.dt<3.2)tone('triangle',hz(76+Math.floor(s.dt+.4)*4),t,.18,.25,fx);
 if(race&&s.gear>(prev.gear||0)&&s.gear>1)noise(t,.09,.35,'lowpass',900,fx);
 if(s.msg&&s.msg!==prev.msg){if(s.msg.includes('TURBO')){noise(t,.9,.8,'bandpass',300,fx,5000,.05);tone('sawtooth',80,t,.8,.3,fx,640,2500);tone('sine',120,t,.5,.8,fx,35)}
  else if(s.msg==='CONTACT'){noise(t,.25,.9,'lowpass',1400,fx,100);tone('sine',110,t,.3,.9,fx,30)}
  else if(/START|SWITCH|FLICK/.test(s.msg))[0,4,7,12].forEach((n,i)=>tone('square',hz(72+n),t+i*.05,.18,.14,fx,0,4000))}
 if(s.party&&!prev.party)[0,4,7,12,7,12,16].forEach((n,i)=>{tone('sawtooth',hz(60+n),t+i*.14,i>5?1.2:.22,.25,fx,0,3500);tone('square',hz(72+n),t+i*.14,i>5?1.2:.22,.1,fx,0,5000);noise(t+i*.3,.5,.3,'highpass',3000,fx)});
 if(race&&Math.random()<.0012)noise(t,2.8,.7,'lowpass',420,fx,60,.15);
 prev={p:s.p,G:s.G,dr:s.dr,dt:s.dt,gear:s.gear,msg:s.msg,party:s.party};
}
