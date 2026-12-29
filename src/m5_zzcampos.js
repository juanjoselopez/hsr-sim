// m5_zzcampos.js · Datos del guion que el motor recibía y no miraba (los encuentra test/campos.js).
// Cada bloque dice a quién afecta. Regla de la casa: si una instrucción trae un campo, o se usa o se anota aquí por qué no.
(function(M){ const T=M.T, PR=M.PR, W=M.World.prototype, V=(x,v,d)=>v===undefined?d:M.val(x,v), TG=M.targets; const fin=(x,f)=>{ if(x.m) (x.m.ex=x.m.ex||[]).push(f); };

// ---------- debilidades: agregar (Attach), proteger (Protected) y quitar ----------
/* «Protected»: mientras dura, esos elementos no cuentan como debilidad (Sam, Pólux, Cocolia, Claymore…). Antes se sumaban como si fueran debilidades nuevas */
M.weakTo=(e,el)=>!(e.prot&&e.prot.some(q=>q.el===el))&&(e.weak.has(el)||e.addWeak.some(q=>q.el===el));
const sw=T.StackWeakness; T.StackWeakness=(x,t)=>{ if(t.OPType!=='Protected') return sw(x,t); for(const e of TG(x,t.TargetType===undefined?'@ModifierOwnerEntity':t.TargetType)) for(const el of t.WeakList||[]){ const q={el}; (e.prot=e.prot||[]).push(q); fin(x,()=>{ e.prot=e.prot.filter(z=>z!==q); }); } };
T.ClearWeakness=(x,t)=>{ const L=new Set(t.WeakList||[]), en=q=>!L.size||L.has(q); for(const e of TG(x,t.TargetType)){ if(t.OPType==='Protected'){ e.prot=(e.prot||[]).filter(q=>!en(q.el)); continue; } if(t.OPType==='Attach'){ e.addWeak=e.addWeak.filter(q=>!en(q.el)); continue; } const a=e.weak; e.weak=new Set([...a].filter(q=>!en(q))); fin(x,()=>{ e.weak=a; }); } };

const hw=PR.ByHasStanceWeak; PR.ByHasStanceWeak=(x,p)=>{ if(p.WeaknessFilter!=='All') return hw(x,p); const e=TG(x,p.TargetType)[0]; if(!e||!e.prot||!e.prot.length) return hw(x,p); const q=e.prot; e.prot=[]; const v=hw(x,p); e.prot=q; return v; }; /* «All» también cuenta las protegidas */

// ---------- tenacidad ----------
/* Los guiones de jefes y piezas nombran al objetivo «DefenderTargetType» (Superídolo, Pólux, serpiente, Pom-Pom aliado): sin leerlo, esa pérdida de tenacidad no ocurría */
const ds=T.DamageStance; T.DamageStance=(x,t)=>ds(x,t.TargetType===undefined&&t.DefenderTargetType!==undefined?Object.assign({},t,{TargetType:t.DefenderTargetType}):t);
/* Segunda barra («Resplandor flamígero» de Fugue): al romper la normal se puede seguir bajando; al vaciarse hay otra ruptura */
T.StackRedStance=(x,t)=>{ const e=x.o; if(!e||e.kind!=='Monster') return; const mx=e.prop('MaxStance')*V(x,t.RedStanceRatio,0)+V(x,t.RedStanceValue,0); if(!(mx>0)) return; const r=e.red={max:mx,cur:mx}; fin(x,()=>{ if(e.red===r) e.red=null; }); };
PR.ByContainsRedStance=(x,p)=>{ const e=TG(x,p.TargetType)[0]; return !!(e&&e.red&&e.red.cur>0); }; PR.ByCompareRedStanceCount=(x,p)=>{ const e=TG(x,p.TargetType)[0], n=e&&e.red&&e.red.cur>0?1:0; const v=V(x,p.CompareValue,0); return p.CompareType==='LessEqual'?n<=v:p.CompareType==='Greater'?n>v:n===v; };
const sh=W.stanceHit; W.stanceHit=function(x,d,v){ const e=d.def, r=e.red, roto=e.broken; sh.call(this,x,d,v); if(roto&&r&&r.cur>0&&d.st>0&&e.alive){ r.cur-=d.st; if(r.cur<=1e-6){ r.cur=0; d.redNow=true; } } };
W.doRed=function(x,att,def,d){ this.stats.breaks++; this.rec1({t:'break',who:att.name,tgt:def.name,el:d&&d.stEl||att.el}); this.emit(att,'OnTriggerRedStanceBreak',{p:def,p2:att}); this.emit(def,'OnRedStanceBeingBreak',{p:att,p2:def}); };
const db=W.doBreak; W.doBreak=function(x,att,def,d){ const r=def.red&&def.red.cur>0; db.call(this,x,att,def,d); if(r&&def.alive){ this.addMod({w:this,c:att,o:def,m:null,a:null},def,'RedStanceState',{life:-1}); this.emit(def,'OnEnterRedStance',{p:att}); } };
const rs=T.ResetStance; T.ResetStance=(x,t)=>{ rs(x,t); for(const e of TG(x,t.TargetType)) if(e.red){ e.red.cur=e.red.max; const m=e.has('RedStanceState'); if(m) x.w.removeMod(m); } };
/* Xueyi: su Definitiva pega más según la tenacidad que va a quitar */
T.SetDynamicValueByPreCalcStanceDamage=(x,t)=>{ const at=M.one(x,t.AttackerTargetType), e=TG(x,t.DefenderTargetType)[0]; let s=0; if(at&&e&&e.prop('MaxStance')){ const el=t.DamageType&&t.DamageType.DamageType||at.el, wk=M.weakTo(e,el), f=(t.AddForceStanceDamageFlag?V(x,t.ForceStanceBreakRatio,0):0)+at.raw('ForceStanceBreakRatio'); if(wk||f>0) s=V(x,t.StanceValue,0)*(wk?1:f)*(1+at.raw('StanceBreakAddedRatio'))*(1+e.raw('StanceBreakTakenRatio')); } M.set(x,t.DynamicKey,s,t.ContextScope); };

// ---------- daño repartido ----------
/* Fu Xuan y la modista de Aglaea reciben parte del daño del equipo; en el duelo del Líder Lobo el campeón lo recibe todo */
T.HitDamageSplit=(x,t)=>{ const d=x.ev&&x.ev.d||x.w.dmg, a=TG(x,t.SplitTarget)[0]; if(!d||!a||a===d.def||!(a.alive&&a.hp>0)) return; d.parte={a,yo:V(x,t.SelfSplitRatio,1),el:V(x,t.TargetSplitRatio,0)}; };

// ---------- estados ----------
const am=T.AddModifier; T.AddModifier=(x,t)=>{ if(t.MaxTargetCount===undefined) return am(x,t); const n=Math.max(0,Math.round(V(x,t.MaxTargetCount))); const L=TG(x,t.TargetType).slice(0,n); if(!L.length) return; const u=Object.assign({},t); delete u.MaxTargetCount; for(const e of L) am(Object.assign({},x,{p:e}),Object.assign({},u,{TargetType:'@ParamEntity'})); };
/* Serval: alarga las descargas de los enemigos ya afectados */
T.SetModifierValueByBehaviorFlag=(x,t)=>{ const v=V(x,t.Value,0); for(const e of TG(x,t.TargetType)) for(const m of e.mods) if((t.ModifierBehaviorFlags||[]).some(f=>m.flags.has(f))){ if(t.ValueType==='Layer') m.layer=t.ModifyFunction==='Add'?m.layer+v:v; else if(m.life>0||t.ModifyFunction!=='Add') m.life=t.ModifyFunction==='Add'?m.life+v:v; } };
/* Aventurine • Waveflair y Evanescia E6: los «Éxitos asegurados» del equipo duran más */
T.ModifyAddModifierBindValue=(x,t)=>{ const e=x.o; if(!e) return; const q={k:t.UniqueKey,f:t.TargetBehaviorFlagList||[],n:V(x,t.LifeTimeDelta,0)}; (e.alarga=(e.alarga||[]).filter(z=>z.k!==q.k)).push(q); fin(x,()=>{ e.alarga=e.alarga.filter(z=>z!==q); }); };
const a0=W.addMod; W.addMod=function(x,ent,name,o){ if(ent&&ent.alarga&&ent.alarga.length){ const def=this.defOf(x,name); const F=def&&def.BehaviorFlagList||[]; const z=ent.alarga.filter(q=>q.f.some(f=>F.includes(f))); if(z.length){ o=Object.assign({},o||{}); let l=o.life!==undefined?o.life:def.LifeTime!==undefined?V(x,def.LifeTime):-1; if(l>0){ for(const q of z) l+=q.n; o.life=l; } } } return a0.call(this,x,ent,name,o); };

// ---------- quién y cuándo ----------
const hv=PR.ByHaveEnemyAlive; PR.ByHaveEnemyAlive=(x,p)=>{ if(p.IncludeUnselectable) return hv(x,p); const e=TG(x,p.TargetType)[0]||x.c; return x.w.ents.some(q=>q.team!==e.team&&(q.kind==='Monster'||q.kind==='Avatar'||q.kind==='Servant')&&q.alive&&q.hp>0&&!q.unsel); };
PR.ByCurrentTurnState=(x,p)=>{ const w=x.w, a=w.act; return (p.TurnStates||[]).some(s=>s==='InsertUltraSkillExecuting'?!!(a&&a.stype==='Ultra'):s==='ModifierPhase1Begin'?!!w.enFase1:/SelfAction/.test(s)?!!(w.inAct&&a&&a.kind==='turn'):!!w.inAct); };
/* Retrasos y adelantos bloqueados con excepciones: Pólux, Líder Lobo y las piezas del Fallen dejan pasar un sentido (solo adelantos o solo retrasos) */
const lk=T.LockActionDelayChange; T.LockActionDelayChange=(x,t)=>{ lk(x,t); for(const e of TG(x,t.LockTargetType)) if(e.lockAV) e.lockAV.pasa=t.WhitelistChangeType==='Bit_Decrease'?-1:t.WhitelistChangeType==='Bit_Increase'?1:0; };
const dl=W.delay; W.delay=function(src,e,n,why){ if(e&&e.lockAV&&e.lockAV.pasa&&Math.sign(n)===e.lockAV.pasa){ const q=e.lockAV; e.lockAV=null; dl.call(this,src,e,n,why); if(!e.lockAV) e.lockAV=q; return; } return dl.call(this,src,e,n,why); };
/* Sorteos «sin repetir» dentro de la misma acción (invocaciones a izquierda y derecha) */
const rc=T.RandomConfig; T.RandomConfig=(x,t)=>{ if(!t.RandomUnique) return rc(x,t); const w=x.w; const u=w.unicos=w.unicos||new Map(); let r=u.get(t); if(!r||r.act!==w.act){ r={act:w.act,s:new Set()}; u.set(t,r); } const L=t.TaskList||[]; if(r.s.size>=L.length) r.s.clear(); const I=L.map((q,i)=>i).filter(i=>!r.s.has(i)); const O=I.map(i=>Math.max(0,V(x,(t.OddsList||[])[i],0))); let z=w.rng()*(O.reduce((a,b)=>a+b,0)||1), k=0; while(k<I.length-1&&(z-=O[k])>0) k++; r.s.add(I[k]); w.run(x,[L[I[k]]]); };
const sm=T.SummonMonster; T.SummonMonster=(x,t)=>{ if(!t.InheritSummonerWeakness) return sm(x,t); const w=x.w, own=t.TargetType?M.one(x,t.TargetType)||x.c:x.c, a=new Set(w.ents); sm(x,t); for(const e of w.ents) if(!a.has(e)&&e.kind==='Monster') e.weak=new Set(own.weak); };
})(globalThis.HSRM);
