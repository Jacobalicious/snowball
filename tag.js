// The figure's NFC tag always opens this page with that person's secret key (game/#k7x...): the key is who you are, the server checks it. If that person picked their own link, the page forwards there.
// Android phones can also write the link on the tag itself (Web NFC); iPhones do not let websites do that.
// Used by the game and by admin.html. Season: raise it here AND in server/server.py to reset everybody.
const SEASON=3,SERVER='https://cat.tail50ab6c.ts.net:10000',LOCAL=['localhost','127.0.0.1'].includes(location.hostname),API=LOCAL?`http://127.0.0.1:${+location.port+1}`:SERVER;
const HASH=location.hash.slice(1).toLowerCase(),IS_KEY=/^[a-z0-9]{12}$/.test(HASH),ON_ADMIN=/\/admin(\.html)?$/.test(location.pathname),kept=k=>{try{return localStorage[k]||''}catch{return''}},keepIt=(k,v)=>{try{v?localStorage[k]=v:localStorage.removeItem(k)}catch{}};
// admin.html#<admin key> once, and that phone is the admin's. A person's key is remembered too, so the plain link works after one tap.
if(ON_ADMIN&&IS_KEY){keepIt('snowadmin',HASH);history.replaceState(null,'',location.pathname)}
const ADMIN=kept('snowadmin'),KEY=IS_KEY&&!ON_ADMIN?HASH:kept('snowkey');
async function call(path,body){
  if(body)body={...body,key:ADMIN||KEY};else if(!/[?&]key=/.test(path))path+=(path.includes('?')?'&':'?')+'key='+(ADMIN||KEY);
  const a=new AbortController(),t=setTimeout(()=>a.abort(),9000);
  try{const r=await fetch(API+path,body?{method:'POST',body:JSON.stringify({...body,season:SEASON}),signal:a.signal}:{signal:a.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}
}
(()=>{
  const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;return e};
  const box=el('div'),card=el('div','board');box.id='tagbox';box.append(card);let touched=false,nfc=null;
  addEventListener('pointerdown',()=>touched=true,{once:true,capture:true});
  const plain=new URL('./',location.href).href,isGame=u=>[plain,'https://jacobalicious.github.io/christmas-shopping/game/'].includes(u.split(/[?#]/)[0]);
  const close=()=>{if(nfc)nfc.abort();box.remove();dispatchEvent(new Event('tagclosed'))};
  const open=(...kids)=>{card.replaceChildren(...kids);document.body.append(box)};
  const btn=(s,f,c='btn')=>{const b=el('button',c,s);b.onclick=f;return b};
  const short=u=>{const x=new URL(u),s=x.host.replace(/^www\./,'')+x.pathname.replace(/\/$/,'');return s.length>40?s.slice(0,38)+'...':s};
  const web=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)&&x.hostname.includes('.')&&!x.username?x.href:null}catch{return null}};
  // what people type: a link, with or without https
  const read=s=>{s=s.trim();if(s.startsWith('@'))return null;if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s='https://'+s;return web(s)};
  const linkOf=async who=>plain+'#'+(ADMIN?(await call('/links')).links[who].key:KEY);
  const post=(who,url)=>call('/tag',{me:who,url});
  const get=async who=>{const r=await fetch(API+'/tag?me='+encodeURIComponent(who),{cache:'no-store'});if(!r.ok)throw new Error(r.status);const u=(await r.json()).url;return u?web(u):null};

  // hold the phone against the figure: its tag gets this link
  async function write(u){
    if(nfc)nfc.abort();const a=nfc=new AbortController(),t=setTimeout(()=>a.abort(),30000);
    try{await new NDEFReader().write({records:[{recordType:'url',data:u}]},{signal:a.signal})}finally{clearTimeout(t);if(nfc===a)nfc=null}
  }
  async function edit(who,name){
    const h=el('h2','',name?name+"'s tag":'My tag'),now=el('p','','Loading...'),url=el('p','url'),inp=el('input'),msg=el('p','msg'),fix=btn('Put the game back'),x=btn('Close',()=>{commit();close()},'btn sm');let secret=null,cur=null,want=null,touchedBox=false,busy=false,writing=false,timer=0;
    const put=btn('Write it on the tag'),tip=el('p','tip');
    inp.type='text';inp.inputMode='url';inp.autocapitalize='off';inp.autocomplete='off';inp.spellcheck=false;inp.maxLength=500;inp.placeholder='Paste a link';
    inp.oncontextmenu=e=>e.stopPropagation(); // the game blocks long-press menus, but here you need Paste
    const show=u=>{cur=u;put.style.display=secret&&'NDEFReader'in window?'':'none';tip.textContent=u?`To play or change it back, open ${plain.replace(/^https?:\/\//,"")}`:'';now.textContent=u?'Tapping your figure opens:':'Tapping your figure opens Snowball Clash.';url.textContent=u?short(u):'';fix.style.display=u?'':'none'};
    // no Save button: whatever is in the box saves itself. One save at a time, the newest link wins, keeps trying without internet.
    const note=t=>{if(!writing)msg.textContent=t};
    const sync=async()=>{
      if(busy)return;busy=true;
      while(want!==cur){
        const u=want;note('Saving...');
        try{await post(who,u);show(u);note((u?'Saved! Tap your figure to try it.':'Fixed! It opens the game again.')+('NDEFReader'in window?' Wrote on the tag before? Write it again too.':''))}
        catch{note('Could not save. Trying again...');await new Promise(r=>setTimeout(r,4000));if(!h.isConnected)break}
      }
      busy=false;
    };
    const set=u=>{touchedBox=true;want=u;return sync()};
    // false = there is something in the box that is not a link
    const commit=()=>{clearTimeout(timer);if(!inp.value.trim())return true;const u=read(inp.value);if(!u)return false;set(isGame(u)?null:u);return true};
    const check=()=>{if(!commit())note('That is not a link.')};
    inp.oninput=e=>{clearTimeout(timer);note('');timer=setTimeout(commit,e.inputType==='insertFromPaste'?0:1000)};inp.onchange=check;
    inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')inp.blur()};
    fix.onclick=()=>{clearTimeout(timer);inp.value='';set(null)};fix.style.display=put.style.display='none';
    put.onclick=async()=>{
      if(!commit())return note('That is not a link.');
      const u=want;writing=true;msg.textContent='Hold your phone on the figure...';let t;
      try{await write(u||secret);t='Written on the tag! It opens '+(u?short(u):'Snowball Clash')+'.'}catch(e){t=e.name==='NotAllowedError'?'Allow NFC for this page first.':'Could not write it. Turn on NFC and try again!'}
      writing=false;msg.textContent=t;
    };
    open(h,now,url,inp,fix,put,msg,tip,x);
    try{const[u,s]=await Promise.all([get(who),linkOf(who)]);secret=s;if(touchedBox)show(cur);else{want=u;show(u)}}catch{now.textContent='No connection to the server.'}
  }
  window.editTag=edit;window.writeTag=write;
  // whose key is this? A name, null = no (working) key, 'offline' = a new key but no connection
  window.WHO=(async()=>{
    if(ON_ADMIN)return null;
    if(ADMIN&&/^[a-z]{3,11}$/.test(HASH))return HASH; // Play on the admin page: ?stay#ben
    if(!KEY)return null;
    try{
      const r=await call('/who?key='+KEY),u=r.url&&web(r.url);keepIt('snowkey',KEY);keepIt('snowme',r.name);
      if(u&&IS_KEY&&!touched&&!new URLSearchParams(location.search).has('stay'))location.replace(u);
      return r.name;
    }catch(e){
      if(String(e.message)!=='400')return KEY===kept('snowkey')&&kept('snowme')||'offline';
      if(KEY===kept('snowkey'))keepIt('snowkey');return null;
    }
  })();
})();
