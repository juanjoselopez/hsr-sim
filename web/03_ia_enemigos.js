
// =====================================================================
//  Núcleo · IA de enemigos decodificada del juego (Config/ConfigAI)
//  Cada decisión tiene condiciones (variables de IA, fase, aliados vivos, azar…),
//  una puntuación, la habilidad que usa y las variables que fija. Se elige la de
//  mayor puntuación que cumpla sus condiciones, igual que el árbol de utilidad del juego.
//  Los golpes de cada habilidad vienen de Config/ConfigAbility/Monster por fase.
// =====================================================================
(function(G){
  const C=G.HSR_CORE=G.HSR_CORE||{};
  const cmp=(a,op,b)=>op==='='?a===b:op==='!='?a!==b:op==='>'?a>b:op==='>='?a>=b:op==='<'?a<b:op==='<='?a<=b:false;
  C.enemyBrain=function(logic){
    if(!logic||!logic.ai) return null;
    const ai=logic.ai; const vars=Object.assign({},ai.vars||{});
    const skills=logic.skills||{};
    // variables sin valor inicial: toman el menor valor con que se comparan (inicio del ciclo de decisiones)
    const flatAll=cs=>(cs||[]).flatMap(c=>c[0]==='or'?c[1].flatMap(flatAll):[c]);
    const seen={}; (ai.dec||[]).forEach(d=>flatAll(d.c).forEach(c=>{ if(c[0]==='v'&&c[2]==='='&&c[3]!=null) (seen[c[1]]=seen[c[1]]||[]).push(+c[3]); }));
    for(const k in seen) if(vars[k]===undefined) vars[k]=/phase/i.test(k)?1:Math.min(...seen[k]);
    function evalC(c,env){
      const k=c[0]; let v;
      if(k==='v') v=cmp(vars[c[1]]??(env.dyn?env.dyn[c[1]]:0)??0,c[2],c[3]);
      else if(k==='ph') v=cmp(env.phase,c[1],+c[2]);
      else if(k==='n'){ if(c[2]==null) return null; v=cmp(String(c[3]||'').includes('Dark')?env.foes:env.allies,c[1],+c[2]); }
      else if(k==='pred'){ if(!env.pred) return null; v=env.pred(c[1]); if(v===null||v===undefined) return null; }   // condición tal como viene en el juego, evaluada por el motor
      else if(k==='rnd') v=env.rng()<(+c[1]||0.5);
      else if(k==='mod'){ v=env.hasMod?env.hasMod(c[1],c[2]):undefined; if(v===undefined) return null; } // estados propios del enemigo: desconocidos salvo que se rastreen
      else if(k==='usable') return !!skills[c[1]]||true;
      else if(k==='or'){ let unk=false; v=false; for(const g of c[1]||[]){ let gv=true; for(const x of g){ const r=evalC(x,env); if(r===false){ gv=false; break; } if(r===null) gv=null; } if(gv===true){ v=true; break; } if(gv===null) unk=true; } if(!v&&unk) return null; }
      else if(k==='?'&&/AliveState|IsTargetValid/.test(c[1])) v=true;
      else return null;                                     // condición desconocida
      return c[c.length-1]===true?!v:v; }
    // Decisiones inalcanzables: piden un valor de variable que nada asigna (lo asigna lógica interna no decodificada).
    // Sus habilidades se usan con frecuencia promedio (1 de cada 4 turnos) en vez de no usarse nunca.
    const assigned={}; const addA=(k,v)=>{ (assigned[k]=assigned[k]||new Set()).add(+v); };
    for(const k in vars) addA(k,vars[k]); (ai.dec||[]).forEach(d=>(d.set||[]).forEach(([k,op,v])=>{ if(op==='=') addA(k,v==null?0:v); else addA(k,'*'); }));
    Object.values(skills).forEach(v=>{ for(const k in (v.sets||{})) addA(k,v.sets[k]); }); Object.values(ai.phase||{}).forEach(o=>{ for(const k in o) addA(k,o[k]); });
    const unreach=(ai.dec||[]).filter(d=>flatAll(d.c).some(c=>c[0]==='v'&&c[2]==='='&&c[3]!=null&&!/phase/i.test(c[1])&&assigned[c[1]]&&!assigned[c[1]].has(+c[3])&&!assigned[c[1]].has(NaN)));
    const reachS=new Set((ai.dec||[]).filter(d=>!unreach.includes(d)).map(d=>d.s));
    const extra=[...new Set(unreach.map(d=>d.s))].filter(k=>!reachS.has(k)&&skills[k]&&Object.keys(skills[k].phases||{}).length); let turn=0, iX=0;
    function inPhase(s,ph){ const d=skills[s]; return !d||!d.pl||d.pl.includes(ph); }
    return {
      vars,
      onPhase(ph){ for(const k in vars) if(/phase/i.test(k)) vars[k]=ph;
        const set=(ai.phase||{})[ph];
        if(set){ Object.assign(vars,set); return; }
        // sin asignación explícita: salta a la primera decisión cuya habilidad solo existe desde esta fase
        const d=(ai.dec||[]).find(x=>skills[x.s]&&skills[x.s].pl&&skills[x.s].pl.includes(ph)&&!skills[x.s].pl.includes(ph-1));
        const flat=cs=>cs.flatMap(c=>c[0]==='or'&&c[1].length===1?flat(c[1][0]):[c]);
        if(d) flat(d.c||[]).filter(c=>c[0]==='v'&&c[2]==='=').forEach(c=>vars[c[1]]=c[3]); },
      unmapped:extra,
      next(env,retry){ if(!retry) turn++; if(env.dyn) for(const k in vars) if(typeof env.dyn[k]==='number') vars[k]=env.dyn[k]; /* enemigo con guion propio: las variables son las suyas */
        if(!retry&&!env.dyn&&extra.length&&turn%4===0){ const k=extra.filter(x=>inPhase(x,env.phase))[iX++%Math.max(1,extra.length)]; if(k&&inPhase(k,env.phase)) return {key:k,decision:'promedio',data:skills[k].phases[env.phase]||skills[k].phases[1]||Object.values(skills[k].phases)[0]||{},meta:skills[k],avg:true}; }
        let best=null, bs=-1;
        for(const d of ai.dec||[]){ if(!inPhase(d.s,env.phase)) continue; let ok=true;
          for(const c of d.c||[]){ let r=evalC(c,env); if(r===null) r=env.rng()<C.UNKNOWN_P; if(!r){ ok=false; break; } } // condición no mapeable: se resuelve al azar (comportamiento promedio)
          if(!ok) continue;
          if((d.sc||1)>bs){ bs=d.sc||1; best=d; } }
        const loose=null;
        const d=best;
        if(!d){ if(retry) return null; // ciclo roto (p. ej. tras cambiar de fase): vuelve al primer paso válido de esta fase
          (ai.dec||[]).filter(x=>inPhase(x.s,env.phase)).forEach(x=>flatAll(x.c).forEach(c=>{ if(c[0]==='v'&&c[2]==='='&&c[3]!=null&&!/phase/i.test(c[1])){ const cur=vars['__min_'+c[1]]; vars['__min_'+c[1]]=cur===undefined?+c[3]:Math.min(cur,+c[3]); } }));
          for(const k in vars) if(k.startsWith('__min_')){ vars[k.slice(6)]=vars[k]; delete vars[k]; }
          return this.next(env,true); }
        (d.set||[]).forEach(([k,op,v])=>{ vars[k]=op==='+'?(vars[k]||0)+(+v||0):(v==null?0:v); });
        (d.cset||[]).forEach(([cs,st])=>{ if((cs||[]).every(c=>{ let r=evalC(c,env); if(r===null) r=env.rng()<C.UNKNOWN_P; return r; })) (st||[]).forEach(([k,op,v])=>{ vars[k]=op==='+'?(vars[k]||0)+(+v||0):(v==null?0:v); }); }); // variables que fija solo en ciertas condiciones (p. ej. en su última acción del turno)
        if(env.dyn){ for(const k in vars) if(typeof vars[k]==='number') env.dyn[k]=vars[k]; } const ss=!env.dyn&&skills[d.s]&&skills[d.s].sets; if(ss) for(const k in ss) if(!(d.set||[]).some(x=>x[0]===k)) vars[k]=ss[k]; // la propia habilidad también fija variables de IA
        return {key:d.s, decision:d.n, data:skills[d.s]?(skills[d.s].phases[env.phase]||skills[d.s].phases[1]||Object.values(skills[d.s].phases)[0]||{}):null, meta:skills[d.s]||null}; }
    }; };
  C.UNKNOWN_P=0.5;
  /** Comportamiento PROMEDIO para enemigos sin IA decodificable: rota sus habilidades de ataque y usa las de
   *  «amenaza» (las más fuertes) cada 3 turnos. Mismas salidas que enemyBrain. */
  C.averageBrain=function(logic,textSkills,rank){ const sk=(logic&&logic.skills)||{}; let turn=0, iN=0, iT=0;
    const dec=Object.entries(sk).filter(([k,v])=>Object.keys(v.phases||{}).length&&!/^Passive|^SkillP/.test(k));
    const txt=(textSkills||[]).filter(x=>!/^(Polis Protector|Passive)/.test(x.name)&&(x.mult>0||/Deals|DMG/.test(x.desc||'')));
    return { avg:true, vars:{}, onPhase(){},
      next(env){ turn++; const ph=env.phase;
        const pool=dec.filter(([k,v])=>!v.pl||v.pl.includes(ph)); const thr=pool.filter(([k,v])=>v.threat), nor=pool.filter(([k,v])=>!v.threat);
        if(pool.length){ const useT=thr.length&&(turn%3===0||!nor.length); const [k,v]=useT?thr[(iT++)%thr.length]:nor[(iN++)%nor.length];
          return {key:k,decision:'promedio',data:v.phases[ph]||v.phases[1]||Object.values(v.phases)[0]||{},meta:v,avg:true}; }
        if(txt.length){ const t=txt.filter(x=>!/All|all allies|every ally/.test(x.desc||'')||turn%3===0); const x=(t.length?t:txt)[(iN++)%(t.length||txt.length)]; return {key:x.name,decision:'promedio',data:null,meta:null,text:x,avg:true}; }
        return null; } }; };
  /** Objetivos de un golpe enemigo: t = target | adjacent | blast | enemies (todo el equipo) */
  C.enemyTargets=function(t,main,team){ const al=team.filter(x=>x.alive);
    if(t==='enemies') return al; if(t==='adjacent') return al.filter(x=>main&&Math.abs(x.slot-main.slot)===1);
    if(t==='blast') return al.filter(x=>main&&Math.abs(x.slot-main.slot)<=1); return main&&main.alive?[main]:[]; };
  /** Objetivo por provocación (aggro): probabilidad ∝ provocación base de la vía × (1 + modificadores) */
  C.pickByAggro=function(team,rng){ const al=team.filter(x=>x.alive); if(!al.length) return null;
    const W=al.map(x=>(x.data&&x.data.base&&x.data.base.taunt||100)*(1+(x.flags&&x.flags.tauntUp||0))*(x.flags&&x.flags.taunted?100:1));
    const tot=W.reduce((a,b)=>a+b,0); let r=rng()*tot; for(let i=0;i<al.length;i++){ r-=W[i]; if(r<=0) return al[i]; } return al[al.length-1]; };
  if(typeof module!=='undefined') module.exports=C;
})(typeof window!=='undefined'?window:globalThis);

