
// =====================================================================
//  Excel de la simulación (ExcelJS): visual, con fórmulas editables
// =====================================================================
(function(G){
const F='Calibri';
const C={title:'FF5B3FA8',ink:'FF2F3550',mut:'FF6B7194',head:'FFE3DCF5',band:'FFF6F4FC',input:'FFFFF2CC',out:'FFDDF2E6',enemy:'FFF8E3E6',line:'FFD0D4E0'};
const SLOT=['FFDCE8F5','FFDDF2E6','FFF8E3D3','FFF5DCE7'];
const ES_EL={Physical:'Físico',Fire:'Fuego',Ice:'Hielo',Lightning:'Rayo',Wind:'Viento',Quantum:'Cuántico',Imaginary:'Imaginario'};
const CAT_ES={basic:'Básico',skill:'Habilidad',ult:'Definitiva',fua:'Seguimiento',dot:'DoT',break:'Ruptura',superbreak:'Superruptura',extra:'Adicional',elation:'Exultación',elationSkill:'Hab. Exultación',memo:'Mnemoduende',true:'Verdadero',technique:'Técnica',assist:'Asistencia'};
const border={top:{style:'thin',color:{argb:C.line}},bottom:{style:'thin',color:{argb:C.line}},left:{style:'thin',color:{argb:C.line}},right:{style:'thin',color:{argb:C.line}}};
const fill=a=>({type:'pattern',pattern:'solid',fgColor:{argb:a}});
function title(ws,text,sub){ ws.getCell('A1').value=text; ws.getCell('A1').font={name:F,size:18,bold:true,color:{argb:C.title}}; if(sub){ ws.getCell('A2').value=sub; ws.getCell('A2').font={name:F,size:11,color:{argb:C.mut}}; } }
function header(ws,row,cols,startCol=1){ cols.forEach((h,i)=>{ const c=ws.getCell(row,startCol+i); c.value=h; c.font={name:F,bold:true,color:{argb:C.ink}}; c.fill=fill(C.head); c.border=border; c.alignment={vertical:'middle',wrapText:true}; }); ws.getRow(row).height=28; }
function cell(ws,r,c,v,o={}){ const x=ws.getCell(r,c); x.value=v; x.font=Object.assign({name:F,size:10,color:{argb:C.ink}},o.font||{}); if(o.fill) x.fill=fill(o.fill); if(o.fmt) x.numFmt=o.fmt; if(o.border!==false) x.border=border; if(o.wrap) x.alignment={wrapText:true,vertical:'top'}; return x; }
const f=(formula,result)=>({formula,result});
const colL=n=>{ let s=''; while(n>0){ const m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=Math.floor((n-1)/26); } return s; };

// desglose de estadísticas por fuente (mismo cálculo que el motor)
function breakdown(cfg){
  const H=G.HSR, DB=H.DB, c=DB.chars[cfg.id], lc=cfg.lc?DB.lcs[cfg.lc]:null, S=cfg.lcS||1;
  const src={trace:{},lc:{},sets:{},relic:{}}; const add=(o,list)=>(list||[]).forEach(p=>{ const k=H.PROP[p.type]; if(k) o[k]=(o[k]||0)+p.value; });
  for(const k in c.traceStats) add(src.trace,[{type:k,value:c.traceStats[k]}]);
  if(lc&&lc.path===c.path&&lc.props&&lc.props[S-1]) add(src.lc,lc.props[S-1]);
  H.setPieces(cfg).forEach(({id,n})=>{ const st=DB.sets[id]; if(!st||!st.props) return; if(n>=2) add(src.sets,st.props[0]); if(n>=4) add(src.sets,st.props[1]); });
  for(const k in (cfg.relics||{})) src.relic[k]=(src.relic[k]||0)+cfg.relics[k];
  return {c,lc,src,base:{hp:c.base.hp,atk:c.base.atk,def:c.base.def,spd:c.base.spd,cr:c.base.cr,cd:c.base.cd},lcBase:lc?lc.base:{hp:0,atk:0,def:0}};
}

async function exportSimulation(L,recs){
  const planName={rapida:'Plan inicial',segura:'Plan multisemilla',general1:'Alternativa 1',general2:'Alternativa 2'};
  const {setup,o,det,sample,slots}=L; const H=G.HSR;
  const wb=new G.ExcelJS.Workbook(); wb.creator='Simulador HSR'; wb.created=new Date();
  const team=det.team; const names=team.map(t=>t.name);
  const sheets={res:wb.addWorksheet('Resumen',{properties:{tabColor:{argb:'FFB9A6FF'}}}), sec:wb.addWorksheet('Secuencia',{properties:{tabColor:{argb:'FFF5DCE7'}},views:[{state:'frozen',ySplit:5}]}), gui:wb.addWorksheet('Guion de la run',{properties:{tabColor:{argb:'FFFFE8B8'}},views:[{state:'frozen',ySplit:4}]}), bld:wb.addWorksheet('Builds',{properties:{tabColor:{argb:'FFDDF2E6'}}}),
    ene:wb.addWorksheet('Enemigos',{properties:{tabColor:{argb:'FFF8E3E6'}}}), ord:wb.addWorksheet('Orden de acción',{properties:{tabColor:{argb:'FFFFF2CC'}}}),
    tl:wb.addWorksheet('Línea de tiempo',{properties:{tabColor:{argb:'FFDCE8F5'}},views:[{state:'frozen',ySplit:3}]}), dmg:wb.addWorksheet('Daño',{properties:{tabColor:{argb:'FFF5DCE7'}}}),
    frm:wb.addWorksheet('Fórmulas',{properties:{tabColor:{argb:'FFE3DCF5'}}}), rec:wb.addWorksheet('Recomendaciones',{properties:{tabColor:{argb:'FFDDEFF0'}}})};

  // ---------- Línea de tiempo (primero: otras hojas la referencian)
  const tl=sheets.tl; title(tl,'Línea de tiempo de la simulación',setup.scenario.name);
  const TLH=['# Acción','VA','Ciclo','Tipo','Actor','Acción','Fuente','Objetivo','Categoría','Daño','Acumulado','Detalle'];
  header(tl,3,TLH); [9,8,7,12,22,40,34,24,14,13,14,50].forEach((w,i)=>tl.getColumn(i+1).width=w);
  let r=4; const slotOf=n=>names.indexOf(n);
  for(const a of det.actions){
    const actor=a.actor||'—'; const si=slotOf(actor); const rowFill=a.kind==='enemy'?C.enemy:si>=0?SLOT[si]:C.band;
    const put=(tipo,act,fuente,obj,cat,dmg,det_)=>{ [a.n,a.t,a.c,tipo,act===null?actor:act,a.title,fuente||'',obj||'',cat||'',dmg===undefined?null:dmg,null,det_||''].forEach((v,i)=>cell(tl,r,i+1,v,{fill:rowFill,fmt:i===9||i===10?'#,##0':i===1?'0.0':undefined}));
      tl.getCell(r,11).value=f(`SUM($J$4:J${r})`); r++; };
    put('Acción',null,'','','',undefined,'');
    for(const l of a.lines){
      if(l.type==='dmg') Object.entries(l.targets).forEach(([t,v],ti)=>put('Daño',l.owner||l.src,l.label+(l.trig?` (activado por ${l.trig})`:''),t,CAT_ES[l.cat]||l.cat,Math.round(v),[l.owner?`${l.src} (mnemoduende)`:'',ti===0&&l.trace?'Golpe más grande: '+l.trace.map(([k,x])=>`${k} ${Math.abs(x)>=100?Math.round(x).toLocaleString('es-CL'):(+x).toFixed(3)}`).join(' × '):''].filter(Boolean).join(' · ')));
      else if(l.type==='buff') put('Buff',l.src,l.desc,l.target,'','',l.turns);
      else if(l.type==='debuff') put('Debuff',l.src,l.desc,l.target,'','',l.turns);
      else if(l.type==='implant') put('Debilidad',l.src,`Implanta ${ES_EL[l.elem]||l.elem}`,l.target,'','',`${l.turns} turno(s)`);
      else if(l.type==='break') put('Ruptura',l.src,l.effect,l.target,'','','');
      else if(l.type==='kill') put('Derrota',l.by,'',l.target,'','','');
      else if(l.type==='punch') put('Chistes',l.src,`+${l.n} (pozo ${l.total})`,'','','','');
      else put('Nota',null,'','','','',l.text||'');
    }
  }
  const tlLast=r-1;
  tl.addConditionalFormatting({ref:`J4:J${tlLast}`,rules:[{type:'dataBar',cfvo:[{type:'min'},{type:'max'}],color:{argb:'FFB9A6FF'},gradient:true}]});
  tl.autoFilter={from:{row:3,column:1},to:{row:3,column:TLH.length}};
  const TL=`'Línea de tiempo'`;

  // ---------- Builds con fórmulas
  const b=sheets.bld; title(b,'Builds del equipo','Estadísticas finales calculadas con fórmulas: (base personaje + base cono) × (1 + % rastros + % cono + % sets + % reliquias) + planos. Edita las celdas amarillas.');
  [16,14,12,12,12,12,12,12,13,14,30].forEach((w,i)=>b.getColumn(i+1).width=w);
  const STAT=[['HP','hp','hpPct','hpFlat'],['ATK','atk','atkPct','atkFlat'],['DEF','def','defPct','defFlat'],['VEL','spd','spdPct','spdFlat'],['Prob. CRIT','cr','cr',null],['DMG CRIT','cd','cd',null],['Ef. Ruptura',null,'be',null],['Prob. Efecto',null,'ehr',null],['Regen. Energía',null,'err',null],['Exultación',null,'elation',null],['DMG elemental',null,'dmg_',null]];
  const spdCell={}; let br=4;
  setup.team.forEach((cfg,i)=>{ const bd=breakdown(cfg); const c=bd.c; const s=slots[i]; const t=team[i];
    const lc=bd.lc; const sa=s.setA&&H.DB.sets[s.setA], sb=s.setB&&H.DB.sets[s.setB], pl=s.planar&&H.DB.sets[s.planar];
    b.mergeCells(br,1,br,11); cell(b,br,1,`${i+1}. ${c.name}  ·  ${ES_EL[c.element]}  ·  E${cfg.eid||0}${cfg.ex?' + EX (afinidad)':''}${cfg.enhanced?' (kit mejorado)':''}${cfg.carry?'  ·  DPS principal':''}`,{font:{bold:true,size:12,color:{argb:C.title}},fill:SLOT[i]}); br++;
    cell(b,br,1,'Cono',{font:{bold:true}}); cell(b,br,2,lc?`${lc.nameEs||lc.name} S${cfg.lcS||1}`:'—'); b.mergeCells(br,2,br,5);
    cell(b,br,6,'Reliquias',{font:{bold:true}}); cell(b,br,7,sa?`${sa.nameEs||sa.name} ${s.relicMode==='2+2'?'(2) + '+(sb?(sb.nameEs||sb.name)+' (2)':'—'):'(4)'}`:'—'); b.mergeCells(br,7,br,11); br++;
    cell(b,br,1,'Ornamento',{font:{bold:true}}); cell(b,br,2,pl?(pl.nameEs||pl.name):'—'); b.mergeCells(br,2,br,5);
    cell(b,br,6,'Principales',{font:{bold:true}}); cell(b,br,7,`Cuerpo ${s.main.body} · Pies ${s.main.feet} · Esfera ${s.main.sphere} · Cuerda ${s.main.rope}`); b.mergeCells(br,7,br,11); br++;
    header(b,br,['Estadística','Base personaje','Base cono','% Rastros','% Cono','% Sets','% Reliquias','Plano reliquias','Final (fórmula)','Simulador*','Nota']); br++;
    STAT.forEach(([lab,bk,pk,fk])=>{ const key=pk==='dmg_'?'dmg_'+c.element:pk; const isPct=!bk||bk==='cr'||bk==='cd';
      const baseV=bk?(bd.base[bk]||0):0; const lcV=(bk&&bd.lcBase[bk])||0; const v=k=>(bd.src.trace[k]||0);
      cell(b,br,1,lab,{font:{bold:true}});
      cell(b,br,2,baseV,{fmt:isPct?'0.0%':'#,##0.0',fill:C.input}); cell(b,br,3,lcV,{fmt:'#,##0.0',fill:C.input});
      cell(b,br,4,bd.src.trace[key]||0,{fmt:bk==='spd'&&!pk?'0':'0.0%',fill:C.input}); cell(b,br,5,bd.src.lc[key]||0,{fmt:'0.0%',fill:C.input}); cell(b,br,6,bd.src.sets[key]||0,{fmt:'0.0%',fill:C.input}); cell(b,br,7,bd.src.relic[key]||0,{fmt:'0.0%',fill:C.input});
      const flatTotal=fk?((bd.src.relic[fk]||0)+(bd.src.trace[fk]||0)+(bd.src.sets[fk]||0)+(bd.src.lc[fk]||0)):0; cell(b,br,8,flatTotal,{fmt:'#,##0.0',fill:C.input});
      const R=br; let formula, res;
      if(bk&&!isPct){ formula=`(B${R}+C${R})*(1+D${R}+E${R}+F${R}+G${R})+H${R}`; res=(baseV+lcV)*(1+(bd.src.trace[key]||0)+(bd.src.lc[key]||0)+(bd.src.sets[key]||0)+(bd.src.relic[key]||0))+flatTotal; }
      else { formula=`B${R}+D${R}+E${R}+F${R}+G${R}`; res=baseV+(bd.src.trace[key]||0)+(bd.src.lc[key]||0)+(bd.src.sets[key]||0)+(bd.src.relic[key]||0); }
      cell(b,br,9,f(formula,res),{fmt:isPct?'0.0%':'#,##0.0',fill:C.out,font:{bold:true}});
      const simKey={HP:'hp',ATK:'atk',DEF:'def','Prob. CRIT':'cr','DMG CRIT':'cd','Ef. Ruptura':'be','Prob. Efecto':'ehr','Regen. Energía':'err','Exultación':'elation'}[lab];
      const simV=lab==='VEL'?t.spd:simKey?t.stats[simKey]:null; cell(b,br,10,simV,{fmt:isPct?'0.0%':'#,##0.0'});
      cell(b,br,11,lab==='VEL'?'Primer turno en VA = 10000 / VEL':'');
      if(lab==='VEL') spdCell[c.name]=`Builds!I${R}`;
      br++; });
    br+=1; });
  cell(b,br,1,'* Simulador: valor al inicio del combate, incluidos buffs permanentes de talentos, sets y aliados (por eso puede ser mayor que la fórmula).',{border:false,font:{italic:true,color:{argb:C.mut}}}); b.mergeCells(br,1,br,11);

  // ---------- Enemigos
  const e=sheets.ene; title(e,'Enemigos de la sala',`${setup.scenario.name} · ${setup.maxCycles} ciclos`);
  const EH=['Oleada','Enemigo','Tipo','Nivel','HP','ATK','DEF (fórmula)','VEL','VA base (fórmula)','Tenacidad','Debilidades','RES Efecto',...H.ELEMS.map(x=>'RES '+ES_EL[x])];
  header(e,4,EH); [8,30,9,7,14,9,13,8,13,10,30,10].forEach((w,i)=>e.getColumn(i+1).width=w); H.ELEMS.forEach((x,i)=>e.getColumn(13+i).width=10);
  let er=5; const enemySpd={};
  setup.scenario.waves.forEach((w,wi)=>{ const list=Array.isArray(w)?w:[...new Map(w.pool.map(x=>[x.name,x])).values()];
    list.forEach(x=>{ const R=er; [wi+1,x.nameEs||x.name,({boss:'Jefe',elite:'Élite',normal:'Normal'})[x.type]||x.type,x.lvl,x.hp,x.atk].forEach((v,i)=>cell(e,R,i+1,v,{fmt:i===4?'#,##0':undefined,fill:i===3||i===4?C.input:undefined}));
      cell(e,R,7,f(`200+10*D${R}`,200+10*x.lvl),{fill:C.out}); cell(e,R,8,x.spd,{fill:C.input}); cell(e,R,9,f(`10000/H${R}`,10000/x.spd),{fmt:'0.0',fill:C.out}); cell(e,R,10,x.tough,{fill:C.input});
      cell(e,R,11,x.weak.map(y=>ES_EL[y]).join(', ')); cell(e,R,12,x.effRes||0,{fmt:'0%'}); H.ELEMS.forEach((el,i)=>cell(e,R,13+i,(x.res||{})[el]??0.2,{fmt:'0%',fill:x.weak.includes(el)?'FFDDF2E6':undefined}));
      if(!enemySpd[x.nameEs||x.name]) enemySpd[x.nameEs||x.name]=`Enemigos!H${R}`; er++; }); });
  if(setup.scenario.buff){ er++; cell(e,er,1,'Efecto de sala',{font:{bold:true},border:false}); er++; cell(e,er,1,(setup.scenario.buff.nameEs||setup.scenario.buff.name||'')+': '+(setup.scenario.buff.descEs||setup.scenario.buff.desc||''),{wrap:true,border:false}); e.mergeCells(er,1,er,12); e.getRow(er).height=60; }

  // ---------- Orden de acción
  const od=sheets.ord; title(od,'Orden de acción y velocidad','VA base = 10000 / VEL. Turnos esperados por velocidad pura (sin adelantos ni retrasos) vs. turnos reales de la simulación.');
  const NC=Math.min(10,Math.max(3,setup.maxCycles)); const OH=['Unidad','Tipo','VEL (vínculo)','VA base',...Array.from({length:NC},(_,k)=>`Turnos hasta C${k+1}`),'Turnos simulados'];
  header(od,4,OH); od.getColumn(1).width=30; od.getColumn(2).width=10; [3,4].forEach(c=>od.getColumn(c).width=12); for(let k=0;k<NC;k++) od.getColumn(5+k).width=11; od.getColumn(5+NC).width=14;
  let orr=5; const units=[...team.map(t=>({n:t.name,type:'Aliado',spd:t.spd,ref:spdCell[t.name]})), ...Object.entries(enemySpd).map(([n,ref])=>({n,type:'Enemigo',spd:null,ref}))];
  units.forEach((u,ui)=>{ const R=orr; cell(od,R,1,u.n,{font:{bold:true},fill:u.type==='Aliado'?SLOT[ui]:C.enemy}); cell(od,R,2,u.type);
    cell(od,R,3,f(u.ref,u.spd||null),{fmt:'0.0',fill:C.out}); cell(od,R,4,f(`10000/C${R}`),{fmt:'0.0',fill:C.out});
    for(let k=0;k<NC;k++){ cell(od,R,5+k,f(`FLOOR((${setup.scenario.mode==='aa'?300:150}+100*${k})/D${R},1)`),{fmt:'0'}); }
    cell(od,R,5+NC,f(`COUNTIFS(${TL}!E:E,A${R},${TL}!D:D,"Acción")`),{fmt:'0',fill:'FFFFF2CC'}); orr++; });
  orr+=2; cell(od,orr,1,'Primeras 40 acciones de la simulación',{font:{bold:true,size:12,color:{argb:C.title}},border:false}); orr++;
  header(od,orr,['#','VA','Ciclo','Actor','Acción']); orr++;
  det.actions.filter(a=>a.kind!=='start').slice(0,40).forEach(a=>{ const si=names.indexOf(a.actor); [a.n,a.t,a.c,a.actor||'—',a.title].forEach((v,i)=>cell(od,orr,i+1,v,{fill:a.kind==='enemy'?C.enemy:si>=0?SLOT[si]:undefined,fmt:i===1?'0.0':undefined})); od.mergeCells(orr,5,orr,5+NC); orr++; });

  // ---------- Daño por personaje
  const dm=sheets.dmg; title(dm,'Daño por personaje y tipo','Calculado con SUMIFS sobre la hoja Línea de tiempo.');
  const cats=[...new Set(det.actions.flatMap(a=>a.lines.filter(l=>l.type==='dmg').map(l=>CAT_ES[l.cat]||l.cat)))];
  header(dm,4,['Personaje',...cats,'Total','% del total']); dm.getColumn(1).width=26; cats.forEach((_,i)=>dm.getColumn(2+i).width=13); dm.getColumn(2+cats.length).width=14; dm.getColumn(3+cats.length).width=11;
  names.forEach((n,i)=>{ const R=5+i; cell(dm,R,1,n,{font:{bold:true},fill:SLOT[i]}); cats.forEach((ct,j)=>cell(dm,R,2+j,f(`SUMIFS(${TL}!J:J,${TL}!E:E,$A${R},${TL}!I:I,"${ct}")`),{fmt:'#,##0'}));
    const tc=colL(2+cats.length); cell(dm,R,2+cats.length,f(`SUM(B${R}:${colL(1+cats.length)}${R})`),{fmt:'#,##0',font:{bold:true},fill:C.out});
    cell(dm,R,3+cats.length,f(`IFERROR(${tc}${R}/${tc}${5+names.length},0)`),{fmt:'0.0%'}); });
  const TR_=5+names.length; cell(dm,TR_,1,'Total',{font:{bold:true}}); for(let j=0;j<cats.length+1;j++){ const cl=colL(2+j); cell(dm,TR_,2+j,f(`SUM(${cl}5:${cl}${TR_-1})`),{fmt:'#,##0',font:{bold:true}}); }
  dm.addConditionalFormatting({ref:`${colL(2+cats.length)}5:${colL(2+cats.length)}${TR_-1}`,rules:[{type:'dataBar',cfvo:[{type:'min'},{type:'max'}],color:{argb:'FFFF9EC7'},gradient:true}]});
  dm.addConditionalFormatting({ref:`B5:${colL(1+cats.length)}${TR_-1}`,rules:[{type:'colorScale',cfvo:[{type:'min'},{type:'max'}],color:[{argb:'FFFFFFFF'},{argb:'FFE3DCF5'}]}]});
  let dr=TR_+3; const maxC=Math.max(...det.actions.map(a=>a.c)); cell(dm,dr,1,'Daño por ciclo',{font:{bold:true,size:12,color:{argb:C.title}},border:false}); dr++;
  header(dm,dr,['Ciclo',...names,'Total']); dr++; const c0=dr;
  for(let k=1;k<=maxC;k++){ cell(dm,dr,1,k); names.forEach((n,i)=>cell(dm,dr,2+i,f(`SUMIFS(${TL}!J:J,${TL}!C:C,$A${dr},${TL}!E:E,"${n.replace(/"/g,'""')}")`),{fmt:'#,##0'})); cell(dm,dr,2+names.length,f(`SUM(B${dr}:${colL(1+names.length)}${dr})`),{fmt:'#,##0',font:{bold:true}}); dr++; }
  dm.addConditionalFormatting({ref:`${colL(2+names.length)}${c0}:${colL(2+names.length)}${dr-1}`,rules:[{type:'dataBar',cfvo:[{type:'min'},{type:'max'}],color:{argb:'FF7FD6C2'},gradient:true}]});

  // ---------- Fórmulas: biblioteca completa (misma fuente que la app), con valores del combate donde existen
  const fm=sheets.frm; title(fm,'Biblioteca de fórmulas','Celdas amarillas = entradas editables · celdas verdes = fórmulas. Algunas vienen precargadas con un golpe real de esta simulación.');
  fm.getColumn(1).width=44; fm.getColumn(2).width=18; fm.getColumn(3).width=70;
  const s0=sample.data, es0=sample.edata; const sp0=team[0]?team[0].spd:134;
  const elSpd=team.filter((t,i)=>H.DB.chars[setup.team[i].id].path==='Elation').map(t=>t.spd).sort((a,b)=>b-a);
  const preset={
    base:s0?{m:s0.mult,s:Math.round(s0.scaleVal)}:{}, crit:s0?{cr:Math.min(1,s0.cr),cd:s0.cd}:{},
    normal:s0?{b:Math.round(s0.base),dmg:s0.dmgB-1,ce:s0.critM,dm:s0.dM,rm:s0.rM,vu:Math.max(0,s0.vM-1),mt:s0.mM}:{},
    av:{v:+sp0.toFixed(1),n:Math.min(10,setup.maxCycles)}, spd:{},
    aha:elSpd.length?{b:setup.team.some(c=>H.DB.chars[c.id].name==='Aeon ★ Aha')?(H.DB.chars[setup.team.find(c=>H.DB.chars[c.id].name==='Aeon ★ Aha').id].base.spd):80,s1:elSpd[0]||0,s2:elSpd[1]||0,s3:elSpd[2]||0,s4:elSpd[3]||0}:{},
    elation:es0?{m:es0.mult,ce:es0.critM,el:es0.elat,p:Math.round(es0.P),mm:es0.merry}:{}, punch:es0?{p:Math.round(es0.P)}:{} };
  let fr=4;
  for(const g of G.FORMULAS.groups){
    fm.mergeCells(fr,1,fr,3); cell(fm,fr,1,g,{font:{bold:true,size:14,color:{argb:'FFFFFFFF'}},fill:C.title}); fr+=2;
    for(const f of G.FORMULAS.list.filter(x=>x.g===g)){
      cell(fm,fr,1,f.n,{font:{bold:true,size:12,color:{argb:C.title}},border:false}); fr++;
      fm.mergeCells(fr,1,fr,3); cell(fm,fr,1,f.e,{wrap:true,border:false,font:{italic:true}}); fm.getRow(fr).height=Math.max(18,Math.ceil(f.e.length/130)*15); fr++;
      if(f.d){ fm.mergeCells(fr,1,fr,3); cell(fm,fr,1,f.d,{wrap:true,border:false,font:{color:{argb:C.mut}}}); fm.getRow(fr).height=Math.max(18,Math.ceil(f.d.length/130)*15); fr++; }
      const ref={}; const fmtOf=t=>t==='pct'?'0.00%':t==='int'?'0':t==='dec'?'0.0000':'#,##0';
      for(const [k,l,d,t] of f.i){ const v=(preset[f.id]||{})[k]; cell(fm,fr,1,l); cell(fm,fr,2,v!==undefined?v:d,{fill:C.input,fmt:fmtOf(t)}); cell(fm,fr,3,v!==undefined?'Valor de esta simulación':'',{font:{color:{argb:C.mut}}}); ref[k]=`B${fr}`; fr++; }
      for(const [k,l,t,,xl] of f.o){ cell(fm,fr,1,l,{font:{bold:true}}); cell(fm,fr,2,{formula:xl(ref)},{fill:C.out,fmt:fmtOf(t),font:{bold:true}}); ref[k]=`B${fr}`; fr++; }
      fr++; } }
  // ---------- Resumen
  const rs=sheets.res; title(rs,'Simulación de combate · Honkai: Star Rail',`${setup.scenario.name} · ${new Date().toISOString().slice(0,10)}`);
  [26,22,16,16,16,16,14].forEach((w,i)=>rs.getColumn(i+1).width=w);
  const best=o.sel||o.ranked[0]; const hd=headlineOf(o.mode,det,setup);
  const k=[['Partida de ejemplo',hd[0]+' '+hd[1],null],['Daño total',f(`SUM(${TL}!J:J)`,det.totalDmg),'#,##0'],['Daño por ciclo',f(`B5/${det.cyclesUsed}`,det.totalDmg/Math.max(1,det.cyclesUsed)),'#,##0'],['Ciclos jugados (el inicial cuenta como 1)',det.cyclesUsed,'0'],['Rupturas',det.breaks,'0'],['Estrategias probadas',o.tested,'0']];
  k.forEach(([lab,v,fmt],i)=>{ cell(rs,4+i,1,lab,{font:{bold:true},fill:C.head}); cell(rs,4+i,2,v,{fmt,font:{bold:true,size:12}}); rs.mergeCells(4+i,2,4+i,4); });
  let rr=11; cell(rs,rr,1,'Equipo',{font:{bold:true,size:12,color:{argb:C.title}},border:false}); rr++;
  header(rs,rr,['Personaje','Build','Eidolón','Cono','VEL','Daño','% del total']); rr++; const t0=rr;
  setup.team.forEach((cfg,i)=>{ const c=H.DB.chars[cfg.id]; const s=slots[i]; const lc=cfg.lc&&H.DB.lcs[cfg.lc]; const bName=s.buildId?((G.DBX.rows('builds','build_id=?',[s.buildId])[0]||{}).nombre||'—'):'Plantilla automática';
    [c.name+(cfg.carry?' ⚔':''),bName,`E${cfg.eid||0}${cfg.ex?' + EX':''}`,lc?(lc.nameEs||lc.name)+' S'+(cfg.lcS||1):'—',f(spdCell[c.name]||'0',team[i].spd)].forEach((v,j)=>cell(rs,rr,j+1,v,{fill:SLOT[i],fmt:j===4?'0.0':undefined}));
    cell(rs,rr,6,f(`SUMIFS(${TL}!J:J,${TL}!E:E,"${c.name.replace(/"/g,'""')}")`,team[i].total),{fmt:'#,##0'}); cell(rs,rr,7,f(`IFERROR(F${rr}/SUM($F$${t0}:$F$${t0+setup.team.length-1}),0)`),{fmt:'0.0%'}); rr++; });
  rs.addConditionalFormatting({ref:`F${t0}:F${rr-1}`,rules:[{type:'dataBar',cfvo:[{type:'min'},{type:'max'}],color:{argb:'FFB9A6FF'},gradient:true}]});
  rr++; cell(rs,rr,1,'Rotación recomendada',{font:{bold:true,size:12,color:{argb:C.title}},border:false}); rr++;
  const POL={every:'Habilidad un turno sí y otro no',enh:'Básico potenciado si está listo; si no, Habilidad',carry:'Definitiva reservada para el turno del DPS',own:'Definitiva solo en su turno',never:'Sin Definitiva',skill:'Habilidad siempre',basic:'Básico (ahorra PH)',smart:'Habilidad cuando falta su efecto; si no, Básico',asap:'Definitiva de inmediato',buffs:'Definitiva con buffs activos',broken:'Definitiva con enemigo roto'};
  const TGT={boss:'El jefe o élite primero',lowest:'Menor HP primero',highest:'Mayor HP primero',break:'Priorizar ruptura',marks:'El que más marcas del atacante tenga'};
  team.forEach((t,i)=>{ cell(rs,rr,1,t.name,{font:{bold:true},fill:SLOT[i]}); cell(rs,rr,2,POL[best.policy.skill[i]]+(best.policy.ult[i]!=='asap'?' · '+POL[best.policy.ult[i]]:'')); rs.mergeCells(rr,2,rr,7); rr++; });
  cell(rs,rr,1,'Objetivo',{font:{bold:true}}); cell(rs,rr,2,TGT[best.policy.target]); rs.mergeCells(rr,2,rr,7); rr+=2;
  cell(rs,rr,1,'Ranking de estrategias',{font:{bold:true,size:12,color:{argb:C.title}},border:false}); rr++;
  header(rs,rr,['#','Resultado','Daño','Rotación']); rs.mergeCells(rr,4,rr,7); rr++;
  o.ranked.slice(0,10).forEach((x,i)=>{ const h=headlineOf(o.mode,x.r,setup); cell(rs,rr,1,i+1); cell(rs,rr,2,h[0]+' '+h[1]); cell(rs,rr,3,Math.round(x.r.totalDmg),{fmt:'#,##0'});
    cell(rs,rr,4,x.r.team.map((t,j)=>`${t.name.split(' ')[0]}: ${POL[x.policy.skill[j]]}${x.policy.ult[j]!=='asap'?' / '+POL[x.policy.ult[j]]:''}`).join(' · ')+` · ${TGT[x.policy.target]}`,{wrap:true}); rs.mergeCells(rr,4,rr,7); rs.getRow(rr).height=30; rr++; });

  // ---------- Secuencia para jugar
  { const q=sheets.sec, S=det.secuencia||{tecnicas:[],turnos:[]}; const V=o.sel?planName[o.sel.id]:''; title(q,'Secuencia para jugar',`${setup.scenario.name}${V?' · '+V:''}`); [6,9,9,24,12,64,8,26,9].forEach((w,i)=>q.getColumn(i+1).width=w);
    cell(q,3,1,(S.tecnicas.length?`Antes de entrar, usa la técnica de: ${S.tecnicas.join(', ')}. `:'')+'Una fila por jugada. Las Definitivas fuera de turno llevan ⚡. ×3 = tres golpes que apuntas tú. PH y VIT son lo que deberías ver al terminar.',{wrap:true,border:false,font:{italic:true,color:{argb:C.mut}}}); q.mergeCells(3,1,3,9); q.getRow(3).height=32;
    header(q,5,['Paso','Oleada','Ciclos usados','Turno de','Quién','Qué hacer','PH','VIT del enemigo principal','Hecho']); let R=6,n=0; q.getColumn(5).width=24; const ix=Object.fromEntries(team.map((t,i)=>[t.name,i]));
    for(const t of S.turnos){ if(t.foe&&!t.acts.length){ ['',t.ol,t.c,t.quien.join(', '),'','Actúa el enemigo','','',''].forEach((v,j)=>cell(q,R,j+1,v,{fill:C.enemy,wrap:j===3})); R++; continue; } n++; t.acts.forEach((a,k)=>{ const fin=k===t.acts.length-1, aj=a.who&&(t.libre||t.foe||a.who!==t.quien[0]); [k?'':n,t.ol,t.c,t.libre||(t.foe?'Enemigo: ':'')+t.quien[0]+(t.extra?' (turno extra)':''),a.auto?'':(aj?'⚡ ':'')+a.who,H.jugadaTxt(a)+(a.pl?' ★':''),fin&&t.ph!==null?t.ph:'',fin&&t.jefe?`${t.jefe[0]}: ${t.jefe[1]} %`:'',''].forEach((v,j)=>cell(q,R,j+1,v,{fill:j===4&&ix[a.who]!==undefined?SLOT[ix[a.who]]:t.foe&&j===3?C.enemy:j===8?C.input:undefined,wrap:j===3||j===5||j===7,font:j===5?{bold:true}:undefined})); R++; }); }
    if(o.variantes&&o.variantes.length){ R++; cell(q,R,4,'Qué tan estable es',{font:{bold:true,size:12,color:{argb:C.title}},border:false}); R++; header(q,R,['','','','Secuencia','','Resultados de validación']); R++; for(const v of o.variantes){ const m=new Map(); v.suerte.forEach(x=>{ const k=o.mode==='pf'?x.kills+' bajas':x.cleared?`${x.cyc0} ciclo${x.cyc0===1?'':'s'}`:'no completa'; m.set(k,(m.get(k)||0)+1); }); cell(q,R,4,planName[v.id]+(o.sel&&o.sel.id===v.id?' (esta)':'')); cell(q,R,6,[...m].sort((a,b)=>b[1]-a[1]).map(([k,c])=>`${k}: ${c} de ${v.suerte.length}`).join(' · ')); R++; } } }

  // ---------- Guion de la run
  { const gs=sheets.gui; title(gs,'Guion de la run','Lo que decide el jugador, en orden. ★ = jugada clave que se aparta de la estrategia general.'); [6,8,9,10,24,14,34,44,16].forEach((w,i)=>gs.getColumn(i+1).width=w); header(gs,4,['#','Oleada','Ciclo','VA','Personaje','Qué usar','Objetivo','Cuándo','Daño']); const ix=Object.fromEntries(team.map((t,i)=>[t.name,i]));
    (det.guide||[]).forEach((g,i)=>{ const R=5+i; const cu=g.ty==='Definitiva'&&g.en?(g.foe?`Durante el turno enemigo de ${g.en}, antes de que termine`:`En el turno de ${g.en}`):g.ex?'Turno extra':''; [i+1,g.wave,g.c,Math.round(g.av),g.who,g.ty+(g.pl?' ★':''),g.tgs.join(' → '),cu,Math.round(g.v+g.auto)].forEach((v,j)=>cell(gs,R,j+1,v,{fill:g.pl?'FFFFF2CC':j===4?SLOT[ix[g.who]]:undefined,fmt:j===8?'#,##0':undefined,wrap:j===7||j===6})); }); }

  // ---------- Recomendaciones
  const rc=sheets.rec; title(rc,'Recomendaciones','Generadas a partir de la simulación. Revisa también la hoja Fórmulas para probar cambios.');
  rc.getColumn(1).width=6; rc.getColumn(2).width=110;
  (recs||[]).forEach((t,i)=>{ cell(rc,4+i,1,i+1,{fill:C.head,font:{bold:true}}); cell(rc,4+i,2,t.text,{wrap:true,fill:t.level==='warn'?'FFFFF2CC':t.level==='good'?'FFDDF2E6':undefined}); rc.getRow(4+i).height=Math.max(20,Math.ceil(t.text.length/110)*15); });
  let qr=6+(recs||[]).length; cell(rc,qr,2,'Umbrales de velocidad (editable)',{font:{bold:true,size:12,color:{argb:C.title}},border:false}); qr++;
  header(rc,qr,['','Personaje · VEL actual · turnos en 5 ciclos · VEL para +1 turno']); qr++;
  team.forEach((t,i)=>{ cell(rc,qr,1,i+1,{fill:SLOT[i]}); const ref=spdCell[t.name]||String(t.spd);
    cell(rc,qr,2,f(`"${t.name.replace(/"/g,'""')} · VEL "&TEXT(${ref},"0.0")&" · "&FLOOR(550/(10000/${ref}),1)&" turnos · necesita "&TEXT(10000*(FLOOR(550/(10000/${ref}),1)+1)/550,"0.0")&" para uno más"`)); qr++; });

  if(o.independent){
    const vs=wb.addWorksheet('Validación',{views:[{state:'frozen',ySplit:5}]});
    title(vs,'Prueba de estrategia · '+planName[o.sel.id],
      'Guiones '+setup.packVer+' · plantilla '+setup.dataVer+' · '+setup.scenario.name);
    cell(vs,3,1,'Semillas reservadas. El intervalo describe el azar simulado. No mide la exactitud frente al juego.');
    [24,15,15,13,14,15,16,15,15,16,55].forEach((w,i)=>vs.getColumn(i+1).width=w);
    header(vs,5,['Plan','Elegido¹','Ensayos','Victorias','IC 95% inf.','IC 95% sup.','Con aviso','Derrotas²','Med. ciclos','Med. VA','Med. bajas enemigas']);
    let row=6;
    const put=(values,fmt={})=>{ values.forEach((x,i)=>cell(vs,row,i+1,x,{fmt:fmt[i]})); row++; };
    for(const v of o.variantes){
      const s=v.summary;
      put([planName[v.id],v.id===o.recommended?'Sí':'',s.n,s.k,...s.interval,s.flags,s.wipes,s.cycles,s.av,s.kills],{4:'0.0%',5:'0.0%',9:'0.0'});
    }
    put(['¹ Antes de validar. ² Equipo eliminado. Las medianas de ciclos y VA solo usan victorias.']);
    put(['Crítico · '+(best.policy.critMode==='random'?'aleatorio':'promedio')+' · Vida de aliados '+(setup.hp?'activada':'desactivada')+' · Ejemplo con semilla '+(L.replaySeed||best.seed)]);
    header(vs,++row,['Rastros base','Básico','Habilidad','Definitiva','Talento']); row++;
    setup.team.forEach((t,i)=>put([names[i],...G.HSRB.LEVELS.map(([k,,,m])=>t.lv?.[k]||m)]));
    header(vs,++row,['Plan','Semilla','Victoria','Ciclos al ganar','VA final','Bajas aliadas','VIT retirada','Bajas enem.','Alerta grave','Derrota²','Avisos']); row++;
    for(const v of o.variantes) for(const x of v.suerte)
      put([planName[v.id],x.seed,x.cleared?1:0,x.cleared?x.cyc0:null,x.av,x.downs,x.pctHp,x.kills,x.level==='baja'?1:0,x.wiped?1:0,x.issues.join(' · ')],{4:'0.0',6:'0.0%'});
  }
  const buf=await wb.xlsx.writeBuffer();
  return new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function headlineOf(mode,r,setup){ const pct=n=>(n*100).toFixed(1)+'%';
  if(mode==='moc'||mode==='aa') return r.cleared?[`${r.cyc0} ciclo${r.cyc0===1?'':'s'}`,'para completar (contador del juego)']:['No completa',`en ${setup.maxCycles} ciclos (${pct(r.pctHp)} del HP)`];
  if(mode==='pf') return [`${r.kills}`,`enemigos derrotados en ${setup.maxCycles} ciclos`]; return [pct(r.pctHp),`del HP del jefe en ${setup.maxCycles} ciclos`]; }

// ---------- Recomendaciones automáticas ----------
function recommendations(L){
  const {setup,o,det}=L; const H=G.HSR; const R=[]; const team=det.team;
  const foes=setup.scenario.waves.flatMap(w=>Array.isArray(w)?w:w.pool);
  const weakCount={}; foes.forEach(e=>e.weak.forEach(w=>weakCount[w]=(weakCount[w]||0)+1));
  setup.team.forEach((cfg,i)=>{ const c=H.DB.chars[cfg.id]; const hit=foes.filter(e=>e.weak.includes(c.element)).length;
    if(cfg.carry&&hit<foes.length/2) R.push({level:'warn',text:`${c.name} (${ES_EL[c.element]}) solo coincide con la debilidad de ${hit} de ${foes.length} enemigos. Debilidades más comunes en esta sala: ${Object.entries(weakCount).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${ES_EL[k]} (${v})`).join(', ')}.`}); });
  const ults={}; det.actions.filter(a=>a.kind==='ult').forEach(a=>ults[a.actor]=(ults[a.actor]||0)+1);
  team.forEach(t=>{ const n=ults[t.name]||0; const per=n/Math.max(1,det.cyclesUsed); if(n===0) R.push({level:'warn',text:`${t.name} no usó su Definitiva en ${det.cyclesUsed} ciclos. Considera más Regen. de Energía (cuerda) o más velocidad.`}); else if(per<0.34&&det.cyclesUsed>=3) R.push({level:'info',text:`${t.name} usó su Definitiva ${n} veces en ${det.cyclesUsed} ciclos. Más energía o velocidad aumentaría su frecuencia.`}); });
  const spdTxt=team.map(t=>{ const av=10000/t.spd; const n=Math.floor(550/av); const need=10000*(n+1)/550; return `${t.name}: ${t.spd.toFixed(1)} → ${n} turnos en 5 ciclos; con ${need.toFixed(1)} tendría ${n+1}`; });
  R.push({level:'info',text:'Umbrales de velocidad — '+spdTxt.join(' · ')});
  const zeroSp=det.actions.filter(a=>a.snap&&a.snap.sp===0&&['ally'].includes(a.kind)).length; const allyActs=det.actions.filter(a=>a.kind==='ally').length;
  if(allyActs&&zeroSp/allyActs>0.3) R.push({level:'warn',text:`El equipo quedó sin Puntos de Habilidad en ${Math.round(zeroSp/allyActs*100)}% de sus acciones. Un apoyo que use Básico o un generador de PH ayudaría al DPS.`});
  const tot=team.reduce((a,t)=>a+t.total,0); const carryI=setup.team.findIndex(c=>c.carry); if(carryI>=0&&tot){ const share=team[carryI].total/tot; R.push({level:share>0.45?'good':'info',text:`El DPS principal (${team[carryI].name}) aporta ${(share*100).toFixed(1)}% del daño total.`}); }
  if(o.ranked.length>1){ const b=o.ranked[0].r, w=o.ranked[o.ranked.length-1].r; R.push({level:'info',text:`La mejor rotación hace ${(b.totalDmg/Math.max(1,w.totalDmg)).toFixed(2)}× el daño de la peor de las ${o.tested} probadas: el orden de habilidades y el momento de las definitivas importan en este equipo.`}); }
  if(det.breaks===0) R.push({level:'info',text:'No hubo rupturas: ningún ataque redujo la tenacidad lo suficiente o los elementos del equipo no coinciden con las debilidades.'});
  if(team.some(t=>H.DB.chars[setup.team[team.indexOf(t)].id].path==='Elation')){ const inst=det.actions.filter(a=>a.kind==='aha').length; R.push({level:'info',text:`Hubo ${inst} Instantes de Aha. Más velocidad en los personajes de Exultación acelera a Aha.`}); }
  return R;
}
G.XSIM={exportSimulation,recommendations};
})(window);

