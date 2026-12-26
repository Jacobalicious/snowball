// Trophies: things you can only win by doing something hard, and everything that is only for show. Shares everything with game.js and fort.js.
// save.tr = the counters, save.tro = what you have won, save.golds = gold presents waiting (a trophy id, or 'leg' = a legendary one), save.look = what you wear.
const sumStars=()=>rivals().reduce((n,k)=>n+(save.stars[k]||0),0),perfect=()=>rivals().filter(k=>save.stars[k]===3);
const ballPrize=k=>()=>{const i=AMMO.findIndex(a=>a.k===k);return{img:i,s:AMMO[i].tip,f:()=>gotBall(i)}};
const blockPrize=(m,n,s)=>()=>({n:(n>1?n+' x ':'')+SNAME[m],img:blockPic(m),s,f:()=>addBlock(m,n),fort:1});
const showPrize=(key,v,s)=>()=>({s,f:()=>{},wear:()=>setLook(key,v)});
const addBlock=(m,n)=>save.bag['block-'+m]=(save.bag['block-'+m]||0)+n;
const TABS=['Snowballs','Fort','Show off'],LEGMAX={bouncy:4,spike:4,shield:2};
// have() of need = the bar. prize() = what is in the gold present. use = [what, value] in save.look
const TROPHY=[
  {id:'dragon',tab:0,n:'Snow Dragon',img:'dragon',how:'Have all 24 stars',need:24,have:sumStars,prize:ballPrize('dragon')},
  {id:'hole',tab:0,n:'Black Hole',img:'hole',how:'3 stars on 5 people',need:5,have:()=>perfect().length,prize:ballPrize('hole')},
  {id:'snow',tab:0,n:'Avalanche',img:'avalanche',how:'Win 25 attacks',need:25,have:()=>save.tr.wins,prize:ballPrize('snow')},
  {id:'magnet',tab:0,n:'Magnet Ball',img:'magnet',how:'Beat a fort with steel in it',need:1,have:()=>save.tr.steel,prize:ballPrize('magnet')},
  {id:'gold',tab:0,n:'Golden Snowball',ball:12,how:'Attack 7 days in a row',need:7,have:()=>save.tr.days,prize:ballPrize('gold')},
  {id:'bouncy',tab:1,n:'Bouncy block',img:'bouncy-q0',how:'Your fort holds 10 times',need:10,have:()=>save.tr.held,prize:blockPrize('bouncy',2,'Snowballs bounce right off!')},
  {id:'spike',tab:1,n:'Ice spikes',pic:'block-spike',how:'Your fort holds 3 times in a row',need:3,have:()=>save.tr.rowTop,prize:blockPrize('spike',2,'Cut a snowball in half!')},
  {id:'shield',tab:1,n:'Shield bubble',img:'shield-q0',how:'Your fort holds 25 times',need:25,have:()=>save.tr.held,prize:blockPrize('shield',1,'Stops one snowball, then it is gone')},
  {id:'diamond',tab:1,n:'Diamond block',img:'diamond-q0',how:'Find 10 shards in presents',need:10,have:()=>save.shards,prize:blockPrize('diamond',1,'Stronger than steel!')},
  {id:'suit',tab:2,n:'Gold outfit',face:'gold',how:'Be number 1 for 3 days',need:3,have:()=>Math.floor(save.tr.crown),use:['gold',1],prize:showPrize('gold',1,'For a real champion')},
  {id:'sparkles',tab:2,n:'Sparkle trail',img:'star',how:'Win 3 times with plain snowballs',need:3,have:()=>save.tr.plain,use:['trail','sparkles'],prize:showPrize('trail','sparkles','Your snowballs leave stars behind')},
  {id:'fire',tab:2,n:'Fire trail',trail:'fire',how:'Win 10 times with plain snowballs',need:10,have:()=>save.tr.plain,use:['trail','fire'],prize:showPrize('trail','fire','Your snowballs are on fire')},
  {id:'rainbow',tab:2,n:'Rainbow trail',trail:'rainbow',how:'Win 25 times with plain snowballs',need:25,have:()=>save.tr.plain,use:['trail','rainbow'],prize:showPrize('trail','rainbow','Your snowballs paint the sky')},
  {id:'flags',tab:2,n:'Fort flags',img:'flagRed',how:'3 stars on somebody = their flag',need:8,have:()=>perfect().length,auto:1},
  {id:'hearts',tab:2,n:'Heart trail',img:'heart',how:'Only in a legendary present',need:1,have:()=>save.tro.hearts?1:0,use:['trail','hearts'],leg:1},
  {id:'flakes',tab:2,n:'Snowflake trail',img:'flake',how:'Only in a legendary present',need:1,have:()=>save.tro.flakes?1:0,use:['trail','flakes'],leg:1},
  {id:'santa',tab:2,n:'Secret character',face:'santa',how:'Win every other trophy',need:13,have:()=>TROPHY.filter(t=>!t.leg&&t.id!=='santa'&&(t.auto?t.have()>=t.need:save.tro[t.id])).length,use:['santa',1],prize:()=>({...showPrize('santa',1,'Ho ho ho! It was you all along!')(),n:'You are Santa!'})},
];
TROPHY.find(t=>t.id==='santa').need=TROPHY.filter(t=>!t.leg&&t.id!=='santa').length;
const trophyTip=k=>{const t=TROPHY.find(t=>t.id===k);return`${t.how}! (${Math.min(t.need,t.have())}/${t.need})`};
// anything new? It comes as a gold present
function award(){if(TEST)return false;let n=0;for(const t of TROPHY)if(!t.leg&&!t.auto&&!save.tro[t.id]&&t.have()>=t.need){save.tro[t.id]=1;save.golds.push(t.id);n++}return n>0}
// after every real attack
function tally(st){
  const T=save.tr,d=today();if(T.day!==d){T.days=T.day===today(1)?T.days+1:1;T.day=d}
  if(!st)return;T.wins++;if(THROWS.every((k,i)=>!used[i]||k===0))T.plain++;if(rec.fort.some(p=>p.m==='steel'))T.steel=1;
}
function heldTally(l){const T=save.tr;for(const r of[...l].sort((a,b)=>a.id-b.id))if(r.stars)T.row=0;else{T.held++;T.row++;T.rowTop=Math.max(T.rowTop,T.row)}}
// ---------- what is in a gold present, and the extra things in normal ones ----------
const shards=n=>({r:n>1?4:2,img:ART.gem.s,n:n>1?`${n} Diamond shards`:'Diamond shard',s:`10 make a diamond block. You have ${Math.min(10,save.shards+n)}!`,f:()=>save.shards=Math.min(10,save.shards+n)});
const cookie=n=>({r:n>99?4:0,img:ART.cookie.s,n:n>99?'A pile of cookies':'A cookie',s:`Yum! +${n} XP`,f:()=>addXp(n)});
const legLeft=()=>TROPHY.filter(t=>t.leg&&!save.tro[t.id]);
const more=()=>prizes().length>0||save.shards<10||legLeft().length>0; // is there anything left to find?
function legend(){
  const L=legLeft().map(t=>({r:4,n:t.n,...look1(t),s:'You can only find this in a legendary present',f:()=>save.tro[t.id]=1,wear:()=>setLook(...t.use)}));
  if(save.shards<10)L.push(shards(3));
  for(const m in LEGMAX){const h=save.bag['block-'+m]||0;if(h&&h<LEGMAX[m])L.push({r:4,n:`One more ${SNAME[m]}`,img:blockPic(m),s:'Even harder to beat!',f:()=>addBlock(m,1),fort:1})}
  return L.length?L[Math.floor(Math.random()*L.length)]:cookie(120);
}
function unwrap(id){const t=TROPHY.find(t=>t.id===id);return t&&t.prize?{r:3,n:t.n,...look1(t),...t.prize()}:legend()}
// ---------- what you wear ----------
const TRAILS=['sparkles','fire','rainbow','hearts','flakes'],NOLOOK={};
const lookOf=id=>(id===me?save&&save.look:world_.looks[id])||NOLOOK;
const cleanLooks=l=>{const o={};for(const k in l||{})if(FAMILY[k]&&l[k])o[k]={gold:l[k].gold?1:0,santa:l[k].santa?1:0,trail:TRAILS.includes(l[k].trail)?l[k].trail:''};
  if(JSON.stringify(o)!==JSON.stringify(world_.looks))newFaces();return o};
function newFaces(){for(const k in faces)delete faces[k];for(const k in little)delete little[k]}
function setLook(k,v){const L=save.look;L[k]=L[k]===v?'':v;if(L[k]&&k==='gold')L.santa='';if(L[k]&&k==='santa')L.gold='';newFaces();keep()}
// ---------- the screen ----------
let tab=0;
const face1=k=>{const was=save.look;save.look={[k]:1};const s=portrait(me);save.look=was;return s};
const blockPic=m=>{const v=document.createElement('canvas'),o=c;v.width=v.height=96;c=v.getContext('2d');c.translate(48,54);c.scale(.95,.95);const b=toObj({k:'block',m});b.position={x:0,y:0};drawObj(b);c=o;return v.toDataURL()};
const trailPic=k=>{const v=document.createElement('canvas'),o=c;v.width=v.height=96;c=v.getContext('2d');drawTrail(Array.from({length:7},(_,i)=>({x:10+i*12.5,y:80-i*11,r:4+i*1.7})),k);c=o;return v.toDataURL()};
const look1=t=>({img:t.ball!==undefined?icons[t.ball]:t.pic?blockPic(t.pic.slice(6)):t.trail?trailPic(t.trail):t.face?face1(t.face):ART[t.img].s});
function trophies(){away('trophy');show('trophy');trophyUI()}
function trophyUI(){
  $('ttabs').innerHTML='';TABS.forEach((s,i)=>{const b=document.createElement('button');b.className='btn sm'+(i===tab?' on':'');b.textContent=s;b.onclick=()=>{wake();tab=i;tone(500,.08,{type:'triangle',v:.2});trophyUI()};$('ttabs').append(b)});
  $('tcards').innerHTML='';for(const t of TROPHY.filter(t=>t.tab===tab)){
    const b=document.createElement('button'),got=save.tro[t.id],h=Math.min(t.need,t.have()),on=t.use&&got&&save.look[t.use[0]]===t.use[1];
    b.className=(got||t.auto&&h?'':'lock'+(t.tab===1?' see':''))+(on?' on':'');
    b.innerHTML=`<img src="${look1(t).img}"><span>${t.id==='santa'&&!got?'???':t.n}</span><small>${got&&!t.auto?'':t.how}</small>`+(got?`<em>${save.golds.includes(t.id)?'Open your present!':t.use?on?'On':'Tap to use':'Yours!'}</em>`:t.leg?'<em></em>':`<span class="xb"><u style="width:${h/t.need*100}%"></u><i>${h}/${t.need}</i></span>`);
    b.onclick=()=>{wake();if(!t.use||!got||save.golds.includes(t.id))return;setLook(...t.use);tone(640,.09,{type:'triangle',v:.25});buzz(12);trophyUI()};$('tcards').append(b)}
}
// ---------- drawing ----------
function drawTrail(L,k){
  const dot=(t,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(t.x,t.y,r,0,TAU);c.fill()},im={sparkles:'star',hearts:'heart',flakes:'flake'}[k];
  L.forEach((t,i)=>{
    if(im){if(i%2){const s=t.r*3.4;c.save();c.translate(t.x,t.y);c.rotate(k==='hearts'?0:i*.7);c.drawImage(IMG[im],-s/2,-s/2,s,s);c.restore()}else if(k!=='flakes')dot(t,t.r*.5,'#fff')}
    else if(k==='fire'){dot(t,t.r*1.5,'#e8503f');dot({x:t.x,y:t.y-t.r*.3},t.r*1.05,'#ff9b2f');dot({x:t.x,y:t.y-t.r*.1},t.r*.55,'#ffd45e')}
    else dot(t,k==='rainbow'?t.r*1.35:t.r,k==='rainbow'?['#e8503f','#ff9b2f','#ffd23e','#5fc26a','#4aa3e8','#8b6cf0'][i%6]:'#fff')});
}
function bubbles(L){for(const o of L)if(o.m==='shield'&&!o.dead){const{x,y}=o.position;c.fillStyle='rgba(143,214,255,.28)';c.beginPath();c.arc(x,y,BUBBLE+Math.sin(time*2.5)*2,0,TAU);c.fill();c.lineWidth=5;c.strokeStyle='#fff';c.stroke();c.lineWidth=7;c.lineCap='round';c.beginPath();c.arc(x,y,BUBBLE-18,-2.7,-2.1);c.stroke()}}
// a little flag with a face for everybody they have 3 stars on, in the snow next to the fort
const little={};
function wonFlags(id){
  if(TEST)return;const s=id===me?save.stars:world_.board[id]||{};let i=0;
  for(const k of Object.keys(FAMILY))if(k!==id&&s[k]===3){const x=FX+ext[1]+74+i*52,top=i%2?-128:-176,im=IMG['flag'+FAMILY[k].flag];i++;
    if(!little[k]){const v=little[k]=document.createElement('canvas');v.width=v.height=96;const q=v.getContext('2d');q.translate(48,122);q.scale(1.15,1.15);drawChibi(q,k)}
    c.drawImage(im,0,38,14,30,x,top+30,9,-top-27);c.save();c.translate(x,top);c.drawImage(im,0,0,14,40,0,0,9,32);c.transform(1,Math.sin(time*3+i)*.06,0,1,0,0);c.drawImage(im,13,0,57,60,8,0,50,50);c.drawImage(little[k],10,8,31,31);c.restore()}
}
