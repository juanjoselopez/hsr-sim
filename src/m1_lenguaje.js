// =====================================================================
//  Motor v5 · 1. Lenguaje de los guiones: variables, expresiones y ámbitos
//  Las expresiones llegan como texto: "(«Skill02_P1»*(1+«_Capas»))". Se compilan una vez a función.
// =====================================================================
(function(G){
const M=G.HSRM=G.HSRM||{};
const FN={min:Math.min,max:Math.max,floor:Math.floor,ceil:Math.ceil,round:Math.round,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),abs:Math.abs,mod:(a,b)=>a%b,pow:Math.pow,int:Math.trunc};
const ENG={StanceUnit:1,CasterLevel:1,CasterBreakBaseDamage:1}; const cache=new Map(); const STN={'~1659254037':0,'~1182064154':1,'~-1315627076':2};
M.compile=function(s){ let f=cache.get(s); if(f) return f; const keys=[];
  const js=s.replace(/«([^»]*)»/g,(_,k)=>{ keys.push(k); return `g(K[${keys.length-1}])`; }).replace(/\b(min|max|floor|ceil|round|clamp|abs|mod|pow|int)\(/g,'F.$1(');
  f=new Function('g','K','F','return +('+js+')||0;'); const r=get=>f(get,keys,FN); r.keys=keys; cache.set(s,r); return r; };
/** Valor de una expresión en un marco x (número, texto compilable o null). */
M.val=function(x,e,def){ if(typeof e==='number') return e; if(e==null||e==='') return def===undefined?0:def; if(typeof e==='boolean') return e?1:0;
  if(typeof e!=='string') return def===undefined?0:def; return M.compile(e)(k=>M.get(x,k)); };
/** Lectura de variable: plantilla → modificador → habilidad → unidad que lanza (→ su invocador). */
M.get=function(x,k){ let v;
  for(let T=x.T;T;T=T.up){ v=T.dyn&&T.dyn[k]; if(v!==undefined) return v; }
  if(x.m){ v=x.m.dyn[k]; if(v!==undefined) return v; }
  const a=x.a||(x.m&&x.m.ab); if(a){ v=a.dyn[k]; if(v!==undefined) return v; }
  const c=x.c; if(c){ v=c.dyn[k]; if(v!==undefined) return v; if(k==='StanceUnit') return 30; if(k==='CasterLevel') return c.lvl||80; if(k==='CasterBreakBaseDamage') return x.w.brk; }
  const cs=M.CONST[k]; if(cs&&cs[1]==='e'&&x.w) (x.w.estimadas??=new Set()).add(cs[2]);
  if(cs) return typeof cs[0]==='function'?cs[0](x):cs[0]; const ek=M.EVVAR[k]; if(ek){ const e=x.ev||{}; if(ek==='chg') return e.chg||0; if(ek==='dmg') return e.d?e.d.dmg:-(e.chg||0); return (x.o||x.c).prop('MaxHP'); }
  const si=STN[k]; if(si!==undefined){ const e=x.c, w=x.w; let s=null; const ab=x.a||(x.m&&x.m.ab); if(ab&&e){ const own=e.skills?e:(e.creator||e); const q=w.skOfAb(own,ab.name); s=q&&own.skills&&own.skills[q]; } if((!s||!s.st[si])&&w.act&&w.act.sk&&w.act.sk.st&&w.act.sk.st[si]) s=w.act.sk; return s&&s.st?s.st[si]||0:0; } // dureza de la habilidad: principal / todos / adyacentes
  if(x.w.dbg) x.w.miss[k]=(x.w.miss[k]||0)+1; return 0; };
M.scopeObj=function(x,scope,ent){ switch(scope){ case 'ContextModifier': return x.m||x.a||x.c; case 'ContextAbility': return x.a||(x.m&&x.m.ab)||x.c; case 'ContextTaskTemplate': return x.T||x.m||x.a||x.c;
    case 'ContextOwner': return x.m?x.m.o:x.o; case 'ContextCaster': return x.c; case 'TargetEntity': return ent||x.c; case 'AITag': return null; case 'SummonerEntity': { const c=ent||x.c; return c&&c.summoner||c; } } return null; };
M.readScope=function(x,k,scope,ent){ if(ent&&(!scope||scope==='TargetEntity'||scope==='ContextCaster')){ /* con objetivo indicado, «ContextCaster» es la memoria de ese objetivo */ let v=ent.dyn[k]; if(v===undefined&&!scope){ for(let T=x.T;T;T=T.up) if(T.dyn&&T.dyn[k]!==undefined) return T.dyn[k]; if(x.m&&x.m.dyn[k]!==undefined) return x.m.dyn[k]; const a=x.a||(x.m&&x.m.ab); if(a&&a.dyn&&a.dyn[k]!==undefined) return a.dyn[k]; } return v===undefined?0:v; } if(!scope) return M.get(x,k); const o=M.scopeObj(x,scope,ent); const v=o&&o.dyn&&o.dyn[k]; return v===undefined?(M.CONST[k]?+M.CONST[k][0]||0:0):v; };
/** Escritura: si no hay ámbito, donde ya exista; si no existe en ninguno, en la unidad que lanza. */
M.set=function(x,k,v,scope,ent){ let o; if(ent&&(!scope||scope==='TargetEntity'||scope==='ContextCaster')) o=ent; else if(scope) o=M.scopeObj(x,scope,ent);
  else { for(let T=x.T;T&&!o;T=T.up) if(T.dyn&&T.dyn[k]!==undefined) o=T; if(!o&&x.m&&x.m.dyn[k]!==undefined) o=x.m; const a=x.a||(x.m&&x.m.ab); if(!o&&a&&a.dyn[k]!==undefined) o=a; if(!o) o=x.c; }
  if(!o) return; const old=o.dyn[k]||0; o.dyn[k]=v; if(old!==v){ if(o.isEnt) x.w.dynChanged(o,k,old,v,x); else if(o.isMod) x.w.modDynChanged(o,k,old,v,x); } };
/** Parámetro del juego: ["SkillParam","Skill02",0] al nivel real de la unidad. */
M.readInfo=function(ent,r,par){ const [t,k,i]=r; par=par||{};
  if(t==='SkillParam'){ const s=ent.skp(k); if(s) return s[i]||0; const o=ent.summoner; const s2=o&&o.skp&&o.skp(k); return s2?s2[i]||0:0; }
  if(t==='SkillTreeParam'){ if(par.tree&&(!k||k==='None')) return par.tree[i]||0; const p=ent.pts&&ent.pts[k]||ent.summoner&&ent.summoner.pts&&ent.summoner.pts[k]; return p?p.p[i]||0:0; }
  if(t==='SkillRank'){ if(par.rank&&(!k||k==='None')) return par.rank[i]||0; const p=ent.rks&&ent.rks[k]||ent.summoner&&ent.summoner.rks&&ent.summoner.rks[k]; return p&&p.on!==false&&(p.on||p.on===undefined)?p.p[i]||0:0; }
  if(t==='SkillEquip') return par.equip?par.equip[i]||0:0; if(t==='SkillRelic') return par.relic?par.relic[i]||0:0; if(t==='BattleEvent') return par.be?par.be[i]||0:0; return 0; };
M.initDyn=function(ent,def,par,extra,own){ // own: ámbito de habilidad; una variable «sin valor» no tapa la de la unidad
  const d=Object.create(null); if(def) for(const k in def){ if(ENG[k]) continue; const r=def[k]; if(M.EVVAR[k]) continue; if(Array.isArray(r)) d[k]=M.readInfo(ent,r,par); else if(!own||ent.dyn[k]===undefined){ if(M.CONST[k]&&typeof M.CONST[k][0]==='function') continue; if(M.CONST[k]?.[1]==='e'&&ent.w) (ent.w.estimadas??=new Set()).add(M.CONST[k][2]); d[k]=M.CONST[k]?M.CONST[k][0]:+r||0; } } if(extra) for(const k in extra) d[k]=extra[k]; return d; };
if(typeof module!=='undefined') module.exports=M;
})(typeof window!=='undefined'?window:globalThis);
