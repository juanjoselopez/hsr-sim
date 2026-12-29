// =====================================================================
//  Motor v5 · 5c. Plan jugada a jugada
//  Cada decisión del jugador tiene una clave: «0s3» = 4.ª elección básico/habilidad del personaje 1, «2u1» = cuándo lanza su 2.ª definitiva,
//  «0t5» = a quién apunta su 6.ª acción. El optimizador cambia una por una (m6_adaptador · refine) y el plan ganador se puede repetir igual.
// =====================================================================
(function(G){
const M=G.HSRM, W=M.World.prototype; const idx=(w,e)=>w.team4?w.team4.indexOf(e):-1;
const note=(w,k,v,alt)=>{ if(w.dec&&!w.dec.some(d=>d.k===k)) w.dec.push({k,v,alt}); };
const ch0=W.choose; W.choose=function(e,st){ let k=ch0.call(this,e,st); const i=idx(this,e); if(i<0||M.PILOT[e.cid]) return k; const b=this.usable(e,'ControlSkill01'), s=this.usable(e,'ControlSkill02'); if(!b||!s||b===s||!e.skills[s]||!e.skills[b]||this.bpNeed(e,s)>this.bp||(k!==b&&k!==s)) return k; const n=e.nSk=(e.nSk||0)+1, key=i+'s'+(n-1); const p=this.cfg.plan&&this.cfg.plan[key]; if(p){ k=p==='b'?b:s; e._pl=1; } note(this,key,k===b?'b':'s',['b','s']); return k; };
const wu0=W.wantUlt; W.wantUlt=function(e,st){ const i=idx(this,e); if(i<0) return wu0.call(this,e,st); const key=i+'u'+(e.nUl||0); const p=this.cfg.plan&&this.cfg.plan[key]; note(this,key,p||st,['asap','own','foe','carry']); if(p) e._pl=1; if(p==='foe'){ const F=this.ents.some(q=>q.kind==='Monster'&&q.alive&&q.hp>0); return F&&!!this.turn&&this.turn.kind==='Monster'&&this.phaseEnd; } return wu0.call(this,e,p||st); };
const us0=W.useSkill; W.useSkill=function(e,k,o){ if(o&&o.kind==='ult'&&!o.more&&e.kind==='Avatar'){ const r=us0.call(this,e,k,o); if(r) e.nUl=(e.nUl||0)+1; return r; } return us0.call(this,e,k,o); };
/** Marcas acumulables que el atacante tiene puestas en un enemigo (Nudos de Acheron, Arcanos, Deudas…). */
M.marcas=(e,q)=>{ let n=0; for(const m of q.mods) if(m.c===e&&m.layer>1&&m.max!==1) n=Math.max(n,m.layer); return n; };
const pk0=W.pick; W.pick=function(e,F,ti,k){ const i=idx(this,e); if(i<0||!k||F.length<2||this.lockT) return pk0.call(this,e,F,ti,k); const n=e.nTg=(e.nTg||0)+1, key=i+'t'+(n-1); const t0=pk0.call(this,e,F,ti,k); const p=this.cfg.plan&&this.cfg.plan[key]; const V={hp:q=>q.hp,low:q=>-q.hp,boss:q=>(q.rank||0)*1e12+q.hp,marks:q=>M.marcas(e,q)*1e12+q.hp}; let t=t0; if(p&&V[p]) { t=F.slice().sort((a,b)=>V[p](b)-V[p](a))[0]; e._pl=1; } if(this.dec){ const alt=[], seen=new Set([t]); for(const a in V){ const q=F.slice().sort((x,y)=>V[a](y)-V[a](x))[0]; if(!seen.has(q)){ seen.add(q); alt.push(a); } } if(alt.length) note(this,key,p||'·',alt); } return t; };
/** Momento medio (en VA) en que se quitó la VIT enemiga: sirve para comparar dos runs que terminan a la vez. */
const hu0=W.hurt; W.hurt=function(e,v,s,o){ if(e.kind==='Monster'&&!e.pieza&&e.hp>0&&v>0){ const q=Math.min(v,e.hp); this.hpT=(this.hpT||0)+q*this.elapsed; this.hpQ=(this.hpQ||0)+q; } return hu0.call(this,e,v,s,o); };
})(typeof window!=='undefined'?window:globalThis);
