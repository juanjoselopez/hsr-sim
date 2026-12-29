// =====================================================================
//  Motor v5 · 2. Mundo: unidades, estadísticas, modificadores (estados) y eventos
// =====================================================================
(function(G){
const M=G.HSRM; let UID=0;
const BASEP={Attack:['BaseAttack','AttackAddedRatio','AttackDelta','AttackConvert'],MaxHP:['BaseHP','HPAddedRatio','HPDelta','HPConvert'],Defence:['BaseDefence','DefenceAddedRatio','DefenceDelta','DefenceConvert'],Speed:['BaseSpeed','SpeedAddedRatio','SpeedDelta','SpeedConvert']};
const SUMP={CriticalChance:['CriticalChanceBase','CriticalChanceConvert'],CriticalDamage:['CriticalDamageBase','CriticalDamageConvert'],BreakDamageAddedRatio:['BreakDamageAddedRatioBase','BreakDamageAddedRatioConvert'],
  StatusProbability:['StatusProbabilityBase','StatusProbabilityConvert'],StatusResistance:['StatusResistanceBase','StatusResistanceConvert'],HealRatio:['HealRatioBase','HealRatioConvert'],SPRatio:['SPRatioBase','SPRatioConvert'],ElationDamageAddedRatio:['ElationDamageAddedRatioBase','ElationDamageAddedRatioConvert']};
const MULT={AllDamageReduce:1,FatigueRatio:1};
const COMP={}; for(const k in BASEP) BASEP[k].forEach(p=>(COMP[p]=COMP[p]||[]).push(k)); for(const k in SUMP) SUMP[k].forEach(p=>(COMP[p]=COMP[p]||[]).push(k));
class Ent{
  constructor(w,o){ this.isEnt=true; this.w=w; this.uid=++UID; this.kind=o.kind; this.team=o.team||'TeamLight'; this.name=o.name; this.nameEs=o.nameEs||o.name; this.cid=o.cid||0; this.el=o.el; this.bt=o.bt||''; this.sub=o.sub||[]; this.lvl=o.lvl||80;
    this.base=Object.assign(Object.create(null),o.base||{}); this.add=Object.create(null); this.lst=Object.create(null); this.mods=[]; this.dyn=Object.create(null); this.alive=true; this.limbo=false; this.hp=1; this.sp=0; this.ssp=0; this.essp=0; this.av=Infinity; this.cost=0;
    this.map=Object.create(null); this.dis=[]; this.regard=[]; this.weak=new Set(o.weak||[]); this.addWeak=[]; this.stance=0; this.summoner=o.summoner||null; this.creator=o.creator||null; this.propSrc=null; this.onBar=true; this.watch=0; this.stats={dmg:0,by:{},heal:0,acts:0}; this.unsel=0; this.shields=[]; }
  raw(p){ return (this.base[p]||0)+(this.add[p]||0); }
  prop(p){ if(this.propSrc&&p!=='Speed'&&p!=='CurrentHP'&&p!=='MaxHP'&&p!=='Level') { const b=BASEP[p]||SUMP[p]; if(b||!(p in this.base)) return this.propSrc.prop(p)+(b?0:(this.add[p]||0))+(b?b.reduce((s,q)=>s+(this.add[q]||0),0):0); }
    const b=BASEP[p]; if(b){ if(p==='Speed'&&this.add.SpeedOverride) return this.add.SpeedOverride; if(p==='Defence'&&this.add.DefenceOverride!==undefined&&this.lst.DefenceOverride&&this.lst.DefenceOverride.size) return this.add.DefenceOverride;
      const v=this.raw(b[0])*(1+this.raw(b[1]))+this.raw(b[2])+this.raw(b[3]); return p==='Speed'?Math.max(1,v):Math.max(0,v); }
    const s=SUMP[p]; if(s) return this.raw(s[0])+this.raw(s[1])+(this.base[p]||0);
    switch(p){ case 'CurrentHP': return this.hp; case 'CurrentSP': return this.sp; case 'CurrentSpecialSP': return this.ssp; case 'CurExtraSpecialSP': return this.essp; case 'CurrentStance': return this.stance; case 'Level': return this.lvl; case 'Shield': return this.shields.reduce((a,m)=>Math.max(a,m.shield||0),0); case 'ActionDelay': return this.av; case 'NegativeHP': return this.negHP||0; }
    if(MULT[p]) return 1-this.keep(p); return this.raw(p); }
  /** Factores multiplicativos (reducción de daño): producto de (1−x). */
  keep(p){ let r=1-(this.base[p]||0); const l=this.lst[p]; if(l) for(const v of l.values()) r*=1-v; return Math.max(0.01,r); }
  skp(k){ if(this.skBE&&this.skBE[k]) return this.skBE[k].p[0]; const s=this.skills&&this.skills[k]; return s?s.p[Math.min(s.p.length,Math.max(1,this.skLv(k,s)))-1]:null; }
  skLv(k,s){ return this.lvOf?this.lvOf(k,s):s.p.length; }
  has(name,caster){ return this.mods.find(m=>m.name===name&&(!caster||m.c===caster)); }
  flag(f){ for(const m of this.mods) if(m.flags.has(f)) return true; return false; }
  /** Vida que puede llegar a tener: la «Deuda de Exultación» y la «Voracidad» ocupan un trozo de la barra por arriba (visto en video: el trozo gris a la derecha). */
  tope(){ const mx=this.prop('MaxHP'), r=this.raw('DirtyHPRatio'), d=this.raw('DirtyHPDelta'); return r||d?Math.max(1,mx*(1-r)-d):mx; }
  hpRatio(){ return this.hp/Math.max(1,this.prop('MaxHP')); }
}
M.Ent=Ent; M.BASEP=BASEP; M.SUMP=SUMP;
class World{
  constructor(P,o){ this.P=P; this.o=o||{}; this.ents=[]; this.ab=P.ab; this.brk=P.brk[(o.lvl||80)-1]; this.elb=P.elb[(o.lvl||80)-1]; this.unk={}; this.miss={}; this.dbg=!!o.dbg; this.rng=o.rng; this.lis=Object.create(null); this.wdyn=Object.create(null); this.depth=0; this.qab=[]; this.qact=[]; this.seq=0; this.bp=3; this.bpMax=5; this.wave=1; this.waves=1; this.acts=[]; this.ep=0; this.log=o.log||null; this.t=0; this.uniq={}; this.warn={}; this.turn=null; this.turnN=0; this.level=null; this.rec=[]; this.steps=0; this.maxSteps=o.maxSteps||4000000; }
  get act(){ return this.acts[this.acts.length-1]||null; }
  note(k){ this.warn[k]=(this.warn[k]||0)+1; }
  addEnt(e){ this.ents.push(e); return e; }
  team(t,opt){ return this.ents.filter(e=>e.team===t&&e.kind!=='BattleEvent'&&e.kind!=='Level'&&(opt==='all'||e.alive||(opt==='limbo'&&e.limbo))); }
  // ---------- propiedades ----------
  stack(m,key,ent,prop,val){ const id=key+'|'+ent.uid+'|'+prop; const pv=m.old&&m.old.get(id); if(pv){ m.old.delete(id); m.st.set(id,[ent,prop,val]); if(pv[2]!==val) this.bump(ent,prop,val-pv[2],m,id,val); return; } const old=m.st.get(id); if(old){ if(old[2]===val) return; const d=val-old[2]; old[2]=val; /* se anota antes de avisar: el aviso puede volver a pasar por aquí (Loba Plateada NV. 999 vigila su propia PROB. CRIT) */ this.bump(old[0],old[1],d,m,id,val); } else { m.st.set(id,[ent,prop,val]); this.bump(ent,prop,val,m,id,val); } }
  bump(ent,prop,d,m,id,val){ if(MULT[prop]||prop==='DefenceOverride'||prop==='AllDamageTypeResistanceOverrideBase'){ const l=ent.lst[prop]=ent.lst[prop]||new Map(); if(val===null) l.delete(m.uid+id); else l.set(m.uid+id,val); }
    if(d){ const hp0=(COMP[prop]||[]).includes('MaxHP')?ent.prop('MaxHP'):0; const s0=(COMP[prop]||[]).includes('Speed')?ent.prop('Speed'):0; ent.add[prop]=(ent.add[prop]||0)+d; if(Math.abs(ent.add[prop])<1e-12) ent.add[prop]=0;
      if(hp0){ const h1=ent.prop('MaxHP'); if(h1>hp0&&ent.alive&&ent.hp>0) ent.hp+=(h1-hp0); ent.hp=Math.min(ent.hp,Math.max(1,h1)); }
      if(s0&&ent.av!==Infinity&&ent.av>0){ /* av se guarda en distancia: la velocidad solo cambia el tiempo */ }
      if(d>0&&/^DirtyHP/.test(prop)&&ent.alive&&ent.hp>ent.tope()){ const h0=ent.hp; ent.hp=ent.tope(); if(ent.kind==='Monster'&&this.dmgOn) this.dmgOn(ent,h0-ent.hp); }
      if(d<0&&/^MaxSP/.test(prop)&&ent.sp>ent.prop('MaxSP')) ent.sp=ent.prop('MaxSP');
      this.propChanged(ent,prop); } }
  propChanged(ent,prop,clamp){ if((COMP[prop]||[]).includes('CriticalChance')&&this.depth<40) this.emit(ent,'OnCriticalChanceChange',{p:ent}); if(!ent.watch||this.depth>40) return; const names=[prop].concat(COMP[prop]||[]);
    for(const m of ent.mods.slice()){ const L=m.def.OnAbilityPropertyChange; if(!L||!m.alive) continue;
      L.forEach((c,i)=>{ if(!names.includes(c.Property)) return; const nv=ent.prop(c.Property), ov=m.pv[i]; if(nv===ov&&!clamp) return; m.pv[i]=nv; this.ranges(m,nv===ov?c.Ranges.filter(r=>r.TriggerClampedChange):c.Ranges,ov,nv,{chg:nv-(ov||0),val:nv,clamp:clamp||0}); }); } }
  ranges(m,R,ov,nv,ev,first){ for(const r of R||[]){ const x=this.mx(m,Object.assign({p:m.o},ev)); const lo=r.Min===undefined?-Infinity:M.val(x,r.Min), hi=r.Max===undefined?Infinity:M.val(x,r.Max); const inn=v=>v!==undefined&&v>=lo&&(r.MaxInclusive?v<=hi:v<hi);
      const S=m.rs||(m.rs=new Map()); const a=!first&&inn(ov)&&S.get(r)!==false, b=inn(nv); S.set(r,b); /* el límite puede ser una variable que cambia: se recuerda si estaba dentro */ if(!a&&b&&r.OnEnterRange) this.run(x,r.OnEnterRange); if(a&&!b&&r.OnExitRange) this.run(x,r.OnExitRange); if(!first&&(b||a)&&(ov!==nv||r.TriggerClampedChange)&&r.OnChange) this.run(x,r.OnChange); } }
  dynChanged(ent,k,ov,nv,x){ const s=this.wdyn[k]; if(!s||this.depth>40) return; for(const m of [...s]){ if(!m.alive) continue; m.def.OnDynamicValueChange.forEach(c=>{ if(c.Key!==k) return; const sc=c.ContextScope||'ContextModifier'; const e=sc==='ContextOwner'||sc==='TargetEntity'?m.o:sc==='ContextCaster'?m.c:null; if(e!==ent) return; this.ranges(m,c.Ranges,ov,nv,{chg:nv-ov,val:nv}); }); } this.bindRefresh(ent,k); }
  modDynChanged(m,k,ov,nv){ const L=m.def.OnDynamicValueChange; if(!L||!m.alive||this.depth>40) return; L.forEach(c=>{ if(c.Key===k&&(!c.ContextScope||c.ContextScope==='ContextModifier')) this.ranges(m,c.Ranges,ov,nv,{chg:nv-ov,val:nv}); }); }
  bindRefresh(ent,k){}
  layer(m){ const b=m.bind; if(b) for(const q of b) if((!q.BindType||q.BindType==='Count'||q.BindType==='Layer')&&q.DynamicKey) { const v=M.get(this.mx(m),q.DynamicKey); return v; } return m.layer; }
  // ---------- marcos de ejecución ----------
  mx(m,ev){ ev=ev||{}; return {w:this,c:m.c,o:m.o,m,a:null,T:null,p:ev.p||null,p2:ev.p2||null,pl:ev.pl||null,ev,tg:m.ab?m.ab.tg:null,act:this.act}; }
  // ---------- eventos ----------
  emit(ent,name,ev){ if(!ent||this.over) return; ev=ev||{}; let L=null;
    for(const m of ent.mods){ const c=m.def.cb&&m.def.cb[name]; if(c) for(const q of c) (L=L||[]).push([q[0],m,q[1]]); }
    if(!L) return; if(L.length>1&&L.some(q=>q[0])) L.sort((a,b)=>a[0]-b[0]); if(this.depth>60){ this.note('profundidad'); return; }
    this.depth++; for(const q of L) if(q[1].alive&&!q[1].busy[name]){ q[1].busy[name]=1; this.run(this.mx(q[1],ev),q[2]); q[1].busy[name]=0; } this.depth--; }
  /** El mismo evento para varias unidades, ordenado por prioridad entre todas (inicio del combate). */
  emitAll(name,ents){ if(this.over) return; const L=[]; ents.forEach(e=>{ for(const m of e.mods){ const c=m.def.cb&&m.def.cb[name]; if(c) for(const q of c) L.push([q[0],m,q[1],e]); } }); L.sort((a,b)=>a[0]-b[0]); this.depth++; for(const q of L) if(q[1].alive&&!this.over&&!q[1].busy[name]){ q[1].busy[name]=1; this.run(this.mx(q[1],{p:q[3]}),q[2]); q[1].busy[name]=0; } this.depth--; }
  listen(name,ev){ if(this.over) return; const S=this.lis[name]; if(!S||!S.size) return; ev=ev||{}; const L=[]; const be=ev.p&&ev.p.kind==='BattleEvent'&&/Skill|Attack|Action|Insert/.test(name);
    for(const m of S){ if(be&&!m.flags.has('ListenBattleEventSkill')) continue; for(const q of m.def.cb[name]) L.push([q[0],m,q[1]]); }
    if(!L.length) return; L.sort((a,b)=>a[0]-b[0]||a[1].seq-b[1].seq); if(this.depth>60){ this.note('profundidad'); return; } this.depth++; for(const q of L) if(q[1].alive&&!this.over&&!q[1].busy[name]){ q[1].busy[name]=1; this.run(this.mx(q[1],ev),q[2]); q[1].busy[name]=0; } this.depth--; }
  run(x,L){ if(!L) return; if(++this.steps>this.maxSteps){ if(!this.over){ this.over=true; this.note('límite de pasos'); if(this.dbg) this.stackAt=[x.m&&x.m.name,x.a&&x.a.name,x.c&&x.c.name,this.act&&this.act.name,this.qab.length,this.qact.length]; } return; } for(let i=0;i<L.length;i++){ const t=L[i]; if(!t) continue; const h=M.T[t.t]; if(h){ h(x,t); if(x.stop) return; } else { this.unk[t.t]=(this.unk[t.t]||0)+1; } } }
  flagCall(f,p,o){ this.listen('CheckParamFlagCallBack',Object.assign({p,fl:[f]},o)); }
  // ---------- modificadores ----------
  defOf(x,name){ let f; const a=x&&(x.a||(x.m&&x.m.ab)); if(a){ if(a.def.mods&&a.def.mods[name]) return a.def.mods[name]; f=a.def.f; } else if(x&&x.m) f=x.m.f; 
    if(f!==undefined){ const g=this.P.fmod[f]; if(g&&g[name]) return g[name]; const I=this.modIdx(); const q=I[name]; if(q){ const r=q.find(z=>z[0]===f); if(r) return r[1]; } }
    if(this.P.mod[name]) return this.P.mod[name]; const q=this.modIdx()[name]; return q?q[0][1]:null; }
  modIdx(){ if(this.P._idx) return this.P._idx; const I=Object.create(null); for(const n in this.P.ab){ const a=this.P.ab[n]; for(const k in a.mods||{}) (I[k]=I[k]||[]).push([a.f,a.mods[k]]); } return this.P._idx=I; }
  addMod(x,ent,name,o){ o=o||{}; if(name==='MonsterAllDamageReduce') return null; /* el 10 % por no estar roto se aplica en la fórmula */ const def=this.defOf(x,name)||(o.ref&&this.defOf(x,o.ref)); if(!def){ this.note('sin definición: '+name); return null; } if(!ent||(!ent.alive&&!ent.limbo&&o.aliveOnly!==false)) return null;
    { const D=def.AdditionConfig&&def.AdditionConfig.DependencyOnAdd; if(D&&!(D.CasterFilter?ent.has(D.DependentModifier,o.self?ent:(x.c||ent)):ent.has(D.DependentModifier))) return null; } /* efectos que solo pueden ponerse mientras exista otro (el modo automático de Loba Plateada Niv. 999 depende de su «Modo Dios») */
    const stt=this.P.stt[name]||this.P.stt[o.ref]; const flags=new Set(def.BehaviorFlagList||[]); const c=o.self?ent:(x.c||ent);
    if(o.chance!==undefined&&o.chance!==null&&ent.team!==c.team){ const res=ent.prop('StatusResistance'); let sp=0; for(const f of flags) sp=Math.max(sp,ent.stres&&ent.stres[f]||0); const pr=o.chance*(1+c.prop('StatusProbability'))*(1-Math.min(1,res))*(1-Math.min(1,sp)); if(this.rng()>=pr) return null; }
    if(flags.has('STAT_CTRL')&&ent.team!==c.team&&(ent.flag('Endurance')||ent.flag('EnduranceLogicOnly'))) return null; /* «Entereza»: inmune a los efectos de control */
    if(stt&&stt[0]==='D'&&ent.flag('ImmuneDebuff')){ this.emit(ent,'OnImmuneDebuff',{p:c}); return null; }
    const st=def.Stacking||'Refresh'; let old=null;
    if(st!=='Multiple') old=st==='ReplaceByCaster'||st==='ReplaceByCasterOrUnStack'?ent.has(name,c):ent.has(name);
    const lifeDef=def.LifeTime!==undefined?M.val(x,def.LifeTime):-1; let life=o.life!==undefined?o.life:lifeDef; if(life===0&&o.life===undefined) life=-1;
    const add=o.layerAdd!==undefined?o.layerAdd:(def.LayerAddWhenStack!==undefined?M.val(x,def.LayerAddWhenStack):0); let max=o.maxLayer!==undefined?o.maxLayer:(def.MaxLayer!==undefined?M.val(x,def.MaxLayer):Infinity); if(!(max>0)) max=Infinity;
    const cnt=o.count!==undefined?o.count:(def.Count!==undefined?M.val(x,def.Count):undefined);
    let m=old, fresh=false; if(m&&!def.Stacking&&!add) return m; /* sin tipo de acumulación declarado el efecto es único: volver a ponerlo no hace nada */
    if(m){ if(add) m.layer=Math.min(max,m.layer+add); if(cnt!==undefined) m.layer=cnt; if(life!==-1||o.life!==undefined||/^Replace/.test(st)) m.life=st==='Refresh'&&m.life>life?m.life:life; m.max=max; if(st==='Replace'||st==='EntityUnique') m.c=c; if(m.layer<=0&&!m.flags.has('RetainCountZero')){ if(def.LayerAddWhenStack<0){ m.layer=0; } /* los contadores descendentes del guion se quedan en 0 y los retira su propio guion */ else { this.removeMod(m); return null; } } }
    else { fresh=true; if(add<0) return null; m={isMod:true,uid:++UID,seq:++this.seq,name,def,c,o:ent,ab:x.a||(x.m&&x.m.ab)||null,f:x.a?x.a.def.f:(x.m?x.m.f:undefined),dyn:Object.create(null),layer:cnt!==undefined?cnt:Math.max(1,Math.min(max,add||1)),max,life,flags,st:new Map(),alive:true,busy:Object.create(null),pv:[],kids:[],stt:stt?stt[0]:null,es:stt?stt[2]||stt[1]:'',tn:this.turnN,step:def.LifeStepMoment||'ModifierPhase2End',bind:def.AdditionConfig&&def.AdditionConfig.ValueBindList};
      if(def.dyn) for(const k in def.dyn){ const r=def.dyn[k]; if(Array.isArray(r)) m.dyn[k]=M.readInfo(c,r,(m.ab&&m.ab.par)||{}); else if(!((m.ab&&m.ab.dyn[k])||c.dyn[k])||/^(MDF|_)/.test(k)) m.dyn[k]=+r||0; } }
    m.now=!!o.now; m.tn=this.turnN; m.added=this.turn; if(o.dyn) for(const k in o.dyn) m.dyn[k]=o.dyn[k];
    if(fresh){ ent.mods.push(m); if(def.cb) for(const k in def.cb) if(k.startsWith('OnListen')||k==='CheckParamFlagCallBack') (this.lis[k]=this.lis[k]||new Set()).add(m); if(def.OnAbilityPropertyChange){ ent.watch++; def.OnAbilityPropertyChange.forEach((q,i)=>m.pv[i]=ent.prop(q.Property)); } if(def.OnDynamicValueChange) def.OnDynamicValueChange.forEach(q=>(this.wdyn[q.Key]=this.wdyn[q.Key]||new Set()).add(m)); if(def.OnElationPointChange) (this.epw=this.epw||new Set()).add(m);
      if(def.TaskListTemplate) m.tpl=def.TaskListTemplate;
      this.cbk(m,'OnCreate',{p:c}); if(!m.alive){ this.clearStacks(m); this.offExtra(m); return null; } m.exC=m.ex||[]; m.ex=[]; m.stC=new Set(m.st.keys()); /* lo que se pone al crear el efecto dura hasta que el efecto se va */
      if(def.OnAbilityPropertyChange) def.OnAbilityPropertyChange.forEach((q,i)=>this.ranges(m,q.Ranges,undefined,m.pv[i],{val:m.pv[i],chg:0},true));
      if(def.OnDynamicValueChange&&m.alive) def.OnDynamicValueChange.forEach(q=>{ const v=M.readScope(this.mx(m),q.Key,q.ContextScope||'ContextModifier',null); this.ranges(m,q.Ranges,undefined,v,{val:v,chg:0},true); }); 
      if(def.OnElationPointChange&&m.alive) this.ranges(m,def.OnElationPointChange,undefined,this.ep,{val:this.ep,chg:0},true); }
    if(!m.alive) return null; const lay0=m.lay0; this.restack(m); m.lay0=m.layer; if(!m.alive){ this.clearStacks(m); this.offExtra(m); return null; } if(this.lines&&m.stt&&m.es&&(fresh||lay0!==m.layer)) this.lines.push({t:'mod',who:c.name,tgt:ent.name,es:m.es,s:m.stt,life:m.life,lay:m.layer,mx:m.max,fresh,fx:[...m.st.values()].filter(q=>q[0]===ent&&q[2]).map(q=>[q[1],q[2]])});
    const ev={p:ent,p2:c,mod:m}; this.emit(ent,'OnModifierAdd',{p:c,p2:c,mod:m}); if(c!==ent) this.emit(c,'OnAddModifierSuc',ev); else this.emit(c,'OnAddModifierSuc',ev); this.listen('OnListenModifierAdd',ev); if(m.alive){ this.emit(ent,'OnModifierOnStack',{p:c,mod:m}); this.listen('OnListenModifierOnStack',ev); } /* también al aplicarse por primera vez (comprobado con Acheron en una partida grabada) */
    if(fresh&&m.alive&&m.def.AdditionConfig&&m.def.AdditionConfig.SubModifierList) this.halo(m); /* los efectos ligados toman el valor que dejan los eventos de esta alta (cono de Cyrene: verso y blanco se refuerzan entre sí) */
    if(m.flags.has('STAT_DOT')) this.emit(ent,'OnModifierDotAdd',{p:c,mod:m}); if(m.alive&&m.life===0) this.removeMod(m); return m.alive?m:null; }
  cbk(m,name,ev){ const c=m.def.cb&&m.def.cb[name]; if(!c||m.busy[name]) return; if(this.depth>60){ this.note('profundidad'); return; } m.busy[name]=1; this.depth++; for(const q of c) this.run(this.mx(m,ev),q[1]); this.depth--; m.busy[name]=0; }
  clearStacks(m){ for(const [id,q] of m.st){ this.bump(q[0],q[1],-q[2],m,id,null); } m.st.clear(); }
  restack(m){ const dentro=m.restk; m.restk=true; const prev=m.st; if(m.old){ /* recálculo dentro de otro recálculo del mismo efecto (Asta fija su propio contador): lo que el primero aún no retiró pasa a este */ for(const [id,q] of m.old) if(!prev.has(id)) prev.set(id,q); m.old.clear(); } m.st=new Map(); m.old=prev; this.offExtra(m); this.cbk(m,'OnStack',{p:m.o}); // reaplica: lo que no se repite se retira
    for(const [id,q] of prev) if(!m.st.has(id)) if(m.stC&&m.stC.has(id)) m.st.set(id,q); else this.bump(q[0],q[1],-q[2],m,id,null); if(m.old===prev) m.old=null; m.restk=dentro; if(m.alive&&!dentro) this.halo(m); }
  offExtra(m){ if(m.ex){ m.ex.forEach(f=>f()); } m.ex=[]; }
  /** Auras y submodificadores: se reparten a los objetivos mientras el principal exista. */
  halo(m,only){ const A=m.def.AdditionConfig; if(!A||!A.SubModifierList) return; A.SubModifierList.forEach((s,i)=>{ if(!s) return; const x=this.mx(m,{p:m.o}); let T=M.targets(x,s.TargetType).filter(e=>s.IncludeBattleEvent||e.kind!=='BattleEvent'||true); if(only) T=T.filter(e=>e===only);
      for(const e of T){ if(s.Predicate){ const y=Object.assign({},x,{p:e}); if(!M.pred(y,s.Predicate)) continue; } const d={}; for(const k in s.DynamicValues||{}) d[k]=M.val(x,s.DynamicValues[k]);
        const q=this.addMod(Object.assign({},x,{a:null}),e,s.Name,{dyn:d,ref:s.ReferenceModifierName,life:s.LifeTime!==undefined?M.val(x,s.LifeTime):undefined}); if(q&&s.SyncLayerFromParent&&q.layer!==m.layer&&m.layer>0){ q.max=Math.max(q.max===undefined?0:q.max,m.layer); this.setLayer(q,m.layer); } if(q&&!m.kids.includes(q)){ m.kids.push(q); q.halo=m; if(s.SyncLayerFromParent) q.sinc=true; /* todo efecto ligado se va con su principal, sea aura o no (visto en partida: Loba Plateada Niv. 999 sale del «Modo Dios» y vuelve a sus habilidades normales) */ } } }); }
  removeMod(m,quiet){ if(!m||!m.alive) return; m.alive=false; const echo=!quiet&&m.dyn&&m.dyn.ElationEchoPoint>0&&m.flags.has('ElationEchoPoint')?m.dyn.ElationEchoPoint:0; if(this.lines&&m.stt&&m.es&&m.o.alive&&m.lay0) this.lines.push({t:'unmod',tgt:m.o.name,es:m.es,s:m.stt}); const i=m.o.mods.indexOf(m); if(i>=0) m.o.mods.splice(i,1);
    this.cbkDead(m,'OnDestroy'); this.clearStacks(m); this.offExtra(m); if(m.exC){ m.exC.forEach(f=>f()); m.exC=null; } if(m.shield) { m.o.shields=m.o.shields.filter(z=>z!==m); }
    if(m.def.cb) for(const k in m.def.cb) if(this.lis[k]) this.lis[k].delete(m); if(m.def.OnAbilityPropertyChange) m.o.watch--; if(m.def.OnDynamicValueChange) m.def.OnDynamicValueChange.forEach(q=>this.wdyn[q.Key]&&this.wdyn[q.Key].delete(m)); if(this.epw) this.epw.delete(m);
    for(const k of m.kids) if(k.alive&&k.halo===m) this.removeMod(k);
    for(const q of m.o.mods.slice()){ const D=q.def.AdditionConfig&&q.def.AdditionConfig.DependencyOnRemove; if(D&&D.DependentModifier===m.name&&!m.o.has(m.name)) this.removeMod(q); }
    this.emit(m.o,'OnModifierRemove',{p:m.c,mod:m}); this.listen('OnListenModifierRemove',{p:m.o,p2:m.c,mod:m}); if(echo&&m.o.alive) this.listen('OnListenElationEchoPointBuffRemove',{p:m.o,chg:echo,val:echo,mod:m}); }
  cbkDead(m,name){ const c=m.def.cb&&m.def.cb[name]; if(!c) return; if(this.depth>60) return; this.depth++; for(const q of c) this.run(this.mx(m,{p:m.o}),q[1]); this.depth--; }
  setLayer(m,v){ v=Math.min(m.max,v); if(v===m.layer) return; m.layer=v; if(v<=0&&!m.flags.has('RetainCountZero')){ this.removeMod(m); return; } this.restack(m); }
  /** Paso de duración en un momento del turno de su portador. */
  lifeStep(ent,moment){ for(const m of ent.mods.slice()){ if(!m.alive||m.life===undefined||m.life<0||m.life===Infinity) continue; if(m.step!==moment) continue; if(moment!=='ModifierPhase1End'&&!m.now&&m.added===ent&&m.tn===this.turnN) continue; m.life--; if(m.life<=0) this.removeMod(m); } }
}
M.World=World;
})(typeof window!=='undefined'?window:globalThis);
