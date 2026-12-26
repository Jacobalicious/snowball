// Home, building your fort, XP and presents. Shares everything with game.js.
// A fort is a pile of loose pieces under real physics. save.fort is a list of {k, m, x, y, a}: kind, material, middle (0,0 = ground in the
// middle of the fort) and angle. save.bag says how many of each you own ('plank-ice': 8). Boss = you, guard = snowman (no material).
const SHAPE={plank:[130,26,'Plank'],long:[210,26,'Long plank'],block:[62,62,'Block'],roof:[130,65,'Roof'],guard:[48,68,'Snowman'],boss:[66,120,'You']},MATS=['ice','wood','brick','steel'],MNAME={ice:'Ice',wood:'Wood',brick:'Brick',steel:'Steel',trophy:'Trophy'},SPECIAL=['bouncy','spike','shield','diamond'],SNAME={bouncy:'Bouncy block',spike:'Ice spikes',shield:'Shield',diamond:'Diamond'}; // SPECIAL = trophy blocks (trophy.js), only as a block
const KEYS=['plank','long','block','roof'].flatMap(k=>MATS.map(m=>k+'-'+m)).concat('guard'),MOST=12,STEEL=4,ROOM=30,UP=Math.PI/2; // MOST = how many of one wood or brick piece you can own, STEEL = of all steel together, ROOM = pieces in one fort (you don't count)
const TIERS=['Soft snow','Packed snow','Slush','Solid ice'];
const keyOf=p=>p.m?p.k+'-'+p.m:p.k,fromKey=key=>{const[k,m]=key.split('-');return m?{k,m}:{k}};
const BAG=()=>({'plank-ice':14,'long-ice':5,'block-ice':14,'roof-ice':2,guard:3}),START=()=>[{k:'boss',x:0,y:-60,a:0}];
const AUTO=()=>[['block',-252,-31],['block',-252,-93],['block',-252,-155],['block',-190,-31],['block',-190,-93],['block',-190,-155],['block',-190,-217],
  ['plank',-88,-65,UP],['plank',-58,-65,UP],['plank',58,-65,UP],['plank',88,-65,UP],['long',0,-143],['long',0,-169],['plank',-88,-247,UP],['plank',-58,-247,UP],['plank',58,-247,UP],['plank',88,-247,UP],['long',0,-325],['long',0,-351],
  ['block',175,-31],['block',175,-93],['block',175,-155],['block',237,-31],['block',237,-93],['guard',175,-220],['guard',237,-158],['guard',0,-216],['boss',0,-60]].map(([k,x,y,a=0])=>k==='guard'||k==='boss'?{k,x,y,a}:{k,m:'ice',x,y,a});
// only real pieces with real numbers (forts also come in from the server)
const clean=l=>(Array.isArray(l)?l:[]).filter(p=>p&&SHAPE[p.k]&&(p.k==='guard'||p.k==='boss'||MATS.includes(p.m)||p.k==='block'&&SPECIAL.includes(p.m))&&[p.x,p.y,p.a].every(Number.isFinite)).slice(0,90);
// older saves: rooms, walls, upgrades and cookies become loose pieces and presents
function oldSave(){
  const had=!!save.bag;
  if(!save.bag){
    const b=save.bag=BAG(),o=save.mats||{},n=m=>Math.min(12,(o[m]||0)+save.fort.filter(p=>p.m===m).length),x=save.extra||{},s=save.size||0;
    for(const m of['wood','brick'])for(let i=0;i<n(m);i++){const k=(i%2?'block-':'plank-')+m;b[k]=(b[k]||0)+1}
    b['plank-ice']+=2*((x.room||0)+s);b['block-ice']+=2*((x.wall||0)+s);b.guard+=x.guard||0;
    if('cookies'in save&&save.built)save.gifts+=clamp(Math.ceil(save.cookies/80),1,5);
    save.fort=save.built?AUTO():START();for(const k of['mats','extra','size','cookies','revenge'])delete save[k];
  }
  // everybody got more ice on 12-23: older saves get the difference once
  if(!save.more){if(had){const b=save.bag;b['plank-ice']=(b['plank-ice']||0)+6;b['long-ice']=(b['long-ice']||0)+2;b['block-ice']=(b['block-ice']||0)+8;b.guard=(b.guard||0)+1}save.more=1}
  if(!save.roofs){if(had)save.bag['roof-ice']=(save.bag['roof-ice']||0)+2;save.roofs=1} // roofs are new since 12-25: everybody gets two
  if(!save.steel){save.bag['block-steel']=(save.bag['block-steel']||0)+1;save.steel=1} // steel is new since 12-25: everybody gets one block
  if(!Array.isArray(save.got))save.got=save.ammo.map((l,i)=>i===0||l>0?1:0);
  while(save.got.length<AMMO.length)save.got.push(0);while(save.ammo.length<AMMO.length)save.ammo.push(0); // new kinds of snowballs since
  save.tr={...{wins:0,held:0,row:0,rowTop:0,days:0,day:'',plain:0,steel:0,crown:0},...save.tr};save.tro=save.tro||{};save.golds=save.golds||[];save.look=save.look||{};save.shards=save.shards||0;
  save.load=fixLoad(save.load,TEST?TEST.n:4,save.got);
  save.fort=clean(save.fort);if(!save.fort.some(p=>p.k==='boss'))save.fort.push(START()[0]);
}
// one piece -> a real body in the world
function make(p){
  const x=FX+p.x,b=p.k==='boss'?boss(x,p.y+60):p.k==='guard'?guard(x,p.y+34):block(x,p.y,SHAPE[p.k][0],SHAPE[p.k][1],p.m,p.k==='roof');
  if(p.a)Body.setAngle(b,p.a);b.p={k:p.k,m:p.m};return b;
}
const lists=()=>objs.filter(o=>o.p).map(o=>({...o.p,x:+(o.position.x-FX).toFixed(1),y:+o.position.y.toFixed(1),a:+o.angle.toFixed(3)}));
const toObj=p=>({kind:p.k==='boss'||p.k==='guard'?p.k:'block',roof:p.k==='roof'?1:0,m:p.m,w:SHAPE[p.k][0],h:SHAPE[p.k][1],hp:1,max:1,seed:(p.x||0)+999,ph:p.x||0,face:0,hit:0,angle:p.a||0,position:{x:FX+(p.x||0),y:p.y||0}});
const man=o=>o.kind==='boss'?2:o.kind==='guard'?1:0;
function drawFort(){ext=extent(save.fort.map(p=>p.x));const L=save.fort.map(toObj).sort((a,b)=>man(a)-man(b));L.forEach(drawObj);bubbles(L)}

// ---------- the builder: drag pieces in, turn them, let go and they fall ----------
// fl = the piece in your hand. While you drag it the fort keeps moving; when it just floats (after a tap) everything waits, so you can turn it in peace.
let buildX=0,fl=null,press=null,twist=null,past=[],awake=0,still=0,sure=0,noteT=0,turned={},buildTop=0;
const px=()=>S*cam.z,has=key=>(save.bag[key]||0)-objs.filter(o=>o.p&&keyOf(o.p)===key).length-(fl&&keyOf(fl)===key?1:0);
const buildZ=()=>Math.min(1.15,(G*H-5.8*parseFloat(document.documentElement.style.fontSize))/(S*Math.max(330,buildTop+190)));
const spot=q=>{const w=toWorld(q.x,q.y);return{x:w.x-FX,y:w.y}};
function world(list){
  eng=Engine.create({positionIterations:10,velocityIterations:8});objs=[];bossHp=1;
  Composite.add(eng.world,Object.assign(Bodies.rectangle(600,1500,9000,3000,{isStatic:true,friction:1}),{kind:'ground'}));list.forEach(make);
  Events.on(eng,'collisionStart',ev=>{for(const p of ev.pairs){const a=p.bodyA,b=p.bodyB,v=Math.hypot(a.velocity.x-b.velocity.x,a.velocity.y-b.velocity.y);if(v>1.5&&awake>.05){sfx.thud(clamp(v/16,.12,.7));if(v>5){const q=p.collision.supports[0]||a.position;puff(q.x,q.y,5,'#fff',3)}}}});
}
const restless=()=>objs.some(o=>o.speed>.18||o.angularSpeed>.004);
function wakeUp(){awake=.001;still=0}
// how far a point is from a piece (0 = on it)
const away_=(o,x,y)=>{const dx=x-o.x,dy=y-o.y,C=Math.cos(o.a),D=Math.sin(o.a),w=SHAPE[o.k];return Math.hypot(Math.max(0,Math.abs(dx*C+dy*D)-w[0]/2),Math.max(0,Math.abs(dy*C-dx*D)-w[1]/2))};
const flat=o=>({k:o.p.k,x:o.position.x-FX,y:o.position.y,a:o.angle});
// where the piece in your hand fits: never inside another piece, always above the snow
function probe(p){const w=SHAPE[p.k],b=piece(0,0,w[0],w[1],p.k==='roof');if(p.a)Body.setAngle(b,p.a);
  const near=objs.filter(o=>Math.abs(o.position.x-FX-p.x)<260);
  return(x,y)=>{Body.setPosition(b,{x:FX+x,y});return b.bounds.max.y>1.5||Matter.Query.collides(b,near).some(c=>c.depth>1.2)}}
function freeY(p,hit=probe(p)){let y=p.y;for(let i=0;i<260&&hit(p.x,y);i++)y-=5;return y}
function landY(p){const hit=probe(p);let y=freeY(p,hit);for(let i=0;i<200&&!hit(p.x,y+6);i++)y+=6;return y}
function remember(){past.push(JSON.stringify(lists().concat(fl&&fl.home?[fl.home]:[])));if(past.length>30)past.shift()}
function lift(o){remember();objs=objs.filter(q=>q!==o);Composite.remove(eng.world,o);const f=flat(o);fl={...o.p,x:f.x,y:f.y,a:f.a,home:{...o.p,x:f.x,y:f.y,a:f.a},drag:false};wakeUp()}
function letFall(){
  if(!fl)return;const p=fl;fl=null;twist=null;if(p.mag){const y=landY(p);p.y=y-p.y<90?y:freeY(p)}else p.y=freeY(p);const b=make(p);b.face=.5;if(p.m)turned[p.k]=p.a;wakeUp();sfx[p.m in sfx?p.m:p.m==='diamond'?'steel':'snow']();buzz(15);fresh();
}
function putAway(){
  if(!fl)return;if(fl.k==='boss'){note('You have to be in your own fort!');fl.y=Math.min(fl.y,-90);return letFall()}
  fl=null;twist=null;wakeUp();sfx.snow();fresh();
}
function undo(){fl=null;twist=null;press=null;const l=past.pop();if(!l)return;world(JSON.parse(l));wakeUp();awake=.001;sfx.tick(.6);fresh()}
const snap=a=>{const q=Math.round(a/(UP/2))*(UP/2);return Math.abs(a-q)<.1?q:a};
function turn(by=UP/2){if(!fl)return;fl.a=by===UP/2?Math.round((fl.a+by)/(UP/2))*(UP/2):fl.a+by;fl.a%=TAU;if(fl.drag&&press)holdAt(press,press.touch);sfx.tick(.5);buzz(10)}
const ringR=()=>SHAPE[fl.k][fl.k==='boss'?1:0]/2+30,knob=()=>({x:fl.x+Math.cos(fl.a-UP)*ringR(),y:fl.y+Math.sin(fl.a-UP)*ringR()});
// how far a piece reaches below its middle, the way it is turned now: it can lie on the snow, never sink in
const under=p=>{const w=SHAPE[p.k],C=Math.cos(p.a||0),D=Math.sin(p.a||0),h=w[1];return Math.max(...(p.k==='roof'?[[-w[0]/2,h/3],[w[0]/2,h/3],[0,-h*2/3]]:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[i*w[0]/2,j*h/2])).map(([x,y])=>x*D+y*C))};
function holdAt(q,touch){const w=spot(q);fl.gx=clamp(w.x+(fl.ox||0),-REACH,REACH);fl.gy=Math.min(-under(fl)-1,w.y+(fl.oy||0)-(touch?44/px():0));magnet()}
// ---------- magnet edges: a piece you hold near another one clicks flush against it, on top of it or in line with it ----------
// how far a straight piece reaches [left/right, up, down] from its middle; nothing for a crooked one
const reach=p=>{const n=Math.round((p.a||0)/UP);if(Math.abs((p.a||0)-n*UP)>.06)return null;const[w,h]=SHAPE[p.k];
  if(p.k==='roof')return n%4?null:[w/2,h*2/3,h/3];return n%2?[h/2,w/2,w/2]:[w/2,h/2,h/2]};
function magnet(){
  const R=clamp(20/px(),14,30),X=fl.gx,Y=fl.gy,A=reach(fl),was=fl.mag;fl.mag='';if(!A)return;const[L,T,B]=A,xs=[],ys=[],N=[];
  for(const o of objs){if(!o.p)continue;const f=flat(o),q=reach(f);if(q&&Math.abs(f.x-X)<L+q[0]+R+140)N.push({x:f.x,l:f.x-q[0],r:f.x+q[0],t:f.y-q[1],b:f.y+q[2],roof:o.p.k==='roof'})}
  const below=o=>X+L>o.l-R&&X-L<o.r+R&&Y+B<o.t+R,top=Math.min(...N.filter(below).map(o=>o.t)); // only what it would land on counts
  for(const o of N){
    if(Y+B>o.t-R&&Y-T<o.b+R){ // next to it: side against side, feet or heads in line
      for(const x of[o.l-L-.4,o.r+L+.4])if(Math.abs(x-X)<R){xs.push([x,.8]);ys.push(o.b-B,o.t+T)}}
    if(!o.roof&&below(o)&&o.t<top+5){ // above it: the middle, one of the edges, or right across two pieces of the same height
      ys.push(o.t-B-.3);xs.push([o.x,1],[o.l+L,1],[o.r-L,1]);
      for(const p of N)if(p!==o&&!p.roof&&p.l>o.l&&Math.abs(p.t-o.t)<5&&p.r-o.l<2*L+R)xs.push([(o.l+p.r)/2,.7])}
  }
  ys.push(-B-.3);
  const close=(l,v)=>l.filter(q=>Math.abs(q-v)<R).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v)).slice(0,4);
  const px_=xs.filter(([x])=>Math.abs(x-X)<R).sort((a,b)=>Math.abs(a[0]-X)*a[1]-Math.abs(b[0]-X)*b[1]).slice(0,5).map(q=>q[0]),hit=probe({...fl,x:X});
  for(const x of px_)for(const y of[...close(ys,Y),Y])if(!hit(x,y)){fl.gx=clamp(x,-REACH,REACH);fl.gy=Math.min(-B-.1,y);fl.mag=Math.round(x)+'';if(fl.mag!==was){sfx.tick(.7);buzz(8)}return}
}
// putting a piece away: only right at the bottom of the screen, because your finger is over the tray when you build on the snow
const overTray=q=>{const t=$('tray');return q.y>t.offsetTop+t.offsetHeight*.62};
function fresh(){save.fort=lists().concat(fl&&fl.home?[fl.home]:[]);if(!save.fort.some(p=>p.k==='boss'))save.fort.push(START()[0]);buildUI()}
function note(s){noteT=time+3;$('hint').textContent=s}

function buildDown(e){
  const q=pt(e),w=spot(q);
  if(fl&&fl.drag){if(!twist&&e.pointerId!==press.id)twist={id:e.pointerId,x:q.x,y:q.y,a0:Math.atan2(q.y-press.y,q.x-press.x),a:fl.a,moved:false,t:time};return}
  if(press)return;press={id:e.pointerId,x:q.x,y:q.y,sx:q.x,sy:q.y,touch:e.pointerType==='touch'};
  if(fl){const k=knob();if(Math.hypot(k.x-w.x,k.y-w.y)<34/px()+10){press.knob=true;return}
    if(away_(fl,w.x,w.y)<20/px()){press.fl=true;return}press=null;return letFall()}
  let best=null,d=20/px();for(const o of objs)if(o.p){const z=away_(flat(o),w.x,w.y)-man(o)*2;if(z<d){d=z;best=o}}
  press.o=best;if(!best)press.pan=buildX; // empty snow: look left and right
}
function buildMove(e){
  const q=pt(e);if(twist&&e.pointerId===twist.id){if(Math.hypot(q.x-twist.x,q.y-twist.y)>14)twist.moved=true;twist.q=q;if(twist.moved){fl.a=snap(twist.a+Math.atan2(q.y-press.y,q.x-press.x)-twist.a0);holdAt(press,press.touch)}return}
  if(!press||e.pointerId!==press.id)return;press.x=q.x;press.y=q.y;const w=spot(q);
  if(press.pan!==undefined){buildX=clamp(press.pan-(q.x-press.sx)/px(),-REACH,REACH);return}
  if(press.knob){if(!fl)return;const was=fl.a;fl.a=snap(Math.atan2(w.y-fl.y,w.x-fl.x)+UP);if(Math.round(was*6)!==Math.round(fl.a*6))sfx.tick(.35);return}
  if(!(fl&&fl.drag)){
    if(Math.hypot(q.x-press.sx,q.y-press.sy)<9)return;
    if(press.o){if(!objs.includes(press.o)){press=null;return}lift(press.o)}else if(press.key)take(press.key);
    if(!fl){press=null;return}
    const s=spot({x:press.sx,y:press.sy});fl.ox=press.key?0:fl.x-s.x;fl.oy=press.key?0:fl.y-s.y;fl.drag=true;wakeUp();buildUI();
  }
  holdAt(q,press.touch);
}
// a new piece out of the tray. It starts turned the way you last left one.
function take(key){if(has(key)<=0||pieces()>=ROOM)return;remember();const p=fromKey(key);fl={...p,a:turned[p.k]||0,x:buildX,y:-(buildTop+90),drag:false};const w=press?spot(press):null;if(w){fl.x=clamp(w.x,-REACH,REACH);fl.y=Math.min(-40,w.y)}}
function buildUp(e,cancel){
  if(twist&&e.pointerId===twist.id){if(!twist.moved)turn();twist=null;return}
  if(!press||e.pointerId!==press.id)return;const P=press;press=null;twist=null;
  if(P.pan!==undefined)return;
  if(P.knob||P.fl&&!(fl&&fl.drag))return buildUI();
  if(fl&&fl.drag){fl.drag=false;if(overTray(pt(e))&&!cancel)return putAway();if(fl.gx!==undefined){fl.x=fl.gx;fl.y=fl.gy}return letFall()}
  if(cancel)return;
  if(P.o&&objs.includes(P.o))lift(P.o);else if(P.key){take(P.key);if(!fl)return;fl.x=buildX;fl.y=-(buildTop+80);note('Turn it, then drag it where you want it.')}
  tone(560,.08,{type:'triangle',v:.2});buildUI();
}
addEventListener('pointermove',e=>{if(state==='build')buildMove(e)});
addEventListener('pointerup',e=>{if(state==='build')buildUp(e)});addEventListener('pointercancel',e=>{if(state==='build')buildUp(e,true)});
addEventListener('wheel',e=>{if(state==='build'&&fl)turn(Math.sign(e.deltaY)*UP/6)});
addEventListener('keydown',e=>{if(state!=='build')return;if(e.key==='r'||e.key==='R'||e.key===' ')turn();if(e.key==='z'&&(e.ctrlKey||e.metaKey))undo();if((e.key==='Delete'||e.key==='Backspace')&&fl){press=null;putAway()}});

function buildTick(dt){
  if(noteT&&time>noteT){noteT=0;tip()}
  // a piece held at the edge of the screen: move along
  if(fl&&fl.drag&&press&&press.y<$('tray').offsetTop){const e=W*.1,d=press.x<e?press.x/e-1:press.x>W-e?1-(W-press.x)/e:0;if(d){buildX=clamp(buildX+d*620*dt,-REACH,REACH);cam.x=FX+buildX;holdAt(press,press.touch)}}
  ext=extent(objs.map(o=>o.position.x-FX));
  if(fl&&fl.drag&&fl.gx!==undefined){const k=1-Math.pow(1e-8,dt);fl.x+=(fl.gx-fl.x)*k;fl.y+=(fl.gy-fl.y)*k}
  if(awake&&!(fl&&!fl.drag)){
    awake+=dt;acc+=dt;let n=0;while(acc>1/120&&n++<8){Engine.update(eng,1000/120);acc-=1/120}if(n>8)acc=0;
    still=restless()?0:still+dt;if(still>.6||awake>14){awake=0;settled()}
  }
  for(const o of objs)if(o.face>0)o.face-=dt;
  if(!press)buildTop=Math.max(0,...objs.filter(o=>o.p).map(o=>-o.bounds.min.y),fl&&!fl.drag?-fl.y-60:0);
}
// everything lies still: what rolled away goes back to the pile, and the fort is saved
function settled(){
  let lost=0;for(const o of objs.filter(o=>o.p&&Math.abs(o.position.x-FX)>REACH+40)){objs=objs.filter(q=>q!==o);Composite.remove(eng.world,o);lost++;
    if(o.p.k==='boss'){const p={k:'boss',x:0,y:-60,a:0};p.y=freeY(p);make(p);wakeUp()}}
  if(lost)note('That rolled away! It is back in your pile.');fresh();keep();
}
// leave the builder: let everything fall first, then save
function leaveBuild(){press=null;if(fl)letFall();for(let i=0;i<1500&&(i<30||restless());i++)Engine.update(eng,1000/120);settled();for(let i=0;i<600&&awake&&restless();i++)Engine.update(eng,1000/120);awake=0;fresh();keep()}
// example snowballs keep flying in from the side the attackers stand on, and burst on the first thing they meet
function incoming(){
  const t=(time%2.6)/1.1;if(t>1.25)return;const o=objs.filter(o=>o.p).sort((a,b)=>a.bounds.min.x-b.bounds.min.x)[0];if(!o)return;
  const x1=o.bounds.min.x-8,y1=Math.min(-20,o.position.y),x0=Math.min(FX-620,x1-300),y0=-250,q=k=>[x0+(x1-x0)*k,y0+(y1-y0)*k-420*k*(1-k)];
  if(t<1){for(let i=1;i<7;i++){const k=t-i*.045;if(k<0)break;const[x,y]=q(k);c.globalAlpha=.75-i*.1;c.fillStyle='#fff';c.beginPath();c.arc(x,y,8-i*.8,0,TAU);c.fill()}c.globalAlpha=1;snowball(...q(t),17,'ball',t*8,0)}
  else{const k=(t-1)*4;c.globalAlpha=1-k;c.fillStyle='#fff';for(let i=0;i<9;i++){const a=i*.7+1.2;c.beginPath();c.arc(x1+Math.cos(a)*55*k,y1+Math.sin(a)*55*k,9*(1-k)+2,0,TAU);c.fill()}c.globalAlpha=1}
}
function drawBuild(){
  for(const o of[...objs].filter(o=>o.p).sort((a,b)=>man(a)-man(b)))drawObj(o);bubbles(objs);
  incoming();
  if(!fl)return;const w=SHAPE[fl.k];
  const outline=(y,g,x=fl.x,fill)=>{c.save();c.translate(FX+x,y);c.rotate(fl.a);if(fl.k==='roof'){c.lineJoin='round';c.beginPath();c.moveTo(0,-w[1]*2/3-g*1.4);c.lineTo(w[0]/2+g*2.4,w[1]/3+g);c.lineTo(-w[0]/2-g*2.4,w[1]/3+g);c.closePath()}else rr(c,-w[0]/2-g,-w[1]/2-g,w[0]+2*g,w[1]+2*g,8);if(fill)c.fill();c.stroke();c.restore()};
  if(fl.drag&&!(press&&overTray(press))){c.save();const at=fl.mag?{...fl,x:fl.gx,y:fl.gy}:fl;if(!fl.mag)c.setLineDash([11,8]);c.lineWidth=fl.mag?6:4;c.strokeStyle=fl.mag?'#ffd23e':'#fff';c.fillStyle='rgba(255,255,255,.4)';outline(landY(at),0,at.x,fl.mag);c.restore()}
  drawObj(toObj(fl));c.lineWidth=5;c.strokeStyle='#ffd23e';outline(fl.y,4);
  if(!fl.drag){const k=knob();c.save();c.setLineDash([10,10]);c.lineWidth=5;c.strokeStyle='#fff';c.beginPath();c.arc(FX+fl.x,fl.y,ringR(),0,TAU);c.stroke();c.restore();
    const r=Math.max(20,17/px());c.save();c.translate(FX+k.x,k.y);c.fillStyle=INK;c.beginPath();c.arc(0,0,r+4,0,TAU);c.fill();c.fillStyle='#ffd23e';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.rotate(fl.a);c.strokeStyle=INK;c.lineWidth=4;c.lineCap='round';
    c.beginPath();c.moveTo(-r*.55,0);c.lineTo(r*.55,0);for(const s of[-1,1]){c.moveTo(s*r*.25,-r*.3);c.lineTo(s*r*.55,0);c.lineTo(s*r*.25,r*.3)}c.stroke();c.restore()}
}
// the tray: one button per material, then the shapes made of the one you picked
const pieces=()=>objs.filter(o=>o.p&&o.p.k!=='boss').length+(fl&&fl.k!=='boss'?1:0);
let mat='ice';
const pics={};
function pic(key){
  if(pics[key])return pics[key];const v=document.createElement('canvas'),p=fromKey(key),w=SHAPE[p.k],old=c;v.width=220;v.height=p.k==='guard'?100:80;c=v.getContext('2d');c.translate(110,v.height/2+(p.k==='guard'?2:3));const z=p.k==='guard'?1.25:1;c.scale(z,z);
  const o=toObj(p);o.position.x=0;if(o.roof)o.position.y=10;drawObj(o);c=old;return pics[key]=v.toDataURL();
}
function tip(){if(!noteT)$('hint').textContent=fl?(fl.drag?'To put it away: drag it to the bottom of the screen.':'Drag the yellow knob to turn it. Tap the snow to let it fall.'):save.fort.length<3?'Drag pieces in and let them fall. Pile up a fort around you!':'Swipe the snow to look around. Build as wide as you like!'}
function buildUI(){
  sure=0;$('bauto').textContent=save.fort.length>1?'Start over':'Build one for me';$('bundo').disabled=!past.length;$('hand').classList.toggle('on',!!fl);$('haway').style.display=fl&&fl.k!=='boss'&&!fl.drag?'':'none';$('hdrop').style.display=fl&&!fl.drag?'':'none';tip();
  const T=$('tray'),own=MATS.filter(m=>KEYS.some(k=>save.bag[k]&&fromKey(k).m===m)).concat(SPECIAL.some(m=>save.bag['block-'+m])?'trophy':[]),n=pieces(),full=n>=ROOM;if(!own.includes(mat))mat=own[0]||'ice';
  if(T.dataset.k!==own.join()){
    T.innerHTML='';T.dataset.k=own.join();const M=document.createElement('div');M.id='mats';T.append(M);
    for(const m of own){const b=document.createElement('button');b.dataset.m=m;b.innerHTML=`<img src="${ART[m==='trophy'?'cup':m+'-q0'].s}">${MNAME[m]}`;b.onclick=()=>{wake();if(press)return;if(fl)letFall();mat=m;tone(500,.08,{type:'triangle',v:.2});buildUI()};M.append(b)}
    for(const k of['plank','long','block','roof','guard']){const b=document.createElement('button');b.dataset.s=k;b.innerHTML=`<img><span>${SHAPE[k][2]}</span><b></b>`;
      b.onpointerdown=e=>{wake();if(press)return;try{b.releasePointerCapture(e.pointerId)}catch{}if(fl)letFall();const key=b.dataset.k;if(has(key)<=0){note(SPECIAL.includes(fromKey(key).m)?save.bag[key]?'None left!':'Win this one: see Trophies!':save.bag[key]?'None left! Presents bring more.':'You can find this one in a present!');return}
        if(pieces()>=ROOM){note(`Your fort is full: ${ROOM} pieces. Put one away first.`);return}const q=pt(e);press={id:e.pointerId,x:q.x,y:q.y,sx:q.x,sy:q.y,touch:e.pointerType==='touch',key}};T.append(b)}
    const r=document.createElement('span');r.id='room';T.append(r);
  }
  for(const b of T.querySelectorAll('#mats button'))b.className=b.dataset.m===mat?'on':'';
  for(const b of T.querySelectorAll('[data-s]')){const s=b.dataset.s,sm=SPECIAL[['plank','long','block','roof'].indexOf(s)],key=s==='guard'?'guard':mat==='trophy'?'block-'+sm:s+'-'+mat,h=has(key);if(b.dataset.k!==key){b.dataset.k=key;b.firstChild.src=pic(key);b.children[1].textContent=mat==='trophy'&&s!=='guard'?SNAME[sm]:SHAPE[s][2]}b.lastChild.textContent=h;b.className=h>0&&!full?'':'none'}
  $('room').innerHTML=`<b>${n}/${ROOM}</b>pieces`;$('room').className=full?'full':'';
}
function show(id){for(const s of['pick','home','lead','trophy','load','story','gift','build','end'])$(s).classList.toggle('on',s===id);$('bar').style.display=id==='build'?'flex':'none';$('sign').classList.remove('on');ui()}
const away=st=>{state=st;objs=[];shots=[];parts=[];pops=[];fly=[];trail=[];bubble=null;camGoal=null;slow=1;slowT=0;shake=0;fl=press=twist=null;rp=null;cur=null;hero=me;own=me;drag=null;pull={x:0,y:0}};
function build(){away('build');buildX=0;past=[];world(save.fort);awake=0;noteT=0;acc=0;show('build');buildUI()}
const rivals=()=>Object.keys(FAMILY).filter(k=>k!==me);
const portrait=id=>{const v=document.createElement('canvas');v.width=v.height=96;const x=v.getContext('2d');x.translate(48,122);x.scale(1.15,1.15);drawChibi(x,id);return v.toDataURL()};
function home(){
  if(!save.built)return save.fort.length>1?build():story();
  away('home');show('home');homeUI();sync();
}
function homeUI(){
  $('swap').style.display=$('admin').style.display=swapper?'':'none';
  const beat=rivals().filter(k=>save.stars[k]).length,st=rivals().reduce((n,k)=>n+(save.stars[k]||0),0);
  $('prog').innerHTML=(beat===8?`${FAMILY[me].name}, Snowball Champion!`:`${FAMILY[me].name}: buried ${beat} of 8`)+` &nbsp;<img src="${ART.star.s}"> ${st}/24`;
  if(award())keep();const g=$('hgift'),np=presents();g.className='btn'+(np?' ready':'');g.innerHTML=np?`${save.golds.length?`<img src="${ART.giftgold.s}"> `:GIFT}${save.golds.length?'Gold present!':'Open present!'}${np>1?` (${np})`:''}`:barHTML(save.xp,save.won);g.disabled=!np;
  // who attacked your fort, newest first
  const L=world_.raids.filter(r=>r.to===me).slice(0,3),e=$('log');e.innerHTML=`<h2>${online?L.length?'Attacks on your fort':'No attacks on your fort yet':'No connection to the server'}</h2>`;
  if(online)for(const r of L){const d=document.createElement('p'),b=document.createElement('button');faces[r.by]=faces[r.by]||portrait(r.by);d.innerHTML=`<img src="${faces[r.by]}"><span>${FAMILY[r.by].name}<small>${r.stars?'buried you!':'could not bury you'}</small></span>`;b.className='buy';b.textContent='Watch';b.onclick=()=>{wake();watch(r)};d.append(b);e.append(d)}
}
// everybody's stars on the forts as they are now. The same number of stars = the same place.
function lead(){
  away('lead');show('lead');const L=Object.keys(FAMILY).map(k=>{const s=Object.values(k===me?save.stars:world_.board[k]||{}).filter(Boolean);return{k,st:s.reduce((a,b)=>a+b,0),n:s.length}}).sort((a,b)=>b.st-a.st||b.n-a.n);
  $('rows').innerHTML=L.map(({k,st,n})=>{faces[k]=faces[k]||portrait(k);return`<p class="${k===me?'me':''}"><b>${st?1+L.filter(o=>o.st>st).length:'-'}</b><img src="${faces[k]}"><span>${FAMILY[k].name}${k!==me&&newFort(k)?' <i class="new">New fort!</i>':''}<small>buried ${n} of 8</small></span><img class="s" src="${ART.star.s}"><b>${st}</b></p>`}).join('');
}
function story(){
  away('home');show('story');$('tale').innerHTML=`<h2>${FAMILY[me].name}, it's a snowball war!</h2>`+[[ART['ice-q0'].s,'Build a fort to hide in.'],[icons[0],'Then attack everyone else\'s!'],[ART.gift.s,'Every game gets you closer to a present.']].map(([i,s])=>`<p><img src="${i}">${s}</p>`).join('');
}

// ---------- your 4 snowballs: tap a place, then tap what goes in it ----------
// a new one goes in by itself if there is still a plain one in your load
function gotBall(i){save.got[i]++;const p=save.load.indexOf(0);if(p>=0)save.load[p]=i}
const loadRow=()=>fixLoad(save.load,4,gotNow()).map(i=>`<img src="${icons[i]}" alt="${AMMO[i].n}">`).join('')+'<span>Change</span>';
let slot=0,loadFor='home',loadSay='';
function loadout(from){away('load');loadFor=from;slot=0;loadSay='';show('load');loadUI()}
function loadUI(){
  $('slots').innerHTML='';save.load.forEach((k,i)=>{const b=document.createElement('button');b.innerHTML=`<img src="${icons[k]}">${k===GOLD&&goldUsed()?'Tomorrow!':AMMO[k].n}`;b.className=i===slot?'on':'';b.onclick=()=>{wake();slot=i;loadSay='';tone(500,.08,{type:'triangle',v:.2});loadUI()};$('slots').append(b)});
  $('kinds').innerHTML='';AMMO.forEach((a,i)=>{const b=document.createElement('button'),have=save.got[i],free=i?have-ofKind(save.load,i):1;
    b.innerHTML=`<img src="${icons[i]}">${have?a.n:'???'}`+(i&&have?`<b>${free}</b>`:'');b.className=!have?'lock':free>0?'':'none';b.onclick=()=>{wake();pickBall(i)};$('kinds').append(b)});
  $('ltip').textContent=loadSay||'Tap a spot on top, then pick a snowball for it.';$('lgo').textContent=loadFor==='test'?'Throw!':'Done!';
}
function pickBall(i){
  const a=AMMO[i],have=save.got[i];
  if(!have)loadSay=i>=FREE?trophyTip(a.k):'You can find this one in a present!';
  else if(i===GOLD&&goldUsed())loadSay='You threw it today. You get it back tomorrow!';
  else if(save.load[slot]!==i&&i&&ofKind(save.load,i)>=have)loadSay=i>=FREE?'There is only one of these!':have<COPIES(i)?`You only have ${have}. Presents bring more!`:`${have} is the most you can have.`;
  else{save.load[slot]=i;slot=(slot+1)%save.load.length;loadSay=`${a.n}: ${a.tip}`;keep();tone(640,.09,{type:'triangle',v:.25});buzz(12);return loadUI()}
  tone(220,.12,{type:'triangle',v:.2});loadUI();
}
function loadDone(){if(loadFor==='test')return start('raid');if(loadFor==='foe'){const f=foe;menu('foe');foe=f;[...$('grid').children].forEach((b,i)=>b.className=rivals()[i]===f?'on':'');return}home()}

// ---------- XP and presents ----------
const PLAYED=30,need=n=>n?150:PLAYED; // XP for just playing; XP for a present (the first one always comes after the first game)
const RARE=[['Nice!','#fff3dc',60],['Rare!','#8fd6ff',30],['SUPER RARE!','#ffd23e',10],['TROPHY!','#ffd23e'],['LEGENDARY!','#ffd23e']];
// everything that can be in a present: [how rare, picture, name, what it does, give it, for the fort?]. Only what you can still use.
function prizes(){
  const L=[],add=(r,img,n,s,f,fort)=>L.push({r,img,n,s,f,fort});
  for(const[r,key,n,name,s]of[[0,'plank-wood',2,'2 x Wood plank','Harder to break than ice'],[0,'block-wood',2,'2 x Wood block','Harder to break than ice'],[0,'long-wood',1,'Long wood plank','A roof that holds'],[0,'roof-wood',2,'2 x Wood roof','Snowballs slide right off'],[1,'roof-brick',1,'Brick roof','Hard to break'],[0,'guard',1,'Extra snowman','One more guard for your fort'],
    [1,'plank-brick',1,'Brick plank','Harder to break than wood'],[1,'block-brick',1,'Brick block','Harder to break than wood'],[1,'long-brick',1,'Long brick plank','A roof that really holds'],[2,'block-brick',3,'3 x Brick block','A whole wall of brick'],[2,'plank-brick',3,'3 x Brick plank','Harder to break than wood'],
    [1,'block-steel',1,'Steel block','The strongest there is!'],[1,'plank-steel',1,'Steel plank','The strongest there is!'],[2,'long-steel',1,'Long steel plank','The strongest there is!'],[2,'roof-steel',1,'Steel roof','The strongest there is!'],[2,'block-steel',2,'2 x Steel block','The strongest there is!']]){
    const have=save.bag[key]||0;if(have+n<=MOST&&(!key.endsWith('-steel')||KEYS.reduce((t,k)=>t+(k.endsWith('-steel')&&save.bag[k]||0),0)+n<=STEEL))add(r,pic(key),name,s,()=>save.bag[key]=have+n,1)}
  const n=save.got.indexOf(0);if(n>0&&n<FREE)L.push({r:n>=3?2:1,img:n,n:`${AMMO[n].n}!`,s:`New snowball! ${AMMO[n].tip}`,f:()=>gotBall(n),unlock:n});
  // more of one you have, so you can load it twice or three times
  AMMO.forEach((a,i)=>{const h=save.got[i];if(i&&h&&h<COPIES(i))add(h-1,i,`One more ${a.n}`,`Now you can load ${h+1} of them!`,()=>gotBall(i))});
  AMMO.forEach((a,i)=>{if(!save.got[i]||i>=FREE)return;const l=save.ammo[i];if(l<3)add(l?1:0,i,`Stronger ${a.n}`,`Now made of ${TIERS[l+1].toLowerCase()}`,()=>save.ammo[i]++);if(l<2)add(2,i,`Super ${a.n}`,`2 levels up: ${TIERS[l+2].toLowerCase()}`,()=>save.ammo[i]+=2)});
  return L;
}
function roll(){
  if(save.shards<10&&Math.random()<1/15)return shards(1);if(!prizes().length)return cookie(30);
  const L=prizes(),u=L.find(p=>p.unlock);if(u&&save.opened>=2*(u.unlock-1))return u; // present 1, 3, 5, 7, 9, 11 and 13 bring a new snowball at the latest
  let n=Math.random()*100,r=n<RARE[2][2]?2:n<RARE[2][2]+RARE[1][2]?1:0;const has_=q=>L.some(p=>p.r===q);if(!has_(r))r=[2,1,0].find(has_);
  const O=L.filter(p=>p.r===r);return O[Math.floor(Math.random()*O.length)];
}
// returns how many presents this XP brought
function addXp(n){let got=0;save.xp+=n;while(save.xp>=need(save.won)){save.xp-=need(save.won);save.won++;if(more()){Math.random()<1/20?save.golds.push('leg'):save.gifts++;got++}}return got}
const barHTML=(x,w)=>more()?`<span class="xb"><u style="width:${clamp(x/need(w),0,1)*100}%"></u></span><img src="${ART.gift.s}">`:'You have everything!';
let taps=0,golden=false;const presents=()=>save.gifts+save.golds.length;
function gift(){
  if(!save.golds.length&&(!save.gifts||!more())){save.gifts=0;keep();return home()}golden=save.golds.length>0;
  away('gift');taps=0;show('gift');cam.y=restY(cam.z);const b=$('gbox');b.className='';b.style.display='';b.firstChild.src=ART[golden?'giftgold':'gift'].s;$('gwin').style.display='none';$('gask').textContent=golden?'A GOLD present!':'Tap the present!';$('gask').style.display='';
}
function giftTap(){
  if(state!=='gift'||taps>2)return;wake();taps++;const b=$('gbox');b.className='';void b.offsetWidth;b.className='s'+taps;sfx.tick(taps/3);tone(300+taps*160,.18,{type:'triangle',to:420+taps*220,v:.25});buzz(20*taps);
  $('gask').textContent=['','Again!','Again!!','...'][taps];if(taps===3){const p=golden?unwrap(save.golds.shift()):roll();if(!golden){save.gifts--;save.opened++}p.f();keep();makeIcons();setTimeout(()=>burst(p),p.r>=2?1100:650)}
}
function burst(p){
  if(state!=='gift')return;const{x,y}=toWorld(W/2,H*.45),n=[1,1.6,2.6,3,3][p.r];sfx.boom();p.r?sfx.win():sfx.star(1);buzz([50,30,90]);shake=10*n;
  puff(x,y,40*n,'#fff',13);puff(x,y,26*n,'#ffd45e',16);puff(x,y,20*n,'#e8503f',14);
  $('gbox').style.display=$('gask').style.display='none';const w=$('gwin');w.style.display='';w.classList.remove('in');void w.offsetWidth;w.classList.add('in');
  $('grare').textContent=RARE[p.r][0];$('grare').style.color=RARE[p.r][1];$('gimg').src=typeof p.img==='number'?icons[p.img]:p.img;$('gname').textContent=p.n;$('gsub').textContent=p.s;
  const ball=typeof p.img==='number';$('guse').style.display=p.fort||ball||p.wear?'':'none';$('guse').textContent=p.wear?'Use it!':ball?'My snowballs':'To my fort';$('guse').onclick=p.wear?()=>{p.wear();home()}:ball?()=>loadout('home'):build;$('gnext').textContent=presents()?'Open another!':'Carry on';
}
// play as someone else: first finish everything that still belongs to the last person
let swapping=false;
async function swapTo(k){
  if(swapping)return;if(k===me)return home();swapping=true;$('go').disabled=true;
  try{await pushNow();await syncing;clearTimeout(pushT);wantPush=false;me=k;show('');await enter()}finally{swapping=false;$('go').disabled=false}
}
function start(m){mode=m;show('');load()}

// ---------- buttons ----------
$('hraid').onclick=()=>{wake();menu('foe')};$('hload').onclick=()=>{wake();loadout('home')};$('pload').onclick=()=>{wake();loadout('foe')};$('lgo').onclick=()=>{wake();loadDone()};$('hfort').onclick=()=>{wake();build()};$('hgift').onclick=()=>{wake();gift()};$('gbox').onclick=giftTap;$('gnext').onclick=()=>presents()?gift():home();$('sgo').onclick=()=>{wake();build()};
$('bback').onclick=()=>{leaveBuild();save.built?home():story()};
$('bauto').onclick=()=>{if(save.fort.length>1&&!sure){sure=1;$('bauto').textContent='Sure?';return}fl=press=twist=null;remember();world(save.fort.length>1?START():AUTO());noteT=0;wakeUp();sfx.wood();fresh()};
$('bundo').onclick=undo;$('hturn').onpointerdown=e=>{e.stopPropagation();turn()};$('hdrop').onclick=letFall;$('haway').onclick=putAway;
$('btest').onclick=()=>{leaveBuild();foe=me;start('raid')};
$('bdone').onclick=()=>{leaveBuild();const first=!save.built;save.built=1;keep();sfx.win();first?menu('foe'):home()};
$('go').onclick=()=>{wake();if(picking!=='me')return start('raid');swapTo(pickMe)};
$('swap').onclick=()=>{wake();menu('me')};$('admin').onclick=()=>location.href='admin.html';$('mytag').onclick=()=>{wake();editTag(me)};
$('back').onclick=()=>home();$('hlead').onclick=()=>{wake();lead()};$('htro').onclick=()=>{wake();trophies()};$('tback').onclick=()=>home();$('lback').onclick=()=>home();$('quit').onclick=()=>TEST?location.href='admin.html':foe===me&&mode==='raid'?build():home();
$('retry').onclick=()=>{wake();if(mode==='raid'&&['aim','fly'].includes(state))retry()};
$('look').onclick=()=>{look=look===null||look<FX-300?mid():null;lookUI()};
