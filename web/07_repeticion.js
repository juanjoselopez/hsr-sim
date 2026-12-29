
// =====================================================================
//  Repetición animada de la simulación (Paper.js)
//  Reproduce acción por acción lo que registró el motor: quién actúa, a quién golpea,
//  cuánto daño hace, rupturas, derrotas, energía, PH y orden de acción.
// =====================================================================
(function(G){
const W=1100, H=600;
const ELC={Physical:'#c9c9d6',Fire:'#ff8a5c',Ice:'#7fd3ff',Lightning:'#c08bff',Wind:'#6fe0b5',Quantum:'#8f8bff',Imaginary:'#ffd76a'};
const CATC={basic:'#8fb4ff',skill:'#b9a6ff',ult:'#ff9ec7',fua:'#7fd6c2',dot:'#c7e07a',break:'#ffb27a',superbreak:'#ffd36e',extra:'#9aa1c4',elation:'#ff8fd0',memo:'#6fd3a8',true:'#ffffff',technique:'#7fd6c2',elationSkill:'#ff8fd0'};
const IMG='https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/';
const fmtK=n=>n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e4?(n/1e3).toFixed(1)+'k':Math.round(n).toLocaleString('es-CL');

function create(container,data){
  // data: {actions, team:[{name,element,icon}], title}
  if(!G.paper){ container.innerHTML='<div class="warnbox">No se pudo cargar Paper.js (se necesita internet la primera vez).</div>'; return null; }
  container.innerHTML=`<div class="rp-wrap"><canvas class="rp-canvas" width="${W}" height="${H}" resize="false"></canvas></div>
   <div class="rp-ctrl"><button class="btn sec" data-a="first" title="Inicio">⏮</button><button class="btn sec" data-a="prev" title="Acción anterior">◀</button><button class="btn" data-a="play">▶ Reproducir</button><button class="btn sec" data-a="next" title="Acción siguiente">▶︎|</button>
   <label>Velocidad<select data-a="speed"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option></select></label>
   <label class="grow">Acción <span data-a="pos"></span><input type="range" data-a="seek" min="0" value="0"></label>
   <label style="flex-direction:row;gap:5px;align-items:center"><input type="checkbox" data-a="skipEnemy"> Saltar turnos enemigos</label></div>
   <div class="rp-text" data-a="text"></div>`;
  const canvas=container.querySelector('canvas'); const ps=new G.paper.PaperScope(); ps.setup(canvas); const P=ps;
  const acts=data.actions.filter(a=>a.snap); const team=data.team;
  let idx=0, playing=false, speed=1, anims=[], clock=0, busy=false;
  const L={bg:new P.Layer(),units:new P.Layer(),fx:new P.Layer(),ui:new P.Layer()};
  // fondo
  L.bg.activate();
  new P.Path.Rectangle({point:[0,0],size:[W,H],fillColor:{gradient:{stops:['#171b33','#0d1020']},origin:[0,0],destination:[0,H]}});
  for(let i=0;i<40;i++) new P.Path.Circle({center:[Math.random()*W,Math.random()*H*0.6],radius:Math.random()*1.4+0.3,fillColor:new P.Color(1,1,1,Math.random()*0.5+0.1)});
  new P.Path.Line({from:[180,330],to:[W-20,330],strokeColor:new P.Color(1,1,1,0.06),dashArray:[6,8]});
  // HUD
  L.ui.activate();
  const hud={cyc:new P.PointText({point:[200,30],fontFamily:'Calibri, Inter, sans-serif',fontSize:16,fillColor:'#e8e6ff',fontWeight:'bold'}),
    sp:new P.Group(), punch:new P.PointText({point:[W-20,30],justification:'right',fontFamily:'Calibri, Inter, sans-serif',fontSize:14,fillColor:'#ff8fd0'}),
    title:new P.PointText({point:[(W+170)/2,H-14],justification:'center',fontFamily:'Calibri, Inter, sans-serif',fontSize:15,fillColor:'#cfd3f5'}),
    orderTitle:new P.PointText({point:[16,30],fontFamily:'Calibri, Inter, sans-serif',fontSize:13,fillColor:'#9aa1c4',content:'ORDEN DE ACCIÓN'}), order:new P.Group()};
  new P.Path.Line({from:[170,0],to:[170,H],strokeColor:new P.Color(1,1,1,0.08)});

  // ---------- sprites
  const raster=(url,center,r,fallbackColor,label)=>{ const g=new P.Group(); const circ=new P.Path.Circle({center,radius:r,fillColor:fallbackColor||'#3a3f66'});
    const txt=new P.PointText({point:center.add([0,r*0.18]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:r*0.55,fillColor:'#15122a',fontWeight:'bold',content:(label||'?').replace(/^Trailblazer • /,'TB ').split(/[\s•★:]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()});
    g.addChildren([circ,txt]);
    if(url){ const img=new Image(); /* sin crossOrigin: solo se dibuja, no se leen píxeles */ img.onload=()=>{ try{ const ra=new P.Raster(img); ra.position=center; const s=(2*r)/Math.min(img.width,img.height); ra.scale(s); if(img.height>img.width) ra.position=center.add([0,(img.height*s-2*r)/2-r*0.15]); const mask=new P.Path.Circle({center,radius:r}); const cg=new P.Group([mask,ra]); cg.clipped=true; g.addChild(cg); txt.visible=false; }catch(e){} }; img.onerror=()=>{}; img.src=url; }
    return g; };
  const allyX=i=>260+i*(W-300)/Math.max(1,team.length-1||1)*(team.length>1?1:0)+(team.length===1?(W-300)/2:0);
  const allies={};
  L.units.activate();
  team.forEach((t,i)=>{ const x=team.length>1?250+i*((W-350)/(team.length-1)):(W+170)/2, y=470; const c=new P.Point(x,y);
    const ring=new P.Path.Circle({center:c,radius:44,strokeColor:ELC[t.element]||'#888',strokeWidth:3,fillColor:new P.Color(0,0,0,0.25)});
    const pic=raster(t.icon?(/^https?:/.test(t.icon)?t.icon:IMG+t.icon):null,c,38,ELC[t.element],t.name);
    const en=new P.Path({strokeColor:'#ffd76a',strokeWidth:5,strokeCap:'round'});
    const name=new P.PointText({point:c.add([0,66]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:13,fillColor:'#e8e6ff',content:t.name.length>22?t.name.slice(0,21)+'…':t.name});
    const enT=new P.PointText({point:c.add([0,82]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:11,fillColor:'#9aa1c4'});
    const fxT=new P.PointText({point:c.add([0,98]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:12,fillColor:'#7fd6c2'});
    const hpBg=new P.Path.Rectangle({point:c.add([-44,-62]),size:[88,6],fillColor:'#2a2d48',radius:3,visible:false}); const hpB=new P.Path.Rectangle({point:c.add([-44,-62]),size:[88,6],fillColor:'#6fe0b5',radius:3,visible:false});
    const shB=new P.Path.Rectangle({point:c.add([-44,-66]),size:[88,3],fillColor:'#cfd8ff',visible:false}); const dead=new P.PointText({point:c.add([0,6]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:15,fontWeight:'bold',fillColor:'#ff9e9e',content:'Derrotado',visible:false});
    const g=new P.Group([ring,pic,en,name,enT,fxT,hpBg,hpB,shB,dead]); g.applyMatrix=false; g.position=c; allies[t.name]={g,c,home:c.clone(),local:c.clone(),en,enT,ring,el:t.element,fxT,hpBg,hpB,shB,dead,pic}; });
  let foes={}; // uid -> sprite
  function layoutFoes(list){ // list = snap.foes
    const n=list.length; const ids=new Set(list.map(f=>f[6]));
    Object.keys(foes).forEach(uid=>{ if(!ids.has(+uid)){ const f=foes[uid]; if(!f.dead){ f.g.remove(); } delete foes[uid]; } });
    list.forEach((f,i)=>{ const x=n>1?260+i*((W-360)/(n-1)):(W+170)/2, y=170; let s=foes[f[6]];
      if(!s){ L.units.activate(); const c=new P.Point(x,y); const big=f[9]==='boss'?52:f[9]==='elite'?44:36; const col=ELC[(f[8]||[])[0]]||'#c66';
        const pic=raster(f[7]||null,c,big,'#5a3346',f[0]); const brk=new P.Path.Circle({center:c,radius:big+4,strokeColor:'#ffffff',strokeWidth:2,dashArray:[4,4],visible:false});
        const hpBg=new P.Path.Rectangle({point:c.add([-60,big+12]),size:[120,8],fillColor:'#2a2d48',radius:3}); const hp=new P.Path.Rectangle({point:c.add([-60,big+12]),size:[120,8],fillColor:'#ff6b8a',radius:3});
        const tgBg=new P.Path.Rectangle({point:c.add([-60,big+23]),size:[120,4],fillColor:'#2a2d48'}); const tg=new P.Path.Rectangle({point:c.add([-60,big+23]),size:[120,4],fillColor:'#f3f3ff'});
        const name=new P.PointText({point:c.add([0,-big-12]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:13,fillColor:'#ffd9e2',content:f[0].length>26?f[0].slice(0,25)+'…':f[0]});
        const hpT=new P.PointText({point:c.add([0,big+44]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:11,fillColor:'#c9cbe6'});
        const weak=new P.Group((f[8]||[]).map((w,k)=>new P.Path.Circle({center:c.add([-((f[8].length-1)*7)+k*14,-big-28]),radius:5,fillColor:ELC[w]||'#999'})));
        const uidF=f[6]; const fxT=new P.PointText({point:c.add([0,big+60]),justification:'center',fontFamily:'Calibri, sans-serif',fontSize:12,fillColor:'#c7e07a'}); const fg=new P.Group([pic,brk,hpBg,hp,tgBg,tg,name,hpT,weak,fxT]); fg.applyMatrix=false; s=foes[f[6]]={uid:uidF,fxT,g:fg,local:c.clone(),c,home:c.clone(),hp,tg,hpT,brk,big,name:f[0],max:f[2],maxT:f[4]}; s.g.opacity=0; anim(300,p=>s.g.opacity=p); }
      else if(!s.home.equals(new P.Point(x,y))){ const from=s.g.position.clone(); const d=new P.Point(x,y).subtract(s.home); s.home=new P.Point(x,y); s.c=s.home; anim(300,p=>{ s.g.position=from.add(d.multiply(p)); }); }
      setBars(s,f); }); }
  function setBars(s,f){ const hpP=Math.max(0,f[1]/f[2]), tP=f[4]?Math.max(0,f[3]/f[4]):0; const base=s.local;
    fitRect(s.hp,base.add([-60,s.big+12]),120*hpP,8); fitRect(s.tg,base.add([-60,s.big+23]),120*tP,4);
    s.hpT.content=`${fmtK(f[1])} / ${fmtK(f[2])}${f[5]?'  · ROTO':''}`; s.brk.visible=!!f[5]; s.tg.fillColor=f[5]?'#777':'#f3f3ff'; }
  function fitRect(path,pt,w,h){ const r=new P.Rectangle(pt,new P.Size(Math.max(0.01,w),h)); path.bounds=r; }
  function setEnergy(snap){ (snap.en||[]).forEach(([n,e,m,lab])=>{ const a=allies[n]; if(!a) return; const pr=Math.max(0,Math.min(1,m?e/m:0)); a.en.removeSegments();
      const c=a.home, R=50, st=-Math.PI/2; if(pr>0.001){ const N=32; for(let k=0;k<=N;k++){ const t=st+2*Math.PI*pr*k/N; a.en.add(c.add([Math.cos(t)*R,Math.sin(t)*R])); } }
      a.en.strokeColor=pr>=0.999?'#ffd76a':'#c9a94a'; a.enT.content=`${lab||'Energía'} ${e}/${m}`; });
    const fx=snap.fx||{}; Object.entries(allies).forEach(([n,a])=>{ const f=fx[n]||{}; const up=(f.up||[]).length; a.fxT.content=up?`▲ ${up} efecto${up>1?'s':''} positivo${up>1?'s':''}`:'';
      if(f.hp){ const [h,mx,sh]=f.hp; a.hpBg.visible=a.hpB.visible=true; fitRect(a.hpB,a.local.add([-44,-62]),88*Math.max(0,h/mx),6); a.hpB.fillColor=h/mx<0.3?'#ff6b8a':h/mx<0.6?'#ffd36e':'#6fe0b5'; a.shB.visible=sh>0; if(sh>0) fitRect(a.shB,a.local.add([-44,-66]),88*Math.min(1,sh/mx),3); }
      a.dead.visible=!!f.dead; a.pic.opacity=f.dead?0.25:1; });
    Object.values(foes).forEach(fo=>{ const f=fx['#'+fo.uid]||{}; const dn=(f.down||[]).length; fo.fxT.content=dn?`▼ ${dn} efecto${dn>1?'s':''} negativo${dn>1?'s':''}`:''; }); }
  function setHud(a){ hud.cyc.content=`Ciclo ${a.c} · VA ${a.t}`; hud.sp.removeChildren(); L.ui.activate();
    for(let k=0;k<(a.snap.spMax||5);k++) hud.sp.addChild(new P.Path.Circle({center:[205+k*18,48],radius:6,fillColor:k<a.snap.sp?'#9ad0ff':'#2a2d48',strokeColor:'#5a6390'}));
    hud.punch.content=a.snap.punch?`Chistes: ${a.snap.punch}`:'';
    hud.order.removeChildren(); (a.snap.order||[]).forEach(([n,av,k],i)=>{ const y=60+i*58; const col=k==='enemy'?'#5a3346':k==='aha'?'#ff8fd0':k==='char'?'#3a3f66':'#2f5a4a';
      const box=new P.Path.Rectangle({point:[10,y],size:[150,50],radius:10,fillColor:col,opacity:i===0?1:0.85,strokeColor:i===0?'#b9a6ff':null,strokeWidth:2});
      const t1=new P.PointText({point:[18,y+21],fontFamily:'Calibri, sans-serif',fontSize:13,fillColor:'#fff',content:n.length>19?n.slice(0,18)+'…':n});
      const t2=new P.PointText({point:[18,y+39],fontFamily:'Calibri, sans-serif',fontSize:11,fillColor:'#c9cbe6',content:`VA ${av}`}); hud.order.addChildren([box,t1,t2]); }); }
  // ---------- animación
  function anim(dur,fn,done,delay){ anims.push({t0:clock+(delay||0),dur,fn,done}); }
  P.view.onFrame=ev=>{ clock+=ev.delta*1000*speed; anims=anims.filter(a=>{ if(clock<a.t0) return true; const p=Math.min(1,(clock-a.t0)/a.dur); a.fn(ease(p)); if(p>=1){ a.done&&a.done(); return false; } return true; });
    if(playing&&!busy&&!anims.length) step(1,true); };
  const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  // textos flotantes apilados por "carril" para que no se encimen
  const lanes={};
  function floatText(pt,txt,col,size,lane,dir,just){ L.fx.activate(); let idx=0; if(lane){ const L_=lanes[lane]=lanes[lane]||new Set(); while(L_.has(idx)) idx++; L_.add(idx); }
    const step=(size||16)+4; const p0=pt.add([0,(dir||-1)*idx*step]);
    const t=new P.PointText({point:p0,justification:just||'center',fontFamily:'Calibri, sans-serif',fontWeight:'bold',fontSize:size||18,fillColor:col,content:txt,shadowColor:'#000',shadowBlur:6});
    const y0=p0.y; anim(1000,p=>{ t.point.y=y0-14*p; t.opacity=1-Math.max(0,(p-0.65)/0.35); },()=>{ t.remove(); if(lane) lanes[lane].delete(idx); }); }
  function bolt(from,to,col,delay){ L.fx.activate(); const path=new P.Path({strokeColor:col,strokeWidth:3,opacity:0}); const N=8; for(let k=0;k<=N;k++){ const q=from.add(to.subtract(from).multiply(k/N)); path.add(k&&k<N?q.add([(Math.random()-.5)*26,(Math.random()-.5)*26]):q); }
    path.shadowColor=col; path.shadowBlur=12; anim(380,p=>{ path.opacity=p<0.3?p/0.3:1-(p-0.3)/0.7; path.strokeWidth=4-3*p; },()=>path.remove(),delay); }
  function burst(center,col,delay){ L.fx.activate(); const c=new P.Path.Circle({center,radius:10,strokeColor:col,strokeWidth:4,opacity:0}); c.applyMatrix=false; anim(420,p=>{ c.opacity=1-p; c.scaling=1+p*4; },()=>c.remove(),delay); }
  function banner(txt,col){ L.fx.activate(); const g=new P.Group([new P.Path.Rectangle({point:[170,H/2-34],size:[W-170,68],fillColor:new P.Color(0,0,0,0.55)}),new P.PointText({point:[(W+170)/2,H/2+10],justification:'center',fontFamily:'Calibri, sans-serif',fontWeight:'bold',fontSize:28,fillColor:col,content:txt})]); g.opacity=0;
    anim(1100,p=>{ g.opacity=p<0.2?p/0.2:p>0.8?(1-p)/0.2:1; },()=>g.remove()); }
  function shake(s,delay){ const h=s.g.position.clone(); anim(260,p=>{ s.g.position=h.add([Math.sin(p*Math.PI*6)*6*(1-p),0]); },()=>{ s.g.position=h; },delay); }
  const foeByName=name=>Object.values(foes).find(f=>f.name===name&&!f.dead)||Object.values(foes).find(f=>f.name===name);
  // ---------- reproducir una acción
  function play(a,prevSnap){ busy=true; setHud(a); hud.title.content=`#${a.n} · ${a.title}`; textBox(a);
    const isEnemy=a.kind==='enemy'; const actor=allies[a.actor]||allies[(a.lines.find(l=>l.type==='dmg')||{}).owner]; const foeActor=isEnemy?foeByName(a.actor):null;
    let t=0;
    if(a.kind==='ult'&&actor){ banner(`★ ${a.title.replace(/^.* usa su /,'')}`,'#ff9ec7'); t=500; }
    if(a.kind==='aha'){ banner('🎭 Instante de Aha','#ff8fd0'); t=500; }
    if(actor){ const h=actor.home; anim(250,p=>{ actor.g.position=h.add([0,-36*p]); actor.g.scaling=1+0.08*p; },null,t); anim(300,p=>{ actor.g.position=h.add([0,-36*(1-p)]); actor.g.scaling=1+0.08*(1-p); },null,t+900); }
    if(foeActor){ const h=foeActor.home; const m=/sobre (.+)$/.exec(a.title); const target=m&&allies[m[1]]; anim(250,p=>{ foeActor.g.position=h.add([0,40*p]); },null,t); anim(300,p=>{ foeActor.g.position=h.add([0,40*(1-p)]); },null,t+700);
      if(target){ bolt(foeActor.home.add([0,40]),target.home,'#ff6b8a',t+200); setTimeoutAnim(()=>{ const hh=target.g.position.clone(); anim(260,p=>{ target.g.position=hh.add([Math.sin(p*Math.PI*6)*5*(1-p),0]); },()=>target.g.position=hh); },t+300); floatText(target.home.add([0,-64]),'¡Ataque!','#ff9e9e',13,'buff'+m[1],-1); } }
    let k=0; const bf={}, df={}, xf={};
    // agrupa el daño por fuente (en orden): cada ataque activado por otro (seguimiento, adicional, EX…) se muestra aparte
    const segs=[]; a.lines.filter(l=>l.type==='dmg').forEach(l=>{ const who=l.owner||l.src; let sg=segs.find(x=>x.who===who&&x.label===l.label); if(!sg){ sg={who,label:l.label,cat:l.cat,tg:{}}; segs.push(sg); } for(const [n,v] of Object.entries(l.targets)) sg.tg[n]=(sg.tg[n]||0)+v; });
    segs.forEach((sg,si)=>{ const src=allies[sg.who]; const d0=t+250+si*520; const other=src&&sg.who!==a.actor;
      if(other){ const h=src.home; anim(220,p=>{ src.g.position=h.add([0,-30*p]); },null,d0-200); anim(260,p=>{ src.g.position=h.add([0,-30*(1-p)]); },null,d0+380);
        setTimeoutAnim(()=>{ const txt=`⚡ ${sg.who.split(' ')[0]}: ${sg.label.length>34?sg.label.slice(0,33)+'…':sg.label}`; const left=h.x<330, right=h.x>W-160; floatText(new P.Point(left?182:right?W-12:h.x,h.y-92),txt,'#ffd36e',13,'seg'+sg.who,-1,left?'left':right?'right':'center'); },d0-180); }
      Object.entries(sg.tg).forEach(([n,v],ti)=>{ const f=foeByName(n); if(!f) return; const d=d0+ti*90; k++;
        const from=src?src.home.add([0,-40]):new P.Point(W/2,H-120); bolt(from,f.home,CATC[sg.cat]||ELC[src&&src.el]||'#fff',d);
        setTimeoutAnim(()=>{ burst(f.home,CATC[sg.cat]||'#fff'); shake(f); const R=f.home.x<W-220; floatText(f.home.add([R?f.big+14:-f.big-14,-f.big+14]),(other||segs.length>1?(sg.who.split(' ')[0]+' '):'')+fmtK(v),CATC[sg.cat]||'#fff',sg.cat==='ult'?19:16,'dmg'+n,1,R?'left':'right'); },d+120); }); });
    k=Math.max(k,segs.length*4);
    a.lines.forEach(l=>{
      if(l.type==='dmg'){ }
      else if(l.type==='delay'){ const al=allies[l.target], f=foeByName(l.target); const pt=al?al.home.add([0,-64]):f?f.home.add([0,f.big+80]):null; if(pt) setTimeoutAnim(()=>floatText(pt,`⏪ −${Math.round(l.pct*100)}%`,'#ffb36b',13,(al?'buff':'deb')+l.target,al?-1:1),t+260); }
      else if(l.type==='advance'&&allies[l.target]){ const al=allies[l.target]; setTimeoutAnim(()=>floatText(al.home.add([0,-64]),`⏩ +${Math.round(l.pct*100)}%${l.wasted?' (ya le tocaba)':''}`,'#7fd3ff',13,'buff'+l.target,-1),t+260); }
      else if(l.type==='break'){ const f=foeByName(l.target); if(f) setTimeoutAnim(()=>{ floatText(f.home.add([0,-f.big-56]),'¡RUPTURA!','#ffd36e',22,'big'+f.name); burst(f.home,'#ffd36e'); },t+300+k*140); }
      else if(l.type==='kill'){ const f=foeByName(l.target); if(f){ f.dead=true; setTimeoutAnim(()=>{ anim(500,p=>{ f.g.opacity=1-p; f.g.scaling=1-0.3*p; }); floatText(f.home,'Derrotado','#ff9e9e',16); },t+450+k*140); } }
      else if(l.type==='buff'&&allies[l.target]){ (bf[l.target]=bf[l.target]||[]).push('▲ '+l.desc); }
      else if(l.type==='expire'){ (xf[l.target]=xf[l.target]||[]).push('✖ '+l.desc); }
      else if(l.type==='debuff'&&foeByName(l.target)){ (df[l.target]=df[l.target]||[]).push('▼ '+l.desc); }
      else if(l.type==='hurt'&&allies[l.target]){ const al=allies[l.target]; setTimeoutAnim(()=>{ floatText(al.home.add([46,-40]),'−'+fmtK(l.dmg)+(l.shield?' 🛡':''),'#ff6b8a',15,'hurt'+l.target,1,'left'); },t+380); }
      else if(l.type==='heal'&&allies[l.target]){ const al=allies[l.target]; setTimeoutAnim(()=>floatText(al.home.add([46,-40]),'+'+fmtK(l.amt),'#6fe0b5',15,'hurt'+l.target,1,'left'),t+300); }
      else if(l.type==='shield'&&allies[l.target]){ const al=allies[l.target]; setTimeoutAnim(()=>floatText(al.home.add([0,-64]),'🛡 '+fmtK(l.amt),'#cfd8ff',13,'buff'+l.target,-1),t+300); }
      else if(l.type==='down'&&allies[l.target]){ const al=allies[l.target]; setTimeoutAnim(()=>floatText(al.home,'☠ Cae','#ff9e9e',18,'big'+l.target),t+500); }
      else if(l.type==='implant'){ const f=foeByName(l.target); if(f) setTimeoutAnim(()=>floatText(f.home.add([0,-f.big-44]),'Debilidad: '+l.elem,ELC[l.elem]||'#fff',13),t+200); }
      else if(l.type==='wave'){ banner(l.text.split(':')[0],'#b9a6ff'); }
    });
    const short=(arr)=>{ const u=[...new Set(arr)]; const first=u[0].length>22?u[0].slice(0,21)+'…':u[0]; return u.length>1?`${first} (+${u.length-1})`:first; };
    Object.entries(bf).forEach(([n,arr])=>{ const al=allies[n]; setTimeoutAnim(()=>floatText(al.home.add([0,-64]),short(arr),'#7fd6c2',12,'buff'+n,-1),t+220); });
    Object.entries(df).forEach(([n,arr])=>{ const f=foeByName(n); if(f){ const R=f.home.x<W-220; setTimeoutAnim(()=>floatText(f.home.add([0,f.big+80]),short(arr),'#c7e07a',12,'deb'+n,1,'center'),t+260); } });
    Object.entries(xf).forEach(([n,arr])=>{ const al=allies[n], f=foeByName(n); const pt=al?al.home.add([0,-64]):f?f.home.add([0,f.big+80]):null; if(pt) setTimeoutAnim(()=>floatText(pt,short(arr),'#9aa1c4',12,(al?'buff':'deb')+n,al?-1:1),t+120); });
    const total=t+300+k*140+500;
    setTimeoutAnim(()=>{ layoutFoes(a.snap.foes||[]); setEnergy(a.snap); busy=false; },total);
  }
  function setTimeoutAnim(fn,delay){ anim(1,()=>{},fn,delay); }
  function textBox(a){ const box=container.querySelector('[data-a=text]'); const dm=a.lines.filter(l=>l.type==='dmg'); const tot=dm.reduce((s,l)=>s+l.total,0);
    box.innerHTML=`<b>#${a.n} · Ciclo ${a.c} · VA ${a.t}</b> — ${a.title}${tot?` · <span style="color:#ff9ec7">${fmtK(tot)} de daño</span>`:''}<div class="note">${a.lines.filter(l=>l.type!=='dmg').slice(0,6).map(l=>l.text||l.desc||(l.type==='kill'?`${l.target} derrotado`:l.type==='break'?`Ruptura de ${l.target}`:'')).filter(Boolean).join(' · ')}</div>`; }
  // ---------- controles
  const ctl=s=>container.querySelector(`[data-a=${s}]`); const seek=ctl('seek'); seek.max=acts.length-1;
  function jump(i){ idx=Math.max(0,Math.min(acts.length-1,i)); anims=[]; busy=false; L.fx.removeChildren();
    Object.values(allies).forEach(a=>{ a.g.position=a.home; a.g.scaling=1; });
    const a=acts[idx]; Object.values(foes).forEach(f=>f.g.remove()); foes={}; layoutFoes(a.snap.foes||[]); Object.values(foes).forEach(f=>f.g.opacity=1); setEnergy(a.snap); setHud(a); hud.title.content=`#${a.n} · ${a.title}`; textBox(a); seek.value=idx; ctl('pos').textContent=`${idx+1}/${acts.length}`; }
  function step(d,auto){ let i=idx+d; if(ctl('skipEnemy').checked) while(acts[i]&&acts[i].kind==='enemy') i+=d;
    if(i<0||i>=acts.length){ playing=false; ctl('play').textContent='▶ Reproducir'; return; }
    if(d<0||!auto&&busy){ jump(i); return; } idx=i; seek.value=idx; ctl('pos').textContent=`${idx+1}/${acts.length}`; play(acts[idx]); }
  ctl('play').onclick=()=>{ playing=!playing; ctl('play').textContent=playing?'⏸ Pausa':'▶ Reproducir'; if(playing&&idx>=acts.length-1) jump(0); };
  ctl('next').onclick=()=>{ playing=false; ctl('play').textContent='▶ Reproducir'; step(1); };
  ctl('prev').onclick=()=>{ playing=false; ctl('play').textContent='▶ Reproducir'; step(-1); };
  ctl('first').onclick=()=>{ playing=false; ctl('play').textContent='▶ Reproducir'; jump(0); };
  ctl('speed').onchange=()=>{ speed=+ctl('speed').value; };
  seek.oninput=()=>jump(+seek.value);
  jump(0);
  return {jump,destroy:()=>{ try{ ps.remove(); }catch(e){} }, get index(){ return idx; }};
}
G.REPLAY={create};
})(window);

