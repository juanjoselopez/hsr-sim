
// Plantillas de reliquias, escenario desde endgame.json y valores por defecto de equipo.
(function(G){
const MAIN = { // valores +15 de reliquias 5★ (RelicMainAffixConfig)
  head:{hpFlat:705.6}, hands:{atkFlat:352.8},
  body:{atkPct:0.432,hpPct:0.432,defPct:0.54,cr:0.324,cd:0.648,heal:0.3456,ehr:0.432},
  feet:{atkPct:0.432,hpPct:0.432,defPct:0.54,spdFlat:25.032},
  sphere:{atkPct:0.432,hpPct:0.432,defPct:0.54,dmg_elem:0.3888},
  rope:{be:0.648,err:0.1944,atkPct:0.432,hpPct:0.432,defPct:0.54},
};
const SUB_ROLL = {hpFlat:42.34,atkFlat:21.17,defFlat:21.17,hpPct:0.0432,atkPct:0.0432,defPct:0.054,spdFlat:2.6,cr:0.0324,cd:0.0648,ehr:0.0432,effRes:0.0432,be:0.0648}; // tirada media
const TEMPLATES = {
  crit:   {label:'DPS crítico', main:{body:'cd',feet:'spdFlat',sphere:'dmg_elem',rope:'atkPct'}, subs:{cr:7,cd:7,spdFlat:3,atkPct:3}},
  critCR: {label:'DPS crítico (cuerpo Prob. CRIT)', main:{body:'cr',feet:'spdFlat',sphere:'dmg_elem',rope:'atkPct'}, subs:{cr:4,cd:10,spdFlat:3,atkPct:3}},
  hpcrit: {label:'DPS crítico que escala con HP', main:{body:'cd',feet:'spdFlat',sphere:'dmg_elem',rope:'hpPct'}, subs:{cr:7,cd:7,spdFlat:3,hpPct:3}},
  defcrit:{label:'Escala con DEF', main:{body:'cr',feet:'spdFlat',sphere:'dmg_elem',rope:'defPct'}, subs:{cr:5,cd:7,spdFlat:4,defPct:4}},
  breakB: {label:'Ruptura', main:{body:'atkPct',feet:'spdFlat',sphere:'atkPct',rope:'be'}, subs:{be:8,spdFlat:6,atkPct:3}},
  support:{label:'Apoyo VEL / energía', main:{body:'hpPct',feet:'spdFlat',sphere:'hpPct',rope:'err'}, subs:{spdFlat:9,hpPct:4,effRes:3,defPct:2}},
  supportATK:{label:'Apoyo que escala con ATK', main:{body:'atkPct',feet:'spdFlat',sphere:'atkPct',rope:'err'}, subs:{spdFlat:7,atkPct:6,cr:4,cd:2}},
  supportCD:{label:'Apoyo de DMG CRIT (Sparkle/Sunday)', main:{body:'cd',feet:'spdFlat',sphere:'hpPct',rope:'err'}, subs:{cd:9,spdFlat:7,hpPct:2}},
  debuff: {label:'Nihilidad (Prob. Efecto)', main:{body:'ehr',feet:'spdFlat',sphere:'hpPct',rope:'err'}, subs:{ehr:5,spdFlat:8,hpPct:3}},
  elation:{label:'Exultación (crítico + VEL)', main:{body:'cd',feet:'spdFlat',sphere:'dmg_elem',rope:'atkPct'}, subs:{cr:6,cd:6,spdFlat:6,atkPct:2}},
};
function relicStats(tpl, elem){
  const t=TEMPLATES[tpl]||TEMPLATES.crit; const out={};
  const add=(k,v)=>{ if(k==='dmg_elem') k='dmg_'+elem; out[k]=(out[k]||0)+v; };
  add('hpFlat',MAIN.head.hpFlat); add('atkFlat',MAIN.hands.atkFlat);
  for(const slot in t.main){ const k=t.main[slot]; add(k, MAIN[slot][k]); }
  for(const k in t.subs) add(k, SUB_ROLL[k]*t.subs[k]);
  return out;
}
// Ajustes por personaje cuando la heurística por vía/rol no basta (se pueden ampliar)
const CHAR_PREF={'Acheron':{tpl:'crit',r:'Pioneer Diver of Dead Waters',p:'Izumo Gensei and Takama Divine Realm'},
  'Black Swan':{tpl:'debuff',r:'Prisoner in Deep Confinement',p:'Firmament Frontline: Glamoth'},'Kafka':{tpl:'debuff',r:'Prisoner in Deep Confinement',p:'Firmament Frontline: Glamoth'},
  'Jing Yuan':{tpl:'crit',r:'The Ashblazing Grand Duke',p:'Inert Salsotto'},'Ellen':{tpl:'critCR',r:'The Edacious Heretic',p:'Rutilant Arena',lc:'No Shifts on Rainy Days'},'Astra Yao':{tpl:'supportATK',r:'The Edacious Heretic',p:'Sprightly Vonwacq',lc:'Shine Bright Like Her'},'Dan Heng • Imbibitor Lunae':{tpl:'crit',r:'Wastelander of Banditry Desert',p:'Rutilant Arena'}};
function defaultTemplate(c){ if(CHAR_PREF[c.name]&&CHAR_PREF[c.name].tpl) return CHAR_PREF[c.name].tpl;
  const basic=c.skills.find(s=>s.type==='Normal'); const sc=basic&&basic.ops&&basic.ops[0]?basic.ops[0].scale:'atk';
  if(c.path==='Elation') return 'elation';
  if(['Harmony'].includes(c.path)) return /CRIT DMG/.test(JSON.stringify(c.skills.map(s=>s.desc)))&&/Sparkle|Sunday|Bronya/.test(c.name)?'supportCD':'support';
  if(c.path==='Abundance'||c.path==='Preservation') return sc==='def'?'defcrit':'support';
  if(c.path==='Nihility' && !/DoT|Shock|Burn|Arcana/.test(c.tags.join(' '))) return 'debuff';
  if(c.tags.includes('Ruptura / Superruptura') && /Firefly|Boothill|Rappa|Trailblazer • Harmony/.test(c.name)) return 'breakB';
  if(sc==='hp') return 'hpcrit'; if(sc==='def') return 'defcrit';
  return 'crit';
}
function defaultLC(c, LCS){
  const pl=(CHAR_PREF[c.name]||{}).lc, pr=pl&&LCS.find(l=>l.name===pl); if(pr) return pr.id;
  const sc=defaultTemplate(c)==='hpcrit'?'hp':'atk';
  const list=LCS.filter(l=>l.path===c.path&&l.rarity===5).sort((a,b)=>(b.base[sc]||0)-(a.base[sc]||0));
  return list[0]?list[0].id:null;
}
// Escenario desde endgame.json
function listScenarios(endgame){
  const out=[]; const M={moc:'Memoria del Caos',pf:'Ficción Pura',as:'Sombra Apocalíptica',aa:'Arbitraje de Anomalías'};
  const node={1:'Nodo 1',2:'Nodo 2',3:'Starward'};
  for(const mode of ['moc','pf','as']){ (endgame.modes[mode]||[]).forEach((g,gi)=>{ g.nodes.forEach((n,ni)=>out.push({key:`${mode}:${gi}:${ni}`,label:`${M[mode]} · ${g.nameEs||g.name} · ${node[n.half]||'Nodo '+n.half}`,mode,group:g,node:n,cycles:g.cycles,buff:n.half===3&&g.starwardBuff?g.starwardBuff:g.buff,current:gi===0})); }); }
  (endgame.modes.aa||[]).forEach((g,gi)=>g.levels.forEach((l,li)=>out.push({key:`aa:${gi}:${li}`,label:`${M.aa} · ${g.nameEs||g.name} · ${l.name}`,mode:'aa',group:g,node:l.nodes[0],cycles:l.boss?10:5,buff:l.tags&&l.tags[0],tags:l.tags,current:gi===0})));
  return out;
}
function scenarioFrom(entry, overrides){
  const waves=JSON.parse(JSON.stringify(entry.node.waves));
  if(overrides) overrides(waves);
  return {name:entry.label, mode:entry.mode, cycles:entry.cycles, waves, buff:entry.buff};
}
// ---- Builds: reliquias por pieza principal + secundarias (valores totales)
const SUBKEYS=[['cr','sub_prob_crit','Prob. CRIT',true],['cd','sub_dmg_crit','DMG CRIT',true],['spdFlat','sub_vel','VEL',false],['atkPct','sub_atk_pct','ATK %',true],['hpPct','sub_hp_pct','HP %',true],['defPct','sub_def_pct','DEF %',true],
  ['atkFlat','sub_atk','ATK plano',false],['hpFlat','sub_hp','HP plano',false],['defFlat','sub_def','DEF plano',false],['be','sub_ef_ruptura','Ef. Ruptura',true],['ehr','sub_prob_efecto','Prob. Efecto',true],['effRes','sub_res_efecto','RES Efecto',true]];
const MAIN_OPTS={body:['cr','cd','atkPct','hpPct','defPct','ehr','heal'],feet:['spdFlat','atkPct','hpPct','defPct'],sphere:['dmg_elem','atkPct','hpPct','defPct'],rope:['atkPct','err','be','hpPct','defPct']};
const MAIN_LABEL={cr:'Prob. CRIT',cd:'DMG CRIT',atkPct:'ATK %',hpPct:'HP %',defPct:'DEF %',ehr:'Prob. Efecto',heal:'Curación',spdFlat:'VEL',dmg_elem:'DMG elemental',err:'Regen. Energía',be:'Ef. Ruptura'};
// Sets por defecto: elige por texto del efecto (sirve para sets nuevos sin tocar código)
const SET_PREF={ // nombres preferidos por plantilla; si no existen se usa la búsqueda por texto
  breakB:{r:['Iron Cavalry Against the Scourge','Thief of Shooting Meteor'],p:['Talia: Kingdom of Banditry','Forge of the Kalpagni Lantern']},
  support:{r:['Messenger Traversing Hackerspace'],p:['Broken Keel','Penacony, Land of the Dreams','Lushaka, the Sunken Seas']},
  supportCD:{r:['Messenger Traversing Hackerspace'],p:['Broken Keel','Sprightly Vonwacq']},
  debuff:{r:['Messenger Traversing Hackerspace','Pioneer Diver of Dead Waters'],p:['Pan-Cosmic Commercial Enterprise','Broken Keel']},
  defcrit:{r:['Knight of Purity Palace'],p:['Belobog of the Architects','Broken Keel']},
  crit:{p:['Rutilant Arena','Inert Salsotto','Space Sealing Station']}, critCR:{p:['Rutilant Arena','Space Sealing Station']}, hpcrit:{p:['Bone Collection\'s Serene Demesne','Rutilant Arena']}};
function defaultSets(c,tpl,SETS){
  const L=(SETS||[]).filter(x=>!x.planar), P=(SETS||[]).filter(x=>x.planar);
  const byName=(list,names)=>{ for(const n of names||[]){ const x=list.find(s=>s.name===n); if(x) return x; } return null; };
  const txt=x=>(Array.isArray(x.desc)?x.desc.join(' '):String(x.desc||''));
  const score=(x)=>{ const t=txt(x); let v=0; const el=c.element==='Lightning'?'Lightning':c.element;
    if(new RegExp(el+' DMG','i').test(t)) v+=5; if(c.path==='Elation'&&/Elation/i.test(t)) v+=6; if(c.path==='Remembrance'&&/memosprite/i.test(t)) v+=4;
    if(/CRIT/i.test(t)&&!/support|debuff/.test(tpl)) v+=1; if(tpl==='breakB'&&/Break Effect/i.test(t)) v+=4; if(c.path==='Abundance'&&/Outgoing Healing/i.test(t)) v+=4; return v; };
  const best=list=>list.map(x=>[score(x),x]).sort((a,b)=>b[0]-a[0])[0];
  const cp=CHAR_PREF[c.name]||{}; const pref=SET_PREF[tpl]||{}; let r=byName(L,cp.r?[cp.r]:pref.r); if(!r||(c.path==='Elation'||c.path==='Remembrance')){ const b=best(L); if(b&&b[0]>0) r=b[1]; }
  let p=byName(P,cp.p?[cp.p]:pref.p); if(cp.r||cp.p) return {setA:r?r.id:null,planar:p?p.id:null}; if(c.path==='Elation'||c.path==='Remembrance'){ const b=best(P); if(b&&b[0]>=4) p=b[1]; }
  return {setA:r?r.id:null,planar:p?p.id:null}; }
// Columnas opcionales. Las plantillas anteriores conservan el nivel máximo.
const LEVELS=[['basic','nivel_basico','Básico',6],['skill','nivel_habilidad','Habilidad',10],
  ['ult','nivel_definitiva','Definitiva',10],['talent','nivel_talento','Talento',10]];
function levelsOf(row){
  const lv={};
  for(const [key,col,label,max] of LEVELS){
    const v=row[col];
    if(v==null||v==='') continue;
    if(!Number.isInteger(+v)||+v<1||+v>max) throw new Error('Nivel base de '+label+' fuera de rango (1–'+max+')');
    lv[key]=+v;
  }
  return lv;
}
function slotFromTemplate(c,tpl,LCS,SETS){ const ds=defaultSets(c,tpl,SETS); const t=TEMPLATES[tpl]||TEMPLATES.crit; const subs={}; for(const k in t.subs) subs[k]=+(SUB_ROLL[k]*t.subs[k]).toFixed(4);
  return {id:c.id,lv:{},eid:0,enhanced:false,lc:defaultLC(c,LCS||[]),lcS:1,relicMode:'4',setA:ds.setA,setB:null,planar:ds.planar,main:Object.assign({},t.main),subs,extraElation:0,buildId:null}; }
function relicsFromSlot(s,elem){ const out={}; const add=(k,v)=>{ if(!v) return; if(k==='dmg_elem') k='dmg_'+elem; out[k]=(out[k]||0)+v; };
  add('hpFlat',MAIN.head.hpFlat); add('atkFlat',MAIN.hands.atkFlat);
  for(const slot of ['body','feet','sphere','rope']){ const k=s.main&&s.main[slot]; if(k&&MAIN[slot][k]!==undefined) add(k,MAIN[slot][k]); }
  for(const k in (s.subs||{})) add(k,+s.subs[k]||0);
  if(s.extraElation) add('elation',s.extraElation);
  for(const k in (s.adj||{})) add(k,s.adj[k]);
  return out; }
function cfgFromSlot(s,c){ const relic4=s.relicMode==='4'?s.setA:null; const relic2=s.relicMode==='2+2'?[s.setA,s.setB].filter(Boolean):[];
  return {id:s.id,lv:{...s.lv},eid:s.eid||0,ex:!!s.ex,enhanced:!!s.enhanced,lc:s.lc,lcS:s.lcS||1,relic4,relic2,planar:s.planar,relics:relicsFromSlot(s,c.element),carry:!!s.carry}; }
function slotFromBuild(b){ const subs={}; SUBKEYS.forEach(([k,col])=>{ if(b[col]!=null&&b[col]!=='') subs[k]=+b[col]; });
  return {id:String(b.personaje_id),lv:levelsOf(b),eid:+b.eidolon||0,ex:!!+b.ex,enhanced:!!+b.mejorado,lc:b.cono_id?String(b.cono_id):null,lcS:+b.superposicion||1,relicMode:b.modo_reliquias==='2+2'?'2+2':'4',
    setA:b.set_a?String(b.set_a):null,setB:b.set_b?String(b.set_b):null,planar:b.planar?String(b.planar):null,main:{body:b.cuerpo||'cd',feet:b.pies||'spdFlat',sphere:b.esfera||'dmg_elem',rope:b.cuerda||'atkPct'},subs,extraElation:+b.extra_exultacion||0,buildId:b.build_id}; }
function buildFromSlot(s,id,name,charName,mine){ const b={build_id:id,nombre:name,personaje_id:s.id,personaje:charName,mi_build:mine?1:0,eidolon:s.eid||0,ex:s.ex?1:0,mejorado:s.enhanced?1:0,cono_id:s.lc||null,superposicion:s.lcS||1,modo_reliquias:s.relicMode||'4',set_a:s.setA||null,set_b:s.relicMode==='2+2'?(s.setB||null):null,planar:s.planar||null,
    cuerpo:s.main.body,pies:s.main.feet,esfera:s.main.sphere,cuerda:s.main.rope,extra_exultacion:s.extraElation||0};
  for(const [key,col] of LEVELS) b[col]=s.lv?.[key]??null;
  SUBKEYS.forEach(([k,col])=>{ b[col]=s.subs&&s.subs[k]?+s.subs[k]:null; }); return b; }

// ---------- Importar desde Enka.Network (JSON de https://enka.network/api/profile/<usuario>/hoyos/<id>/builds/ o de /api/hsr/uid/<UID>)
const ENKA_MAIN={CriticalDamageBase:'cd',CriticalChanceBase:'cr',AttackAddedRatio:'atkPct',HPAddedRatio:'hpPct',DefenceAddedRatio:'defPct',SpeedDelta:'spdFlat',HealRatioBase:'heal',StatusProbabilityBase:'ehr',
  BreakDamageAddedRatioBase:'be',SPRatioBase:'err',PhysicalAddedRatio:'dmg_elem',FireAddedRatio:'dmg_elem',IceAddedRatio:'dmg_elem',ThunderAddedRatio:'dmg_elem',WindAddedRatio:'dmg_elem',QuantumAddedRatio:'dmg_elem',ImaginaryAddedRatio:'dmg_elem'};
const ENKA_SUB={CriticalChance:'cr',CriticalDamage:'cd',SpeedDelta:'spdFlat',AttackAddedRatio:'atkPct',HPAddedRatio:'hpPct',DefenceAddedRatio:'defPct',AttackDelta:'atkFlat',HPDelta:'hpFlat',DefenceDelta:'defFlat',BreakDamageAddedRatio:'be',StatusProbability:'ehr',StatusResistance:'effRes'};
const SLOT_BY_TYPE={3:'body',4:'feet',5:'sphere',6:'rope'};
// Devuelve [{row, warnings}] con filas de la hoja Builds. a = avatar_data (o un personaje de avatarDetailList)
function buildFromEnkaAvatar(a,opts){ opts=opts||{}; const warn=[]; const id=String(a.avatarId);
  const subs={}; const main={body:'cd',feet:'spdFlat',sphere:'dmg_elem',rope:'atkPct'}; const relicSets={}, planarSets={};
  for(const r of a.relicList||[]){ const props=(r._flat&&r._flat.props)||[]; const setId=String((r._flat&&r._flat.setID)||Math.floor(r.tid/10)%1000);
    if(r.type<=4) relicSets[setId]=(relicSets[setId]||0)+1; else planarSets[setId]=(planarSets[setId]||0)+1;
    if(!props.length){ warn.push(`Reliquia ${r.tid} sin estadísticas calculadas (_flat); se omitió`); continue; }
    const [m,...ss]=props; const slot=SLOT_BY_TYPE[r.type];
    if(slot){ const k=ENKA_MAIN[m.type]; if(k&&MAIN_OPTS[slot].includes(k)) main[slot]=k; else warn.push(`Principal no reconocida en ${slot}: ${m.type}`); }
    for(const x of ss){ const k=ENKA_SUB[x.type]; if(k) subs[k]=(subs[k]||0)+x.value; else warn.push(`Secundaria no reconocida: ${x.type}`); } }
  const rs=Object.entries(relicSets).sort((x,y)=>y[1]-x[1]); const ps=Object.entries(planarSets).sort((x,y)=>y[1]-x[1]);
  // Con tres piezas solo se activa el bono de dos. Una pieza suelta no da bono.
  const sets=rs.filter(([,n])=>n>=2), mode=sets[0]?.[1]===4?'4':'2+2';
  if((a.relicList||[]).length!==6) warn.push('Equipo incompleto. Se suponen las principales de las piezas ausentes.');
  if(a.level&&a.level!==80||a.equipment?.level&&a.equipment.level!==80) warn.push('Las estadísticas base se calculan a nivel 80.');
  const eq=a.equipment||{}; const row={build_id:opts.buildId||`enka-${id}-${opts.tag||Date.now().toString(36)}`,nombre:opts.name||`${opts.charName||id} · Enka`,personaje_id:id,personaje:opts.charName||'',mi_build:opts.mine?1:0,
    eidolon:a.rank||0,ex:(a.exRankList&&a.exRankList.length)?1:0,mejorado:a.enhancedId||a._enhanced?1:0,cono_id:eq.tid?String(eq.tid):null,superposicion:eq.rank||1,modo_reliquias:mode,
    set_a:sets[0]?.[0]||null,set_b:sets[1]?.[0]||null,planar:ps[0]?.[1]>=2?ps[0][0]:null,cuerpo:main.body,pies:main.feet,esfera:main.sphere,cuerda:main.rope,extra_exultacion:0,
    notas:`Importada de Enka.Network${opts.source?' ('+opts.source+')':''}. Nivel ${a.level||80}, rastros ${(a.skillTreeList||[]).filter(t=>t.pointId%1000<=7).map(t=>t.level).join('/')}.`};
  // El orden en skillTreeList no es significativo. Se identifica el punto
  // del personaje por su ID, también para el árbol mejorado.
  for(const t of a.skillTreeList||[]){
    const i=Number(t.pointId)%1000-1;
    if(!LEVELS[i]) continue;
    const [,col,label,max]=LEVELS[i], value=Number(t.level);
    if(Number.isInteger(value)&&value>=1&&value<=max) row[col]=value;
    else warn.push('Nivel base no reconocido para '+label+'. Se supone '+max+'.');
  }
  SUBKEYS.forEach(([k,col])=>{ row[col]=subs[k]?+subs[k].toFixed(5):null; });
  return {row,warn}; }
function buildsFromEnka(json,charName){ // acepta la respuesta de builds (por personaje) o la de UID (detailInfo.avatarDetailList)
  const out=[]; if(json&&json.detailInfo){ const L=[...(json.detailInfo.avatarDetailList||[]),...(json.detailInfo.assistAvatarList||[])]; const seen=new Set(); L.forEach(a=>{ if(seen.has(a.avatarId)) return; seen.add(a.avatarId); out.push(Object.assign(buildFromEnkaAvatar(a,{charName:charName&&charName(String(a.avatarId)),name:`${(charName&&charName(String(a.avatarId)))||a.avatarId} · Enka`,source:'UID '+(json.uid||json.detailInfo.uid||'sin número'),tag:json.uid||json.detailInfo.uid?'u'+(json.uid||json.detailInfo.uid):undefined}),{label:'vitrina'})); }); return out; }
  for(const [aid,list] of Object.entries(json||{})) for(const b of (Array.isArray(list)?list:[])) if(b.avatar_data) out.push(Object.assign(buildFromEnkaAvatar(b.avatar_data,{charName:charName&&charName(String(aid)),buildId:'enka-'+b.id,name:`${(charName&&charName(String(aid)))||aid} · Enka${b.name?' · '+b.name:''}${b.live?' (actual)':''}`,source:`${b.owner||''} #${b.id}`,mine:false}),{label:b.live?'actual':(b.name||'guardada'),enkaId:b.id})); 
  return out; }

const API={LEVELS,levelsOf,buildFromEnkaAvatar,buildsFromEnka,defaultSets,relicStats,TEMPLATES,defaultTemplate,defaultLC,listScenarios,scenarioFrom,MAIN,SUB_ROLL,SUBKEYS,MAIN_OPTS,MAIN_LABEL,slotFromTemplate,relicsFromSlot,cfgFromSlot,slotFromBuild,buildFromSlot};
if(typeof module!=='undefined') module.exports=API; else G.HSRB=API;
})(typeof window!=='undefined'?window:globalThis);

