// Snowball Clash: throwing, physics and replays (home, building and presents: fort.js; the server: net.js). World units: ground is y=0, up is negative.
const {Engine,Bodies,Body,Composite,Events}=Matter;
let c;const cv=document.getElementById('c'),$=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
c=cv.getContext('2d');
let W,H,DPR,S,G=.78,rot=false;          // S = base zoom, G = where the ground sits on screen, rot = phone held upright (game is turned)
function size(){const w=innerWidth,h=innerHeight,A=$('app');rot=h>w&&matchMedia('(pointer:coarse)').matches;W=rot?h:w;H=rot?w:h;DPR=Math.min(2,devicePixelRatio||1);
  A.className=rot?'rot':'';A.style.width=W+'px';A.style.height=H+'px';A.style.transform=rot?`translateX(${w}px) rotate(90deg)`:'';document.documentElement.style.fontSize=10*clamp(Math.min(H/390,W/76),.6,1.7)+'px';
  cv.width=W*DPR;cv.height=H*DPR;S=Math.min(W/1000,H/600)}
addEventListener('resize',size);
const pt=e=>rot?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY};
const DX=820,FX=610+DX,BASE=430; // how far the fort is moved away, its middle, and where the camera rests on the thrower

// ---------- save ----------
let save,me='jacob';
// a test game from the admin page: ?stay&test=ice-all-4 = fort, snowballs (plain or all), throws. Nothing is saved or sent.
const TEST=(t=>t&&(([fort,balls,n])=>({fort,got:balls==='all'?[1,3,3,2,3,3,3,3,1,1,1,1,1]:[1],n:n==='5'?5:4,won:0,tries:0}))(t.split('-')))(new URLSearchParams(location.search).get('test'));
// every person has their own save on the phone
// one higher (here and in server.py) = everybody starts from scratch; saves of older seasons are thrown away
try{for(const k of Object.keys(localStorage))if(/^snow(clash|out)/.test(k)&&!k.startsWith('snowclash'+SEASON+'-')&&k!=='snowout'+SEASON)localStorage.removeItem(k)}catch{}
const FRESH=()=>({v:0,xp:0,won:0,gifts:0,opened:0,stars:{},ammo:[0,0,0,0,0],fort:START(),built:0,thrown:0,seen:0});
function takeSave(o){save=FRESH();if(o&&typeof o==='object')Object.assign(save,o);oldSave();if(!TEST)try{localStorage['snowclash'+SEASON+'-'+me]=JSON.stringify(save)}catch{}}
function fetchSave(){let o=null;try{o=JSON.parse(localStorage['snowclash'+SEASON+'-'+me]||'null')}catch{}takeSave(o)}
const keep=()=>{if(TEST)return;save.v=(save.v||0)+1;try{localStorage['snowclash'+SEASON+'-'+me]=JSON.stringify(save)}catch{}push()};

// ---------- sound (all made in code) ----------
let ac,master;
function wake(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();master=ac.createGain();master.gain.value=.5;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume()}
function tone(f,d,{type='sine',v=.3,to=f,at=0}={}){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d)}
let nbuf;function noise(d,{f=1000,to=f,v=.4,q=1,type='lowpass',at=0}={}){if(!ac)return;if(!nbuf){nbuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(master);s.start(t,Math.random()*.5);s.stop(t+d)}
let lastS={};const lim=(k,ms)=>{const n=performance.now();if(n-(lastS[k]||0)<ms)return false;lastS[k]=n;return true};
const sfx={
  tick:p=>tone(180+p*260,.05,{type:'triangle',v:.12}),
  throw(){noise(.35,{f:500,to:3000,v:.35,type:'bandpass',q:.8});tone(260,.25,{to:720,v:.15})},
  thud(k){if(lim('thud',45)){noise(.14,{f:700,to:140,v:.55*k});tone(130,.13,{to:52,v:.5*k})}},
  ice(){if(lim('ice',40)){noise(.22,{f:5200,v:.22,type:'highpass'});for(let i=0;i<3;i++)tone(rnd(1700,3600),.16,{v:.08,at:i*.03})}},
  wood(){if(lim('wood',40)){noise(.1,{f:1500,to:300,v:.6});tone(210,.09,{type:'square',to:90,v:.13})}},
  steel(){if(lim('steel',50)){tone(520,.3,{type:'triangle',to:480,v:.16});tone(1290,.22,{v:.08});tone(2140,.14,{v:.05});noise(.05,{f:3000,to:900,v:.3})}},
  snow(){if(lim('snow',40))noise(.25,{f:1700,to:260,v:.55})},
  coin(n){tone(620*Math.pow(1.06,Math.min(n,16)),.13,{type:'triangle',v:.2});tone(930*Math.pow(1.06,Math.min(n,16)),.16,{v:.12,at:.04})},
  boom(){noise(.7,{f:1300,to:60,v:1});tone(100,.55,{to:28,v:.9})},
  yelp(){tone(520,.12,{type:'square',to:880,v:.25});tone(880,.22,{type:'square',to:330,v:.25,at:.11})},
  win(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.35,{type:'triangle',v:.25,at:i*.1}))},
  lose(){[392,349,294].forEach((f,i)=>tone(f,.35,{type:'triangle',v:.2,at:i*.18}))},
  star(i){tone(700+i*220,.4,{type:'triangle',v:.3});tone(1400+i*440,.3,{v:.12,at:.05})},
};
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch{}};

// ---------- game state ----------
const SLING={x:135,y:-112},PULL=105,POWER=.24,GRAV=.001*16.667*16.667;
const AMMO=[
  {k:'ball',n:'Snowball',r:16,d:.0042,tip:'Tap in the air to zoom!'},
  {k:'trio',n:'Triplets',r:15,d:.0042,tip:'Tap in the air to split into 3!'},
  {k:'big', n:'Big One', r:27,d:.0034,tip:'Tap in the air to slam down!'},
  {k:'gift',n:'Boom Gift',r:17,d:.003,tip:'Tap in the air to explode!'},
  {k:'back',n:'Boomerang',r:18,d:.0042,tip:'Tap in the air to fly straight back!'},
  {k:'stone',n:'Curling Stone',r:20,d:.0042,tip:'Tap in the air to drop and slide along the ground!'},
  {k:'fire',n:'Firecracker',r:17,d:.0034,tip:'Tap in the air to shoot up and rain sparks!'},
  {k:'cube',n:'Ice Cube',r:17,d:.003,tip:'Tap in the air to grow huge!'},
  // trophies (trophy.js), never in a normal present, one of each
  {k:'dragon',n:'Snow Dragon',r:19,d:.0034,tip:'Tap in the air: it flies through everything and freezes it!'},
  {k:'hole',n:'Black Hole',r:18,d:.0034,tip:'Tap in the air to suck the fort in!'},
  {k:'snow',n:'Avalanche',r:20,d:.0042,tip:'Tap in the air to call an avalanche!'},
  {k:'magnet',n:'Magnet Ball',r:19,d:.0042,tip:'Tap in the air to pull out all the steel!'},
  {k:'gold',n:'Golden Snowball',r:22,d:.0042,tip:'Blows up in gold when it hits. Tap = faster!'},
];
const FREE=8,GOLD=12,LUMP={k:'lump',r:25,d:.003}; // FREE = the first trophy ball, GOLD = only one throw a day
const today=(ago=0)=>new Date(Date.now()-ago*864e5).toLocaleDateString('en-CA'),goldUsed=()=>!TEST&&save.goldDay===today();
const gotNow=()=>save.got.map((n,i)=>i===GOLD&&goldUsed()?0:n);
const SPARK={k:'spark',r:10,d:.01},PIC={gift:'gift',back:'boomerang',stone:'stone',fire:'firecracker',cube:'icecube',dragon:'dragon',hole:'hole',snow:'avalanche',magnet:'magnet'}; // PIC = the ones that are a picture
// save.got = how many of each you own (at most COPIES(i) of a special one, plain ones never run out). save.load = the ones you picked for your attacks.
// throwsOf is only for old recordings: they have no th, and those of 5 throws have no n
const ALLTHROWS=[0,1,2,3],throwsOf=(got,n=4)=>[...ALLTHROWS,0].slice(0,n).map(i=>got[i]?i:0);let THROWS=ALLTHROWS,LIMIT=4;
// THROWS = what is in the tray, LIMIT = how many of those you may throw (recordings from when the tray showed everything: fewer than there are)
const COPIES=i=>i>=FREE?1:AMMO[i].k==='gift'?2:3, // three Boom Gifts bury anybody
  thrown=()=>used.filter(Boolean).length,ofKind=(l,i)=>l.filter(x=>x===i).length;
// a load that is allowed: only what you own, filled up with plain ones. No load yet = your special ones.
function fixLoad(l,n,got){const o=[];for(const i of Array.isArray(l)?l:AMMO.map((_,i)=>i).slice(1))if(o.length<n&&AMMO[i]&&(i===0||ofKind(o,i)<got[i]))o.push(i);while(o.length<n)o.push(0);return o}
const MAT={ice:{hp:9,d:.0009,fr:.35},wood:{hp:27,d:.001,fr:.7},brick:{hp:48,d:.0014,fr:.9},steel:{hp:96,d:.0026,fr:.8},
  bouncy:{hp:40,d:.003,fr:.8},spike:{hp:24,d:.0014,fr:.7},shield:{hp:40,d:.0014,fr:.8},diamond:{hp:220,d:.003,fr:.8}},BUBBLE=150; // the second row = trophy blocks, BUBBLE = how far a shield reaches
let eng,objs=[],shots=[],parts=[],pops=[],fly=[],foe='mom',mode='raid',hero='jacob',own='mom',tiers=[0,0,0,0],look=null,state='menu',used=[],sel=0,drag=null,pull={x:0,y:0},armT=0,
  shake=0,slow=1,slowT=0,time=0,loot=0,shown=0,combo=0,comboT=0,bubble=null,armed=false,flightT=0,calm=0,cam={x:BASE,y:0,z:1},camGoal=null,intro=0,ending=0,sinceShot=0,acc=0,heroJump=0,trail=[];

const add=b=>{objs.push(b);Composite.add(eng.world,b);return b};
// a rectangle, or a roof: a triangle. The middle of a triangle (its weight) lies h/6 below the middle of its picture.
const piece=(x,y,w,h,roof,o={})=>roof?Body.create({...o,position:{x,y},vertices:[{x:-w/2,y:h/2},{x:0,y:-h/2},{x:w/2,y:h/2}]}):Bodies.rectangle(x,y,w,h,{...o,chamfer:{radius:3}});
function block(x,y,w,h,m,roof){const b=piece(x,y,w,h,roof,{density:MAT[m].d,friction:MAT[m].fr,frictionStatic:1.2,restitution:.02,slop:.04});return add(Object.assign(b,{kind:'block',roof:roof?1:0,m,w,h,hp:MAT[m].hp,max:MAT[m].hp,seed:Math.random()*99}))}
// pillar standing on base y, beam lying on base y
const P=(x,b,h,m)=>block(x,b-h/2,26,h,m), B=(x,b,w,m)=>block(x,b-12,w,24,m);
function guard(x,b){return add(Object.assign(Bodies.rectangle(x,b-34,48,68,{density:.0011,friction:.8,chamfer:{radius:16}}),{kind:'guard',hp:11,max:11,hit:0,ph:Math.random()*9}))}
function boss(x,b){return add(Object.assign(Bodies.rectangle(x,b-60,66,120,{density:.0009,friction:.9,chamfer:{radius:20}}),{kind:'boss',hp:bossHp,max:bossHp,hit:0,face:0}))}
const BOSSHP=28;let bossHp=BOSSHP,spare=0; // spare = throws left at the moment they were buried
const FORTS=[
  ()=>{ // tall tower
    P(480,0,120,'wood');P(610,0,120,'brick');P(740,0,120,'wood');B(538,-120,142,'wood');B(682,-120,142,'wood');guard(545,0);
    P(520,-144,130,'ice');P(700,-144,130,'ice');B(610,-274,230,'wood');guard(655,-144);boss(610,-298)},
  ()=>{ // wall in front, boss tucked behind
    for(let i=0;i<4;i++)block(440,-24-i*48,62,48,i%2?'ice':'brick');
    P(540,0,140,'wood');P(715,0,140,'wood');B(628,-140,220,'wood');boss(628,0);
    P(560,-164,80,'ice');P(695,-164,80,'ice');B(628,-244,180,'ice');guard(628,-164);},
  ()=>{ // twin towers with a bridge
    P(450,0,110,'brick');P(530,0,110,'wood');B(490,-110,120,'wood');P(460,-134,95,'ice');P(520,-134,95,'ice');B(490,-229,110,'wood');guard(490,-253);
    P(690,0,110,'wood');P(770,0,110,'brick');B(730,-110,120,'wood');P(700,-134,95,'ice');P(760,-134,95,'ice');B(730,-229,110,'wood');guard(730,0);
    block(610,-50,110,100,'brick');boss(610,-100)},
  ()=>{ // ice palace
    P(470,0,130,'ice');P(560,0,130,'ice');P(660,0,130,'ice');P(750,0,130,'ice');B(515,-130,120,'ice');B(705,-130,120,'ice');B(610,-154,250,'wood');guard(610,0);
    P(533,-178,140,'brick');P(687,-178,140,'brick');B(610,-318,190,'wood');boss(610,-178);guard(610,-342)},
  ()=>{ // snow pyramid
    [517,579,641,703].forEach((x,i)=>block(x,-24,60,48,i%3?'wood':'brick'));[548,610,672].forEach((x,i)=>block(x,-72,60,48,i%2?'brick':'ice'));[579,641].forEach(x=>block(x,-120,60,48,'ice'));boss(610,-144);
    guard(440,0);guard(780,0);},
  ()=>{ // the bunker
    for(let i=0;i<3;i++)block(450,-24-i*48,62,48,i?'ice':'brick');P(530,0,140,'brick');P(560,0,140,'ice');P(660,0,140,'ice');P(690,0,140,'brick');B(610,-140,220,'wood');boss(610,0);
    guard(545,-164);guard(675,-164);},
  ()=>{ // skyscraper
    for(let i=0;i<3;i++){const b=-i*154;P(555,b,130,i===1?'wood':'ice');P(665,b,130,i===1?'wood':'ice');B(610,b-130,160,'wood')}boss(610,-154);guard(610,-462);guard(470,0)},
  ()=>{ // castle
    for(let i=0;i<4;i++){block(445,-24-i*48,62,48,i%2?'wood':'brick');block(775,-24-i*48,62,48,i%2?'wood':'brick')}guard(445,-192);guard(775,-192);
    P(545,0,120,'brick');P(675,0,120,'brick');B(610,-120,190,'wood');P(560,-144,130,'ice');P(660,-144,130,'ice');B(610,-274,170,'wood');boss(610,-144);},
];
// every starter fort also gets a wall in front and one behind
const WALLS=()=>{for(let i=0;i<4;i++)block(372,-24-i*48,62,48,i%2?'ice':'wood');for(let i=0;i<3;i++)block(848,-24-i*48,62,48,i%2?'ice':'wood');guard(848,-144)};
let totals={},top0=300,foeV=0; // foeV = the version of the fort you are attacking
// zoom that keeps the whole fort below the signs at the top
// how far the fort goes to the left and right of its middle; the camera shows all of it
let ext=[-290,290];
const REACH=700,extent=l=>[Math.min(-290,...l.map(x=>x-70)),Math.max(290,...l.map(x=>x+70))],mid=()=>FX+(ext[0]+ext[1])/2-20;
const fortZ=(m,bar)=>Math.min(m,W/S/(ext[1]-ext[0]+130),(G*H-bar*parseFloat(document.documentElement.style.fontSize))/(S*(top0+20)));
const count=k=>objs.filter(o=>o.kind===k&&!o.dead).length;
const isTest=()=>mode==='raid'&&foe===me; // throwing at your own fort, to see if it holds
function load(){
  const R=mode==='replay'?rp.d:null,mine=R?null:foe===me?save.fort:world_.forts[foe];
  foeV=world_.vers[foe]||0;world(mine||[]);if(!mine&&!R){FORTS[Object.keys(FAMILY).indexOf(foe)%FORTS.length]();WALLS();for(const o of objs)Body.translate(o,{x:DX,y:0})}
  if(R)for(const p of R.fort)spawn(p);
  shots=[];parts=[];pops=[];fly=[];trail=[];cur=null;
  hero=R?rp.r.by:me;own=R?rp.r.to:foe;look=null;tiers=R?R.lv:save.ammo;LIMIT=R?R.n||5:TEST?TEST.n:4;THROWS=!R?fixLoad(save.load,LIMIT,isTest()?save.got:gotNow()):Array.isArray(R.th)?R.th.map(i=>AMMO[i]?i:0):throwsOf(R.got||[1,1,1,1],LIMIT);
  for(const o of objs)if(o.kind==='boss')o.hp=o.max=BOSSHP;
  armed=false;Events.off(eng,'collisionStart');Events.on(eng,'collisionStart',hits);if(!R)for(let i=0;i<(mine?40:150);i++)Engine.update(eng,1000/120);
  objs.forEach((o,i)=>{o.no=i});sid=100;
  if(!R)rec={n:LIMIT,th:THROWS.slice(),lv:save.ammo.slice(),got:save.got.slice(),fort:objs.map(o=>({k:o.kind,m:o.m,w:o.w,h:o.h,r:o.roof||undefined,x:Math.round(o.position.x-FX),y:Math.round(o.position.y),a:+o.angle.toFixed(2)})),t:[]};
  armed=true;used=[];sel=0;loot=shown=0;combo=0;pull={x:0,y:0};drag=null;bubble=null;ending=0;slow=1;state='intro';intro=0;calm=0;acc=0;
  ext=extent(objs.map(o=>o.position.x-FX));top0=Math.max(...objs.map(o=>-o.bounds.min.y+(o.kind==='boss'?50:0)));spare=0;totals={guard:count('guard'),block:count('block')};
  $('sign').textContent=R?`${FAMILY[hero].name} attacks ${own===me?'your fort':FAMILY[own].name}!`:isTest()?'Can your fort take it?':`Bury ${FAMILY[foe].name} in snow!`;$('sign').classList.add('on');$('hint').textContent='';ui();
}
// ---------- recording and replays ----------
// rec = the attack being recorded: {lv, fort, t: one per throw {s: which snowball, p: pull, f: frames, e: events}}. A frame (every 6th step)
// lists only what moved: id, x, y, angle*100. Pictures are recorded, not worked out again, because phones do not all calculate exactly the same.
let late=[]; // places for things that only appear a moment later (the buried one)
let rec=null,cur=null,rp=null,stepN=0,sid=100,seenAt=new Map();
const ev=(...a)=>{if(cur)cur.e.push([stepN,...a.map(v=>typeof v==='number'?Math.round(v*10)/10:v)])};
const spots=o=>[Math.round(o.position.x-FX),Math.round(o.position.y),Math.round(o.angle*100)];
function record(){const f=[];for(const o of[...objs,...shots]){const p=spots(o),k=p.join(),was=seenAt.get(o.no);if(was!==k){seenAt.set(o.no,k);f.push(o.no,...p)}}cur.f.push(f)}
function spawn(p){
  const x=FX+p.x;if(![p.x,p.y,p.a].every(Number.isFinite))return;
  const b=p.k==='boss'?boss(x,p.y+60):p.k==='guard'?guard(x,p.y+34):block(x,p.y,clamp(+p.w||60,10,400),clamp(+p.h||60,10,400),MAT[p.m]?p.m:'ice',p.r===1);Body.setAngle(b,p.a);
}
function playback(r,d){away('intro');rp={r,d,i:-1};foe=r.by;mode='replay';show('');load()}
function rpStep(){
  stepN++;const T=rp.d.t[rp.i];
  if(stepN%6===1){for(const o of[...objs,...shots])if(o.to){Body.setPosition(o,{x:o.to[0],y:o.to[1]});Body.setAngle(o,o.to[2]);o.to=null}
    const f=T.f[(stepN-1)/6]||[];for(let i=0;i<f.length;i+=4){const o=objs.find(o=>o.no===f[i])||shots.find(o=>o.no===f[i]);if(!o){late.push(f.slice(i,i+4));continue}
      o.from=[o.position.x,o.position.y,o.angle];o.to=[FX+f[i+1],f[i+2],f[i+3]/100];Body.setVelocity(o,{x:(o.to[0]-o.from[0])/6,y:(o.to[1]-o.from[1])/6})}}
  late=late.filter(([id,x,y,a])=>{const o=objs.find(o=>o.no===id)||shots.find(o=>o.no===id);if(!o)return stepN%6!==0;o.from=[o.position.x,o.position.y,o.angle];o.to=[FX+x,y,a/100];return false});
  const k=((stepN-1)%6+1)/6;for(const o of[...objs,...shots])if(o.to){const l=j=>o.from[j]+(o.to[j]-o.from[j])*k,v={...o.velocity};Body.setPosition(o,{x:l(0),y:l(1)});Body.setAngle(o,l(2));Body.setVelocity(o,v)}
  while(rp.e<T.e.length&&T.e[rp.e][0]<=stepN){const[,k,...a]=T.e[rp.e++],o=objs.find(o=>o.no===a[0]),s=shots.find(o=>o.no===a[0]);
    if(k==='d'&&o)o.dead=true;
    if(k==='s'){const A=a[1]==='spark'?SPARK:a[1]==='lump'?LUMP:AMMO.find(q=>q.k===a[1]);if(A){sid=a[0];shot(A.k,clamp(a[2],5,40),A.d,FX+a[3],a[4],0,0)}}
    if(k==='l'&&s){s.landed=true;s.landT=time;puff(s.position.x,s.position.y,10,'#fff',5);shake=8;sfx.thud(.7)}
    if(k==='b'&&s)boom(s);
    if(k==='r'&&s)s.back=true;
    if(k==='g'&&s)grow(s);
    if(k==='u'&&s)s.up=true;
    if(k==='p'&&s)crackle(s);
    if(k==='m'&&s)morph(s,a[1]);
    if(k==='q'&&s)pop(s);
    if(k==='z'&&o)ice(o);
    if(k==='v'&&s)burstBubble(s,objs.find(o=>o.no===a[1]));
    if(k==='x'){puff(FX+a[0],a[1],18,'#fff',6);sfx.throw()}
    if(k==='h'&&o)bonk(o,o.position)}
}
function rpTick(){
  if(state==='intro'&&intro>3){state='aim';armT=0;$('sign').classList.remove('on');nextThrow()}
  else if(state==='aim'){const T=rp.d.t[rp.i],k=clamp((armT-.5)/.6,0,1);drag=k>0?{ai:1}:null;pull={x:T.p[0]*k,y:T.p[1]*k};
    if(armT>1.35){state='fly';drag=null;used[sel]=1;pull={x:0,y:0};heroJump=1;trail=[];sfx.throw();stepN=0;rp.e=0;ending=0;ui()}}
  else if(state==='fly'){calm=0;if(stepN>rp.d.t[rp.i].f.length*6+20&&slowT<=0)nextThrow()}
}
function nextThrow(){
  rp.i++;const T=rp.d.t[rp.i];if(T&&THROWS[T.s]!==undefined){sel=T.s;state='aim';armT=0;ui();return}
  state='end';const down=!objs.some(o=>o.kind==='boss'),r=rp.r,mine=r.to===me;
  $('etitle').textContent=down?`${FAMILY[r.by].name} buried ${mine?'you':FAMILY[r.to].name}!`:mine?'Your fort held!':`${FAMILY[r.to].name} survived!`;
  $('stars').innerHTML=$('loot').innerHTML=$('xbar').innerHTML='';$('goals').textContent=mine?down?'Rebuild it stronger, or get them back!':'Nice building!':'';
  const d=rp.d;$('third').style.display='';$('third').textContent='Watch again';$('third').onclick=()=>playback(r,d);
  $('again').textContent=mine?'Fix my fort':'Attack';$('again').onclick=()=>mine?build():(foe=r.to,start('raid'));
  $('next').textContent=mine?`Attack ${FAMILY[r.by].name}!`:'Carry on';$('next').onclick=()=>mine?(foe=r.by,start('raid')):home();
  $('end').classList.add('on');ui();
}
function hits(e){
  if(!armed)return;
  for(const p of e.pairs){
    if(p.bodyA.isSensor||p.bodyB.isSensor)continue; // dragons, black holes and magnets do their own thing (powers)
    const a=p.bodyA,b=p.bodyB,n=p.collision.normal,v=Math.abs((a.velocity.x-b.velocity.x)*n.x+(a.velocity.y-b.velocity.y)*n.y);
    // a Boom Gift goes off the moment it touches the fort, however softly; on the snow a moment later
    for(const[o,q]of[[a,b],[b,a]])if(o.kind==='shot'&&o.k==='gift'&&!o.gone&&q.kind!=='shot')o.fuse=Math.min(o.fuse||9,q.kind==='ground'?.25:.001);
    if(v<2.2)continue;
    for(const[o,q]of[[a,b],[b,a]])if(o.kind==='shot'&&!q.dead){if(q.m==='bouncy'){p.restitution=1.5;q.boing=time;if(lim('boing',60))tone(190,.28,{to:520,v:.35})}if(q.m==='spike'&&!o.cut&&o.r>11)o.cut=1}
    const m=a.isStatic?b.mass:b.isStatic?a.mass:a.mass*b.mass/(a.mass+b.mass),at=p.collision.supports[0]||a.position;
    const f=v*Math.min(m,5);
    if(f>7)sfx.thud(clamp(f/45,.12,1));
    for(const[o,q]of[[a,b],[b,a]]){
      if(o.kind==='shot'){if(!o.landed){o.landed=true;ev('l',o.no);o.landT=time;puff(at.x,at.y,10,'#fff',5);shake=Math.max(shake,Math.min(12,f*.3));buzz(15)}}
      if(o.hp>0)harm(o,q.kind==='shot'?f*1.35*q.pow*(o.m==='bouncy'?.3:1):f*(o.kind==='block'?.62:1.05),q,at)
    }
  }
}
function bonk(o,at){ev('h',o.no);o.last=time;o.hit++;o.face=1;if(o.hp>0){sfx.yelp();say(lookOf(own).santa?['Ho ho OW!','Naughty list!','My beard!']:FAMILY[own].say);txt(o.position.x,o.position.y-80,'BONK!','#ffd45e',30)}puff(at.x,at.y,12,'#fff',5)}
function harm(o,d,by,at){
  if(o.dead||d<1.5)return;
  if(o.kind==='boss'&&by&&by.kind==='shot'&&by.k!=='spark')d=Math.max(d,10*by.pow);
  o.hp-=d;
  if(o.kind==='boss'&&time-(o.last||-9)>.25)bonk(o,at)
  if(o.kind==='guard')o.face=.6;
  if(o.hp<=0){o.dead=true;if(by&&by.kind==='shot'&&o.kind==='block'){const k=by.thru||.72;by.keep={x:by.velocity.x*k,y:by.velocity.y*k};if(by.wave)wave(by,o.position)}}
}
function gain(n,x,y){
  if(mode==='replay'){if(own===me)txt(x,y-30,'Oh no!','#fff',26);return}
  loot+=n;combo=time-comboT<1.4?combo+1:1;comboT=time;
  for(let i=0;i<Math.min(12,n/4);i++)fly.push({x:x+rnd(-20,20),y:y+rnd(-20,20),vx:rnd(-5,5),vy:rnd(-11,-4),t:-i*.05,v:n/Math.min(12,Math.ceil(n/4)),r:rnd(0,6)});
  txt(x,y-30,`+${n}`,'#ffd45e',26);if(combo>1)txt(x,y-70,`${combo}x COMBO!`,'#fff',24+combo*3);
}
function die(o){
  ev('d',o.no);
  const {x,y}=o.position;
  if(o.kind==='block'){
    for(let i=0;i<13;i++)parts.push({x:x+rnd(-.5,.5)*o.w,y:y+rnd(-.5,.5)*o.h,vx:o.velocity.x*.5+rnd(-4,4),vy:o.velocity.y*.4+rnd(-6,1),r:rnd(6,14),a:rnd(0,6),s:rnd(-.3,.3),l:1,d:rnd(.9,1.7),sq:(o.m==='spike'?'ice':o.m)+'-bit'+(1+i%3)});
    puff(x,y,5,'#fff',3);sfx[{spike:'ice',shield:'ice',diamond:'steel'}[o.m]||(o.m in sfx?o.m:'snow')]();shake=Math.max(shake,5);
  }else if(o.kind==='guard'){puff(x,y,26,'#fff',7);sfx.snow();gain(10,x,y)}
  else if(o.kind==='boss'){
    spare=LIMIT-thrown();sfx.boom();sfx.yelp();buzz([60,40,140]);slow=.18;slowT=.85;shake=22;puff(x,y,60,'#fff',11);gain(50,x,y);txt(x,y-110,'SNOWED!','#fff',54);
    // buried in a snowball
    const q=add(Object.assign(Bodies.circle(x,y+8,44,{density:.0008,friction:.9,frictionAir:.01}),{kind:'buried',no:99}));Body.setVelocity(q,o.velocity);if(cur)seenAt.delete(99);camGoal={x,y,t:1.1};
  }
  Composite.remove(eng.world,o);goalUI();
}
const puff=(x,y,n,col,s)=>{for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(.2,1)*s;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,r:rnd(3,11),l:1,d:rnd(1.2,2.6),c:col})}if(parts.length>420)parts.splice(0,parts.length-420)};
// the heavy ones crack everything around each block they smash: wave = [how far, how hard]. The person behind it feels only a third.
function wave(b,at){const[R,P]=b.wave;for(const o of objs)if(!o.dead&&o.hp>0){const d=Math.hypot(o.position.x-at.x,o.position.y-at.y);if(d<R)harm(o,(1-d/R)*P*(1+.3*b.lv)*(o.kind==='boss'?.33:1),null,o.position)}}
const txt=(x,y,s,col,z)=>pops.push({x,y,s,col,z,t:0});
const say=l=>{bubble={s:l[Math.floor(Math.random()*l.length)],t:2.2}};

function shot(k,r,d,x,y,vx,vy){
  const o={density:d,friction:.6,frictionAir:0,restitution:.18},b=k==='stone'?Bodies.rectangle(x,y,r*2.3,r*1.8,{...o,friction:0,frictionStatic:0,restitution:0,chamfer:{radius:8}}):k==='cube'?Bodies.rectangle(x,y,r*2,r*2,{...o,chamfer:{radius:3}}):Bodies.circle(x,y,r,o);
  if(k==='stone')Body.setInertia(b,Infinity); // always flat on its belly
  Object.assign(b,{kind:'shot',k,r,born:time,lv:tiers[AMMO.findIndex(a=>a.k===(k==='spark'?'fire':k))]||0});b.pow=1+.3*b.lv;b.no=sid++;ev('s',b.no,k,r,x-FX,y);Composite.add(eng.world,b);shots.push(b);Body.setVelocity(b,{x:vx,y:vy});return b}
function fire(){
  const a=AMMO[THROWS[sel]];stepN=0;seenAt=new Map(objs.map(o=>[o.no,spots(o).join()]));cur={s:sel,p:[Math.round(pull.x),Math.round(pull.y)],f:[],e:[]};if(rec)rec.t.push(cur);
  shot(a.k,a.r,a.d,SLING.x+pull.x,SLING.y+pull.y,-pull.x*POWER,-pull.y*POWER);
  if(a.k==='back')Body.setAngularVelocity(shots[shots.length-1],-.3);
  if(THROWS[sel]===GOLD&&!TEST&&!isTest()){save.goldDay=today();keep()}
  used[sel]=1;state='fly';flightT=0;calm=0;heroJump=1;trail=[];sfx.throw();buzz(25);pull={x:0,y:0};
  $('hint').textContent=a.tip;look=null;if(!save.thrown){save.thrown=1;keep()}ui();
}
function special(){
  const b=shots.find(s=>!s.used&&!s.landed&&time-s.born>.06);if(!b){const g=shots.find(s=>s.k==='gift'&&!s.gone);if(g)boom(g);return}
  b.used=true;const v=b.velocity,p=b.position;if(b.k!=='gift')ev('x',p.x-FX,p.y);$('hint').textContent='';buzz(20);
  if(b.k==='ball'){const l=Math.hypot(v.x,v.y)||1,k=Math.max(30,l*1.5)/l;Body.setVelocity(b,{x:v.x*k,y:v.y*k});puff(p.x,p.y,16,'#fff',5);sfx.throw()}
  if(b.k==='trio'){for(const s of[-1,1]){const n=shot('trio',13,.0042,p.x,p.y+s*30,v.x*1.05,v.y+s*2.8);n.used=true}puff(p.x,p.y,16,'#fff',5);sfx.snow()}
  if(b.k==='big'){Body.setVelocity(b,{x:v.x*.35,y:27});puff(p.x,p.y,20,'#fff',6);tone(700,.3,{to:120,v:.3})}
  // boomerang: one straight line back to the slingshot, nothing pulls it down on the way (see step)
  if(b.k==='back'){const dx=SLING.x-p.x,dy=SLING.y-p.y,l=Math.hypot(dx,dy)||1;b.back=true;b.pow*=1.2;b.thru=.76;Body.setDensity(b,.005);ev('r',b.no);Body.setVelocity(b,{x:dx/l*32,y:dy/l*32});Body.setAngularVelocity(b,-.5);puff(p.x,p.y,16,'#fff',5);sfx.throw()}
  // curling stone: drops, then slides along the snow into the bottom of the fort
  if(b.k==='stone'){b.pow*=4.7;b.thru=.95;b.wave=[90,20];Body.setDensity(b,.01);Body.setVelocity(b,{x:Math.max(21,v.x),y:20});puff(p.x,p.y,16,'#fff',5);tone(600,.25,{to:160,v:.25})}
  // firecracker: up, then it bursts (see update)
  if(b.k==='fire'){b.up=true;b.fuseUp=.42;ev('u',b.no);Body.setVelocity(b,{x:v.x*.3,y:-19});Body.setAngle(b,-TAU/8);Body.setAngularVelocity(b,0);puff(p.x,p.y,16,'#ffd45e',6);tone(420,.42,{to:1900,v:.16})}
  if(b.k==='cube'){b.pow*=4.3;b.thru=.92;b.wave=[150,31];Body.scale(b,GROW,GROW);ev('g',b.no);grow(b);Body.setVelocity(b,{x:v.x*.8,y:v.y*.8+3})}
  if(b.k==='gift')boom(b);
  if(b.k==='dragon'){b.isSensor=true;b.met=new Set();b.dir=clamp(Math.atan2(v.y,v.x),-.25,.5);Body.scale(b,2,2);morph(b,'dragon')}
  if(b.k==='hole'){b.isSensor=true;Body.scale(b,1.8,1.8);morph(b,'hole')}
  if(b.k==='magnet'){b.isSensor=true;morph(b,'mag')}
  if(b.k==='snow'){b.gone=true;morph(b,'snow');for(let i=0;i<18;i++){const q=shot('lump',LUMP.r,LUMP.d,FX+ext[0]-230-Math.floor(i/6)*60,-28-(i%6)*52,POWERS.lump[0],-1);q.used=true;q.pow=POWERS.lump[1];q.thru=.8}}
  if(b.k==='gold'){const l=Math.hypot(v.x,v.y)||1;goldOn(b);Body.setVelocity(b,{x:v.x/l*36,y:v.y/l*36});morph(b,'gold')}
}
// ---------- the trophy balls ----------
const POWERS={lump:[12,.7],gold:[5.2,[150,32],240,60],dragon:[9,20],hole:[300,3.2,55,1.6,110],mag:[4]}; // tuned with private/shots/n8.py
// what a ball turns into when you tap: only looks and sound, so a replay can do it too
function morph(b,how){
  ev('m',b.no,how);b.how=how;const{x,y}=b.position;
  if(how==='dragon'){b.r=40;b.grew=time;puff(x,y,26,'#7cc4ee',9);puff(x,y,18,'#fff',8);noise(.8,{f:300,to:1500,v:.5,type:'bandpass'});tone(170,.7,{type:'sawtooth',to:90,v:.12})}
  if(how==='hole'){b.r=32;b.grew=time;puff(x,y,22,'#6a3fb0',8);tone(400,1.1,{to:45,v:.5})}
  if(how==='mag'){puff(x,y,16,'#ffd45e',7);for(let i=0;i<5;i++)tone(140,.09,{type:'square',v:.1,at:i*.13})}
  if(how==='heavy'){puff(x,y,10,'#fff',5);tone(500,.2,{to:120,v:.25})}
  if(how==='snow'){puff(x,y,30,'#fff',11);noise(1.8,{f:180,to:900,v:1});shake=16;buzz([80,40,120])}
  if(how==='gold'){puff(x,y,22,'#ffd45e',9);sfx.throw();sfx.star(1)}
  if(how==='bang'){sfx.boom();shake=20;buzz(90);puff(x,y,36,'#ffd45e',13);puff(x,y,24,'#fff',9);puff(x,y,18,'#f0a818',10);pops.push({ring:1,x,y,t:0})}
  if(how==='lift'){puff(x,y,16,'#ffd45e',7);tone(200,.6,{to:900,v:.2})}
  if(how==='cut'){b.r*=.65;puff(x,y,14,'#c9ecfb',7);sfx.ice()}
}
function ice(o){ev('z',o.no);o.m='ice';o.max=MAT.ice.hp;o.hp=Math.min(o.hp,o.max);puff(o.position.x,o.position.y,6,'#c9ecfb',4)}
// the golden snowball ploughs on, and the first thing it touches sets off a golden blast
function goldOn(b){if(b.on)return;b.on=true;b.pow*=POWERS.gold[0];b.thru=.93;b.wave=POWERS.gold[1];Body.setDensity(b,.009)}
function goldBang(b){b.banged=true;morph(b,'bang');const{x,y}=b.position,[,,R,D]=POWERS.gold;
  for(const o of objs){if(o.dead||o.isStatic)continue;const dx=o.position.x-x,dy=o.position.y-y,d=Math.hypot(dx,dy)||1;if(d>R)continue;const k=1-d/R;Body.setVelocity(o,{x:o.velocity.x+dx/d*k*15,y:o.velocity.y+dy/d*k*15-k*5});if(o.hp>0)harm(o,k*D*b.pow/POWERS.gold[0],null,o.position)}}
// a black hole ends with a bang
function pop(b){if(b.gone)return;b.gone=true;ev('q',b.no);const{x,y}=b.position;sfx.boom();shake=16;buzz(80);puff(x,y,30,'#6a3fb0',12);puff(x,y,20,'#fff',9);pops.push({ring:1,x,y,t:0});if(mode==='replay')return;
  for(const o of objs){if(o.dead||o.isStatic)continue;const dx=o.position.x-x,dy=o.position.y-y,d=Math.hypot(dx,dy)||1;if(d>190)continue;const k=1-d/190;Body.setVelocity(o,{x:dx/d*k*14,y:dy/d*k*14-4});if(o.hp>0)harm(o,k*POWERS.hole[2]*b.pow,null,o.position)}}
// a shield bubble eats the first thing that comes near, and is gone
function burstBubble(s,o){ev('v',s.no,o?o.no:0);s.gone=true;const{x,y}=s.position;puff(x,y,18,'#8fd6ff',8);if(o)pops.push({ring:1,x:o.position.x,y:o.position.y,t:0});tone(1500,.25,{to:300,v:.25});sfx.ice();if(o)o.dead=true}
// one half goes on, the other half bounces back; both only half as strong
function split(s){s.cut=2;if(s.gone)return;const v=s.velocity;Body.scale(s,.65,.65);s.pow*=.5;morph(s,'cut');const n=shot(s.k,s.r,s.density,s.position.x-s.r*2,s.position.y-s.r*2,-Math.abs(v.x)*.5-3,-9);n.cut=2;n.used=true;n.pow=s.pow}
function powers(){
  for(const o of objs)if(o.held&&o.held.gone&&!o.dead){o.held=null;o.isSensor=false}
  for(const s of shots){if(s.gone)continue;
    if(s.k==='gold'){goldOn(s);if(s.landed&&!s.banged)goldBang(s)}
    if(s.how&&s.isSensor){const p=s.position,live=objs.filter(o=>!o.dead&&!o.isStatic);s.n=(s.n||0)+1;
      if(s.how==='dragon'){if(p.y>-45)s.dir=Math.min(s.dir,-.03);const a=s.dir+Math.sin(s.n/13)*.4;Body.setVelocity(s,{x:Math.cos(a)*19,y:Math.sin(a)*19});Body.setAngle(s,a*.6);
        for(const q of Matter.Query.collides(s,live)){const o=q.bodyA===s||q.bodyA.parent===s?q.bodyB:q.bodyA;if(s.met.has(o))continue;s.met.add(o);if(o.kind==='block'){if(o.m!=='diamond')ice(o);harm(o,POWERS.dragon[0],null,o.position)}else harm(o,POWERS.dragon[1],null,o.position)}
        if(p.x>FX+ext[1]+260||p.y<-1200)s.gone=true}
      if(s.how==='hole'){Body.setVelocity(s,{x:0,y:0});Body.setAngle(s,s.n*.14);const[R,K,,H]=POWERS.hole;for(const o of live){const dx=p.x-o.position.x,dy=p.y-o.position.y,d=Math.hypot(dx,dy)||1;if(d>R||o.kind==='shot')continue;if(d<70)harm(o,H,null,o.position);const k=K*(1-d/R*.7)*clamp(5/o.mass,.3,1);Body.setVelocity(o,{x:o.velocity.x*.985+(dx-dy*.3)/d*k,y:o.velocity.y*.985+(dy+dx*.3)/d*k})}
        if(s.n>POWERS.hole[4])pop(s)}
      // magnet: hangs still, the steel comes straight out through everything, sticks to it, and up it goes with all of it
      if(s.how==='mag'){if(!s.load){s.load=live.filter(o=>o.m==='steel');s.load.forEach((o,i)=>{o.held=s;o.isSensor=true;o.slot=i/s.load.length*TAU})}
        const L=s.load.filter(o=>!o.dead),up=s.lift?Math.min(16,(s.n-s.lift)*.3):0,vy=s.lift?-up:p.y>-190?-3:0;Body.setVelocity(s,{x:0,y:vy});Body.setAngle(s,Math.sin(s.n*.5)*.2);let all=true;
        for(const o of L){const dx=p.x+Math.cos(o.slot)*62-o.position.x,dy=p.y+Math.sin(o.slot)*62-o.position.y,d=Math.hypot(dx,dy)||1,k=Math.min(d,4+s.n*.25,22);if(d>25)all=false;Body.setVelocity(o,{x:dx/d*k,y:dy/d*k+(d<25?vy:0)});Body.setAngularVelocity(o,d>25?.06:0)}
        if(L.length){if(!s.lift&&(all&&s.n>45||s.n>220)){s.lift=s.n;morph(s,'lift');s.how='mag'}if(p.y<-1300){for(const o of L)o.dead=true;s.gone=true}}
        else if(s.n>25){s.isSensor=false;s.pow*=POWERS.mag[0];s.thru=.85;Body.setDensity(s,.008);Body.setVelocity(s,{x:9,y:24});morph(s,'heavy')}}
    }
    if(!s.gone&&s.k!=='gone')for(const o of objs)if(o.m==='shield'&&!o.dead&&Math.hypot(o.position.x-s.position.x,o.position.y-s.position.y)<BUBBLE+s.r){burstBubble(s,o);break}
  }
}
const GROW=2.5;
function grow(b){b.r*=GROW;b.grew=time;const{x,y}=b.position;puff(x,y,24,'#fff',9);sfx.ice();tone(150,.35,{type:'triangle',to:520,v:.3})}
function crackle(b){
  if(b.gone)return;b.gone=true;ev('p',b.no);const{x,y}=b.position,v=b.velocity;sfx.boom();shake=12;buzz(60);puff(x,y,26,'#ffd45e',11);puff(x,y,22,'#e8503f',9);pops.push({ring:1,x,y,t:0});
  if(mode!=='replay')for(let i=0;i<9;i++){const q=shot('spark',SPARK.r,SPARK.d,x+(i-4)*17,y+Math.abs(i-4)*4,(i-4)*1.5+v.x*.3,11-Math.abs(i-4)*.6);q.used=true;q.pow*=1.3;q.thru=.76;q.wave=[44,4]}
}
function boom(b){
  if(b.gone)return;b.gone=true;ev('b',b.no);const{x,y}=b.position;sfx.boom();shake=20;buzz(90);slow=.35;slowT=.25;
  puff(x,y,34,'#ffd45e',12);puff(x,y,26,'#e8503f',10);puff(x,y,26,'#fff',9);pops.push({ring:1,x,y,t:0});
  if(mode==='replay')return;
  for(const o of objs){if(o.dead||o.isStatic)continue;const dx=o.position.x-x,dy=o.position.y-y,d=Math.hypot(dx,dy)||1;if(d>200)continue;const k=1-d/200;
    Body.setVelocity(o,{x:o.velocity.x+dx/d*k*17,y:o.velocity.y+dy/d*k*17-k*5});if(o.hp>0)harm(o,k*42*b.pow,null,o.position)}
}
// between throws a fort that lies still is left alone, so nothing creeps
const frozen=()=>(state==='intro'||state==='aim')&&!objs.some(o=>o.speed>.25);
function step(){
  if(mode==='replay'){if(state==='fly')rpStep()}
  else if(!frozen()){for(const s of shots)if(s.back&&(!s.landed||s.speed>14))s.force.y-=s.mass*eng.gravity.y*eng.gravity.scale;powers();Engine.update(eng,1000/120);for(const s of shots.slice())if(s.cut===1)split(s);if(cur){stepN++;if(stepN%6===0&&cur.f.length<260)record()}}
  for(const s of shots){if(s.keep){Body.setVelocity(s,s.keep);s.keep=null}}
  let dead=objs.filter(o=>o.dead);if(dead.length){objs=objs.filter(o=>!o.dead);dead.forEach(die)}
}
const tick=(ok,s)=>`<img src="${ART[ok?'star':'nostar'].s}"> ${s}`;
function finish(){
  if(state==='end')return;state='end';
  cur=null;$('third').style.display='none';const down=!objs.some(o=>o.kind==='boss');
  if(isTest()){$('etitle').textContent=down?'Your fort gave in!':'Your fort held!';$('stars').innerHTML=$('loot').innerHTML=$('xbar').innerHTML='';$('goals').textContent='That was only a test. Nobody saw it.';
    $('again').textContent='Back to building';$('again').onclick=build;$('next').textContent='Try again';$('next').onclick=retry;$('end').classList.add('on');ui();return}
  const g=!count('guard'),st=down?1+g+(spare>0):0;loot+=PLAYED+(down?spare*10:0);
  if(TEST)return testEnd(down,st);
  const had=rivals().every(k=>save.stars[k]);save.stars[foe]=Math.max(save.stars[foe]||0,st);world_.tried[foe]=foeV;sendRaid({me,to:foe,fv:foeV,stars:st,left:spare,replay:rec});const champ=!had&&rivals().every(k=>save.stars[k]);
  $('etitle').textContent=champ?'You buried everyone! CHAMPION!':down?['','Got \'em!','Great attack!','PERFECT!'][st]:`${FAMILY[foe].name} survived!`;
  $('goals').innerHTML=[tick(down,`Bury ${FAMILY[foe].name} in snow`),tick(g,'Smash every snowman'),tick(down&&spare>0,'Bury them with a throw left')].join('<br>');
  $('again').textContent=st===3?'Attack again':down?'Go for 3 stars':'Try again';$('again').onclick=retry;
  tally(st);reward(st,down);
}
function testEnd(down,st){
  TEST.tries++;if(down)TEST.won++;const starter=TEST.fort==='start';$('etitle').textContent=down?'Buried!':`${FAMILY[foe].name} survived!`;$('stars').innerHTML=`<i><img src="${ART.star.s}"></i>`.repeat(3);
  $('goals').textContent=`Buried ${TEST.won} of ${TEST.tries} tries with ${TEST.n} shots`;$('loot').innerHTML=$('xbar').innerHTML='';
  $('third').style.display=starter||save.got[1]?'':'none';$('third').textContent=starter?'Next fort':'Change snowballs';$('third').onclick=()=>{if(!starter)return loadout('test');const l=rivals();foe=l[(l.indexOf(foe)+1)%l.length];start('raid')};
  $('again').textContent='Other tests';$('again').onclick=()=>location.href='admin.html';$('next').textContent='Try again';$('next').onclick=retry;
  $('end').classList.add('on');$('sign').classList.remove('on');ui();down?sfx.win():sfx.lose();[...$('stars').children].forEach((e,i)=>{if(i<st)setTimeout(()=>{e.className='y';sfx.star(i)},300+i*300)});
}
function testStart(){
  me='jacob';takeSave({built:1,thrown:1,got:TEST.got.slice()});ui0();foe=rivals()[0];const f=TEST.fort;
  world_.forts=f==='start'?{}:{[foe]:AUTO().map((p,i)=>p.m?{...p,m:f==='trophy'?{1:'spike',5:'bouncy',6:'spike',21:'bouncy',23:'shield',20:'diamond'}[i]||(p.k==='plank'?'steel':'ice'):f==='mix'?p.k==='plank'?'wood':p.x<-100?'brick':'ice':f}:p)};TEST.got.length>1?loadout('test'):start('raid');
}
function reward(st,good){
  const x0=save.xp,w0=save.won,n=Math.round(loot),got=addXp(n);award();keep();
  $('stars').innerHTML=`<i><img src="${ART.star.s}"></i>`.repeat(3);$('next').textContent=save.golds.length?'Open gold present!':save.gifts?'Open present!':'Carry on';$('next').onclick=presents()?gift:home;
  $('loot').innerHTML='&nbsp;';$('xbar').innerHTML=barHTML(x0,w0);$('end').classList.add('on');$('sign').classList.remove('on');ui();good?sfx.win():sfx.lose();
  [...$('stars').children].forEach((e,i)=>{if(i<st)setTimeout(()=>{e.className='y';sfx.star(i);buzz(30)},450+i*380)});
  const t0=performance.now()+500;let seen=w0;(function up(){if(state!=='end')return;const k=clamp((performance.now()-t0)/1100,0,1);let x=x0+n*k,w=w0;while(got&&x>=need(w)&&w<w0+got){x-=need(w);w++}
    $('loot').textContent=`+${Math.round(n*k)} XP`;$('xbar').innerHTML=barHTML(x,w);if(w>seen){seen=w;sfx.win();buzz([30,30,80]);$('xbar').classList.add('got')}
    if(k<1){if(k>0&&lim('cnt',60))sfx.coin(k*16);requestAnimationFrame(up)}})();$('xbar').classList.remove('got');
}

// ---------- update ----------
function update(dt){
  time+=dt;if(slowT>0){slowT-=dt;if(slowT<=0)slow=1}
  shake*=Math.pow(.004,dt);heroJump=Math.max(0,heroJump-dt*1.6);if(bubble&&(bubble.t-=dt)<0)bubble=null;
  const ds=dt*slow*60;
  for(const p of parts){p.x+=p.vx*ds;p.y+=p.vy*ds;p.vy+=(p.sq?.3:.06)*ds;p.vx*=Math.pow(.97,ds);p.l-=dt*slow*p.d;if(p.sq){p.a+=p.s*ds;if(p.y>-3){p.y=-3;p.vy*=-.35;p.vx*=.7}}}
  parts=parts.filter(p=>p.l>0);
  if(['menu','home','lead','load','gift','build','trophy'].includes(state)){if(state==='build')buildTick(dt);const z=state==='build'?buildZ():state==='home'?Math.min(1,W/S/(ext[1]-ext[0]+500)):1,x=state==='build'?FX+buildX:state==='home'?FX-60:BASE,k=1-Math.pow(.01,dt);cam.x+=(x-cam.x)*k;cam.z+=(z-cam.z)*k;cam.y+=(restY(z)-cam.y)*k;if(state!=='build')return;for(const p of pops)p.t+=dt;return}
  acc+=dt*slow;let n=0;while(acc>1/120&&n++<8){step();acc-=1/120}if(n>8)acc=0;
  for(const p of pops)p.t+=dt;pops=pops.filter(p=>p.t<(p.ring?.4:1.1));
  for(const o of objs)if(o.face>0)o.face-=dt;
  for(const f of fly){f.t+=dt;if(f.t<0)continue;if(f.t<.35){f.x+=f.vx*dt*60;f.y+=f.vy*dt*60;f.vy+=.5*dt*60}else{const j=toWorld(W-60,34),k=Math.min(1,(f.t-.35)*3.2*dt*8+dt*4);f.x+=(j.x-f.x)*k;f.y+=(j.y-f.y)*k;if(f.t>.95){f.done=1;shown+=f.v;sfx.coin(shown/6);const e=$('jar');e.innerHTML=XP(Math.min(shown,loot));e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}}
  fly=fly.filter(f=>!f.done);
  if(state==='intro'){intro+=dt;if(intro>3&&mode!=='replay')begin()}if(mode==='replay')rpTick();
  for(const s of shots.slice()){if(s.fuseUp&&(s.fuseUp-=dt*slow)<=0)crackle(s);if(s.k==='stone'&&s.landed&&s.position.y>-s.r*2&&s.speed>4&&lim('slide',40))puff(s.position.x-s.r,-3,2,'#fff',3);if((s.up||s.k==='spark')&&!s.landed&&lim('spark'+s.no,45))puff(s.position.x,s.position.y,1,'#ffd45e',1);
    if(s.fuse&&(s.fuse-=dt*slow)<=0)boom(s);if(!s.landed&&s.k!=='spark'&&s.k!=='lump'&&!['hole','mag'].includes(s.how)&&lim('tr',22))trail.push({x:s.position.x,y:s.position.y,r:s.r*.32});
    if(s.gone||(s.landed&&time-s.landT>2.6)||s.position.x>FX+1100||s.position.x<-300||(s.back&&s.position.x<SLING.x+30)){s.rm=1;if(!s.gone)puff(s.position.x,s.position.y,14,'#fff',4);Composite.remove(eng.world,s)}}
  shots=shots.filter(s=>!s.rm);
  if(state==='fly'&&mode!=='replay'){
    flightT+=dt;const moving=objs.some(o=>o.speed>.9&&o.position.x<FX+1000);calm=moving||shots.some(s=>!s.landed)||slowT>0?0:calm+dt;
    if(calm>.8||flightT>9){cur=null;const b=objs.some(o=>o.kind==='boss'),rest=objs.some(o=>o.kind==='guard'),left=thrown()>=LIMIT?-1:THROWS.findIndex((_,i)=>!used[i]);
      if(left<0||(!b&&!rest)){ending+=dt;if(ending>.55)finish()}else{sel=left;state='aim';armT=0;hint();ui();if(!b)$('hint').textContent='Buried! Now smash the snowmen for another star.'}}
  }
  armT+=dt;
  // camera
  let gx=look===null?BASE:look,gz=1,gy=null;const live=shots.find(s=>!s.landed);
  if(state==='intro'){const k=clamp((intro-1.5)/1.4,0,1),e=k*k*(3-2*k);gx=mid()+(BASE-mid())*e;const f=fortZ(1.12,11.5);gz=f+(1-f)*e}
  else if(camGoal&&(camGoal.t-=dt)>0){gx=camGoal.x;gy=camGoal.y-20;gz=1.6}
  else if(state==='fly'&&live){gx=clamp(live.position.x+90,BASE,Math.max(FX-40,FX+ext[1]-330));gz=1.05;gy=Math.min(restY(gz),live.position.y+H*.3/S)}
  else if(state==='fly'||state==='end'){gx=mid();gz=fortZ(1.12,8)}
  else if(state==='aim'&&drag&&!drag.pan){gz=clamp(W/S/(1430+ext[1]),.4,1);gx=-60+W/S/gz/2}   // while you pull, both ends are in view
  else if(look!==null){const f=clamp((look-BASE)/(mid()-BASE-40),0,1);gz=1+(fortZ(1,8)-1)*f}
  if(gy===null)gy=restY(gz);
  const k=1-Math.pow(state==='intro'?.00001:drag&&drag.pan?1e-9:.02,dt);cam.x+=(gx-cam.x)*k;cam.y+=(gy-cam.y)*k;cam.z+=(gz-cam.z)*k;
}
const restY=(z=1)=>-(G-.5)*H/(S*z);
// the same attack again, straight away: no intro. An attack you break off is not sent to anybody.
function retry(){start('raid');begin();look=null;cam.x=BASE;cam.z=1;cam.y=restY();sfx.tick(.6)}
function begin(){state='aim';armT=0;$('sign').classList.remove('on');hint();ui()}
const toWorld=(x,y)=>({x:(x-W/2)/(S*cam.z)+cam.x,y:(y-H/2)/(S*cam.z)+cam.y});
function hint(){$('hint').textContent=used.some(Boolean)?'':'Grab the snowball, pull back, let go! Swipe to look around.'}

// ---------- drawing (flat pictures only: no gradients, no glow) ----------
const GIFT=`<img src="${ART.gift.s}"> `,XP=n=>`${GIFT}${Math.round(n)} XP`,INK='#5b3a1c',CREAM='#fff3dc';
const flakes=Array.from({length:55},()=>({x:Math.random(),y:Math.random(),r:rnd(1.2,3.6),s:rnd(.02,.06),p:rnd(0,6)}));
// things standing behind the fort: [picture, x, height]
const FAR=[['far-treePineSnow',-330,210],['far-houseAlt2',-215,120],['far-xmas0',-110,150],['far-treePineSnow',-20,240],['far-treePineFrozen',70,170],['far-houseAlt1',215,135],['far-treePineSnow',315,190],['far-treePineFrozen',385,130],['far-houseSmallAlt1',470,62],['far-treePineSnow',560,220],['far-treePineSnow',640,150],['far-house1',750,130],['far-xmas1',850,170],['far-treePineFrozen',930,220],['far-treePineSnow',1010,170],['far-houseAlt2',1130,125],['far-treePineSnow',1240,230],['far-treePineSnow',1330,160]];
// things on the snow in front: [picture, x, y, height]
const NEAR=[['pine',-150,150,210],['bush',330,70,34],['bush',360,76,24],['pine',900,190,170],['xmas1',985,215,190],['bush',610,120,36],['bush',60,200,40],['pine',-10,330,190],['bush',760,300,44]];
function bank(y,amp,len,ph,col){c.fillStyle=col;c.beginPath();c.moveTo(-1500,2600);for(let x=-1500;x<=3600;x+=25)c.lineTo(x,y+Math.sin(x/len+ph)*amp+Math.sin(x/len*2.3+ph)*amp*.35);c.lineTo(3600,2600);c.fill()}
function drawBlock(o){
  if(o.m==='spike'){const f=1+(o.hp/o.max-1)*.4;c.save();c.translate(o.position.x,o.position.y);c.rotate(o.angle);for(const a of[-UP,0,UP]){c.save();c.rotate(a);c.drawImage(IMG.bush,-27,-o.h/2-27*f,54,33*f);c.restore()}c.restore();return drawBlock({...o,m:'ice'})}
  if(o.boing&&time-o.boing<.3){const k=Math.sin((time-o.boing)/.3*Math.PI)*.16;c.save();c.translate(o.position.x,o.position.y);c.scale(1+k,1-k);drawBlock({...o,position:{x:0,y:0},boing:0});return c.restore()}
  const{w,h}=o,hurt=1-o.hp/o.max,r=w/h,k=r<.6?'v':r>3?'h':r>1.18?'b':'q';c.save();c.translate(o.position.x,o.position.y);c.rotate(o.angle);
  if(o.roof){if(o.m==='ice'){c.fillStyle='rgba(150,208,238,.55)';c.beginPath();c.moveTo(0,-h*.6);c.lineTo(w*.45,h*.3);c.lineTo(-w*.45,h*.3);c.fill()}c.drawImage(IMG[`${o.m}-r${hurt>.55?2:hurt>.15?1:0}`],-w/2-.5,-h*2/3-.5,w+1,h+1);c.restore();return}
  if(o.m==='ice'){c.fillStyle='rgba(150,208,238,.55)';c.fillRect(-w/2+3,-h/2+3,w-6,h-6)}
  c.drawImage(IMG[`${o.m}-${k}${hurt>.55?2:hurt>.15?1:0}`],-w/2-.5,-h/2-.5,w+1,h+1);
  // snow lying on the beams
  if(k==='h'&&Math.cos(o.angle)>.93){for(const[d,col]of[[2.5,'#cfe6f4'],[0,'#fff']]){c.fillStyle=col;c.beginPath();c.moveTo(-w/2+3,-h/2+d);c.quadraticCurveTo(-w/2+5,-h/2-8+d,-w/2+18,-h/2-7+d);c.quadraticCurveTo(0,-h/2-10+d,w/2-18,-h/2-7+d);c.quadraticCurveTo(w/2-5,-h/2-8+d,w/2-3,-h/2+d);for(let x=w/2-3,i=0;x>-w/2+16;x-=22,i++)c.quadraticCurveTo(x-10,-h/2+(4+(i*37+o.seed*7|0)%7)+d,Math.max(-w/2+3,x-22),-h/2+1+d);c.fill()}}
  c.restore();
}
function drawObj(o){
  if(o.kind==='block')return drawBlock(o);
  c.save();c.translate(o.position.x,o.position.y);c.rotate(o.angle);
  if(o.kind==='guard'){const k=1+Math.sin(time*3+o.ph)*.02+(o.face>0?.08:0);c.translate(0,35);c.scale(2-k,k);c.drawImage(IMG.snowman,-37,-73,74,74)}
  if(o.kind==='boss'){c.translate(0,60);const s=Math.sin(time*4)*.018;c.scale(.93*(1-s),.93*(1+s));drawChibi(c,own,{mood:o.face>.2||(state==='fly'&&calm===0)?'ouch':o.hit?'angry':'happy',snow:o.hit,blink:time%3.4<.12,t:time})}
  if(o.kind==='buried'){c.rotate(-o.angle);c.translate(0,44);c.save();c.translate(0,-10);drawChibi(c,own,{mood:'dizzy',snow:3});c.restore();blob(c,0,-22,36)}
  c.restore();
}
const SNOW=[['#d3e9f5','#fff'],['#bfdff1','#f1f9fe'],['#9fd0ea','#d9effa'],['#6fb4dc','#b4def4']]; // looks harder with each upgrade
function snowball(x,y,r,k,a=0,lv=0){
  if(PIC[k]){c.save();c.translate(x,y);c.rotate(a);if(k==='dragon')c.scale(-1,1);const s=r*2.5;c.drawImage(IMG[PIC[k]],-s/2,-s/2,s,s);c.restore();return}
  if(k==='spark'){c.fillStyle='#e8503f';c.beginPath();c.arc(x,y,r+2,0,TAU);c.fill();c.fillStyle='#ffd45e';c.beginPath();c.arc(x,y,r-1,0,TAU);c.fill();return}
  const C=k==='gold'?['#f0a818','#ffd84a','#c07f10']:[...SNOW[lv],'#a8cfe6'];c.fillStyle=C[2];c.beginPath();c.arc(x,y,r+1.5,0,TAU);c.fill();c.fillStyle=C[0];c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.fillStyle=C[1];c.beginPath();c.arc(x-r*.14,y-r*.16,r*.8,0,TAU);c.fill()}
// who you have to hit: name, how much is left, and an arrow
function target(){
  const o=objs.find(o=>o.kind==='boss');if(!o||state==='end')return;const x=o.position.x,y=o.position.y-92+Math.sin(time*4)*4,w=74;
  c.fillStyle=INK;rr(c,x-w/2-3,y-3,w+6,15,7);c.fill();c.fillStyle='#e8503f';rr(c,x-w/2,y,Math.max(9,w*clamp(o.hp/o.max,0,1)),9,4);c.fill();
  c.save();c.translate(x,y-12);label(own===me?'You':FAMILY[own].name,24,'#ffd23e');c.restore();
}
function label(s,z,col){c.font=`${z}px Lucky`;c.textAlign='center';c.lineJoin='round';c.lineWidth=z*.28;c.strokeStyle=INK;c.strokeText(s,0,0);c.fillStyle=col;c.fillText(s,0,0)}
function flag(id){
  wonFlags(id);
  // one long pole: the picture's own bit of pole, stretched down to the snow, with the flag on top. Stands behind the fort.
  const im=IMG['flag'+FAMILY[id].flag],x=FX+ext[1],z=1.15,top=-300;c.drawImage(im,0,38,14,30,x,top+38*z,14*z,-top-38*z+3);
  c.save();c.translate(x,top);c.drawImage(im,0,0,14,40,0,0,14*z,40*z);c.translate(13*z,0);c.transform(1,Math.sin(time*3)*.06,0,1,0,0);c.drawImage(im,13,0,57,60,0,0,57*z,60*z);c.restore();
}
function draw(){
  const CW=cv.width,CH=cv.height,z=S*cam.z*DPR,sx=rnd(-1,1)*shake*DPR*.6,sy=rnd(-1,1)*shake*DPR*.6,gy=CH/2-cam.y*z+sy;
  c.imageSmoothingQuality='high';c.setTransform(1,0,0,1,0,0);c.fillStyle='#a0cdf2';c.fillRect(0,0,CW,CH);
  // sky and far forest: slow parallax
  const bz=1+(cam.z-1)*.3,T=Math.max(CH*.8,CW*.55)*bz,by=gy*.35+CH*G*.65-T*.775;let bx=CW/2-T/2-(cam.x-BASE)*S*DPR*.12;while(bx>0)bx-=T;for(;bx<CW;bx+=T-1)c.drawImage(IMG.bg,bx,by,T,T);
  for(const[n,x,y,w]of[[4,.16,.2,.3],[6,.74,.13,.26],[8,.5,.31,.2]]){const i=IMG['cloud'+n],q=Math.min(CW,CH)*w*bz,X=((x+time*.0035)%1.3-.15)*CW-(cam.x-BASE)*S*DPR*.2;c.drawImage(i,X-q/2,CH*y+(gy-CH*G)*.4,q,q*i.height/i.width)}
  const world=p=>c.setTransform(z*p,0,0,z*p,CW/2-(p<1?(cam.x-BASE)*z*.6+BASE*z*p:cam.x*z)+sx,gy);
  world(.8);bank(-24,9,150,2,'#d3e8f6');for(const o of[0,1660])for(const[n,x,h]of FAR)stand(c,n,x+o,-12,h);
  world(1);bank(0,1.6,60,0,'#f7fcff');bank(74,14,170,1,'#e6f3fb');bank(205,20,210,3,'#d6eaf6');
  for(const o of[0,1330])for(const[n,x,y,h]of NEAR)if((h<50||state!=='build')&&(!o||h<50||x+o-FX<ext[0]-40||x+o-FX>ext[1]+40))stand(c,n,x+o,y,h);
  if(state==='home'||state==='build'){flag(me);state==='build'?drawBuild():drawFort()}
  else if(!['menu','gift','load','trophy'].includes(state)){
    flag(own);
    c.fillStyle='#d3e6f3';for(const o of objs){if(o.isStatic)continue;const h=clamp(1+o.position.y/420,0,1);if(h>.55){c.beginPath();c.ellipse(o.position.x,3,(o.w||50)*.5*h+8,5,0,0,TAU);c.fill()}}
    c.beginPath();c.ellipse(50,3,42,6,0,0,TAU);c.fill();c.beginPath();c.ellipse(SLING.x+2,3,20,5,0,0,TAU);c.fill();
    for(const o of objs)if(o.kind!=='boss')drawObj(o);for(const o of objs)if(o.kind==='boss')drawObj(o);bubbles(objs);
    drawSling();
    for(const s of shots)snowball(s.position.x,s.position.y,s.r*(s.grew?1-(1-1/GROW)*Math.max(0,1-(time-s.grew)/.12):1),s.k,s.angle,s.lv);
    target();
  }
  for(const p of parts){c.globalAlpha=Math.min(1,p.l*3);if(p.sq){c.save();c.translate(p.x,p.y);c.rotate(p.a);c.drawImage(IMG[p.sq],-p.r,-p.r,p.r*2,p.r*2);c.restore()}else{const r=p.r*Math.min(1,p.l*1.5);if(p.c==='#fff'){c.fillStyle='#b9d9ec';c.beginPath();c.arc(p.x,p.y+1.2,r+1,0,TAU);c.fill()}c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.fill()}}c.globalAlpha=1;
  for(const p of pops){if(p.ring){c.globalAlpha=1-p.t/.4;c.strokeStyle='#fff';c.lineWidth=16*(1-p.t/.4)+1;c.beginPath();c.arc(p.x,p.y,30+p.t*480,0,TAU);c.stroke();c.globalAlpha=1;continue}
    const k=p.t<.16?p.t/.16*1.25:1.25-Math.min(.25,(p.t-.16)*2);c.save();c.globalAlpha=clamp((1.1-p.t)*3,0,1);c.translate(p.x,p.y-p.t*42);c.scale(k,k);c.rotate(-.05);label(p.s,p.z,p.col==='#ffd45e'?'#ffd23e':p.col);c.restore()}
  for(const f of fly)if(f.t>=0){c.save();c.translate(f.x,f.y);c.rotate(f.r+f.t*6);c.drawImage(IMG.star,-14,-14,28,28);c.restore()}
  const bs=objs.find(o=>o.kind==='boss');if(bubble&&bs&&state!=='menu'){const s=Math.min(1,(2.2-bubble.t)*8,bubble.t*6);c.save();c.translate(bs.position.x-14,bs.position.y-78);c.scale(s,s);c.font='20px Lucky';const w=c.measureText(bubble.s).width+30;c.fillStyle='#fff';rr(c,-w*.62,-44,w,38,12);c.fill();c.beginPath();c.moveTo(-6,-8);c.lineTo(10,-8);c.lineTo(5,8);c.fill();c.fillStyle=INK;c.textAlign='center';c.fillText(bubble.s,-w*.12,-17);c.restore()}
  // falling snow, on the glass
  c.setTransform(DPR,0,0,DPR,0,0);c.fillStyle='#fff';for(const f of flakes){f.y+=f.s/60;if(f.y>1.02){f.y=-.02;f.x=Math.random()}c.beginPath();c.arc(((f.x+Math.sin(time*.7+f.p)*.02-(cam.x-BASE)*.0004*f.r+2)%1)*W,f.y*H,f.r,0,TAU);c.fill()}
}
function drawSling(){
  // first time ever: the slingshot shows how it is done
  const demo=state==='aim'&&!drag&&mode==='raid'&&!save.thrown&&look===null;if(demo){const k=clamp((time%2.4)/1.2,0,1)*(time%2.4<1.9?1:0);pull={x:-88*k,y:34*k}}
  const a=AMMO[THROWS[sel]],lv=tiers[THROWS[sel]],ready=state==='aim',k=clamp(armT*4,0,1),bx=SLING.x+pull.x,by=SLING.y+pull.y,p=Math.hypot(pull.x,pull.y)/PULL;
  // dots showing the first part of the throw
  if(ready&&(drag||demo)&&p*PULL>(pulling()?NOTHROW:12)&&pull.x<0){let x=bx,y=by,vx=-pull.x*POWER,vy=-pull.y*POWER;for(let i=1;i<27;i++){x+=vx;y+=vy;vy+=GRAV;if(y>-4)break;if(i%2===0){const r=8.5-i*.2;c.fillStyle='#8fc0de';c.beginPath();c.arc(x,y,r+2,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}}}
  drawTrail(trail,lookOf(hero).trail);
  // the thrower
  c.save();const win=!objs.some(o=>o.kind==='boss');c.translate(46-p*50,-Math.sin(heroJump*Math.PI)*34-(win?Math.abs(Math.sin(time*7))*20:0));const q=Math.sin(time*4)*.015-p*.07;c.scale(1.05*(1-q),1.05*(1+q));drawChibi(c,hero,{mood:win||heroJump>.2?'cheer':drag?'aim':'happy',blink:time%2.9<.12,arm:p,t:time});c.restore();
  // slingshot from three planks
  const plank=(x0,y0,x1,y1,w)=>{const l=Math.hypot(x1-x0,y1-y0);c.save();c.translate(x0,y0);c.rotate(Math.atan2(y1-y0,x1-x0)-Math.PI/2);c.drawImage(IMG['wood-v0'],-w/2,-4,w,l+8);c.restore()};
  const band=x=>{c.lineCap='round';c.strokeStyle='#c23a45';c.lineWidth=8-p*2.5;c.beginPath();c.moveTo(x,SLING.y);c.lineTo(bx-(p>.1?4:0),by+3);c.stroke()};
  plank(SLING.x+4,-50,SLING.x+27,SLING.y-10,15);if(ready)band(SLING.x+25);
  if(ready){c.save();c.translate(bx,by);c.scale(k,k);snowball(0,0,a.r,a.k,p*-1.2,lv);c.restore();band(SLING.x-22)}
  plank(SLING.x,-50,SLING.x-24,SLING.y-10,15);plank(SLING.x+2,2,SLING.x+2,-58,19);
}

// ---------- input ----------
cv.addEventListener('pointerdown',e=>{wake();if(state==='build')return buildDown(e);if(state==='intro'){if(intro>.4)mode==='replay'?intro=9:begin();return}if(mode==='replay')return;if(state==='fly')return special();if(state!=='aim'||drag)return;
  const q=pt(e),w=toWorld(q.x,q.y);drag={x:q.x,y:q.y,id:e.pointerId,pan:Math.hypot(w.x-SLING.x+45,w.y+70)>190,from:cam.x};pull={x:0,y:0};try{cv.setPointerCapture(e.pointerId)}catch{}});
const NOTHROW=34; // pulled less than this = no throw, and no dots
// cancel a throw: pull the snowball back to the slingshot and let go (or press Esc)
const pulling=()=>state==='aim'&&drag&&!drag.pan&&!drag.ai;
addEventListener('keydown',e=>{if(e.key==='Escape'&&pulling()){drag=null;pull={x:0,y:0};hint()}});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const q=pt(e);
  if(drag.pan){look=clamp(drag.from-(q.x-drag.x)/(S*cam.z),BASE,Math.max(FX+40,mid()+60));lookUI();return}
  const u=Math.max(S*.9,.5);let x=(q.x-drag.x)/u,y=(q.y-drag.y)/u;const l=Math.hypot(x,y),was=Math.hypot(pull.x,pull.y);if(l>PULL){x*=PULL/l;y*=PULL/l}if(SLING.y+y>-16)y=-16-SLING.y;pull={x,y};if(l>18)$('hint').textContent='';const now=Math.hypot(x,y);if(Math.floor(now/12)!==Math.floor(was/12))sfx.tick(now/PULL)});
const letGo=e=>{if(!drag||e.pointerId!==drag.id)return;const pan=drag.pan;drag=null;if(pan){if(look<BASE+60)look=null;lookUI();return}look=null;if(state==='aim'&&Math.hypot(pull.x,pull.y)>NOTHROW&&pull.x<0)fire();else{pull={x:0,y:0};hint()}lookUI()};
cv.addEventListener('pointerup',letGo);cv.addEventListener('pointercancel',e=>{if(drag&&e.pointerId===drag.id){drag=null;pull={x:0,y:0}}});
function lookUI(){$('look').textContent=look!==null&&look>=FX-300?'Back to me':'See the fort'}

// ---------- menus ----------
let icons=[];
function ui0(){
  for(const[k,n]of[['--wood','wood-h0'],['--sign','wood-b1'],['--box','wood-q0'],['--board','wood-q0']])document.documentElement.style.setProperty(k,`url(${ART[n].s})`);
  makeIcons();
}
function makeIcons(){
  icons=AMMO.map((a,i)=>{const l=save?save.ammo[i]:0;const v=document.createElement('canvas'),k=c;v.width=v.height=96;c=v.getContext('2d');
    if(a.k==='trio'){snowball(27,63,18,a.k,0,l);snowball(69,63,18,a.k,0,l);snowball(48,29,18,a.k,0,l)}else snowball(48,48,a.k==='big'?43:a.k==='gold'?34:a.k==='gift'?34:PIC[a.k]?38:26,a.k,0,l);c=k;return v.toDataURL()});
}
function ui(){
  const play=['intro','aim','fly'].includes(state),mine=play&&mode==='raid',on=(id,b,d)=>$(id).style.display=b?d:'none';
  on('hud',play,'flex');on('retry',mine&&used.some(Boolean),'flex');on('ammo',mine&&state!=='intro','flex');on('hint',play||state==='build','block');on('look',mine&&state==='aim','block');lookUI();$('jar').style.visibility=mine?'':'hidden';
  $('jar').innerHTML=XP(Math.min(shown,loot));if(play)goalUI();
  $('ammo').innerHTML='';THROWS.forEach((t,i)=>{const b=document.createElement('button');b.innerHTML=`<img src="${icons[t]}">${AMMO[t].n}`;b.className=used[i]?'used':i===sel?'on':'';b.onclick=()=>{wake();if(state!=='aim')return;sel=i;armT=0;tone(500,.08,{type:'triangle',v:.2});ui()};$('ammo').append(b)});
}
// what is left to do, always in view
const faces={};
function goalUI(){
    const row=(img,done,s)=>`<b class="${done?'ok':''}"><img src="${img}">${done?'Done':s}</b>`,g=count('guard');faces[own]=faces[own]||portrait(own);
  if(mode==='replay'){$('goalbar').innerHTML=`<b><img src="${faces[own]}">${count('boss')?own===me?'You':FAMILY[own].name:'Buried!'}</b><b><img src="${icons[0]}">${LIMIT-thrown()} to go</b>`;return}
  $('goalbar').innerHTML=row(faces[own],!count('boss'),'Bury')+row(ART.snowman.s,!g,`${totals.guard-g}/${totals.guard}`);
}
let picking='me',pickMe=me,swapper=!!ADMIN; // swapper = the admin's phone: home has a button to play as someone else
function menu(m){
  away('menu');picking=m;pickMe=me;show('pick');const mine=m==='me';$('pick').classList.toggle('foe',!mine);$('ask').textContent=mine?swapper?'Play as who?':'Who are you?':'Who do you want to attack?';$('go').textContent=mine?'Ready!':'Attack!';$('back').style.display=mine&&!swapper?'none':'';$('pload').style.display=mine?'none':'';if(!mine)$('pload').innerHTML=loadRow();
  const list=mine?Object.keys(FAMILY):rivals();if(!mine)foe=list.find(k=>!save.stars[k])||(list.includes(foe)?foe:list[0]);
  $('grid').innerHTML='';for(const id of list){
    const b=document.createElement('button'),v=document.createElement('canvas'),l=document.createElement('span');v.width=v.height=260;const x=v.getContext('2d');x.translate(130,254);x.scale(1.95,1.95);drawChibi(x,id);l.textContent=FAMILY[id].name;b.append(v,l);
    if(!mine){const s=document.createElement('small');s.innerHTML=`<img src="${ART.star.s}">`.repeat(save.stars[id]||0)||(newFort(id)?'<i class="new">New fort!</i>':'');b.append(s)}
    b.className=(mine?me:foe)===id?'on':'';b.onclick=()=>{wake();tone(560,.08,{type:'triangle',v:.2});mine?pickMe=id:foe=id;$('grid').querySelectorAll('button').forEach(e=>e.className='');b.className='on'};$('grid').append(b)}
}
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('contextmenu',e=>e.preventDefault());

// The NFC tag's link says who you are (WHO in tag.js). No working link = no game: nobody can pick a name.
function locked(off){state='menu';show('pick');$('pick').classList.remove('foe');$('grid').innerHTML='';$('go').style.display=$('back').style.display=$('pload').style.display='none';
  $('ask').innerHTML=off?'No connection. Try again!':'Tap your figure to play!<br><small>Old link? Ask Jacob for your new one.</small>'}
addEventListener('hashchange',()=>location.reload());
// after picking who you are: get the newest save from the server first
async function enter(){fetchSave();makeIcons();const t=setTimeout(()=>{$('sign').textContent='Connecting...';$('sign').classList.add('on')},500);state='menu';await Promise.race([sync(),new Promise(r=>setTimeout(r,5000))]);clearTimeout(t);$('sign').classList.remove('on');home()}
// everything must be loaded first: the pictures and the other scripts
let last=0;Promise.all([artReady,new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r)),WHO]).then(([,,k])=>{const off=k==='offline';if(!FAMILY[k])k=null;size();if(TEST)testStart();else{if(k)me=k;fetchSave();ui0();k?enter():ADMIN?menu('me'):locked(off)}cam={x:TEST||k?FX-60:BASE,y:restY(),z:1};
  last=performance.now();(function loop(n){const dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;update(dt);draw();requestAnimationFrame(loop)})(last);});
