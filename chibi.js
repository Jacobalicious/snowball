// The family. Pictures come from art.js (made by tools/make_art.py). Feet at (0,0), about 122 units tall.
const FAMILY = {
  jacob: {name:'Jacob', flag:'Blue', say:['Bug report: OW','Not the hoodie!','You\'ll regret that!']},
  mom: {name:'Mom', flag:'Green', say:['I raised you better!','You are SO grounded!','After I made cookies?!']},
  dad: {name:'Dad', flag:'Red', say:['Who raised you?!','I just shoveled that!','That\'s snow joke!']},
  max: {name:'Max', flag:'Green', say:['Hey! No fair!','I\'m telling Mom!','You missed! Mostly!']},
  henry: {name:'Henry', flag:'Blue', say:['Lucky shot!','Is that all?','Brrrrr!']},
  makenna: {name:'Makenna', flag:'Yellow', say:['Not the hair!','My sunglasses!','Rude!']},
  jaden: {name:'Jaden', flag:'Green', say:['This jacket is new!','Rematch!','Ctrl+Z! Ctrl+Z!']},
  ben: {name:'Ben', flag:'Yellow', say:['Oh it is ON.','I wasn\'t ready!','Cold cold cold!']},
  oriana: {name:'Oriana', flag:'Red', say:['My glasses!','How dare you!','Eek!']},
};
const IMG={};const artReady=Promise.all([...Object.entries(ART).map(([k,a])=>{const i=IMG[k]=new Image();i.src=a.s;return i.decode()}),new FontFace('Lucky',`url(${FONT})`).load().then(f=>document.fonts.add(f))]);
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
// picture with its middle at x and its bottom at y, h tall
function stand(c,n,x,y,h){const i=IMG[n],w=i.width*h/i.height;c.drawImage(i,x-w/2,y-h,w,h)}
const FACE={happy:'smile',angry:'evil',aim:'gloating',ouch:'fright',dizzy:'dead',cheer:'cute'};
// o: {mood, snow:0-3, blink, arm:0..1, t}
function drawChibi(c,id,o={}){
  // trophy outfits: gold clothes, or the secret Santa
  const look=typeof lookOf==='function'?lookOf(id):{};if(look.santa)id='santa';else if(look.gold)id+='-gold';
  const mood=o.mood||'happy',t=o.t||0,L=n=>{const a=ART[n];if(a)c.drawImage(IMG[n],a.x,a.y)};
  c.save();c.imageSmoothingQuality='high';c.scale(.41,.41);c.translate(-165,-354);
  L(id+'-under');
  for(const s of[-1,1]){
    const a=mood==='cheer'?2.5+Math.sin(t*12+s)*.25:mood==='ouch'?2.3:.35+(o.arm||0)*(s>0?1.45:.4);
    c.save();c.translate(165+s*32,274);c.rotate(-s*a);c.drawImage(IMG[id+'-arm'],-65,-70);c.restore();
  }
  L(id+'-over');L('face-'+(o.blink&&(mood==='happy'||mood==='cheer')?'tempered':FACE[mood]));L(id.replace('-gold','')+'-glass');
  const sn=o.snow||0;if(sn>0){blob(c,112,122,24);blob(c,84,214,14)}if(sn>1){blob(c,216,232,20);blob(c,182,292,18)}if(sn>2)blob(c,165,66,34);
  c.restore();
}
// flat snow lump: pale underside, white top
function blob(c,x,y,r){for(const[d,col]of[[r*.22,'#cfe6f4'],[0,'#fff']]){c.fillStyle=col;c.beginPath();c.arc(x,y+d,r,0,7);c.arc(x+r*.9,y+r*.3+d,r*.65,0,7);c.arc(x-r*.8,y+r*.35+d,r*.6,0,7);c.fill()}}
