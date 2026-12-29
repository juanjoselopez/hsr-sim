// =====================================================================
//  Motor v5 · 5e. Vigilancia: detecta en pleno combate situaciones que en el juego no pasan
//  Sirve para cualquier equipo y sala. Si algo salta, la simulación lo avisa en vez de dar un resultado falso como bueno.
//  Lo usan la app (aviso de fiabilidad) y test/auditoria.js (todas las salas de una vez).
// =====================================================================
(function(G){
const M=G.HSRM, W=M.World.prototype;
/** Cuántos puntos de barra puede durar cada situación antes de ser sospechosa. */
M.LIMITES={'sin enemigos visibles':100,'nadie recibe daño':90,'no muere':150,'definitiva llena sin usar':200};
const sos=(w,k,v)=>{ const S=w.sos=w.sos||{}; S[k]=Math.max(S[k]||0,Math.round(v)); };
const to=W.turnOf; W.turnOf=function(e){ const t=this.elapsed; const S=this._vig||(this._vig={vis:t,hp:new Map(),u:new Map()});
  if(this.wave!==S.ola){ S.ola=this.wave; S.vis=S.tT=t; S.tot=null; }
  const F=this.ents.filter(q=>q.kind==='Monster'&&q.alive&&q.hp>0&&!q.unsel); if(F.length) S.vis=t; else sos(this,'sin enemigos visibles',t-S.vis);
  let h=F.length; for(const q of this.ents) if(q.kind==='Monster'&&q.alive) h+=Math.round(q.hp); if(h!==S.tot){ S.tot=h; S.tT=t; } else if(this.team4.filter(q=>q.alive).length>2) sos(this,'nadie recibe daño',t-S.tT);
  for(const q of F){ const z=S.hp.get(q); if(!z||z.v!==q.hp) S.hp.set(q,{v:q.hp,t}); else if(q.hp<=q.prop('MaxHP')*0.02+1) sos(this,'no muere: '+q.name,t-z.t); }
  for(const q of this.team4) if(q.alive&&(q.cf&&q.cf.strat||{}).ult!=='never'){ const mx=q.prop('MaxSP'); if(!(mx>0&&q.sp>=mx-1e-6)||q.flag('DisableAction')||q.flag('STAT_CTRL')||q.offBar&&q.offBar.size||q.dis.some(d=>d.de&&d.de.team==='TeamLight')) S.u.delete(q); else { if(!S.u.has(q)) S.u.set(q,t); sos(this,'definitiva llena sin usar: '+q.name,t-S.u.get(q)); } }
  return to.call(this,e); };
/** Resumen: qué instrucciones quedaron sin ejecutar y qué situaciones imposibles se vieron. */
M.fiabilidad=function(w){ const s={}; for(const k in w.sos||{}) if(w.sos[k]>=M.LIMITES[k.split(':')[0]]) s[k]=w.sos[k]; const pen=Object.keys(w.unk||{}), ele=[...(w.sinEleg||[])];
  const avisos=Object.keys(w.warn||{}).filter(k=>!/^plantilla sin definir: (Camera|PositionConfigByFormationIndex|VS_PFM_Camera)/.test(k));
  const estimadas=[...(w.estimadas||[])];
  const limite=avisos.some(k=>/límite de pasos|profundidad|límite de turnos/.test(k));
  const nivel=Object.keys(s).length||limite?'baja':pen.length||ele.length||avisos.length||estimadas.length?'media':'alta';
  return {nivel,raro:s,pend:pen,manual:ele,avisos,estimadas};
};
})(typeof window!=='undefined'?window:globalThis);
