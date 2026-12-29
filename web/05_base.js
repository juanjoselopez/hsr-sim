
// =====================================================================
//  Capa de datos: SQLite (sql.js) en el navegador + plantillas Excel (ExcelJS)
//  La base se guarda sola en IndexedDB y se puede exportar/importar como .sqlite
// =====================================================================
(function(G){
const SQLJS_CDN='https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/';
let SQL=null, db=null; const SCHEMA=()=>G.HSR_SCHEMA;
const T=name=>SCHEMA().tables.find(t=>t.table===name);
const PASTEL=['DCE8F5','E3DCF5','DDF2E6','F8E3D3','F5DCE7','FFF2CC','DDEFF0','EDE7DC','E2E8D5','F0DCDC','D9E7F5','EADCF0','DCF0EB','F5EBDC','E6E6F0','F2E0E8','DFECDF','E8E2F4'];

// ---------- IndexedDB ----------
function idb(){ return new Promise((res,rej)=>{ const r=indexedDB.open('hsr-simulador',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function idbGet(k){ try{ const d=await idb(); return await new Promise((res)=>{ const q=d.transaction('kv').objectStore('kv').get(k); q.onsuccess=()=>res(q.result); q.onerror=()=>res(null); }); }catch(e){ return null; } }
async function idbPut(k,v){ try{ const d=await idb(); await new Promise((res)=>{ const tx=d.transaction('kv','readwrite'); tx.objectStore('kv').put(v,k); tx.oncomplete=res; tx.onerror=res; }); }catch(e){} }

// ---------- Esquema ----------
const sqlType=t=>t==='int'?'INTEGER':t==='real'?'REAL':'TEXT';
function createTables(){
  for(const t of SCHEMA().tables){
    // migración: si cambió la clave primaria, se reconstruye la tabla conservando los datos
    const info=db.exec(`PRAGMA table_info(${t.table})`)[0];
    if(info){ const pk=info.values.filter(v=>v[5]>0).sort((a,b)=>a[5]-b[5]).map(v=>v[1]);
      if(pk.join(',')!==t.key.join(',')){ const oldCols=info.values.map(v=>v[1]);
        db.run(`ALTER TABLE ${t.table} RENAME TO _old_${t.table}`);
        db.run(`CREATE TABLE ${t.table} (${t.cols.map(c=>`"${c[0]}" ${sqlType(c[1])}`).join(', ')}, PRIMARY KEY (${t.key.map(k=>`"${k}"`).join(', ')}))`);
        const cols=t.cols.map(c=>c[0]); const sel=cols.map(c=>oldCols.includes(c)?`"${c}"`:((t.defaults||{})[c]!==undefined?`'${t.defaults[c]}'`:'NULL'));
        db.run(`INSERT OR REPLACE INTO ${t.table} (${cols.map(c=>`"${c}"`).join(',')}) SELECT ${sel.join(',')} FROM _old_${t.table}`);
        db.run(`DROP TABLE _old_${t.table}`); continue; } }
    db.run(`CREATE TABLE IF NOT EXISTS ${t.table} (${t.cols.map(c=>`"${c[0]}" ${sqlType(c[1])}`).join(', ')}, PRIMARY KEY (${t.key.map(k=>`"${k}"`).join(', ')}))`);
    // columnas nuevas agregadas al esquema en versiones posteriores
    const have=new Set(db.exec(`PRAGMA table_info(${t.table})`)[0]?.values.map(v=>v[1])||[]);
    t.cols.forEach(c=>{ if(!have.has(c[0])) db.run(`ALTER TABLE ${t.table} ADD COLUMN "${c[0]}" ${sqlType(c[1])}`); });
  }
}
async function init(){
  SQL=await G.initSqlJs({locateFile:f=>SQLJS_CDN+f});
  const bytes=await idbGet('db');
  db=bytes?new SQL.Database(bytes):new SQL.Database();
  createTables();
  await restoreLink();
}
let saveTimer=null;
// ---------- Archivo .sqlite vinculado (File System Access API: Chrome / Edge) ----------
// La copia de trabajo vive en IndexedDB; si hay un archivo vinculado, cada cambio se escribe también en él
// y al abrir el HTML se carga desde ese archivo (el archivo manda).
const LINK={handle:null,state:'none',lastSave:null,error:null}; // state: none | connected | needs-permission | unsupported | error
const fsSupported=()=>typeof G.showSaveFilePicker==='function'&&typeof G.showOpenFilePicker==='function';
const PICK={types:[{description:'Base SQLite del simulador',accept:{'application/x-sqlite3':['.sqlite','.db']}}]};
let onLink=()=>{};
function notify(){ try{ onLink(linkStatus()); }catch(e){} }
function linkStatus(){ return {state:LINK.state,name:LINK.handle?LINK.handle.name:null,lastSave:LINK.lastSave,error:LINK.error,supported:fsSupported()}; }
async function writeFile(bytes){ if(!LINK.handle||LINK.state!=='connected') return;
  try{ const w=await LINK.handle.createWritable(); await w.write(bytes); await w.close(); LINK.lastSave=new Date(); LINK.error=null; }
  catch(e){ LINK.error=e.message; if(/permission|NotAllowed/i.test(e.name+e.message)) LINK.state='needs-permission'; else LINK.state='error'; }
  notify(); }
async function persist(){ const bytes=db.export(); await idbPut('db',bytes); await idbPut('savedAt',Date.now()); await writeFile(bytes); }
function save(){ clearTimeout(saveTimer); saveTimer=setTimeout(persist,300); }
function saveNow(){ clearTimeout(saveTimer); return persist(); }
async function loadFromHandle(){ const f=await LINK.handle.getFile(); const buf=new Uint8Array(await f.arrayBuffer());
  db=buf.length?new SQL.Database(buf):new SQL.Database(); createTables(); await idbPut('db',db.export()); LINK.lastSave=new Date(f.lastModified); }
async function restoreLink(){ // al arrancar
  if(!fsSupported()){ LINK.state='unsupported'; return; }
  const h=await idbGet('fileHandle'); if(!h){ LINK.state='none'; return; }
  LINK.handle=h; let perm='prompt'; try{ perm=await h.queryPermission({mode:'readwrite'}); }catch(e){}
  if(perm==='granted'){ try{ await loadFromHandle(); LINK.state='connected'; }catch(e){ LINK.state='error'; LINK.error='No se encontró el archivo: '+e.message; } }
  else LINK.state='needs-permission'; }
async function reconnect(){ // requiere un clic del usuario
  if(!LINK.handle) return false; const p=await LINK.handle.requestPermission({mode:'readwrite'}); if(p!=='granted') return false;
  try{ await loadFromHandle(); LINK.state='connected'; LINK.error=null; }catch(e){ LINK.state='error'; LINK.error='No se encontró el archivo: '+e.message; } notify(); return LINK.state==='connected'; }
async function linkNew(){ // guarda la base actual en un archivo nuevo y queda vinculada
  const h=await G.showSaveFilePicker(Object.assign({suggestedName:'hsr_simulador.sqlite'},PICK));
  LINK.handle=h; LINK.state='connected'; await idbPut('fileHandle',h); await saveNow(); notify(); }
async function linkOpen(){ // abre un .sqlite existente: pasa a ser la base de trabajo
  const [h]=await G.showOpenFilePicker(PICK); LINK.handle=h; await idbPut('fileHandle',h);
  const p=await h.requestPermission({mode:'readwrite'}); if(p!=='granted'){ LINK.state='needs-permission'; notify(); return; }
  await loadFromHandle(); LINK.state='connected'; notify(); }
async function unlink(){ LINK.handle=null; LINK.state=fsSupported()?'none':'unsupported'; LINK.lastSave=null; await idbPut('fileHandle',null); notify(); }

// ---------- Lectura / escritura ----------
function rows(table,where,params){
  const t=T(table); const res=db.exec(`SELECT * FROM ${table}${where?' WHERE '+where:''}`,params||[]);
  if(!res.length) return [];
  const cols=res[0].columns; const jsonCols=new Set(t.cols.filter(c=>c[1]==='json').map(c=>c[0]));
  return res[0].values.map(v=>{ const o={}; cols.forEach((c,i)=>{ let x=v[i]; if(jsonCols.has(c)&&typeof x==='string'&&x){ try{ x=JSON.parse(x); }catch(e){} } o[c]=x; }); return o; });
}
function count(table){ const r=db.exec(`SELECT COUNT(*) FROM ${table}`); return r.length?r[0].values[0][0]:0; }
function norm(t,col,v){
  const type=(t.cols.find(c=>c[0]===col)||[])[1];
  if(v===undefined||v===null||v==='') return null;
  if(type==='json') return typeof v==='string'?v:JSON.stringify(v);
  if(type==='int'){ const n=parseInt(v,10); return isNaN(n)?null:n; }
  if(type==='real'){ const n=typeof v==='number'?v:parseFloat(String(v).replace(',','.')); return isNaN(n)?null:n; }
  return String(v);
}
function getByKey(t,obj){ const w=t.key.map(k=>`"${k}"=?`).join(' AND '); const r=rows(t.table,w,t.key.map(k=>norm(t,k,obj[k]))); return r[0]||null; }
function upsert(table,obj,merge=true){
  const t=T(table); if(t.defaults){ obj=Object.assign({},obj); for(const k in t.defaults) if(obj[k]===undefined||obj[k]===null||obj[k]==='') obj[k]=t.defaults[k]; }
  const keyOk=t.key.every(k=>obj[k]!==undefined&&obj[k]!==null&&obj[k]!=='');
  if(!keyOk) return 'skip';
  let row=obj, existed=false;
  if(merge){ const old=getByKey(t,obj); if(old){ existed=true; row=Object.assign({},old); for(const k in obj) if(obj[k]!==undefined) row[k]=obj[k]; } }
  const cols=t.cols.map(c=>c[0]);
  db.run(`INSERT OR REPLACE INTO ${table} (${cols.map(c=>`"${c}"`).join(',')}) VALUES (${cols.map(()=>'?').join(',')})`, cols.map(c=>norm(t,c,row[c])));
  save(); return existed?'updated':'inserted';
}
function del(table,obj){ const t=T(table); db.run(`DELETE FROM ${table} WHERE ${t.key.map(k=>`"${k}"=?`).join(' AND ')}`, t.key.map(k=>norm(t,k,obj[k]))); save(); }

// ---------- Importar plantilla Excel ----------
function cellVal(c){ const v=c.value; if(v===null||v===undefined) return null; if(typeof v==='object'){ if(v.richText) return v.richText.map(x=>x.text).join(''); if(v.result!==undefined) return v.result; if(v.text!==undefined) return v.text; if(v instanceof Date) return v.toISOString().slice(0,10); } return v; }
async function importXlsx(buf,onProgress,opts){ opts=opts||{}; const LB=[], LE=[]; let rB=null, rE=null;
  const wb=new G.ExcelJS.Workbook(); try{ await wb.xlsx.load(buf); }catch(e){ if(/comments/.test(e.message)) throw new Error('El archivo tiene comentarios de celda en un formato que no se puede leer. Ábrelo y guárdalo de nuevo con Excel, o borra los comentarios.'); throw e; }
  const report=[];
  db.run('BEGIN');
  try{
    for(const ws of wb.worksheets){
      const t=SCHEMA().tables.find(x=>x.sheet.toLowerCase()===ws.name.toLowerCase()||x.table===ws.name.toLowerCase());
      if(!t){ if(ws.name!=='LEEME') report.push({sheet:ws.name,skipped:true}); continue; }
      const head=[]; ws.getRow(1).eachCell({includeEmpty:true},(c,i)=>head[i]=String(cellVal(c)||'').trim());
      const valid=new Set(t.cols.map(c=>c[0]).concat(['_accion']));
      const unknown=head.filter(h=>h&&!valid.has(h));
      const r={sheet:ws.name,table:t.table,inserted:0,updated:0,deleted:0,skipped:0,unknown};
      ws.eachRow({includeEmpty:false},(row,ri)=>{ if(ri===1) return;
        const o={}; let any=false; head.forEach((h,i)=>{ if(!h||!valid.has(h)) return; const v=cellVal(row.getCell(i)); if(v!==null&&v!=='') any=true; o[h]=v===''?null:v; });
        if(!any) return;
        if(String(o._accion||'').toLowerCase()==='borrar'){ del(t.table,o); r.deleted++; return; }
        delete o._accion;
        if(t.table==='builds') {
          try{ G.HSRB.levelsOf(o); }catch(err){ throw new Error(ws.name+' · fila '+ri+' · '+err.message); }
        }
        if(opts.alBuilds&&t.table==='builds'){ rB=r; LB.push(o); return; } if(opts.alBuilds&&t.table==='equipos'){ rE=r; LE.push(o); return; } const res=upsert(t.table,o,true); if(res==='skip') r.skipped++; else r[res]++; });
      report.push(r); if(onProgress) onProgress(r);
    }
    db.run('COMMIT');
  }catch(e){ db.run('ROLLBACK'); throw e; }
  /* las builds pasan por quien sabe no pisarlas (055_varias_builds.js); los equipos siguen a los códigos nuevos */
  if(LB.length||LE.length){ const q=LB.length?await opts.alBuilds(LB):{map:{}}; if(q){ if(rB){ rB.inserted=q.nuevas; rB.updated=q.reemplazadas; rB.iguales=q.iguales; } LE.forEach(o=>{ for(let i=1;i<5;i++) if(q.map[o['build_'+i]]) o['build_'+i]=q.map[o['build_'+i]]; const x=upsert('equipos',o,true); if(x==='skip') rE.skipped++; else rE[x]++; }); } else if(rB) rB.cancelada=true; }
  await saveNow();
  return report;
}

// ---------- Exportar a Excel (plantilla) ----------
async function exportXlsx(tables,opts={}){
  const wb=new G.ExcelJS.Workbook(); wb.creator='Simulador HSR';
  const readme=wb.addWorksheet('LEEME',{properties:{tabColor:{argb:'FFB9A6FF'}}});
  readme.getColumn(1).width=120;
  [[opts.title||'Simulador HSR — plantilla de datos',18,true],[`Generada ${new Date().toISOString().slice(0,10)} · ${opts.empty?'vacía (solo encabezados)':'con datos de la base'}`,12],[''],
   ['Edita o agrega filas y vuelve a importarla en la pestaña Datos. Cada fila reemplaza a la existente con la misma clave (columnas subrayadas); las columnas que dejes fuera se conservan. Para borrar una fila agrega la columna _accion con el valor "borrar".',11],
   ['Pasa el cursor sobre cada encabezado para ver qué significa. Las columnas json guardan listas u objetos en texto.',11]]
   .forEach((l,i)=>{ const c=readme.getCell(i+1,1); c.value=l[0]; c.font={name:'Calibri',size:l[1]||11,bold:!!l[2],color:{argb:'FF2F3550'}}; c.alignment={wrapText:true}; });
  const specs=SCHEMA().activas().filter(t=>!tables||tables.includes(t.table));
  specs.forEach((t,i)=>{
    const ws=wb.addWorksheet(t.sheet,{properties:{tabColor:{argb:'FF'+PASTEL[i%PASTEL.length]}},views:[{state:'frozen',xSplit:t.cols.length>3?1:0,ySplit:1}]});
    ws.columns=t.cols.map(c=>({header:c[0],key:c[0],width:c[1]==='json'||/^desc|codigo|notas/.test(c[0])?50:/^nombre|grupo|etiquetas|menciones|efecto/.test(c[0])?28:13}));
    const hr=ws.getRow(1); hr.height=30;
    t.cols.forEach((c,j)=>{ const cell=hr.getCell(j+1); const isKey=t.key.includes(c[0]);
      cell.font={name:'Calibri',bold:true,size:11,color:{argb:isKey?'FF5B3FA8':'FF2F3550'},underline:isKey};
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+PASTEL[i%PASTEL.length]}};
      cell.alignment={vertical:'middle',wrapText:true};
      cell.note=`${c[2]||''}\nTipo: ${c[1]}${isKey?'\n(Clave)':''}`.trim(); });
    if(!opts.empty){ const data=opts.rows&&opts.rows[t.table]?opts.rows[t.table]:rows(t.table);
      data.forEach(o=>{ const r={}; t.cols.forEach(c=>{ let v=o[c[0]]; if(v!==null&&typeof v==='object') v=JSON.stringify(v); if(typeof v==='string'&&v.length>32000) v=v.slice(0,32000); r[c[0]]=v; }); const row=ws.addRow(r); row.font={name:'Calibri',size:10}; }); }
    ws.autoFilter={from:{row:1,column:1},to:{row:1,column:t.cols.length}};
  });
  const buf=await wb.xlsx.writeBuffer();
  return new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function exportSqlite(){ return new Blob([db.export()],{type:'application/x-sqlite3'}); }
async function importSqlite(buf){ db=new SQL.Database(new Uint8Array(buf)); createTables(); await saveNow(); }
async function reset(){ db=new SQL.Database(); createTables(); await saveNow(); }

// ---------- Base → estructuras del motor ----------
const TYPE_TEXT={Normal:'Basic ATK',BPSkill:'Skill',Ultra:'Ultimate',Talent:'Talent',Maze:'Technique',MazeNormal:'',MemospriteSkill:'Memosprite Skill',MemospriteTalent:'Memosprite Talent',ElationDamage:'Elation Skill',Assist:'Assist Skill'};
const split=s=>(s||'').split('|').map(x=>x.trim()).filter(Boolean);
function toEngine(){
  const RK={}; (rows('reglas_kit')||[]).sort((a,b)=>(a.origen==='manual'?-1:1)-(b.origen==='manual'?-1:1)||(a.orden||0)-(b.orden||0)).forEach(r=>(RK[r.personaje_id]=RK[r.personaje_id]||[]).push({src:r.fuente||'',when:r.cuando||'',cond:r.condicion||'',do:r.efecto||'',origin:r.origen||'juego'}));
  const REFS=(rows('referencias')||[]).map(r=>({id:r.ref_id,sala:r.sala_id||'',group:r.grupo||'',team:split(r.equipo).map(x=>x.trim()),eid:split(r.eidolones),cycles:r.ciclos,src:r.fuente||'',notes:r.notas||''}));
  const INS={}; rows('insights').sort((a,b)=>(a.fuente==='manual'?-1:1)-(b.fuente==='manual'?-1:1)||(a.orden||0)-(b.orden||0)).forEach(r=>(INS[r.personaje_id]=INS[r.personaje_id]||[]).push({cat:r.categoria||'',text:r.texto||'',src:r.fuente||'auto',id:r.insight_id}));
  const P=rows('personajes'); const RS=rows('rastros_stats'); const H=rows('habilidades'); const RA=rows('rastros'); const EI=rows('eidolones'); const MN=rows('mnemoduendes');
  const by=(arr,k)=>{ const m={}; arr.forEach(x=>(m[x[k]]=m[x[k]]||[]).push(x)); return m; };
  const rsB=by(RS,'personaje_id'), hB=by(H,'personaje_id'), raB=by(RA,'personaje_id'), eiB=by(EI,'personaje_id'); const mnB={}; MN.forEach(m=>mnB[m.personaje_id]=m);
  const sk=h=>({id:String(h.habilidad_id),type:h.tipo,typeText:TYPE_TEXT[h.tipo]||h.tipo,name:h.nombre,nameEs:h.nombre_es||'',effect:h.efecto||'',element:h.elemento||'',maxLevel:h.nivel_max||1,desc:h.descripcion||'',descEs:h.descripcion_es||'',
    params:Array.isArray(h.parametros)?h.parametros:[],energy:h.energia||0,spCost:h.ph_costo||0,spGain:h.ph_gana||0,ultCost:h.costo_definitiva||0,toughness:[h.tenacidad_principal||0,h.tenacidad_adyacente||0,h.tenacidad_todos||0],
    attackType:h.tipo_ataque||'',elationPriority:h.prioridad_exultacion,ops:Array.isArray(h.operaciones)?h.operaciones:[],icon:h.icono||''});
  const isEnh=r=>r.variante==='mejorado';
  const tr=t=>({id:String(t.rastro_id),name:t.nombre,desc:t.descripcion||'',params:Array.isArray(t.parametros)?t.parametros:[],ops:t.operaciones||[],icon:t.icono||''});
  const ei=e=>({rank:e.rango,params:Array.isArray(e.parametros)?e.parametros:[],name:e.nombre,nameEs:e.nombre_es||'',desc:e.descripcion||'',descEs:e.descripcion_es||'',levelUp:(e.niveles&&typeof e.niveles==='object')?e.niveles:{},ops:e.operaciones||[],icon:e.icono||''});
  const chars=P.map(p=>{ const hs=(hB[p.id]||[]).sort((a,b)=>(a.orden||0)-(b.orden||0)); const ts={}, tsE={}; (rsB[p.id]||[]).forEach(r=>(isEnh(r)?tsE:ts)[r.propiedad]=r.valor); const m=mnB[p.id];
    const exR=(eiB[p.id]||[]).find(e=>e.variante==='ex'); const eiE=(eiB[p.id]||[]).filter(isEnh).sort((a,b)=>a.rango-b.rango).map(ei), raE=(raB[p.id]||[]).filter(isEnh).map(tr);
    const enh=(eiE.length||raE.length||Object.keys(tsE).length)?{eidolons:eiE.length?eiE:null,traces:raE.length?raE:null,traceStats:Object.keys(tsE).length?tsE:null}:null;
    window.HSR_REFS=REFS; return {id:String(p.id),name:p.nombre,nameEs:p.nombre_es||'',rarity:p.rareza||5,path:p.via,element:p.elemento,energy:p.energia||100,
      base:{hp:p.hp||0,atk:p.atk||0,def:p.def||0,spd:p.vel||100,cr:p.prob_crit??0.05,cd:p.dmg_crit??0.5,taunt:p.provocacion||100},traceStats:ts,
      traces:(raB[p.id]||[]).filter(t=>!isEnh(t)).map(tr), enh, ex:exR?ei(exR):null,
      skills:hs.filter(h=>h.variante!=='mejorado').map(sk), enhanced:hs.filter(h=>h.variante==='mejorado').map(sk),
      eidolons:(eiB[p.id]||[]).filter(e=>!isEnh(e)&&e.variante!=='ex').sort((a,b)=>a.rango-b.rango).map(ei),
      memosprite:m?{id:m.mnemo_id,name:m.nombre,nameEs:m.nombre_es||'',hpBase:m.hp_base||'0',hpInherit:m.hp_hereda||'0',hpSkill:m.hp_habilidad,spdBase:m.vel_base||'0',spdInherit:m.vel_hereda||'0',spdSkill:m.vel_habilidad,skills:split(m.habilidades)}:null,
      roles:split(p.roles),blocks:Array.isArray(p.bloques)?p.bloques:(((window.HSR_BUILTIN||{}).blocks||{})[String(p.id)]||[]),blockGaps:split(p.bloques_pendientes),logic:(()=>{ try{ return p.logica?JSON.parse(p.logica):[]; }catch(e){ return []; } })(),logicCov:p.cobertura_logica??null,listens:split(p.escucha),rules:RK[p.id]||[],tags:split(p.etiquetas),mentions:split(p.menciones),insights:INS[p.id]||[],icon:p.icono||'',preview:p.retrato||'',version:p.version||''}; });
  const lcs=rows('conos').map(l=>({id:String(l.id),name:l.nombre,nameEs:l.nombre_es||'',rarity:l.rareza||4,path:l.via,base:{hp:l.hp||0,atk:l.atk||0,def:l.def||0},skill:l.efecto||'',skillEs:l.efecto_es||'',desc:l.descripcion||'',descEs:l.descripcion_es||'',
    params:Array.isArray(l.parametros)?l.parametros:[],props:Array.isArray(l.stats_incondicionales)?l.stats_incondicionales:[],code:l.codigo_js||'',firma:l.firma||'',icon:l.icono||'',preview:l.retrato||''}));
  const sets=rows('sets').map(s=>({id:String(s.id),name:s.nombre,nameEs:s.nombre_es||'',planar:s.tipo==='planar',desc:[s.desc_2p,s.desc_4p].filter(Boolean),descEs:[s.desc_2p_es,s.desc_4p_es].filter(Boolean),props:[Array.isArray(s.stats_2p)?s.stats_2p:[],Array.isArray(s.stats_4p)?s.stats_4p:[]],code:s.codigo_js||'',firma:s.firma||'',icon:s.icono||''}));
  const EN={}; rows('enemigos').forEach(e=>EN[e.id]=e);
  const SE=by(rows('sala_enemigos'),'sala_id');
  const salas=rows('salas').sort((a,b)=>(a.orden||0)-(b.orden||0));
  const enemyObj=(r)=>{ const e=EN[r.enemigo_id]||{}; const weak=split(r.debilidades||e.debilidades); const res=Object.assign({},e.res||{},r.res||{});
    return {id:r.enemigo_id,name:e.nombre||r.nombre||'?',nameEs:e.nombre_es||'',type:e.tipo||'normal',rank:e.rango||'',lvl:r.nivel||95,hp:r.hp||1,atk:r.atk||0,def:r.def||(200+10*(r.nivel||95)),spd:r.vel||100,tough:r.tenacidad||0,
      weak,res,effRes:r.res_efecto??e.res_efecto??0,phases:r.fases||1,logic:(e.logica&&typeof e.logica==='object')?e.logica:null,skills:Array.isArray(e.habilidades)?e.habilidades:[],img:e.imagen_url||''}; };
  const scenarios=salas.map(s=>{ const list=(SE[s.sala_id]||[]).sort((a,b)=>a.oleada-b.oleada||a.pos-b.pos); const W={};
    list.forEach(r=>{ const w=W[r.oleada]=W[r.oleada]||{inf:!!r.infinito,field:r.campo||5,list:[]}; const o=enemyObj(r); if(s.modo==='aa'&&!/^1[12]-aa-5$/.test(s.sala_id)) o.atk*=1.1; /* multiplicador de ataque de Arbitraje: no viene en los datos de estos grupos; medido en una partida grabada (cinco golpes, ×1,10) e igual al de los grupos que sí lo traen */ w.list.push(o); });
    const waves=Object.keys(W).sort((a,b)=>a-b).map(k=>W[k].inf?{infinite:true,field:W[k].field,pool:W[k].list}:W[k].list);
    return {key:s.sala_id,mode:s.modo,group:s.grupo,groupEs:s.grupo_es||'',version:s.version,begin:s.inicio||'',end:s.fin||'',current:(()=>{ if(s.inicio&&s.fin){ const n=new Date().toISOString().replace('T',' ').slice(0,19); return s.inicio<=n&&n<s.fin; } return !!s.vigente; })(),upcoming:!!(s.inicio&&s.inicio>new Date().toISOString().replace('T',' ').slice(0,19)),nodeName:s.nodo,cycles:s.modo==='aa'?(+s.ciclos||6)+1:s.ciclos||(s.modo==='moc'?30:4), /* el contador de Arbitraje muestra los ciclos que quedan DESPUÉS del actual: 6 = el inicial de 300 VA y 6 más */
      buff:(s.efecto_nombre||s.efecto_desc)?{name:s.efecto_nombre,nameEs:s.efecto_nombre,desc:s.efecto_desc||'',descEs:s.efecto_desc_es||''}:null,waves}; });
  const enemies=Object.values(EN).map(e=>({id:e.id,name:e.nombre,nameEs:e.nombre_es||'',type:e.tipo||'normal',weak:split(e.debilidades),res:e.res||{},effRes:e.res_efecto||0,skills:Array.isArray(e.habilidades)?e.habilidades:[],img:e.imagen_url||'',where:new Set()}));
  const eById={}; enemies.forEach(e=>eById[e.id]=e);
  scenarios.forEach(s=>s.waves.forEach(w=>(Array.isArray(w)?w:w.pool).forEach(x=>{ const e=eById[x.id]; if(e){ e.where.add(`${s.groupEs||s.group} · ${s.nodeName}`); if(!e.stats) e.stats=x; } })));
  const kits=rows('kits').filter(k=>k.codigo_js||k.estado==='borrador').map(k=>({id:String(k.personaje_id),code:k.codigo_js||'',firma:k.firma||'',notes:k.notas||'',status:k.estado,name:k.nombre}));
  const constants={}; rows('constantes').forEach(c=>constants[c.clave]=c.valor);
  const versions=rows('versiones').sort((a,b)=>String(b.version).localeCompare(String(a.version),undefined,{numeric:true}));
  return {chars,lcs,sets,scenarios,enemies,kits,constants,versions};
}

G.DBX={kvGet:idbGet,kvPut:idbPut,linkStatus,linkNew,linkOpen,unlink,reconnect,set onLink(f){onLink=f;},init,save,saveNow,rows,count,upsert,del,importXlsx,exportXlsx,exportSqlite,importSqlite,reset,toEngine,get db(){return db;}};
})(window);

