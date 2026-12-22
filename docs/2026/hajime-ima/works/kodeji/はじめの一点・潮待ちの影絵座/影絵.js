'use strict';
const el = id => document.getElementById(id);
const canvas = el('art'), ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tide = el('tide');
const images = ['舟着き場','影絵の幕','朝の扉'].map(file => {
  const img = new Image();
  img.src = '絵/' + file + '.jpg';
  return img;
});
const acts = [
  {object:'巻き貝', name:'沖のくじら', line:'巻き貝の奥で眠っていたくじらが、潮を吹いた。', notes:[146.83,220,293.66]},
  {object:'落とし羽', name:'渡り鳥', line:'一枚きりの羽が、渡り鳥の群れになっていく。', notes:[293.66,440,587.33]},
  {object:'海硝子', name:'月くらげ', line:'角の取れた海硝子から、透きとおるくらげがほどけた。', notes:[329.63,493.88,659.25]}
];
const started = new Set();
let scene = 'landing', act = 0, light = 0, travel = 0, unfolding = 0, isAlive = false;
let sailing = 0, ending = 0, dragging = null, last = 0, elapsed = 0, sound = null, audible = false;
let width = 1, height = 1, view, doorBox, boatBox;
function tone(notes) {
  if (!audible || !sound) return;
  notes.forEach((hz,i) => {
    const at = sound.currentTime + i * .18, osc = sound.createOscillator(), amp = sound.createGain();
    osc.type = 'sine'; osc.frequency.value = hz;
    amp.gain.setValueAtTime(.0001,at);
    amp.gain.exponentialRampToValueAtTime(.064,at+.025);
    amp.gain.exponentialRampToValueAtTime(.0001,at+1.35);
    osc.connect(amp); amp.connect(sound.destination); osc.start(at); osc.stop(at+1.4);
  });
}
el('audio').onclick = async () => {
  try {
    if (!sound) sound = new (window.AudioContext || window.webkitAudioContext)();
    if (audible) {audible=false; await sound.suspend();}
    else {await sound.resume(); audible=true; tone([220,330]);}
    el('audio').textContent = audible?'音を消す':'音を入れる';
    el('audio').setAttribute('aria-pressed',String(audible));
  } catch {el('audio').textContent='音を使えません';}
};
function choose(index) {
  act=index; light=0; travel=0; isAlive=false; unfolding=0; refresh();
}
acts.forEach((item,i) => {
  const button=document.createElement('button'); button.onclick=()=>choose(i);
  el('objects').append(button);
});
function refresh() {
  let title, place, part, story, action;
  if (scene==='landing') {
    title='潮待ちの影絵座'; place='波を刷る印刷所の、その先'; part='舟着き場';
    story=sailing?'白い舟が、舞台の灯りへすべっていく。':'刷りたての藍が乾くころ、沖の芝居小屋に灯がともる。';
    action=sailing?'渡っている…':'白い小船に乗る';
  } else if (scene==='stage') {
    title='潮待ちの影絵座';place='干潮の一夜';part=isAlive?'今夜の演目　／　'+acts[act].name:'今夜の演目　／　'+acts[act].object;
    story=isAlive?acts[act].line:'幕を横になぞると、'+acts[act].object+'の影が目を覚まします。';
    action=!isAlive?'灯りを動かす':started.size===3?'朝の扉へ':'次の影を映す';
  } else {
    title='潮の引いた朝';place='影絵座のむこう';part=scene==='farewell'?'幕引き':'朝の干潟';
    story=scene==='farewell'?'扉の向こうで、まだ知らない誰かが貝を鳴らした。':'三つの影が帰ったあと、砂の道に朱い扉が現れた。';
    action=scene==='farewell'?'舟着き場へ戻る':'朱い扉をノックする';
  }
  el('title').textContent=title; el('location').textContent=place; el('part').textContent=part;
  el('story').textContent=story; el('action').textContent=action; el('action').disabled=Boolean(sailing);
  el('back').hidden=scene==='landing'; el('objects').hidden=scene!=='stage';
  canvas.style.touchAction=scene==='stage'?'none':'pan-y';
  Array.from(el('objects').children).forEach((b,i)=>{
    b.innerHTML='<span aria-hidden="true">'+(started.has(i)?'◆':'◇')+'</span>'+acts[i].object;
    b.setAttribute('aria-pressed',String(i===act)); b.setAttribute('aria-label',acts[i].object+(started.has(i)?'・上演済み':''));
  });
}
function updateTide() {
  if (scene==='farewell' && ending===1 && !reduced.matches && !document.hidden) {
    tide.play().catch(()=>tide.classList.remove('playing'));
  } else {
    tide.pause();
    tide.classList.remove('playing');
  }
}
tide.addEventListener('playing',()=>{
  if (scene==='farewell' && ending===1 && !reduced.matches && !document.hidden) tide.classList.add('playing');
});
tide.addEventListener('error',()=>tide.classList.remove('playing'));
let previousReducedMotion = reduced.matches;
document.addEventListener('visibilitychange',updateTide);
function land() {
  scene='landing'; sailing=0; ending=0; dragging=null; started.clear(); choose(0);
  updateTide();
  if (tide.readyState>0) tide.currentTime=0;
}
el('back').onclick=land;
function awaken() {
  if (isAlive) return;
  isAlive=true; started.add(act); unfolding=reduced.matches?1:.015; tone(acts[act].notes); refresh();
}
function action() {
  if (scene==='landing' && !sailing) {sailing=.001;tone([220,293.66]);refresh();}
  else if (scene==='stage') {
    if (!isAlive) awaken();
    else if (started.size===3) {scene='dawn';tone([293.66,369.99,440]);refresh();}
    else choose(acts.findIndex((_,i)=>!started.has(i)));
  } else if (scene==='dawn') {scene='farewell';ending=.001;tone([196,196,392]);refresh();}
  else if (scene==='farewell') land();
}
el('action').onclick=action;
function moveLamp(dx) {
  light=Math.max(-1,Math.min(1,light+dx)); travel+=Math.abs(dx);
  if(travel>.53) awaken();
}
function local(event){const rect=canvas.getBoundingClientRect();return {x:event.clientX-rect.left,y:event.clientY-rect.top};}
function hit(p,box){return box && Math.abs(p.x-box.x)<box.w && Math.abs(p.y-box.y)<box.h;}
canvas.addEventListener('pointerdown',e=>{
  const p=local(e);
  if(scene==='stage'){dragging={id:e.pointerId,x:p.x};canvas.setPointerCapture(e.pointerId);}
  if(scene==='landing' && hit(p,boatBox)) action();
  else if(scene==='dawn' && hit(p,doorBox)) action();
});
canvas.addEventListener('pointermove',e=>{
  const p=local(e);
  if(dragging && e.pointerId===dragging.id){moveLamp((p.x-dragging.x)/Math.min(260,width*.48));dragging.x=p.x;}
  canvas.style.cursor=scene==='stage'?(dragging?'grabbing':'grab'):
    ((scene==='landing'&&hit(p,boatBox))||(scene==='dawn'&&hit(p,doorBox)))?'pointer':'default';
});
canvas.addEventListener('lostpointercapture',()=>{dragging=null;});
window.addEventListener('keydown',e=>{
  if(scene==='stage' && ['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();moveLamp(e.key==='ArrowLeft'?-.14:.14);
  }
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function path(d,fill,stroke,lw=1) {
  const p=new Path2D(d);
  if(fill){ctx.fillStyle=fill;ctx.fill(p);}
  if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke(p);}
}
function ellipse(x,y,rx,ry,color){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function ambient(t) {
  for(let i=0;i<22;i++){
    const k=(i*.618034)%1, x=(i*.38197%1)*width, y=height*(.61+k*.32);
    const a=.18*(.5+.5*Math.sin(t*(.6+k)+i))**3;
    ellipse(x+Math.sin(i+t*.4)*2,y,2+k*4,.7,'rgba(250,221,159,'+a+')');
  }
}
function paintBoat(t) {
  const q=sailing*sailing*(3-2*sailing), s=Math.min(width/750,height/380)*1.15*(1-.70*q);
  const target=clamp(view.x+view.w*.838,width*.52,width*.90);
  const x=width*.47+(target-width*.47)*q, y=height*.75+(view.y+view.h*.58-height*.75)*q+Math.sin(t*1.4)*2.4;
  boatBox={x,y,w:Math.max(40,55*s),h:Math.max(27,31*s)};
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(Math.sin(t*1.4)*.026-q*.06);
  ellipse(-1,7,44,5,'#15273899');
  path('M-49 -11 L-9 -6 L7 -34 L19 -10 L48 -16 L31 5 L-26 9 Z','#e7d9b9','#655e55',.9);
  path('M-49 -11 L-6 1 L48 -16 L30 6 L-26 9 Z','#f3eada','#907f68',.7);
  path('M-9 -6 L7 -34 L4 -5 L-6 1 Z','#fff6dc');
  path('M7 -34 L19 -10 L4 -5 Z','#b9ada0');
  path('M-49 -11 L-26 9 L-6 1 Z','#d8c9b1');
  path('M-26 9 Q1 10 33 4',null,'#fff7d4',1);
  ctx.restore();
}
const shadow='#342b30', edge='#5c3d33', glow='#e6ae5b';
function shell(){
  path('M-44 14 Q-63 -8 -39 -28 Q-18 -48 15 -33 Q42 -23 41 4 L55 24 Q40 29 15 18 Q-12 41 -44 14 Z',shadow);
  path('M-35 11 C-61 -19 -13 -47 12 -24 C31 -9 12 16 -3 11 C-20 7 -19 -13 -5 -16 Q7 -18 8 -8',null,glow,2.5);
  for(let i=0;i<6;i++) path('M'+(16+i*4)+' '+(-20+i*4)+' q-6 13 -14 20',null,'#bd8246',1.15);
}
function feather(){
  path('M-45 30 Q-32 5 -31 -10 L-26 -5 Q-25 -30 -6 -37 L-6 -31 Q18 -48 48 -45 Q45 -23 25 -10 L32 -12 Q16 6 -10 10 L-7 6 Q-25 19 -38 20 Z',shadow);
  path('M-53 39 Q-11 -4 37 -35',null,edge,2.8);
  for(let i=0;i<6;i++)path('M'+(-28+i*9)+' '+(15-i*7)+' l-1 -12 m2 11 l14 -2',null,glow,1.2);
}
function glass(){
  path('M-35 17 Q-44 8 -33 -12 L-7 -36 Q-2 -41 8 -37 L35 -16 Q42 -10 36 4 L18 28 Q12 35 1 32 Z','#325654',edge,2);
  path('M-29 13 L-7 -29 L21 -16 L2 19 Z','#587269');path('M-26 15 L-7 -29 L20 -17',null,'#cdbb83',1.8);
}
function whale(t){
  ctx.save();ctx.rotate(Math.sin(t)*.033);
  path('M-94 -12 C-76 -36 -36 -42 7 -25 Q23 -27 35 -37 Q36 -28 31 -20 Q62 -6 76 -8 Q88 -12 91 -29 Q81 -38 78 -53 Q96 -49 103 -34 Q112 -42 128 -41 Q124 -23 105 -19 Q98 4 80 12 Q40 33 1 32 Q-52 38 -83 17 Q-98 8 -94 -12Z',shadow);
  path('M-9 13 Q9 18 27 43 Q11 44 -16 25Z',edge);ellipse(-58,-6,2.5,2.5,glow);
  for (let i=0;i<5;i++) path('M'+(-89+i*6)+' '+(4+i*3)+' Q-66 29 '+(-27+i*5)+' '+(25+i*.55),null,'#a6754a',1.15);
  for(let i=0;i<7;i++){const p=(t*.51+i/7)%1;ellipse(-53+(i-3)*7*p,-28-48*Math.sin(p*Math.PI)+5*p,1.4,2.8,'rgba(56,48,51,'+(1-p)+')');}
  ctx.restore();
}
function bird(t,s,x,y) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);const k=Math.sin(t*2.4)*13;
  path('M-50 3 Q-61 -6 -68 -13 Q-54 -12 -37 -4 Q-19 -10 0 -6 Q-8 '+(-29-k)+' -33 '+(-47-k)+' Q3 '+(-43-k)+' 23 -7 Q36 -18 43 -9 L55 -6 L43 -3 Q38 9 20 10 Q-5 18 -33 8 L-55 17 Z',shadow);
  path('M-3 -5 Q7 2 20 2',null,glow,1.5);ellipse(37,-7,1.3,1.3,glow);ctx.restore();
}
function jelly(t,s,x,y) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);const k=2*Math.sin(t*1.7);
  for(let i=0;i<8;i++){
    const x0=-32+i*9, drift=Math.sin(t*1.4+i*.7)*10;
    path('M'+x0+' -1 q'+(drift-5)+' 15 '+drift+' 29 t'+(-drift+2)+' '+(18+(i%3)*5),null,i%2?edge:'#75553f',i%2?2.5:1.7);
  }
  path('M-44 1 C-44 -54 32 -65 44 -1 Q32 10 23 0 Q13 12 3 2 Q-8 12 -18 2 Q-33 12 -44 1Z','#56403a');
  for(let i=-1;i<=1;i++)path('M'+(i*5)+' -38 Q'+(i*25+k)+' -25 '+i*27+' -3',null,'#c98d51',1.5);
  ctx.restore();
}
function playShadow(t){
  const cx=view.x+view.w*.5, cy=view.y+view.h*.515;
  const scale=Math.min(view.w/800,width/475,height/250), spread=Math.min(view.w*.095,width*.13);
  const x=cx+light*spread+(isAlive?Math.sin(t*.6)*scale*9:0), y=cy+Math.sin(t*.93)*scale*2;
  const radius=Math.min(view.w*.16,width*.34);
  ctx.save();const g=ctx.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,'rgba(255,229,150,.26)');g.addColorStop(1,'rgba(255,226,145,0)');ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineCap='round';ctx.lineJoin='round';
  if(unfolding<1){
    ctx.save();ctx.globalAlpha=1-unfolding;ctx.rotate(light*.18);
    path('M0 13 L3 110',null,'#5f473c80',1.5);[shell,feather,glass][act]();ctx.restore();
  }
  if(unfolding>0){
    ctx.globalAlpha=unfolding;const grow=.58+.42*unfolding;ctx.scale(grow,grow);
    if(act===0)whale(t);
    if(act===1){bird(t,.85,-22,7);bird(t+.8,.43,83,-20);bird(t+1.6,.32,-85,-36);}
    if(act===2){jelly(t,.96,0,-8);jelly(t+.9,.48,68,3);jelly(t+1.8,.34,-64,-13);}
  }
  ctx.restore();
}
function paintGate(t){
  const x=view.x+view.w*.499,y=view.y+view.h*.48;
  doorBox={x,y,w:Math.max(25,view.w*.058),h:Math.max(35,view.h*.125)};
  if(ending){
    const k=Math.min(1,ending), w=view.w*.061,h=view.h*.185, left=x-w*.5, top=y-h*.52;
    ctx.save();ctx.globalAlpha=k;ctx.fillStyle='#332e38';ctx.fillRect(left,top,w,h);
    for(let i=0;i<9;i++)ellipse(left+w*(.13+.77*(i*.618%1)),top+h*(.06+.82*(i*.382%1)),.9,.9,'#e2ca92');
    path('M'+left+' '+top+' l'+(w*(1-.82*k))+' '+(h*.11*k)+' v'+(h*(1-.18*k))+' L'+left+' '+(top+h)+' Z','#9d4e34');
    ctx.restore();
  }
}
function resize(){
  const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
}
new ResizeObserver(resize).observe(canvas);
function frame(ms){
  const dt=last?Math.min(.05,(ms-last)/1000):0;last=ms;
  if(!document.hidden){
    if (previousReducedMotion!==reduced.matches) {
      previousReducedMotion=reduced.matches;
      updateTide();
    }
    elapsed+=dt;const t=reduced.matches?0:elapsed;
    if(sailing){sailing=Math.min(1,sailing+dt/(reduced.matches?.18:2.6));if(sailing===1){sailing=0;scene='stage';choose(0);}}
    if(isAlive)unfolding=Math.min(1,unfolding+dt/1.15);
    if (ending>0 && ending<1) {
      ending=Math.min(1,ending+dt/(reduced.matches?.15:1.6));
      if (ending===1) updateTide();
    }
    const index=scene==='landing'?0:scene==='stage'?1:2, img=images[index];
    if(img.complete && img.naturalWidth){
      const factor=Math.max(width/img.naturalWidth,height/img.naturalHeight);
      const w=img.naturalWidth*factor,h=img.naturalHeight*factor;
      view={x:(width-w)*(index===0?.83:.5),y:(height-h)*.48,w,h};
      ctx.drawImage(img,view.x,view.y,w,h);
      if(index!==1)ambient(t);
      if(index===0)paintBoat(t);
      if(index===1)playShadow(t);
      if(index===2)paintGate(t);
    }
  }
  requestAnimationFrame(frame);
}
refresh();resize();requestAnimationFrame(frame);
