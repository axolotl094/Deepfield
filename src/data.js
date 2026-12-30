const STARS=__STARS__, VEL=__VEL__; // VEL: star velocities relative to the Sun, parsecs per million years
const rad=Math.PI/180, LY=1/3.26156, AU=1/206265;
// equatorial (J2000) to galactic cartesian: x to the galactic centre, z to the north galactic pole
const G=[[-0.0548755,-0.8734371,-0.4838350],[0.4941094,-0.4448296,0.7469822],[-0.8676661,-0.1980764,0.4559838]];
const gal=(x,y,z)=>G.map(r=>r[0]*x+r[1]*y+r[2]*z);
const eq=(raH,dec,d)=>{const a=raH*15*rad,b=dec*rad;return gal(d*Math.cos(b)*Math.cos(a),d*Math.cos(b)*Math.sin(a),d*Math.sin(b))};
// name, type, RA hours, Dec degrees, approximate distance in light years
const DSO=`Hyades|cluster|4.45|15.87|153
Pleiades (M45)|cluster|3.79|24.12|444
Beehive (M44)|cluster|8.67|19.67|610
Helix Nebula|nebula|22.49|-20.84|650
Orion Nebula (M42)|nebula|5.59|-5.39|1344
Horsehead Nebula|nebula|5.68|-2.46|1300
Dumbbell Nebula (M27)|nebula|19.99|22.72|1360
North America Nebula|nebula|20.98|44.33|2600
Ring Nebula (M57)|nebula|18.89|33.03|2300
Rosette Nebula|nebula|6.54|4.95|5200
Lagoon Nebula (M8)|nebula|18.06|-24.38|4100
Trifid Nebula (M20)|nebula|18.04|-23.03|5200
Eagle Nebula (M16)|nebula|18.31|-13.79|5700
Omega Nebula (M17)|nebula|18.34|-16.18|5500
Crab Nebula (M1)|nebula|5.58|22.01|6500
Carina Nebula|nebula|10.75|-59.87|7500
Double Cluster|cluster|2.33|57.14|7500
Wild Duck Cluster (M11)|cluster|18.85|-6.27|6200
Omega Centauri|cluster|13.45|-47.48|17000
47 Tucanae|cluster|0.40|-72.08|14500
Hercules Cluster (M13)|cluster|16.69|36.46|22200
M22|cluster|18.61|-23.90|10600
M4|cluster|16.39|-26.53|6000
M5|cluster|15.31|2.08|24500
M3|cluster|13.70|28.38|33900
M15|cluster|21.50|12.17|33600
Sagittarius A* (galactic centre)|black hole|17.761|-29.008|26700
Large Magellanic Cloud|galaxy|5.39|-69.76|163000
Small Magellanic Cloud|galaxy|0.88|-72.80|200000
Andromeda (M31)|galaxy|0.712|41.27|2500000
Triangulum (M33)|galaxy|1.564|30.66|2730000
NGC 6822|galaxy|19.75|-14.80|1600000
Centaurus A|galaxy|13.42|-43.02|12000000
Bode's Galaxy (M81)|galaxy|9.93|69.07|11800000
Sculptor Galaxy|galaxy|0.79|-25.29|11400000
Pinwheel (M101)|galaxy|14.05|54.35|21000000
Whirlpool (M51)|galaxy|13.50|47.20|28000000
Sombrero (M104)|galaxy|12.67|-11.62|31000000
Virgo Cluster (M87)|galaxy cluster|12.51|12.39|54000000
Fornax Cluster|galaxy cluster|3.64|-35.45|62000000
Coma Cluster|galaxy cluster|13.00|27.98|321000000`.split('\n').map(l=>{const [n,t,r,d,ly]=l.split('|');return{n,t,ly:+ly,p:eq(+r,+d,ly*LY)}});
// planets: JPL approximate elements a,e,i,L,peri,node and rates per century
const EL={Mercury:[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593,3.7e-7,1.906e-5,-.00594749,149472.67411175,.16047689,-.12534081],Venus:[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255,3.9e-6,-4.107e-5,-.0007889,58517.81538729,.00268329,-.27769418],Earth:[1.00000261,.01671123,-1.531e-5,100.46457166,102.93768193,0,5.62e-6,-4.392e-5,-.01294668,35999.37244981,.32327364,0],Mars:[1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891,1.847e-5,7.882e-5,-.00813131,19140.30268499,.44441088,-.29257343],Jupiter:[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106],Saturn:[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794],Uranus:[19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503,-.00196176,-4.397e-5,-.00242939,428.48202785,.40805281,.04240589],Neptune:[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,.00026291,5.105e-5,.00035372,218.45945325,-.32241464,-.00508664]};
Object.assign(EL,__DWARFS__);
function helio(n,d){const q=EL[n],[a,e,i,L,pe,no]=[0,1,2,3,4,5].map(k=>q[k]+q[k+6]*d/36525);
 let M=(((L-pe)%360+540)%360-180)*rad,E=M;for(let k=0;k<8;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
 const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),w=(pe-no)*rad,O=no*rad,I=i*rad,c=Math.cos,s=Math.sin;
 const X=(c(w)*c(O)-s(w)*s(O)*c(I))*x+(-s(w)*c(O)-c(w)*s(O)*c(I))*y,Y=(c(w)*s(O)+s(w)*c(O)*c(I))*x+(-s(w)*s(O)+c(w)*c(O)*c(I))*y,Z=s(w)*s(I)*x+c(w)*s(I)*y,o=23.4393*rad;
 return gal(X*AU,(Y*c(o)-Z*s(o))*AU,(Y*s(o)+Z*c(o))*AU)}
const nowDay=()=>Date.now()/864e5+2440587.5-2451545, today=nowDay();
const COL={Mercury:'#9AA3C0',Venus:'#E8D2A0',Earth:'#8FA8FF',Mars:'#E0705A',Jupiter:'#F2B56B',Saturn:'#D9C27A',Uranus:'#8FD6D6',Neptune:'#5F7FE8'};
const planets=Object.keys(EL).map(n=>({n,t:'planet',p:helio(n,today),au:Math.hypot(...helio(n,today))/AU,orbit:Array.from({length:181},(_,k)=>helio(n,today+k*(36525*360/EL[n][9])/180))}));
const sun={n:'Sun',t:'star',p:[0,0,0]};
const named=STARS.map((s,i)=>[s,i]).filter(a=>a[0][5]).map(([s,i])=>({i,n:s[5],t:'star',p:[s[0],s[1],s[2]],mag:s[3],ly:Math.hypot(s[0],s[1],s[2])/LY}));
// Milky Way: an illustrative model (disc, four spiral arms, bulge), NOT catalogued stars
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, g=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(6.2832*rnd());
const C=26700*LY, MW=[];
for(let k=0;k<9000;k++){let x,y,z;if(k<1800){x=g()*900;y=g()*900;z=g()*450}else{const r=1500+Math.pow(rnd(),.8)*13500,arm=(k%4)*1.5708,th=k%5?arm+Math.log(r/1500)/Math.tan(13*rad)+g()*.18:rnd()*6.283;x=r*Math.cos(th);y=r*Math.sin(th);z=g()*110}MW.push([C+x,y,z,k<1800?1:0,Math.hypot(x,y),Math.atan2(y,x),k>=1800&&k%5>0])}

// ---- 3D models of clusters, nebulae and galaxies: illustrative shapes at roughly the right size (radius in ly) ----
const SIZE={'Hyades':10,'Pleiades (M45)':9,'Beehive (M44)':12,'Helix Nebula':1.5,'Orion Nebula (M42)':12,'Horsehead Nebula':4,'Dumbbell Nebula (M27)':1.5,'North America Nebula':45,'Ring Nebula (M57)':.8,'Rosette Nebula':65,'Lagoon Nebula (M8)':55,'Trifid Nebula (M20)':21,'Eagle Nebula (M16)':35,'Omega Nebula (M17)':11,'Crab Nebula (M1)':5.5,'Carina Nebula':150,'Double Cluster':60,'Wild Duck Cluster (M11)':10,'Omega Centauri':86,'47 Tucanae':60,'Hercules Cluster (M13)':72,'M22':50,'M4':37,'M5':80,'M3':90,'M15':88,'Sagittarius A* (galactic centre)':6,'Large Magellanic Cloud':7000,'Small Magellanic Cloud':3500,'Andromeda (M31)':76000,'Triangulum (M33)':30000,'NGC 6822':3500,'Centaurus A':48000,"Bode's Galaxy (M81)":45000,'Sculptor Galaxy':45000,'Pinwheel (M101)':85000,'Whirlpool (M51)':38000,'Sombrero (M104)':25000,'Virgo Cluster (M87)':4e6,'Fornax Cluster':2e6,'Coma Cluster':8e6};
const sprites={};
function sprite(c){if(!sprites[c]){const k=document.createElement('canvas');k.width=k.height=64;const x=k.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,c+'ff');gr.addColorStop(.45,c+'66');gr.addColorStop(1,c+'00');x.fillStyle=gr;x.fillRect(0,0,64,64);sprites[c]=k}return sprites[c]}
function model(o){if(o.m)return o.m;
 let h=1;for(const ch of o.n)h=(h*31+ch.charCodeAt(0))%2147483647;const R=()=>(h=(h*48271)%2147483647)/2147483647,N=()=>Math.sqrt(-2*Math.log(R()))*Math.cos(6.2832*R()),T=()=>R()*6.2832;
 // local axes: w points away from the Sun, u and v lie on the sky, so the first view matches our line of sight
 const len=Math.hypot(...o.p),w=o.p.map(v=>v/len),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
 const u=norm(cross(w,[0,0,1])),v=cross(u,w),rp=SIZE[o.n]*LY,glow=[],dark=[];
 const add=(list,x,y,z,r,c,a)=>list.push([0,1,2].map(i=>o.p[i]+rp*(x*u[i]+y*v[i]+z*w[i])),r*rp,c,a);
 const G_=(x,y,z,r,c,a)=>add(glow,x,y,z,r,c,a),D=(x,y,z,r,a)=>add(dark,x,y,z,r,'#05070F',a);
 const cloud=(n,cx,cy,sx,sy,sz,c,r=.16,a=.1)=>{for(let k=0;k<n;k++)G_(cx+N()*sx,cy+N()*sy,N()*sz,r*(.4+R()),c,a)};
 const stars=(n,s,cols,r=.012)=>{for(let k=0;k<n;k++)G_(N()*s,N()*s,N()*s,r*(.6+R()*R()*2),cols[k%cols.length],1)};
 const shell=(n,rx,ry,wd,c,r=.1,a=.16)=>{for(let k=0;k<n;k++){const t=T(),q=1+N()*wd;G_(rx*q*Math.cos(t),ry*q*Math.sin(t),N()*.12,r*(.5+R()),c,a)}};
 const lane=(n,x0,y0,x1,y1,wd,r=.07)=>{for(let k=0;k<n;k++){const t=R();D(x0+(x1-x0)*t+N()*wd,y0+(y1-y0)*t+N()*wd+.06*Math.sin(t*9),-.2,r*(.5+R()),.5)}};
 const PINK='#e0587a',RED='#c8404f',BLUE='#5f86e8',TEAL='#4fc4b8',GOLD='#f2b56b',WHITE='#dce3f5';
 const n=o.n;
 if(o.t==='nebula'){
  if(n.startsWith('Ring')){shell(420,.8,.62,.09,TEAL);shell(300,.95,.76,.08,RED);cloud(60,0,0,.25,.2,.1,BLUE);G_(0,0,0,.05,WHITE,1)}
  else if(n.startsWith('Helix')){shell(380,.55,.45,.14,TEAL);shell(420,.85,.7,.12,RED);G_(0,0,0,.05,WHITE,1)}
  else if(n.startsWith('Dumbbell')){cloud(200,0,.42,.3,.18,.2,TEAL);cloud(200,0,-.42,.3,.18,.2,TEAL);cloud(140,.45,0,.15,.3,.2,RED);cloud(140,-.45,0,.15,.3,.2,RED);G_(0,0,0,.05,WHITE,1)}
  else if(n.startsWith('Crab')){cloud(260,0,0,.32,.24,.2,BLUE);for(let f=0;f<45;f++){let t=T(),x=.25*Math.cos(t),y=.18*Math.sin(t);for(let k=0;k<12;k++){x+=Math.cos(t)*.05+N()*.035;y+=Math.sin(t)*.035+N()*.03;G_(x,y,N()*.2,.045,f%3?GOLD:RED,.3)}}G_(0,0,0,.04,WHITE,1)}
  else if(n.startsWith('Lagoon')){cloud(380,-.25,.05,.28,.2,.15,PINK);cloud(320,.35,-.05,.25,.18,.15,RED);cloud(120,-.3,.08,.07,.06,.05,'#ffd6c8',.09,.22);lane(230,-.05,.55,.12,-.55,.035,.05);lane(70,.12,-.1,.6,-.3,.04);stars(90,.3,[WHITE,'#afc3ff'])}
  else if(n.startsWith('Orion')){cloud(420,0,0,.28,.22,.2,PINK);cloud(160,.45,.28,.22,.14,.1,RED);cloud(160,-.4,-.35,.2,.2,.1,'#9a5fb0');cloud(130,.02,.02,.08,.07,.05,'#bfe8d8',.09,.22);cloud(90,.05,.62,.14,.1,.05,BLUE);lane(90,.45,.5,.08,.1,.05);stars(4,.05,[WHITE],.03);stars(100,.4,[WHITE,'#afc3ff'])}
  else if(n.startsWith('Horsehead')){cloud(600,0,.15,.45,.3,.1,RED);for(let k=0;k<260;k++)D(N()*.45,-.55+N()*.16,-.2,.12*(.5+R()),.6);for(const [x,y,sx,sy,m] of [[0,-.25,.07,.16,120],[.07,.06,.09,.09,90],[.2,.08,.09,.045,60],[-.04,.17,.04,.05,30]])for(let k=0;k<m;k++)D(x+N()*sx*.7,y+N()*sy*.7,-.25,.05,.75);stars(60,.5,[WHITE])}
  else if(n.startsWith('Trifid')){cloud(520,0,-.15,.24,.22,.15,PINK);cloud(260,0,.55,.24,.18,.12,BLUE);for(const t of [1.57,3.67,5.76])lane(100,0,-.15,.55*Math.cos(t),-.15+.55*Math.sin(t),.022,.05);stars(30,.15,[WHITE])}
  else if(n.startsWith('Eagle')){cloud(450,0,0,.35,.3,.2,TEAL);cloud(280,0,0,.55,.45,.2,RED);for(const [x,top] of [[-.18,.25],[.02,.05],[.2,-.1]])lane(110,x,-.6,x+.06,top,.03,.055);stars(120,.4,[WHITE,'#afc3ff'])}
  else if(n.startsWith('Rosette')){shell(750,.6,.6,.2,PINK,.13,.11);cloud(120,0,0,.6,.6,.2,RED);stars(90,.13,[WHITE,'#afc3ff']);for(let k=0;k<8;k++){const t=T();lane(18,.3*Math.cos(t),.3*Math.sin(t),.62*Math.cos(t+.2),.62*Math.sin(t+.2),.02,.04)}}
  else if(n.startsWith('North America')){cloud(330,-.1,.35,.3,.18,.12,RED);cloud(260,.05,-.05,.2,.22,.12,PINK);cloud(140,.18,-.5,.1,.18,.1,RED);lane(160,-.55,-.15,-.05,-.65,.09,.1);stars(150,.5,[WHITE])}
  else{const c=n.startsWith('Carina')?[GOLD,PINK,RED]:[PINK,GOLD,'#bfe8d8'];cloud(400,0,0,.38,.18,.2,c[0]);cloud(300,-.25,.15,.25,.22,.2,c[1]);cloud(200,.3,-.12,.22,.14,.15,c[2]);lane(130,-.6,-.35,.55,.3,.06);stars(140,.35,[WHITE,'#afc3ff'])}
 }else if(o.t==='cluster'){
  if(SIZE[n]>30&&n!=='Double Cluster'){for(let k=0;k<1400;k++){const q=.16/Math.sqrt(Math.pow(R()*.97+.01,-.667)-1),a=T(),z=2*R()-1,s=Math.sqrt(1-z*z),r=Math.min(q,1.4);G_(r*s*Math.cos(a),r*s*Math.sin(a),r*z,.009+R()*.012,k%5?'#ffe3b0':k%2?'#ffb489':'#afc3ff',.9)}cloud(30,0,0,.08,.08,.08,GOLD,.2,.1)}
  else{const two=n==='Double Cluster';for(const cx of two?[-.5,.5]:[0])for(let k=0;k<(two?170:220);k++)G_(cx+N()*(two?.16:.34),N()*(two?.16:.34),N()*.25,.008+R()*R()*.04,k%7?'#afc3ff':'#ffd9a0',1);if(n.startsWith('Pleiades'))cloud(160,0,0,.3,.25,.15,BLUE,.14,.06)}
 }else if(o.t==='black hole'){stars(900,.4,['#ffe3b0','#ffb489'],.006);cloud(60,0,0,.3,.3,.3,GOLD,.25,.05);shell(160,.09,.035,.06,GOLD,.025,.7);D(0,0,-.05,.05,1)}
 else if(o.t==='galaxy cluster'){for(let k=0;k<260;k++){const x=N()*.4,y=N()*.4,z=N()*.4,c=k%3?'#ffe3b0':'#afc3ff';G_(x,y,z,.008+R()*R()*.035,c,.9)}G_(0,0,0,.09,'#ffe3b0',.9)}
 else if(/Magellanic|6822/.test(n)){cloud(500,0,0,.3,.2,.1,'#8fa8ff',.09,.09);cloud(220,-.1,0,.28,.06,.04,'#ffe3b0',.08,.12);cloud(40,.25,.18,.05,.05,.03,PINK,.07,.3);stars(400,.35,[WHITE,'#afc3ff'],.006)}
 else{ // disc galaxies: tilt is the angle between the disc and the sky
  const tilt={'Andromeda (M31)':1.34,'Triangulum (M33)':.95,"Bode's Galaxy (M81)":1.02,'Sculptor Galaxy':1.36,'Pinwheel (M101)':.3,'Whirlpool (M51)':.38,'Sombrero (M104)':1.46,'Centaurus A':1.2}[n]||.8,ct=Math.cos(tilt),st=Math.sin(tilt),smooth=/Centaurus|Sombrero/.test(n);
  const P=(x,y,z,r,c,a)=>G_(x,y*ct-z*st,y*st+z*ct,r,c,a);
  for(let k=0;k<1500;k++){const r=.12+Math.pow(R(),.9)*.9,t=smooth?T():(k%2)*3.1416+Math.log(r/.12)*2.3+N()*.28;P(r*Math.cos(t),r*Math.sin(t),N()*.02,.02+R()*.045,k%23===0&&!smooth?PINK:r<.4?'#ffe3b0':'#8fa8ff',.22)}
  for(let k=0;k<(smooth?900:350);k++){const s=smooth?.3:.11;P(N()*s,N()*s,N()*s*(smooth?.6:.4),.03+R()*.04,'#ffe3b0',.14)}
  if(smooth){const rr=n.startsWith('Sombrero')?.75:.2;for(let k=0;k<420;k++){const t=T(),q=rr+N()*.035,x=q*Math.cos(t),y=q*Math.sin(t)*(rr<.5?.4:1);D(x,y*ct,y*st-.02,.04,.55)}}
  if(n.startsWith('Whirlpool'))cloud(160,.15,1.05,.09,.08,.04,'#ffe3b0',.08,.18);
 }
 return o.m={glow,dark}}
