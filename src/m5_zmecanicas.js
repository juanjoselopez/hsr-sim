// =====================================================================
//  Motor v5 · 5b. Mecánicas de enemigos que cambian cuánta VIT pierden
//   · Armadura de guerra: capas que caen con cada ataque; al romperse quita un % de la VIT máx., retrasa y da energía
//   · Invocaciones (guerreros, arqueros) y jefes compuestos con lanzas que, al caer, le quitan VIT al jefe
//   · Segunda acción por turno de élites y jefes
//  Los números vienen de los datos del juego (dist/mec.json, tools/mecanicas.py). Contrastado con una partida grabada (4.8, Eco de la oscuridad, nodo 2).
// =====================================================================
(function(G){
const M=G.HSRM, W=M.World.prototype; const vivo=e=>e&&e.alive&&e.hp>0;
W.mecPct=function(e,p,why,src){ if(!vivo(e)) return; const v=p*e.prop('MaxHP'); this.dmgTot+=v; this.mecDmg=(this.mecDmg||0)+v; if(this.lines) this.lines.push({t:'dmg',who:'Mecánica del enemigo',own:null,src:why,tgt:e.name,tu:e.uid,v,k:'true',tr:null}); this.hurt(e,v,src||this.level,{why:'mecanica'}); };
W.mecInit=function(e,o){ const q=(this.P.mec||{})[o.mid||o.id]; if(!q) return; e.mec=q; if(q.arm) e.arm={k:q.arm.n,n:q.arm.n,titan:false}; if(q.mods) e.hasX=new Set(q.mods); };
/** Un ataque completo de un aliado gasta una capa; la última rompe la armadura. Con la armadura rota, cada ataque quita un poco más. */
W.armHit=function(e,att){ const a=e.arm; if(!a||!e.alive) return; const q=e.mec.arm; if(a.k>1){ a.k--; return; } if(a.k===0){ this.mecPct(e,q.gol,'Armadura de guerra rota',att); return; }
  a.k=0; const t=a.titan?e.mec.titan:null; a.titan=false; const who=att.kind==='Avatar'?att:att.summoner||att.creator||att; const L=t?this.team4.filter(q=>q.alive):[who]; for(const c of L) if(c.kind==='Avatar'&&c.prop('MaxSP')>0) this.addSP(c,(t?t.sp:q.sp||0)*c.prop('MaxSP'),0,c);
  const d=t?t.ret:q.ret||0; if(d&&e.av<Infinity){ const sp=Math.max(1,e.prop('Speed')), x=e.av; e.av+=10000*d; this.rec1({t:'delay',who:who.name,tgt:e.name,v:d,from:x/sp,to:e.av/sp}); } this.stats.arm=(this.stats.arm||0)+1; this.rec1({t:'note',v:`${who.name} destruye ${t?'el Cuerpo titánico':'la Armadura de guerra'} de ${e.name}`}); this.mecPct(e,q.rot,t?'Cuerpo titánico destruido':'Armadura de guerra destruida',att); };
W.armBack=function(e){ const a=e.arm; if(!a||!e.alive||a.titan||e.broken||e.flag('DisableAction')||e.flag('STAT_CTRL')) return; a.k=a.n; };
// ---------- piezas ----------
W.pieza=function(own,p,x,pos){ const o=Object.assign({},p,{hp:own.o.hp*p.hpR,atk:(own.o.atk||700)*p.atkR,spd:(own.o.spd||100)*p.spdR,def:own.o.def,lvl:own.o.lvl,phases:1,pieza:true,mid:p.id,rank:{Minion:1,MinionLv2:2,Elite:3,LittleBoss:4,BigBoss:5}[p.rank]||1},x||{}); const e=this.newMon(o); e.pieza=own; e.cae=p.cae||0; if(p.quieto){ e.base.BaseSpeed=0; e.av=Infinity; e.onBar=false; }
  const i=this.ents.indexOf(e); this.ents.splice(i,1); const j=this.ents.indexOf(own); this.ents.splice(pos==='der'?j+1:j,0,e); this.emit(e,'OnEnterBattle',{p:e}); this.rec1({t:'summon',who:own.name,tgt:e.name}); return e; };
W.piezas=function(own){ return this.ents.filter(e=>e.pieza===own&&e.alive&&!e.limbo); };
W.quita=function(own){ for(const e of this.piezas(own)){ e.muda=true; this.kill(e,null); } };
W.lanzas=function(e){ const q=e.mec.lanzas; if(!q) return; const L=this.team4.filter(c=>c.alive); L.forEach((c,i)=>{ if(this.piezas(e).some(p=>p.marca===c)) return; const p=this.pieza(e,q.p,{name:q.p.name,nameEs:`Lanza de ${c.name}`},i>=L.length/2?'der':'izq'); p.marca=c; p.doble=q.p.doble||0; if(!this.immortal&&q.vit){ c.hp=Math.min(c.hp,Math.max(1,q.vit*c.prop('MaxHP'))); this.propChanged(c,'CurrentHP'); } }); };
const kill0=W.kill; W.kill=function(e,k){ const own=e.pieza, era=e.alive; kill0.call(this,e,k); if(!era) return; if(own&&!e.muda&&e.cae&&vivo(own)) this.mecPct(own,e.cae,'Al caer '+e.name,k); if(e.kind==='Monster'&&e.mec&&e.mec.lanzas) this.quita(e); };
// ---------- Gloria (jefe con Cuerpo titánico) ----------
W.gloria=function(e,c,n){ const t=e.mec.titan; e.glo=e.glo||new Map(); e.glo.set(c,n); for(const q of [c].concat(this.ents.filter(s=>s.summoner===c))){ this.stageStat(q,'gloria','AllDamageTypeAddedRatio',t.dmg*n); if(q===c) this.stageStat(q,'gloria','SPRatioBase',t.err*n); } };
// ---------- enganches ----------
const mon0=W.monster; W.monster=function(o){ const e=mon0.call(this,o); this.mecInit(e,o); return e; };
/** Lo llama el motor al cerrar cada ataque, después de «OnAfterBeingAttacked». */
W.armAll=function(k){ if(k.att.team==='TeamLight') for(const e of k.targets) if(e.arm) this.armHit(e,k.att); };
const np0=W.nextPhase; W.nextPhase=function(e){ np0.call(this,e); if(!e.mec) return; if(e.arm){ e.arm.k=e.arm.n; e.arm.titan=false; } if(e.mec.lanzas){ this.quita(e); e.av=0; e.nT=0; } };
/** Lo que hace el enemigo además de golpear, según la habilidad que acaba de usar. */
W.mecSkill=function(e,k){ const q=e.mec; if(!q||!e.alive) return; const v=q.inv&&q.inv[k]; if(v){ const n=Math.min(v.n,v.max-this.piezas(e).length); for(let i=0;i<n;i++) this.pieza(e,v.p,null,i%2?'der':'izq'); } if(q.titan&&k===q.titan.key){ e.arm.titan=true; e.arm.k=q.titan.n; e.gloT=2; this.team4.filter(c=>c.alive).forEach(c=>this.gloria(e,c,1)); this.rec1({t:'note',v:`${e.name} obtiene Cuerpo titánico (${q.titan.n} capas) y da Gloria a los aliados`}); } };
const su0=W.useSkill; W.useSkill=function(e,k,o){ if(e.kind==='Avatar'){ const s=(e.cfg.sl[k]||{}).SkillType; if(s==='Skill'||s==='Ultra') for(const b of this.ents) if(b.glo&&b.glo.get(e)&&b.glo.get(e)<b.mec.titan.max) this.gloria(b,e,b.glo.get(e)+1); } return su0.call(this,e,k,o); };
const ea0=W.enemyAct; W.enemyAct=function(e){ const dos=(e.rank||0)>=3&&(e.o.lvl||95)>=66; e.oneMore=dos; ea0.call(this,e); if(dos&&e.alive&&!this.over){ if(this.qab.length) this.flushAll(); e.oneMore=false; if(e.alive&&!this.over&&!e.flag('DisableAction')&&!e.broken) ea0.call(this,e); } e.oneMore=false; if(!e.mec||!e.alive) return; if(e.gloT&&--e.gloT===0){ for(const c of e.glo.keys()) this.gloria(e,c,0); }
  if(e.mec.lanzas){ e.nT=(e.nT||0)+1; /* el Otorgador actúa a la mitad de la VEL: turno por medio */ if(e.nT%2===1){ if(e.phase===1||e.nT%4===1) this.lanzas(e); else this.quita(e); } } };
const tu0=W.turnOf; W.turnOf=function(e){ const r=tu0.call(this,e); if(e.kind==='Monster'&&e.arm&&!this.over) this.armBack(e); return r; };
/* Corrosión de la Voracidad (evento 4.8): el equipo recibe «ayuda de Aha» y el jefe de la última oleada, el estado de Voracidad. Los valores son los de MazeBuff 3034001-3034013 y los efectos, los guiones MCommon_Gluttony_* del juego. */
M.CORRO={salas:{'1037-moc-3':{nivel:3,ayuda:3}}, /* salas que en la partida grabada del usuario salían corroídas */ boss:{1:[0.4,0.1,1,1,0.2],2:[0.4,0.2,1,1,0.35],3:[0.65,0.3,0.5,1,0.5],4:[0.8,0.4,0.5,1,0.65]},buff:{1:[150,120,300,0,0.15],2:[150,120,300,8,0.15],3:[300,240,600,12,0.3]}};
const CK=['MDF_Param1','~419913437','~1985997378','~1582712851','~-1146170504']; /* Param1-5, algunos sin nombre en los datos */ W.corroe=function(e){ const c=this.cfg&&this.cfg.corro; if(!c||e._corro||!this.P.mod.MCommon_Gluttony_LV3) return; const put=(n,p)=>{ const d={}; p.forEach((v,i)=>{ d['MDF_Param'+(i+1)]=v; d[CK[i]]=v; }); e._corro=true; this.addMod({w:this,c:this.level,o:e,m:null,a:null,T:null,p:e,tg:[e]},e,n,{dyn:d}); };
  if((e.team==='TeamLight'||e===this.aha)&&(e.kind==='Avatar'||e.kind==='Servant'||e===this.aha)&&M.CORRO.buff[c.ayuda]){ const full=e.hp>=e.prop('MaxHP')-1; put('MCommon_Gluttony_BUFF_LV'+c.ayuda,M.CORRO.buff[c.ayuda]); if(full) e.hp=e.prop('MaxHP'); }
  else if(e.kind==='Monster'&&M.CORRO.boss[c.nivel]&&this.wave===this.waves&&!this.act&&(e.rank||0)>=4) put('MCommon_Gluttony_LV'+c.nivel,M.CORRO.boss[c.nivel]); };
const ah0=W.ahaInit; W.ahaInit=function(e){ const r=ah0.call(this,e); this.corroe(e); return r; }; /* la barra de Aha también gana los 12 de VEL (medido: 58 de VA) */
const li0=W.listen; W.listen=function(ev,o){ if(ev==='OnListenCharacterCreate'&&o&&o.p) this.corroe(o.p); return li0.apply(this,arguments); };
})(typeof window!=='undefined'?window:globalThis);
