// ---- where things are in tonight's sky (shared by the wallpaper and the Tonight panel) ----
const TAU=2*Math.PI, day2000=ms=>ms/864e5+2440587.5-2451545, ungal=v=>[0,1,2].map(j=>G[0][j]*v[0]+G[1][j]*v[1]+G[2][j]*v[2]);
// Moon relative to Earth, main terms of the lunar theory (good to about 0.3 degrees)
function moonAt(d){const r=x=>x*rad,L=218.3165+13.17639648*d,D=r(297.8502+12.19074912*d),S=r(357.5291+.98560028*d),M=r(134.9634+13.06499295*d),F=r(93.2721+13.22935024*d),s=Math.sin,c=Math.cos;
 const lon=r(L+6.2888*s(M)+1.2740*s(2*D-M)+.6583*s(2*D)+.2136*s(2*M)-.1851*s(S)-.1143*s(2*F)+.0588*s(2*D-2*M)+.0571*s(2*D-S-M)+.0533*s(2*D+M)+.0458*s(2*D-S)-.0409*s(S-M)-.0347*s(D)-.0304*s(S+M)),
  lat=r(5.1281*s(F)+.2806*s(M+F)+.2777*s(M-F)+.1732*s(2*D-F)+.0554*s(2*D-M+F)+.0463*s(2*D-M-F)+.0326*s(2*D+F)),
  R=(385001-20905*c(M)-3699*c(2*D-M)-2956*c(2*D)-570*c(2*M))*AU/149597870.7,x=R*c(lat)*c(lon),y=R*c(lat)*s(lon),z=R*s(lat),o=23.4393*rad;
 return gal(x,y*c(o)-z*s(o),y*s(o)+z*c(o))}
function geo(n,d){if(n==='Moon')return moonAt(d);const e=helio('Earth',d);if(n==='Sun')return e.map(v=>-v);return helio(n,d).map((v,i)=>v-e[i])}
function altitude(n,ms,lat,lon){const d=day2000(ms),v=geo(n,d),q=ungal(v),dist=Math.hypot(...q),dec=Math.asin(q[2]/dist),ra=Math.atan2(q[1],q[0])+(.01281+.00557*Math.sin(Math.atan2(q[1],q[0]))*Math.tan(dec))*rad*d/365.25;
 const h=(280.46061837+360.98564736629*d+lon)*rad-ra,p=lat*rad,a=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(h));
 return (n==='Moon'?a-Math.asin(6371/(dist/AU*149597870.7))*Math.cos(a):a)/rad}
const horizon=n=>n==='Sun'||n==='Moon'?-.833:-.567;
// rises, sets and the highest point between two times
function events(n,from,to,lat,lon){const step=6e5,f=t=>altitude(n,t,lat,lon)-horizon(n),out={rise:null,set:null,top:from,high:-99,upAtStart:f(from)>0,upAtEnd:f(to)>0};let a=f(from);
 for(let t=from;t<to;t+=step){const u=Math.min(to,t+step),b=f(u);if(b+horizon(n)>out.high){out.high=b+horizon(n);out.top=u}
  if(a*b<0){let lo=t,hi=u;for(let k=0;k<14;k++){const m=(lo+hi)/2;f(m)*a>0?lo=m:hi=m}if(a<0){if(out.rise===null)out.rise=hi}else if(out.set===null)out.set=hi}a=b}return out}
const eclLon=v=>{const q=ungal(v),o=23.4393*rad;return Math.atan2(q[1]*Math.cos(o)+q[2]*Math.sin(o),q[0])};
const age=ms=>{const d=day2000(ms);return((eclLon(moonAt(d))-eclLon(geo('Sun',d)))%TAU+TAU)%TAU}; // 0 new, pi full
function phase(ms){const d=day2000(ms),m=moonAt(d),s=geo('Sun',d),e=Math.acos((m[0]*s[0]+m[1]*s[1]+m[2]*s[2])/Math.hypot(...m)/Math.hypot(...s));return{lit:(1-Math.cos(e))/2,wax:age(ms)<Math.PI}}
function nextPhase(q,ms){const f=t=>{let x=age(t)-q*Math.PI/2;x=((x+Math.PI)%TAU+TAU)%TAU-Math.PI;return x};let a=f(ms);for(let t=ms;t<ms+31*864e5;t+=216e5){const b=f(t+216e5);if(a<0&&b>=0&&b-a<1){let lo=t,hi=t+216e5;for(let k=0;k<16;k++){const m=(lo+hi)/2;f(m)<0?lo=m:hi=m}return hi}a=b}return null}
const phaseName=(lit,wax)=>lit<.015?'New Moon':lit>.985?'Full Moon':lit>.45&&lit<.55?(wax?'First quarter':'Last quarter'):(wax?'Waxing ':'Waning ')+(lit<.5?'crescent':'gibbous');
// the night to show: 18:00 to 06:00, the current one until 06:00
function nightOf(ms){const t=new Date(ms),s=new Date(t);s.setHours(18,0,0,0);if(t.getHours()<6)s.setDate(s.getDate()-1);return[s.getTime(),s.getTime()+432e5]}
const hm=ms=>new Date(ms).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}), WATCH=['Venus','Mars','Jupiter','Saturn'];
function skyLine(ms,lat,lon){const [a,b]=nightOf(ms),said=[];if(ms<a){const e=events('Sun',ms,a+144e5,lat,lon),up=WATCH.filter(n=>events(n,a+36e5,b,lat,lon).high>15);
  return (e.set?`Sunset at ${hm(e.set)}. `:'')+(up.length?`Tonight: ${up.join(', ')}.`:'')}
 for(const n of WATCH){const e=events(n,ms,b,lat,lon);if(e.high<12)continue;if(e.upAtStart)said.push([0,e.set?`${n} is up until ${hm(e.set)}.`:`${n} is up until dawn.`]);else if(e.rise)said.push([e.rise,`${n} rises at ${hm(e.rise)}.`])}
 return said.sort((x,y)=>x[0]-y[0]).slice(0,2).map(x=>x[1]).join(' ')}
