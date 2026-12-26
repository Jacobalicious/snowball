// The family server (server/server.py): everybody's save and fort, and recordings of every attack.
let world_={forts:{},raids:[],vers:{},board:{},tried:{},looks:{}},online=false,pushT=0,syncing=null,wantPush=false;
// your save goes to the server a moment after every change
function push(){if(TEST)return;wantPush=true;clearTimeout(pushT);pushT=setTimeout(pushNow,1200)}
async function pushNow(){clearTimeout(pushT);if(!wantPush)return;const who=me,s=JSON.stringify(save);wantPush=false;try{await call('/save',{me:who,save:JSON.parse(s)})}catch{wantPush=true}}
// attacks that could not be sent yet wait on the phone
const outbox=()=>{try{return JSON.parse(localStorage['snowout'+SEASON]||'[]')}catch{return[]}},setOut=l=>{try{localStorage['snowout'+SEASON]=JSON.stringify(l)}catch{}};
let sending=false;
async function flush(){if(sending)return;sending=true;try{let l;while((l=outbox()).length){await call('/raid',l[0]);setOut(outbox().slice(1))}}catch(e){if(String(e.message)==='400')setOut(outbox().slice(1))}sending=false}
function sendRaid(r){if(TEST)return;setOut(outbox().concat(r).slice(-4));flush()}
function sync(){if(TEST)return Promise.resolve();return syncing||(syncing=(async()=>{const who=me,quiet=!outbox().length;try{
  const w=await call('/state?me='+who);if(who!==me)return;online=true;
  const forts={};for(const k in w.forts)if(FAMILY[k])forts[k]=clean(w.forts[k]);
  world_={forts,raids:w.raids.filter(r=>FAMILY[r.by]&&FAMILY[r.to]),vers:w.vers||{},board:w.board||{},tried:w.tried||{},looks:cleanLooks(w.looks)};
  // reset on the admin page: whatever this phone still has is thrown away
  if((w.reset||0)>(save.r||0)){if(!['home','menu','story'].includes(state))return;clearTimeout(pushT);wantPush=false;setOut(outbox().filter(r=>r.me!==me));takeSave({r:w.reset});makeIcons();if(state==='home'&&!w.save)home()}
  // the newest save wins: on a new phone that is the one from the server
  if(w.save&&(w.save.v||0)>(save.v||0)&&['home','menu','story'].includes(state)){takeSave(w.save);makeIcons();if(state==='home')home()}
  else if((save.v||0)>((w.save||{}).v||0)){wantPush=true;pushNow()}
  // stars only count for the fort somebody has now: the server knows. (Not while an attack still has to be sent.)
  let gone=[];if(w.board&&quiet&&!outbox().length&&state==='home'){const s=w.board[me]||{};gone=rivals().filter(k=>save.stars[k]&&!s[k]&&newFort(k));save.stars={...s}}
  if(w.crown>save.tr.crown)save.tr.crown=w.crown;
  // XP for every attack your fort survived
  const mine=world_.raids.filter(r=>r.to===me&&r.id>(save.seen||0));if(mine.length&&state==='home'&&(!swapper||me==='jacob')){ // not when Jacob is only looking: it stays for the real owner
    gone=[];save.seen=Math.max(...mine.map(r=>r.id));const held=mine.filter(r=>!r.stars).length;heldTally(mine);if(held){addXp(40*held);note_(`Your fort held ${held===1?'':held+' times '}while you were away! +${40*held} XP`)}keep()}
  if(gone.length&&(!swapper||me==='jacob')){keep();note_(gone.length===1?`${FAMILY[gone[0]].name} has a new fort! Win your stars back!`:`${gone.length} new forts! Win your stars back!`)}
  flush();
}catch{online=false}finally{syncing=null}if(state==='home'&&save.built)homeUI()})())}
// has this fort changed since you last attacked it?
const newFort=k=>k in world_.tried&&(world_.vers[k]||0)>world_.tried[k];
function note_(s){$('sign').textContent=s;$('sign').classList.add('on');sfx.star(1);setTimeout(()=>{if(state==='home')$('sign').classList.remove('on')},3800)}
setInterval(()=>{if(state==='home'&&!document.hidden)sync();else if(wantPush)pushNow()},6000); // the server allows 120 calls a minute per wifi
for(const e of['focus','pageshow','online'])addEventListener(e,()=>{if(state==='home')sync()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pushNow();else if(state==='home')sync()});
async function watch(r){
  $('sign').textContent='Loading the replay...';$('sign').classList.add('on');
  try{const d=await call('/replay?id='+r.id);if(state==='home'||state==='end')playback(r,d)}catch{$('sign').textContent='Could not load it. Try again!';setTimeout(()=>$('sign').classList.remove('on'),2000)}
}
