const $=id=>document.getElementById(id), KM=AU/149597870.7;
// ---- Sun, planets, Moon: real radius (km), IAU pole (RA, Dec), spin angle and rate, smallest size on screen ----
const BODY={Sun:[695700,286.13,63.87,84.176,14.1844,9],Mercury:[2440,281.01,61.41,329.55,6.1385,2.6],Venus:[6052,272.76,67.16,160.2,-1.48137,3.6],Earth:[6371,0,90,190.147,360.9856235,3.8],Moon:[1737,269.99,66.54,38.32,13.17635815,1.6],Mars:[3390,317.68,52.89,176.63,350.891982,3.2],Jupiter:[69911,268.06,64.5,284.95,870.536,7],Saturn:[58232,40.59,83.54,38.9,810.7939,6],Uranus:[25362,257.31,-15.18,203.81,-501.16009,4.6],Neptune:[24622,299.36,43.46,253.18,536.31285,4.6]};
COL.Moon='#B9BFCC';
Object.assign(COL,{Ceres:'#A9A49C',Pluto:'#D9BE9C',Haumea:'#DCE3F5',Makemake:'#D0876A',Eris:'#E4E6EC'});
// dwarf planets: radius, pole, spin (the poles of Makemake and Eris are not well known)
Object.assign(BODY,{Ceres:[469.7,291.43,66.76,170.65,952.1532,2.2],Pluto:[1188.3,132.99,-6.16,302.695,56.3625225,2.8],Haumea:[772,282.6,-13,0,2206.7,2.4],Makemake:[715,270,60,0,378.5,2.4],Eris:[1163,270,60,0,22.805,2.6]});
const DWARFS=['Ceres','Pluto','Haumea','Makemake','Eris'];for(const o of planets)if(DWARFS.includes(o.n))o.t='dwarf planet';
// major moons: parent, orbit km, radius km, pole RA/Dec, spin angle and rate, colour. All are tidally locked, so the IAU spin angle also gives their place in orbit
const MOONS={Phobos:['Mars',9376,11.1,317.68,52.9,35.06,1128.844585,'#9A8878'],Deimos:['Mars',23463,6.2,316.65,53.52,79.41,285.161897,'#A8998A'],
Io:['Jupiter',421800,1821.6,268.05,64.5,200.39,203.4889538,'#E8D06A'],Europa:['Jupiter',671100,1560.8,268.08,64.51,36.022,101.3747235,'#E2D6BE'],Ganymede:['Jupiter',1070400,2634.1,268.2,64.57,44.064,50.3176081,'#B5A794'],Callisto:['Jupiter',1882700,2410.3,268.72,64.83,259.51,21.5710715,'#8C8172'],
Enceladus:['Saturn',238040,252.1,40.66,83.52,6.32,262.7318996,'#F2F6FA'],Dione:['Saturn',377400,561.4,40.66,83.52,357.6,131.5349316,'#CFCFCB'],Rhea:['Saturn',527100,763.8,40.38,83.55,235.16,79.6900478,'#C8C4BC'],Titan:['Saturn',1221870,2574.7,39.4827,83.4279,186.5855,22.5769768,'#E3A64E'],Iapetus:['Saturn',3560850,734.5,318.16,75.03,355.2,4.5379572,'#B7AA94'],
Miranda:['Uranus',129900,235.8,257.43,-15.08,30.7,-254.6906892,'#BFC3C6'],Ariel:['Uranus',190900,578.9,257.43,-15.1,156.22,-142.8356681,'#CDCBC6'],Umbriel:['Uranus',266000,584.7,257.43,-15.1,108.05,-86.8688923,'#85868A'],Titania:['Uranus',436300,788.4,257.43,-15.1,77.74,-41.3514316,'#BDB3A8'],Oberon:['Uranus',583500,761.4,257.43,-15.1,6.77,-26.7394932,'#A89C94'],
Proteus:['Neptune',117647,210,299.27,42.91,93.38,320.7654228,'#8B8883'],Triton:['Neptune',354759,1353.4,299.36,41.17,296.53,-61.2572637,'#E3CFC4'],Charon:['Pluto',19596,606,132.99,-6.16,122.695,56.3625225,'#A9A5A0']};
const moon={n:'Moon',t:'moon',p:[0,0,0],col:COL.Moon,parent:planets[2],a:384400*KM,days:27.32};
const moons=[moon];for(const n in MOONS){const m=MOONS[n];BODY[n]=[m[2],m[3],m[4],m[5],m[6],1.7];moons.push({n,t:'moon',p:[0,0,0],col:m[7],parent:planets.find(o=>o.n===m[0]),a:m[1]*KM,days:Math.abs(360/m[6])})}
for(const m of moons)(m.parent.moons||(m.parent.moons=[])).push(m);
const worlds=[sun,...planets,...moons];
const crossp=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dotp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
for(const o of worlds){const [km,ra,de,w0,w1,min]=BODY[o.n];o.R=km*KM;o.min=min;o.w0=w0;o.w1=w1;o.pole=eq(ra/15,de,1);o.node=eq(ra/15+6,0,1);o.east=crossp(o.pole,o.node)}
const all=[...worlds,...DSO,...named];
// ---- planet surfaces: Earth's land is real, the rest are painted from noise ----
const LAND=Uint8Array.from(atob('__LAND__'),c=>c.charCodeAt(0));
const land=(lat,lon)=>{const x=Math.floor(((lon/rad+540)%360)),y=Math.min(179,Math.floor(90-lat/rad)),i=y*360+x;return LAND[i>>3]>>(7-(i&7))&1};
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;const s=t=>t*t*(3-2*t),a=s(x),b=s(y),c=s(z),l=(p,q,t)=>p+(q-p)*t;
 return l(l(l(hash(i,j,k),hash(i+1,j,k),a),l(hash(i,j+1,k),hash(i+1,j+1,k),a),b),l(l(hash(i,j,k+1),hash(i+1,j,k+1),a),l(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c)}
const fbm=(x,y,z)=>noise(x,y,z)*.55+noise(x*2.1,y*2.1,z*2.1)*.3+noise(x*4.3,y*4.3,z*4.3)*.15;
const mix=(a,b,t)=>{t=t<0?0:t>1?1:t;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
const PAINT={
 Sun:(x,y,z)=>mix([255,150,50],[255,226,150],fbm(x*9,y*9,z*9)*1.5-.2),
 Mercury:(x,y,z)=>mix([92,88,88],[186,178,170],fbm(x*6,y*6,z*6)*1.6-.3),
 Venus:(x,y,z)=>mix([196,150,88],[246,228,184],fbm(x*2+z*2,y*2,z*6)*1.5-.2),
 Earth:(x,y,z,la,lo)=>{const n=fbm(x*4,y*4,z*4),a=Math.abs(la)/rad;let c=land(la,lo)?(a>68||la/rad<-60?[232,240,246]:mix([58,104,62],[186,160,104],(a>12&&a<33?.75:.1)+(n-.5)*1.1)):mix([14,44,98],[30,84,150],n);const k=fbm(x*3+9,y*3,z*6);return mix(c,[240,245,250],(k-.56)*5)},
 Moon:(x,y,z)=>mix([112,112,116],[204,202,198],fbm(x*3,y*3,z*3)*2-.5),
 Mars:(x,y,z,la)=>Math.abs(la)/rad>80-fbm(x*5,y*5,z*5)*8?[238,232,226]:mix([112,56,38],[216,124,74],fbm(x*3,y*3,z*3)*1.9-.45),
 Jupiter:(x,y,z,la,lo)=>{const w=la+(fbm(x*4,y*4,z*9)-.5)*.13,b=.5+.32*Math.sin(w*17)+.22*Math.sin(w*31+1);const c=mix([164,108,72],[240,222,190],b),g=((lo+7)%6.2832-3.5)/.2,h=(la+.38)/.11,e=g*g+h*h;return e<1?mix([196,84,54],[222,140,100],e):c},
 Ceres:(x,y,z,la,lo)=>Math.hypot(la-.345,lo+2.11)<.05?[250,250,245]:mix([72,70,68],[150,145,138],fbm(x*5,y*5,z*5)*1.8-.4),
 Pluto:(x,y,z,la,lo)=>{const w=Math.abs(lo)>1.6?Math.abs(lo)-Math.PI:9,h=Math.hypot(w/.42,(la-.35)/.42),n=fbm(x*4,y*4,z*4);return h<1+n*.3?[240,226,204]:Math.abs(la)<.28&&n>.4?mix([84,46,34],[140,92,66],n):mix([150,116,90],[222,196,164],n*1.6-.2)},
 Haumea:(x,y,z)=>mix([188,192,200],[240,242,246],fbm(x*3,y*3,z*3)*1.4-.2),
 Makemake:(x,y,z)=>mix([140,78,56],[222,160,126],fbm(x*3,y*3,z*3)*1.7-.3),
 Eris:(x,y,z)=>mix([188,188,190],[246,246,248],fbm(x*4,y*4,z*4)*1.5-.2),
 Io:(x,y,z,la)=>{const n=fbm(x*5,y*5,z*5),v=noise(x*11+4,y*11,z*11);return v>.83?[92,58,30]:Math.abs(la)>1.05?mix([150,110,50],[214,180,90],n):mix([226,150,52],[250,236,140],n*1.9-.4)},
 Europa:(x,y,z)=>{const l=Math.abs(noise(x*3+z*5,y*6,z*3)-.5);return l<.03?[150,98,66]:mix([198,182,152],[244,238,226],fbm(x*3,y*3,z*3)*1.5-.2)},
 Ganymede:(x,y,z)=>{const n=fbm(x*3,y*3,z*3);return n>.52?mix([176,164,148],[218,210,198],noise(x*12,y*12,z*12)):mix([92,82,72],[136,122,106],n*1.6)},
 Callisto:(x,y,z)=>noise(x*14,y*14,z*14)>.8?[214,206,192]:mix([66,58,50],[128,116,100],fbm(x*5,y*5,z*5)*1.5-.2),
 Titan:(x,y,z,la)=>mix([206,138,48],[236,182,92],.5+la*.25+(fbm(x*2,y*2,z*2)-.5)*.3),
 Iapetus:(x,y,z)=>{const n=fbm(x*4,y*4,z*4);return y<-.12+(n-.5)*.5&&Math.abs(z)<.8?mix([44,32,24],[84,62,46],n):mix([176,164,146],[230,222,208],n)},
 Triton:(x,y,z,la)=>la<.15+(noise(x*6,y*6,z*6)-.5)*.3?mix([220,190,176],[248,232,222],fbm(x*5,y*5,z*5)*1.4-.1):mix([150,138,128],[196,184,172],fbm(x*6,y*6,z*6)),
 Charon:(x,y,z,la)=>la>1.05?mix([112,62,50],[156,112,94],noise(x*5,y*5,z*5)):mix([116,112,108],[178,174,168],fbm(x*5,y*5,z*5)*1.6-.3),
 Saturn:(x,y,z,la)=>mix([190,154,98],[240,218,166],.55+.3*Math.sin(la*19)+.2*Math.sin(la*41)),
 Uranus:(x,y,z,la)=>mix([136,204,212],[178,232,232],.5+la*.5),
 Neptune:(x,y,z,la)=>mix([48,86,196],[112,152,240],fbm(x*2,y*2,z*8)*1.5-.3)};
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),rocky=c=>{const a=rgb(c);return(x,y,z)=>mix(a.map(v=>v*.55),a.map(v=>Math.min(255,v*1.15)),fbm(x*6,y*6,z*6)*1.7-.35)};
const TW=384,TH=192;
function skin(o){if(o.tex)return o.tex;const f=PAINT[o.n]||rocky(o.col),t=new Uint8ClampedArray(TW*TH*3);for(let j=0;j<TH;j++){const la=(.5-(j+.5)/TH)*Math.PI,c=Math.cos(la),z=Math.sin(la);for(let i=0;i<TW;i++){const lo=((i+.5)/TW*2-1)*Math.PI,q=f(c*Math.cos(lo),c*Math.sin(lo),z,la,lo),k=(j*TW+i)*3;t[k]=q[0];t[k+1]=q[1];t[k+2]=q[2]}}return o.tex=t}
// shade a sphere pixel by pixel, with the true direction of sunlight, so phases come out right
function ball(o,r){
 const N=Math.max(12,Math.min(busy()?[150,110,80][level('ball')]:360,Math.ceil(r*2*dpr))),spin=(o.w0+o.w1*(spinDay()))%360*rad,cs=Math.cos(spin),sn=Math.sin(spin);
 const X=o.node.map((v,i)=>v*cs+o.east[i]*sn),Y=o.east.map((v,i)=>v*cs-o.node[i]*sn),l=Math.hypot(...o.p)||1,L=o.p.map(v=>-v/l),b=[basis[0],basis[1],basis[2].map(v=>-v)];
 const m=[X,Y,o.pole,L].map(a=>b.map(k=>dotp(a,k))),key=N+'|'+m.flat().map(v=>v.toFixed(3)).join();
 if(o.key===key)return o.img;o.key=key;
 const t=skin(o),cn=o.img||(o.img=document.createElement('canvas'));if(cn.width!==N)cn.width=cn.height=N;const x2=cn.getContext('2d'),im=x2.createImageData(N,N),px=im.data,isSun=o===sun,h=N/2;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5-h)/h,y=(h-j-.5)/h,q=x*x+y*y;if(q>=1)continue;const z=Math.sqrt(1-q);
  const bx=x*m[0][0]+y*m[0][1]+z*m[0][2],by=x*m[1][0]+y*m[1][1]+z*m[1][2],bz=x*m[2][0]+y*m[2][1]+z*m[2][2];
  const u=((Math.atan2(by,bx)/6.283185+.5)*TW|0)%TW,v=Math.min(TH-1,(.5-Math.asin(bz>1?1:bz<-1?-1:bz)/Math.PI)*TH|0),k=(v*TW+u)*3,p=(j*N+i)*4;
  let s=isSun?.62+.5*z:x*m[3][0]+y*m[3][1]+z*m[3][2];if(!isSun)s=.035+Math.max(0,Math.min(1,s*1.25+.06))*(.55+.5*z);
  const rim=o.n==='Earth'?(1-z)*(1-z)*s*120:0;
  px[p]=t[k]*s+rim*.5;px[p+1]=t[k+1]*s+rim;px[p+2]=t[k+2]*s+rim*2;px[p+3]=255*Math.min(1,(1-Math.sqrt(q))*h)}
 x2.putImageData(im,0,0);return cn}
function rings(o,q,r,front){ // Saturn's rings, tilted as they really are
 const a=dotp(o.pole,basis[0]),b=dotp(o.pole,basis[1]),t=dotp(o.pole,basis[2]),down=(t<0)===front;
 ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(Math.atan2(-b,a)+Math.PI/2);ctx.scale(1,Math.max(.012,Math.abs(t)));
 for(const [k,w,c,al] of [[1.33,.17,'#8d7c5c',.4],[1.52,.2,'#c9b182',.85],[1.7,.18,'#e6d3a4',.95],[1.86,.15,'#d6bf8c',.92],[2.08,.13,'#b9a478',.8],[2.2,.09,'#a8946a',.7]]){ctx.strokeStyle=c;ctx.globalAlpha=al;ctx.lineWidth=w*r;ctx.beginPath();ctx.arc(0,0,k*r,(down?0:Math.PI)-.006,(down?Math.PI:2*Math.PI)+.006);ctx.stroke()}
 ctx.restore();ctx.globalAlpha=1}
// ---- view ----
const cv=$('c'),screen=cv.getContext('2d',{alpha:false});let ctx=screen;
let W,H,dpr,cam={t:[0,0,0],d:75*AU,yaw:.6,pitch:.7},goal=null,sel=sun,hits=[],boxes=[],basis;
const ECL=eq(18,66.5607,1),AX=(()=>{const a=crossp([0,0,1],ECL),l=Math.hypot(...a);return a.map(v=>v/l)})(),TILT=Math.acos(ECL[2]);
const lean=d=>{let u=(Math.log(d)-Math.log(.05))/(Math.log(3000)-Math.log(.05));u=u<0?0:u>1?1:u;return TILT*(1-u*u*(3-2*u))};
const turn=(v,a)=>{const c=Math.cos(a),s=Math.sin(a),x=crossp(AX,v),k=dotp(AX,v)*(1-c);return v.map((q,i)=>q*c+x[i]*s+AX[i]*k)};
const still=matchMedia('(prefers-reduced-motion: reduce)');
function size(){dpr=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;block();draw()}
function proj(p){const x=p[0]-cam.t[0],y=p[1]-cam.t[1],z=p[2]-cam.t[2],[r,u,f]=basis,depth=cam.d+x*f[0]+y*f[1]+z*f[2];if(depth<cam.d*.02)return null;const k=H*.9/depth;
 return[W/2+(x*r[0]+y*r[1]+z*r[2])*k,H/2-(x*u[0]+y*u[1]+z*u[2])*k,depth]}
const num=(v,n=0)=>v.toLocaleString('en-IN',{maximumFractionDigits:n});
const far=ly=>ly>=1e6?num(ly/1e6,1)+' million light-years':ly>=100?num(+ly.toPrecision(3))+' light-years':num(ly,1)+' light-years';
const span=d=>{const v=d/.9;return v<.3*AU?(v/KM>=1e6?num(v/KM/1e6,1)+' million km':num(+(v/KM).toPrecision(2))+' km'):v<2000*AU?num(v/AU,v<10*AU?1:0)+' AU':v/LY<1?num(v/LY,2)+' light-years':far(v/LY)};
// ---- time ----
const SPEEDS={planets:{start:5,list:[['1,000×',1000/86400],['1 hour / s',1/24],['6 hours / s',.25],['1 day / s',1],['1 week / s',7],['1 month / s',30.44],['1 year / s',365.25]]},stars:{start:1,list:[['1,000 years / s',1e3],['10,000 years / s',1e4],['50,000 years / s',5e4]]},galaxy:{start:1,list:[['2 million years / s',2],['10 million years / s',10],['30 million years / s',30]]}};
const LIMIT={planets:365250,stars:1e6,galaxy:5000};
let mode='live',paused=false,T=0,sp=5,last=0,scale='planets',touched=0,settle=0,orbitDay=today,simDay=today;
const scaleOf=()=>{const d=goal?goal.d:cam.d;return d<.05?'planets':d<1e4?'stars':'galaxy'};
const running=()=>mode==='fast'&&!paused, busy=()=>running()||!!goal||performance.now()-touched<150;
const galT=()=>scale==='galaxy'&&T>0, gone=o=>galT()&&o.ly<150000&&o.t!=='black hole', rate=()=>SPEEDS[scale].list[sp][1];
// above about 1,000x a spinning globe would only flicker, so the spin is held still there
let held=today;const spinDay=()=>mode==='fast'&&rate()>.3?held:(held=simDay);
const HOME=new Float64Array(STARS.length*3);STARS.forEach((s,i)=>{for(let j=0;j<3;j++)HOME[i*3+j]=s[j]});
const ORDER=STARS.map((s,i)=>i).sort((a,b)=>STARS[a][4]<STARS[b][4]?-1:STARS[a][4]>STARS[b][4]?1:STARS[a][3]-STARS[b][3]);
let atYr=0,atMy=0;
const period=n=>36525*360/EL[n][9];
let moonDay=today;
function moonPlace(m,day,out){const p=m.parent.p;if(m===moon){const v=moonAt(day);for(let j=0;j<3;j++)out[j]=p[j]+v[j];return out}
 const w=(m.w0+m.w1*day)%360*rad,c=Math.cos(w)*m.a,q=Math.sin(w)*m.a;for(let j=0;j<3;j++)out[j]=p[j]-m.node[j]*c-m.east[j]*q;return out}
function place(){const old=sel.p.slice(),day=simDay=nowDay()+(scale==='planets'?T:0),yr=scale==='stars'?T/1e6:0,my=scale==='galaxy'?T:0;
 for(const o of planets){const p=helio(o.n,day);for(let j=0;j<3;j++)o.p[j]=p[j];o.au=Math.hypot(...p)/AU}
 moonDay=mode==='fast'&&rate()>2?moonDay:day;for(const m of moons)moonPlace(m,moonDay,m.p);
 if(Math.abs(day-orbitDay)>3650){orbitDay=day;for(const o of planets)o.orbit=o.orbit.map((_,k)=>helio(o.n,day+k*period(o.n)/180))}
 if(atYr!==yr){atYr=yr;for(let i=0;i<STARS.length;i++)for(let j=0;j<3;j++)STARS[i][j]=HOME[i*3+j]+VEL[i*3+j]*yr;for(const s of named){for(let j=0;j<3;j++)s.p[j]=STARS[s.i][j];s.ly=Math.hypot(...s.p)/LY}}
 if(atMy!==my){atMy=my; // flat rotation curve (230 km/s); the arms turn together as a pattern, once in about 220 million years
  for(const s of MW){const a=s[5]-my*(s[6]?.0286:235/Math.max(s[4],1500));s[0]=C+s[4]*Math.cos(a);s[1]=s[4]*Math.sin(a)}
  const a=Math.PI-my*235/C;sun.p[0]=my?C+C*Math.cos(a):0;sun.p[1]=my?C*Math.sin(a):0}
 if(sel!==sun)for(let j=0;j<3;j++){const v=sel.p[j]-old[j];if(goal)goal.t[j]+=v;else cam.t[j]+=v}}
// drop detail step by step if this computer can't keep up while things move
const lvl={},slow={};let kind='';const level=k=>lvl[k]||0;
function pace(dt){if(!kind)return;slow[kind]=(slow[kind]||20)*.85+dt*.15;if(slow[kind]>38&&level(kind)<2){lvl[kind]=level(kind)+1;slow[kind]=20}}
let queued=false,flowing=false;function draw(){if(!queued){queued=true;requestAnimationFrame(frame)}}
function step(){const t=performance.now(),gap=t-last,dt=Math.min(.1,gap/1000);last=t;if(flowing&&gap<400)pace(gap);
 const sc=scaleOf();if(sc!==scale){T=0;place();scale=sc;sp=SPEEDS[sc].start;speedUI();clock()}
 if(running()){T=Math.min(LIMIT[scale],T+rate()*dt);place();if(T>=LIMIT[scale])setPaused(true);if(t-(step.c||0)>200){step.c=t;clock()}}
 if(goal)flight(t);
 flowing=running()||!!goal;if(flowing)draw();clearTimeout(settle);if(busy()&&!running())settle=setTimeout(draw,180)}
// ---- flying: rise until both ends fit in view, then come down on the target ----
function flyTo(t,d,yaw,pitch){const D=Math.hypot(...cam.t.map((v,i)=>v-t[i])),peak=Math.max(cam.d,d,D),up=Math.log(peak/cam.d),dn=Math.log(peak/d);
 let dy=yaw===undefined?0:((yaw-cam.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 goal={t:[...t],d,off:cam.t.map((v,i)=>v-t[i]),d0:cam.d,peak,up,dn,t0:performance.now(),ms:still.matches?1:Math.min(4200,900+(up+dn)*130),y0:cam.yaw,p0:cam.pitch,dy,dp:pitch===undefined?0:pitch-cam.pitch};draw()}
function flight(t){const g=goal;let u=Math.min(1,(t-g.t0)/g.ms);u=u*u*(3-2*u);const tot=g.up+g.dn;let e;
 if(tot<.02){e=1-u;cam.d=g.d0*Math.exp(Math.log(g.d/g.d0)*u)}
 else{const v=u*tot,half=g.up>1e-6&&g.dn>1e-6?.5:g.dn>1e-6?1:0;
  if(v<g.up){cam.d=g.d0*Math.exp(v);e=1-(1-half)*(cam.d-g.d0)/(g.peak-g.d0)}else{cam.d=g.peak*Math.exp(g.up-v);e=g.dn>1e-6?half*(cam.d-g.d)/(g.peak-g.d):0}}
 for(let j=0;j<3;j++)cam.t[j]=g.t[j]+g.off[j]*e;if(g.dy!==null){cam.yaw=g.y0+g.dy*u;cam.pitch=g.p0+g.dp*u}
 if(u>=1){cam.t=[...g.t];cam.d=g.d;goal=null;touched=t}}
// ---- drawing ----
function label(o,q,color,off=8,strong){hits.push([q[0],q[1],o]);const n=o===sun&&cam.d>200?'You are here':o.n,w=n.length*7+6,x=q[0]+off,y=q[1]+4;
 if(!strong&&(x<0||boxes.some(b=>x<b[2]&&x+w>b[0]&&y-12<b[3]&&y+4>b[1])))return;boxes.push([x,y-12,x+w,y+4]);ctx.font=(strong?'600 ':'')+"13px 'Space Grotesk',system-ui,sans-serif";ctx.fillStyle=color;ctx.fillText(n,x,y)}
const glowAt=(q,r,c,a)=>{ctx.globalAlpha=a;ctx.drawImage(sprite(c),q[0]-r,q[1]-r,r*2,r*2);ctx.globalAlpha=1};
let dim=1;function paint(list){const K=H*.9,[r,u,f]=basis,[tx,ty,tz]=cam.t,near=cam.d*.02,cap=H*.25;let last='',img;
 for(let i=0;i<list.length;i+=4){const p=list[i],x=p[0]-tx,y=p[1]-ty,z=p[2]-tz,d=cam.d+x*f[0]+y*f[1]+z*f[2];if(d<near)continue;const k=K/d,q=Math.min(list[i+1]*k,cap),s=q<1?1:q,sx=W/2+(x*r[0]+y*r[1]+z*r[2])*k,sy=H/2-(x*u[0]+y*u[1]+z*u[2])*k;
  if(sx<-s||sx>W+s||sy<-s||sy>H+s)continue;if(list[i+2]!==last)img=sprite(last=list[i+2]);ctx.globalAlpha=list[i+3]*dim*Math.min(1,q*2+.25);ctx.drawImage(img,sx-s,sy-s,s*2,s*2)}ctx.globalAlpha=1}
// a small object is drawn once into a stamp, then reused until the view has turned noticeably
let stamps=0;
function stamp(o,q,px){const f=basis[2],old=o.stamp;
 if(!old||(!busy()&&dotp(f,old.f)<.985)){if(stamps>=(busy()?1:3)){if(!busy())draw();if(!old)return;}else{stamps++;const c=old?old.c:document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),keep=[ctx,cam,W,H];
  const R=SIZE[o.n]*LY;ctx=x;cam={t:o.p,d:R*128*.9/44};W=128;H=128;const m=model(o);
  dim=o.t==='nebula'?.62:1;x.globalCompositeOperation='lighter';paint(m.glow);dim=1;x.globalCompositeOperation='source-over';paint(m.dark);[ctx,cam,W,H]=keep;o.stamp={c,f:[...f]}}}
 const s=px*64/44;ctx.globalAlpha=Math.min(1,.45+px/60);ctx.drawImage(o.stamp.c,q[0]-s,q[1]-s,s*2,s*2);ctx.globalAlpha=1}
const pxOf=(o,q)=>SIZE[o.n]*LY*H*.9/q[2];
function clouds(){const list=[];stamps=0;for(const o of DSO){if(gone(o)||(cam.d<.05&&o!==sel))continue;const q=proj(o.p);if(q)list.push([o,q])}list.sort((a,b)=>b[1][2]-a[1][2]);
 for(const [o,q] of list){const px=pxOf(o,q);if(px<3||(o.t==='galaxy cluster'&&cam.d<1e5&&o!==sel))continue;if(px<46){stamp(o,q,px);continue}const m=model(o);dim=o.t==='nebula'?.62:1;ctx.globalCompositeOperation='lighter';paint(m.glow);dim=1;ctx.globalCompositeOperation='source-over';paint(m.dark)}}
const lo=document.createElement('canvas'),lx=lo.getContext('2d',{alpha:false});
function objects(){if(cam.d<.05&&!SIZE[sel.n])return;const heavy=busy()&&DSO.some(o=>{if(o.t!=='nebula'&&o.t!=='galaxy')return false;const q=proj(o.p);return q&&pxOf(o,q)>90});
 if(!heavy)return clouds();kind='cloud';const f=[2,3,4][level('cloud')],w=Math.ceil(W/f),h=Math.ceil(H/f);if(lo.width!==w||lo.height!==h){lo.width=w;lo.height=h}
 lx.setTransform(1,0,0,1,0,0);lx.globalCompositeOperation='source-over';lx.drawImage(cv,0,0,w,h);lx.setTransform(1/f,0,0,1/f,0,0);ctx=lx;clouds();ctx=screen;ctx.drawImage(lo,0,0,w*f,h*f)}
// soft light and pink star-forming patches along the model arms
const HAZE=MW.filter((m,i)=>i%38===0).map((m,i)=>[m,m[3]?'#c98f55':i%6===0?'#b04a72':'#4058a8',m[3]?1500:i%6===0?330:1050]);
function drawStars(){const [r,u,f]=basis,K=H*.9,cx=W/2,cy=H/2,near=cam.d*.02,[a,b,c]=cam.t,skip=busy()&&level('stars')?(level('stars')>1?5.2:5.9):99,fade=cam.d>9000?Math.max(0,1-(cam.d-9000)/11000):1,hop=busy()&&cam.d>400?(cam.d>1500?6:3):1;let col='';
 if(fade<=0)return;for(let n=0;n<ORDER.length;n+=hop){const s=STARS[ORDER[n]];if(s[3]>skip)continue;const x=s[0]-a,y=s[1]-b,z=s[2]-c,d=cam.d+x*f[0]+y*f[1]+z*f[2];if(d<near)continue;const k=K/d,sx=cx+(x*r[0]+y*r[1]+z*r[2])*k,sy=cy-(x*u[0]+y*u[1]+z*u[2])*k;if(sx<0||sx>W||sy<0||sy>H)continue;
  if(s[4]!==col)ctx.fillStyle=col=s[4];const q=s[3];if(q<2.4&&cam.d<400){const g=(3.4-q)*2.6;ctx.globalAlpha=.75;ctx.drawImage(sprite(col.toLowerCase()),sx-g,sy-g,g*2,g*2);ctx.globalAlpha=1}
  const w=q>5?1:q>3?1.5:2.2;ctx.fillRect(sx-w/2,sy-w/2,w,w)}}
function drawMW(d){const a=Math.min(1,(d-200)/1500),h=Math.min(1,(d-9000)/12000);
 if(h>.02){ctx.globalCompositeOperation='lighter';for(const [m,c,s] of HAZE){const q=proj(m);if(q)glowAt(q,s*H*.9/q[2],c,.2*h)}ctx.globalCompositeOperation='source-over'}
 const [r,u,f]=basis,K=H*.9,[tx,ty,tz]=cam.t,near=d*.02,st=busy()?(level('stars')?4:2):1;ctx.globalAlpha=a*.6;
 for(let pass=0;pass<2;pass++){ctx.fillStyle=pass?'#FFE0B0':'#A9BBFF';for(let i=0;i<MW.length;i+=st){const s=MW[i];if(s[3]!==pass)continue;const x=s[0]-tx,y=s[1]-ty,z=s[2]-tz,e=d+x*f[0]+y*f[1]+z*f[2];if(e<near)continue;const k=K/e,sx=W/2+(x*r[0]+y*r[1]+z*r[2])*k,sy=H/2-(x*u[0]+y*u[1]+z*u[2])*k;if(sx>0&&sx<W&&sy>0&&sy<H)ctx.fillRect(sx,sy,1.2,1.2)}}ctx.globalAlpha=1}
function drawOrbits(d){const a=Math.min(1,d/(.08*AU)-.15);if(a<=0)return;const line=(pts,c,al,w)=>{ctx.strokeStyle=c;ctx.globalAlpha=al*a;ctx.lineWidth=w;ctx.beginPath();let pen=false;for(const p of pts){const q=proj(p);if(!q){pen=false;continue}pen?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);pen=true}ctx.stroke()};
 for(const o of planets){const dw=o.t==='dwarf planet';line(o.orbit,dw?'#5A4A72':'#33407A',dw?.6:.8,1);const k=((simDay-orbitDay)/period(o.n)%1+1)%1*180,i=Math.floor(k);
  for(let s=0;s<4;s++){const seg=[];for(let j=s*9;j<=(s+1)*9;j++){if(j===0)seg.push(o.p);else seg.push(o.orbit[((i-j+1)%180+180)%180])}line(seg,COL[o.n],(dw?.55:.85)*(1-s/4),dw?1.3:1.8)}}
 ctx.globalAlpha=1;ctx.lineWidth=1}
const CONS=FIGURES.map(([n,lines,hindi])=>{const ids=[...new Set(lines.flat())],m=[0,0,0],far_=[];for(const i of ids){const s=STARS[i],r=Math.hypot(s[0],s[1],s[2]);far_.push(r);for(let j=0;j<3;j++)m[j]+=s[j]/r}
 far_.sort((a,b)=>a-b);const l=Math.hypot(...m),dir=m.map(v=>v/l),r=far_[far_.length>>1];return{n,hi:hindi[0],said:hindi,t:'constellation',p:[0,0,0],dir,c:dir.map(v=>v*r),lines,stars:ids.length}});
let figures=false;try{figures=localStorage.getItem('deepfield.figures')==='1'}catch(e){}
function drawFigures(d){const chosen=sel.t==='constellation'?sel:null;if((!figures&&!chosen)||d<.05||d>1500||galT()||view==='desktop'&&!figures)return;
 const path=list=>{ctx.beginPath();for(const o of list)for(const line of o.lines){let pen=false;for(const i of line){const q=proj(STARS[i]);if(!q){pen=false;continue}pen?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);pen=true}}ctx.stroke()};
 ctx.lineWidth=1;ctx.strokeStyle='#5868B0';if(figures){ctx.globalAlpha=(chosen?.35:.6)*(d<1?1:Math.max(.2,1-Math.log(d)/3.7));path(CONS)}
 if(chosen){ctx.globalAlpha=.95;ctx.strokeStyle='#A9BBFF';ctx.lineWidth=1.6;path([chosen])}
 ctx.globalAlpha=1;ctx.lineWidth=1;
 for(const o of d>8?(chosen?[chosen]:[]):chosen?[chosen,...(figures?CONS.filter(c=>c!==chosen):[])]:CONS){const q=proj(o.c);if(q&&q[0]<W&&q[1]>0&&q[1]<H)label(o,q,o===chosen?'#E6EBFA':'#7F8CC4',-o.n.length*3.5,o===chosen)}}
// Cepheids, pulsing with their real periods and brightness ranges, but with a day going by every second
const CEPH=CEPHEIDS.map(([n,hip,ra,dec,ly,days,hi,lo,con,even,said])=>({n,t:'cepheid',p:eq(ra,dec,ly*LY),ly,days,hi,lo,con,even,said}));
let cepheids=false;try{cepheids=localStorage.getItem('deepfield.cepheids')==='1'}catch(e){}
// 1 at brightest, 0 at faintest: most brighten quickly and fade slowly
const pulse=(o,t)=>{const x=(t/o.days)%1;return o.even?.5+.5*Math.cos(6.2832*x):x<.3?.5-.5*Math.cos(Math.PI*x/.3):.5+.5*Math.cos(Math.PI*(x-.3)/.7)};
let beat=0;function drawCepheids(d){const chosen=sel.t==='cepheid'?sel:null;if((!cepheids&&!chosen)||d<.05||d>6000||galT()||view!=='map'&&view!=='explore')return;
 const t=performance.now()/1000;let seen=false;
 for(const o of chosen?[chosen,...(cepheids?CEPH.filter(c=>c!==chosen):[])]:CEPH){const q=proj(o.p);if(!q||q[0]<-40||q[0]>W+40||q[1]<-40||q[1]>H+40)continue;seen=true;
  const f=pulse(o,t),k=Math.min(1,(o.lo-o.hi)/.9),big=o===chosen&&d<60,r=(big?34:9)*(1+1.3*k*f);
  ctx.globalCompositeOperation='lighter';glowAt(q,r,f>.5?'#fff1d6':'#ffc27a',.55+.45*(k*f+1-k));ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#FFF6E4';ctx.beginPath();ctx.arc(q[0],q[1],(big?5:1.8)*(1+.7*k*f),0,7);ctx.fill();
  label(o,q,o===chosen?'#E6EBFA':'#F2CE96',r*.6+7,o===chosen);
  if(o===chosen){ctx.font="13px 'Space Grotesk',system-ui,sans-serif";ctx.fillStyle='#A3AFD6';ctx.fillText('magnitude '+(o.lo-(o.lo-o.hi)*f).toFixed(2),q[0]+r*.6+7,q[1]+22)}}
 if(seen&&!beat&&!document.hidden)beat=setTimeout(()=>{beat=0;draw()},80)}
const PROPER=named.slice(),known=()=>PROPER.filter(s=>s!==sel&&(s.mag<1.6||Math.hypot(...s.p)<2.7));
function frame(){queued=false;kind='';step();
 const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp_=Math.sin(cam.pitch),d=cam.d;basis=[[-sy,cy,0],[-sp_*cy,-sp_*sy,cp],[-cp*cy,-cp*sy,-sp_]].map(v=>turn(v,lean(d)));
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#05070F';ctx.fillRect(0,0,W,H);hits=[];boxes=document.body.classList.contains('clean')?[]:blocked.slice();
 if(d>200){drawMW(d);kind='stars'}if(d<20000&&!galT()){drawStars();kind='stars'}
 drawFigures(d);drawCepheids(d);
 objects();
 if(d<.05){drawOrbits(d);const K=H*.9,names=[],size=(o,q)=>Math.max(o.min*Math.min(1,.55+20*AU/d),o.R*K/q[2]),list=[];
  for(const o of worlds){if(o.parent)continue;const q=proj(o.p);if(q)list.push([o,q]);if(!o.moons)continue;
   for(const m of o.moons){const v=proj(m.p),px=m.a*K/(q||v||[0,0,1e9])[2];if(m!==sel&&px<(q?size(o,q)*1.6:0)+5)continue;if(v)list.push([m,v,px]);
    if(q&&px>14&&px<W*3&&q[2]>m.a*.4){ctx.strokeStyle=m===sel?'#8FA8FF':'#46548C';ctx.globalAlpha=.65;ctx.beginPath();let pen=false;const at=[0,0,0];
     for(let k=0;k<=72;k++){const e=proj(moonPlace(m,moonDay+k*m.days/72,at));if(!e){pen=false;continue}pen?ctx.lineTo(e[0],e[1]):ctx.moveTo(e[0],e[1]);pen=true}ctx.stroke();ctx.globalAlpha=1}}}
  list.sort((a,b)=>b[1][2]-a[1][2]);
  for(const [o,q,px] of list){const real=o.R*K/q[2],r=o.parent?Math.max(o.min,real):size(o,q);if(q[0]<-3*r||q[0]>W+3*r||q[1]<-3*r||q[1]>H+3*r)continue;
   if(o===sun){ctx.globalCompositeOperation='lighter';glowAt(q,r*(real>r*.9?2.1:4.5),'#f2a04a',.75);ctx.globalCompositeOperation='source-over'}
   if(r>40)kind='ball';const isS=o.n==='Saturn'&&r>3;if(isS)rings(o,q,r,false);if(o.parent&&r<3.5){ctx.fillStyle=o.col;ctx.beginPath();ctx.arc(q[0],q[1],r,0,7);ctx.fill()}else ctx.drawImage(ball(o,r),q[0]-r,q[1]-r,r*2,r*2);if(isS)rings(o,q,r,true);
   if(o===sel||o===sun||(o.parent?px>24:d<o.au*AU*(o.t==='planet'?40:9)))names.push([o,q,r])}
  const rank=o=>o===sel?0:o.t==='planet'||o===sun?1:o.parent&&o.parent===sel?2:3;names.sort((a,b)=>rank(a[0])-rank(b[0]));for(const [o,q,r] of names)if(r<90&&!list.some(([k,p])=>p[2]<q[2]&&Math.hypot(p[0]-q[0],p[1]-q[1])<k.R*H*.9/p[2]))label(o,q,o===sun?'#F2B56B':o.t==='planet'||o===sel?'#E6EBFA':'#A3AFD6',r*(o.n==='Saturn'?2.2:1)+7,o===sel)}
 else if(d<1e5&&!(sel.t==='constellation'&&d<1)){const q=proj(sun.p);if(q){glowAt(q,11,'#f2b56b',.9);ctx.fillStyle='#FFE9C8';ctx.fillRect(q[0]-1.5,q[1]-1.5,3,3);label(sun,q,'#F2B56B',9,sel===sun)}}
 if(sel.mag!==undefined&&d<2000){const q=proj(sel.p);if(q){glowAt(q,Math.min(60,12+30/d),STARS[sel.i][4].toLowerCase(),.95);label(sel,q,'#E6EBFA',12,true)}}
 if(d>.3&&d<150)for(const s of known()){if(s===sel)continue;const q=proj(s.p);if(q)label(s,q,'#A3AFD6')}
 if(d>5)for(const o of DSO){const far_=o.ly*LY;if(gone(o)||(o!==sel&&(d<30||far_>d*30||far_<d/60)))continue;const q=proj(o.p);if(!q)continue;const px=pxOf(o,q);
  if(px<9){ctx.strokeStyle=o.t==='nebula'?'#E88A9C':o.t==='cluster'?'#8FD6D6':o.t==='black hole'?'#F2B56B':'#C3A6FF';ctx.beginPath();ctx.arc(q[0],q[1],4,0,7);ctx.stroke()}
  if(o===sel&&px>90)hits.push([q[0],q[1],o]);else label(o,q,'#E6EBFA',Math.max(8,Math.min(px*.5,60)),o===sel)}
 rail()}
// ---- interface ----
const VIEW={inner:[[0,0,0],4.4*AU,.85],solar:[[0,0,0],75*AU,.7],near:[[0,0,0],25,.35],neigh:[[0,0,0],4000,.6],galaxy:[[C,0,0],38000,.95],local:[[0,0,0],3e7,.4]};
const stops=[...document.querySelectorAll('[data-go]')],lg=stops.map(b=>Math.log(VIEW[b.dataset.go][1]));let railAt='',spanAt='';
function rail(){const l=Math.log(cam.d);let p=0;if(l>=lg[0])p=0;else if(l<=lg[5])p=5;else{while(l<lg[p+1])p++;p+=(lg[p]-l)/(lg[p]-lg[p+1])}
 const s=span(cam.d)+' across';if(s!==spanAt)$('span').textContent=spanAt=s;const k=p.toFixed(2);if(k===railAt)return;railAt=k;$('mark').style.transform=`translateY(${(p*stops[0].offsetHeight).toFixed(1)}px)`;const on=Math.round(p);stops.forEach((b,i)=>b.setAttribute('aria-current',i===on))}
const cap=s=>s[0].toUpperCase()+s.slice(1),mins=v=>v<90?num(v,v<10?1:0)+' light-minutes':num(v/60,1)+' light-hours';
let blocked=[];const block=()=>{blocked=['rail','card','time','find','top'].map(i=>{const b=$(i).getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]})};
let cardAt='';function card(){const o=sel;let a,b;
 const kmText=v=>num(+(v/KM).toPrecision(v/KM<1e5?3:4)),turn_=n=>n<1.5?num(n*24,1)+' hours':n<900?num(n,n<20?1:0)+' days':num(n/365.25)+' years';
 if(o===sun){a='Our star';b='Planets, dwarf planets and moons, placed where they are today'}
 else if(o.parent){const far_=Math.hypot(...o.p.map((v,i)=>v-o.parent.p[i]));a=`Moon of ${o.parent.n}, ${kmText(far_)} km from it`;b=`One orbit takes ${turn_(o.days)}. ${num(BODY[o.n][0]*2)} km wide`}
 else if(o.R){const e=Math.hypot(...o.p.map((v,i)=>v-planets[2].p[i]))/AU,big=o.moons?o.moons.length:0;a=`${cap(o.t)}, ${num(o.au,2)} AU from the Sun`;b=(o.n==='Earth'?'':`${mins(e*8.3167)} from Earth. `)+`One orbit takes ${turn_(period(o.n))}`+(o.n==='Haumea'?'. Really egg-shaped, drawn round here':'')}
 else if(o.t==='cepheid'){a=`Cepheid variable in ${o.con}, about ${far(o.ly)} away`;b=`Period ${num(o.days,2)} days, magnitude ${o.hi} to ${o.lo}. Shown sped up: one day every second`}
 else if(o.t==='constellation'){a=`${o.hi} · Constellation, ${o.stars} stars in its figure`;b='Seen from the Sun. Zoom out and drag to see how far apart its stars really are'}
 else if(o.mag!==undefined){a=`Star, ${far(o.ly)} away`;b=`Magnitude ${num(o.mag,1)} seen from Earth`}
 else{a=`${cap(o.t)}, about ${far(o.ly)} away`;b=o.t==='black hole'?'Illustrative model':`Roughly ${far(SIZE[o.n]*2)} across. Illustrative model`}
 const k=o.n+a+b;if(k===cardAt)return;cardAt=k;const e=$('words').children;e[0].textContent=o.n;e[1].textContent=a;e[2].textContent=b;const kin=o===sun?DWARFS.map(n=>planets.find(p=>p.n===n)):o.parent?[o.parent,...o.parent.moons.filter(m=>m!==o)]:o.moons||[];$('kin').innerHTML='';for(const k of kin){const c=document.createElement('button');c.type='button';c.textContent=k.n;c.onclick=()=>fly(k);$('kin').append(c)}block()}
function pick(o){sel=o;card()}
function fly(o){pick(o);const r=Math.hypot(...o.p);if(o.t==='cepheid')flyTo(o.p,3);else if(o.t==='constellation'){const d=.06,s=turn(o.dir,-lean(d));flyTo([0,0,0],d,Math.atan2(-s[1],-s[0]),Math.asin(-s[2]))}else if(o===sun)flyTo(o.p,.035*AU,undefined,.3);
 else if(o.R){const s=turn(o.p.map(v=>-v/r),-TILT);flyTo(o.p,o.R*(o.n==='Saturn'?8.5:5),Math.atan2(s[1],s[0])+.75,.22)} // arrive on the sunlit side
 else if(o.mag!==undefined)flyTo(o.p,3);else{const d=SIZE[o.n]*LY*2.6,s=turn(o.p.map(v=>-v/r),-lean(d));flyTo(o.p,d,Math.atan2(s[1],s[0]),Math.asin(s[2]))}}
stops.forEach(b=>b.onclick=()=>{const [t,d,p]=VIEW[b.dataset.go];pick(sun);flyTo(t,d,undefined,p)});
const GREEK={Alp:'Alpha',Bet:'Beta',Gam:'Gamma',Del:'Delta',Eps:'Epsilon',Zet:'Zeta',Eta:'Eta',The:'Theta',Iot:'Iota',Kap:'Kappa',Lam:'Lambda',Mu:'Mu',Nu:'Nu',Xi:'Xi',Omi:'Omicron',Pi:'Pi',Rho:'Rho',Sig:'Sigma',Tau:'Tau',Ups:'Upsilon',Phi:'Phi',Chi:'Chi',Psi:'Psi',Ome:'Omega'};
const BOOK=all.map(o=>({n:o.n,k:o.n.toLowerCase(),o,m:o.mag===undefined?-5:o.mag})),byStar=new Map(named.map(s=>[s.i,s]));
for(const o of CEPH)for(const k of [o.n,...o.said])BOOK.push({n:o.n,k:k.toLowerCase(),o,m:-6});
for(const o of CONS)for(const k of [o.n,...o.said])BOOK.push({n:`${o.n} · ${o.hi}`,k:k.toLowerCase(),o,m:-6});
for(const [i,b,con,hip] of ALT){const [g,k]=b.split('-'),n=b?`${GREEK[g]||g}${k?' '+k:''} ${con}`:'',s=byStar.get(i);
 const o=s||{i,n:n||`HIP ${hip}`,t:'star',p:STARS[i].slice(0,3),mag:STARS[i][3],ly:Math.hypot(STARS[i][0],STARS[i][1],STARS[i][2])/LY};
 if(!s)named.push(o);BOOK.push({n:s&&n?`${n} (${s.n})`:s?s.n:o.n,k:`${n} hip ${hip}`.toLowerCase(),o,m:o.mag+.01,alt:true})}
// a Cepheid is listed once, as a Cepheid, not again as a plain star
const twins=new Set(ALT.filter(a=>CEPHEIDS.some(c=>c[1]===+a[3])).map(a=>a[0]));for(let i=BOOK.length;i--;)if(twins.has(BOOK[i].o.i))BOOK.splice(i,1);
const NICK={'pole star':'polaris','north star':'polaris','dog star':'sirius','milky way':'sagittarius a*','black hole':'sagittarius a*','alpha centauri':'rigil kentaurus','seven sisters':'pleiades','crab':'crab nebula'};
function matches(v){v=v.trim().toLowerCase().replace(/^m\s+(\d)/,'m$1').replace(/^hip\s*(\d)/,'hip $1');if(!v)return[];for(const k in NICK)if(k.startsWith(v)&&v.length>=k.length-3)v=NICK[k];
 const score=e=>e.k===v||e.k.includes('('+v+')')?0:e.k.startsWith(v)?1:e.k.split(/[^a-z0-9*]+/).some(w=>w.startsWith(v))?2:e.k.includes(v)&&v.length>2?3:9,seen=new Set();
 return BOOK.map(e=>[score(e),e]).filter(a=>a[0]<9).sort((a,b)=>a[0]-b[0]||a[1].m-b[1].m).filter(a=>!seen.has(a[1].o)&&seen.add(a[1].o)).slice(0,6).map(a=>a[1])}
let list=[],at=0;
function suggest(v){list=matches(v);at=0;$('hits').innerHTML='';$('hits').hidden=!v.trim();$('q').setAttribute('aria-expanded',!!v.trim());
 if(!list.length&&v.trim()){const e=document.createElement('div');e.className='none';e.textContent='Nothing found. Try a planet, M number or star name.';$('hits').append(e)}
 list.forEach((e,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.setAttribute('aria-selected',i===0);const a=document.createElement('span'),c=document.createElement('span');a.textContent=e.n;c.textContent=e.o.parent?'Moon of '+e.o.parent.n:cap(e.o===sun?'star':e.o.t);b.append(a,c);b.onpointerdown=x=>{x.preventDefault();choose(i)};$('hits').append(b)})}
function move(d){if(!list.length)return;at=(at+d+list.length)%list.length;[...$('hits').children].forEach((b,i)=>b.setAttribute('aria-selected',i===at))}
function choose(i=at){const e=list[i];endSearch();if(e)fly(e.o)}
const app=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.deepfield,tell=m=>{if(app)app.postMessage(m)};
function endSearch(){$('q').value='';suggest('');$('q').blur()}
$('q').oninput=()=>suggest($('q').value);
$('q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();choose()}else if(e.key==='ArrowDown'){e.preventDefault();move(1)}else if(e.key==='ArrowUp'){e.preventDefault();move(-1)}else if(e.key==='Escape'){e.stopPropagation();endSearch()}};
$('q').onblur=()=>setTimeout(()=>{if(document.activeElement!==$('q'))suggest('')},120);
function clock(){const now=new Date();let a,b;if(mode==='live'){a=now.toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'});b='Everything where it is right now'}
 else if(scale==='planets'){const d=new Date(Date.now()+T*864e5);a=d.toLocaleString('en-GB',rate()<.3?{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'long',year:'numeric'});b=d.getFullYear()>2050?'Approximate after 2050':rate()<.05?(sel.R&&cam.d<sel.R*60?'Spinning faster than real life':'Fly to a planet to watch it spin'):beside()?(rate()>2?'Slow down to see the moons move':'Moons in orbit'):'Planets orbiting the Sun'}
 else if(scale==='stars'){a=`${num(Math.round(T/100)*100)} years from now`;b=cam.d>400?'Zoom in to see the stars drift':'Stars drifting, nebulae held still'}
 else{a=`${num(Math.round(T))} million years on`;b=cam.d>3e5?'Zoom in to see the Milky Way turn':'Milky Way turning (model)'}
 $('clock').textContent=a;$('note').textContent=b;card()}
const ICON={play:'<svg aria-hidden="true" width="14" height="14" fill="currentColor"><path d="M3 1l10 6-10 6z"/></svg>',pause:'<svg aria-hidden="true" width="14" height="14" fill="currentColor"><path d="M2 1h3.5v12H2zM8.500 1H12v12H8.500z"/></svg>'};
function setPaused(v){paused=v;$('pause').innerHTML=v?ICON.play:ICON.pause;$('pause').setAttribute('aria-label',v?'Play':'Pause')}
function speedUI(){const l=SPEEDS[scale].list;$('rate').textContent=l[sp][0];$('slower').disabled=sp===0;$('faster').disabled=sp===l.length-1}
const beside=()=>scale==='planets'&&sel.R&&sel!==sun&&cam.d<.12*AU;
function setMode(m){mode=m;T=0;sp=beside()?(sel.moons||sel.parent?2:1):SPEEDS[scale].start;place();speedUI();setPaused(false);for(const k of ['live','fast'])$(k).setAttribute('aria-pressed',m===k);$('speed').hidden=m==='live';block();last=performance.now();clock();draw()}
$('live').onclick=()=>setMode('live');$('fast').onclick=()=>setMode('fast');
$('slower').onclick=()=>{sp--;speedUI();clock();draw()};$('faster').onclick=()=>{sp++;speedUI();clock();draw()};
$('pause').onclick=()=>{if(T>=LIMIT[scale])T=0;setPaused(!paused);last=performance.now();draw()};
let liveAt=0;setInterval(()=>{if(mode==='live'&&!document.hidden){if(!WALL||view==='explore')clock();if(Date.now()-liveAt>6e4){liveAt=Date.now();place();draw()}}},1000);
let toastT;function toast(s){$('toast').textContent=s;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),2600)}
function clean(v,quiet){document.body.classList.toggle('clean',v);$('ui').inert=v;if(v){cv.focus({preventScroll:true});if(!quiet)toast('Double tap to bring the controls back')}else $('toast').classList.remove('on')}
const toggle=()=>WALL?askView(view==='clean'?'desktop':'clean'):clean(!document.body.classList.contains('clean'));
$('hide').onclick=()=>clean(true);
function setFigures(v){figures=v;$('cons').setAttribute('aria-pressed',v);try{localStorage.setItem('deepfield.figures',v?'1':'0')}catch(e){}if(!v&&sel.t==='constellation')pick(sun);draw()}
$('cons').onclick=()=>{const v=!figures;setFigures(v);if(v&&(cam.d<.05||cam.d>1)){pick(sun);flyTo([0,0,0],.06)}};
$('cons').setAttribute('aria-pressed',figures);
$('ceph').onclick=()=>{cepheids=!cepheids;$('ceph').setAttribute('aria-pressed',cepheids);try{localStorage.setItem('deepfield.cepheids',cepheids?'1':'0')}catch(e){}if(cepheids){pick(sun);flyTo([0,0,0],1900,undefined,1.1)}else if(sel.t==='cepheid')pick(sun);draw()};
$('ceph').setAttribute('aria-pressed',cepheids);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
$('info').onclick=()=>{const v=$('about').hidden;$('about').hidden=!v;$('info').setAttribute('aria-expanded',v)};
addEventListener('keydown',e=>{if(e.target===$('q')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='h'||e.key==='H')toggle();else if(e.key==='c'||e.key==='C')$('cons').click();else if(e.key==='v'||e.key==='V')$('ceph').click();else if(e.key==='Escape')WALL?askView('desktop'):clean(false)});
// ---- touch and mouse ----
let moved=0,pinch=0,lastTap=null,tapT=0;const pts=new Map();
const zoom=f=>{goal=null;touched=performance.now();cam.d=Math.min(8e8,Math.max(sel.R?sel.R*2.6:.02*AU,cam.d*f));draw()};
const nearest=(x,y,m)=>{let best=null;for(const [a,b,o] of hits){const s=Math.min(Math.hypot(a-x,b-y),Math.hypot(a+32-x,b-y));if(s<m){m=s;best=o}}return best};
cv.onpointerdown=e=>{if(!$('hits').hidden)endSearch();cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)moved=0;pinch=0};
cv.onpointermove=e=>{const old=pts.get(e.pointerId);if(!old)return;const dx=e.clientX-old[0],dy=e.clientY-old[1];pts.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
 if(pts.size===2){moved=99;const [a,b]=[...pts.values()],s=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/s);pinch=s;return}
 if(moved<4)return;touched=performance.now();if(goal)goal.dy=null;cam.yaw-=dx*.005;cam.pitch=Math.max(-1.55,Math.min(1.55,cam.pitch+dy*.005));draw()};
cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);if(e.type!=='pointerup'||moved>=8||pts.size)return;const t=performance.now();
 if(lastTap&&t-lastTap[2]<320&&Math.hypot(lastTap[0]-e.clientX,lastTap[1]-e.clientY)<40){lastTap=null;clearTimeout(tapT);toggle();return}
 lastTap=[e.clientX,e.clientY,t];const o=nearest(e.clientX,e.clientY,34);if(o)tapT=setTimeout(()=>fly(o),330)}; // wait, in case it is a double tap
cv.addEventListener('wheel',e=>{e.preventDefault();const f=Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.0015),o=f<1&&nearest(e.clientX,e.clientY,60);if(o&&o.t!=='constellation'){if(o!==sel)pick(o);cam.t=cam.t.map((v,i)=>v+(o.p[i]-v)*Math.min(1,(1-f)*1.8))}zoom(f)},{passive:false});
addEventListener('resize',()=>{railAt='';size()});if(innerWidth<=520)$('q').placeholder='Search';
place();speedUI();setPaused(false);card();clock();size();document.fonts&&document.fonts.ready.then(()=>{block();draw()});
const WALL=location.hash.startsWith('#wallpaper');let place_={place:'Bengaluru',lat:12.97,lon:77.59},view='map';
function homeClock(){const n=new Date();$('hTime').textContent=n.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});$('hDate').textContent=n.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
 const k=Math.floor(n/3e5);if(homeClock.k!==k){homeClock.k=k;$('hSky').textContent=skyLine(+n,place_.lat,place_.lon)}}
let chipT;function showChip(){if(view!=='clean')return;$('chip').classList.add('on');clearTimeout(chipT);chipT=setTimeout(()=>$('chip').classList.remove('on'),1800)}
// Python tells us when the bars are really covered; until then nothing else changes
function setView(v){view=v;const b=document.body.classList;b.toggle('desk',v==='desktop');clean(v!=='explore',true);if(v!=='explore')$('about').hidden=true;$('chip').classList.remove('on');
 if(v==='desktop'){if(mode==='fast')setMode('live');homeClock()}else if(v==='clean')toast('Double-click to bring everything back');draw()}
function askView(v){tell('view '+v)}
if(WALL){try{Object.assign(place_,JSON.parse(decodeURIComponent(location.hash.slice(10))))}catch(e){}
 const [t,d,p]=VIEW.inner;cam.t=[...t];cam.d=d*1.15;cam.pitch=p;scale='planets';document.body.classList.add('wall');setView('desktop');
 let used=performance.now();for(const e of ['pointerdown','wheel','keydown'])addEventListener(e,()=>{used=performance.now()},{passive:true,capture:true});
 setInterval(()=>{if(running()&&performance.now()-used>3e5)setMode('live')},2e4);
 const tick=()=>{if(view==='desktop')homeClock();setTimeout(tick,60050-Date.now()%6e4)};tick();
 $('chip').onclick=()=>askView('explore');$('hide').textContent='Close';$('hide').onclick=()=>askView('desktop');cv.addEventListener('pointermove',showChip);
}else setTimeout(()=>toast('Double tap to hide the controls'),900);
{const jobs=[...DSO.map(o=>()=>model(o)),...worlds.filter(o=>!o.parent||o===moon).map(o=>()=>skin(o)),...DSO.map(o=>()=>{if(o.stamp)return;const b=basis,cp=Math.cos(.9),sp=Math.sin(.9),cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw);basis=[[-sy,cy,0],[-sp*cy,-sp*sy,cp],[-cp*cy,-cp*sy,-sp]];stamps=0;stamp(o,[-999,-999],10);basis=b})];const next=()=>{const j=jobs.shift();if(!j)return;if(busy()){jobs.unshift(j);setTimeout(next,300);return}j();setTimeout(next,40)};setTimeout(next,1200)}
