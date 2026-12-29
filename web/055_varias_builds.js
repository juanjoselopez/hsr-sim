// =====================================================================
//  Varias builds por personaje, de varias cuentas, sin pisarse
//  · Cada build importada lleva en su código la cuenta de la que viene (antes todas las de un UID compartían «enka-<personaje>-uid»).
//  · Nada se pierde: lo que se reemplaza o se borra queda en «Versiones anteriores y borradas».
//  · «dueno» vacío = build propia. Las ajenas nunca pasan a ser la ★ por sí solas.
// =====================================================================
(function(G){
const rows=(w,p)=>G.DBX.rows('builds',w,p); const TX=['cono_id','modo_reliquias','set_a','set_b','planar','cuerpo','pies','esfera','cuerda'], NU=['nivel_basico','nivel_habilidad','nivel_definitiva','nivel_talento','eidolon','ex','mejorado','superposicion','sub_prob_crit','sub_dmg_crit','sub_vel','sub_atk_pct','sub_hp_pct','sub_def_pct','sub_atk','sub_hp','sub_def','sub_ef_ruptura','sub_prob_efecto','sub_res_efecto','extra_exultacion'];
let H=[], CT={mias:[],ajenas:[]}, nid=0; const nuevoId=b=>`${b}-${Date.now().toString(36)}${(nid++).toString(36)}`;
const hoy=()=>new Date().toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit'});
/** De qué cuenta de Enka viene una build, según su nota: «UID 600…» o el usuario del perfil. */
const cuentaDe=b=>{ const n=String(b.notas||''); let m=/\(UID (\d+)\)/.exec(n); if(m) return 'UID '+m[1]; m=/Enka\.Network \(([^()#]+?) #\d+\)/.exec(n); return m?m[1]:null; };
const idCuenta=b=>{ const m=/^enka-(\d+)-uid$/.exec(String(b.build_id||'')), u=/\(UID (\d+)\)/.exec(String(b.notas||'')); return m&&u?`enka-${m[1]}-u${u[1]}`:b.build_id; };
/** Misma build = mismo equipo y mismas estadísticas; el nombre y las notas no cuentan. */
const igual=(a,b)=>TX.every(k=>String(a[k]||'')===String(b[k]||''))&&NU.every(k=>Math.abs((+a[k]||(k==='superposicion'?1:0))-(+b[k]||(k==='superposicion'?1:0)))<1e-4);
const guardaH=()=>G.DBX.kvPut('historial_builds',H=H.slice(0,300));
const alHistorial=(row,motivo)=>{ if(H.some(h=>h.row.build_id===row.build_id&&igual(h.row,row)&&h.row.nombre===row.nombre)) return; H.unshift({t:Date.now(),motivo,row:Object.assign({},row)}); guardaH(); };
const put=(row,motivo)=>{ const old=rows('build_id=?',[row.build_id])[0]; if(old&&!igual(old,row)) alHistorial(old,motivo||'reemplazada'); if(old) for(const k of ['dueno','notas']) if(row[k]===undefined) row[k]=old[k]; G.DBX.upsert('builds',row,false); };
const borrar=id=>{ const old=rows('build_id=?',[id])[0]; if(!old) return; alHistorial(old,'borrada'); G.DBX.del('builds',{build_id:id}); };
const estrella=(row,on)=>{ if(on) rows('personaje_id=? AND mi_build=1',[row.personaje_id]).forEach(b=>{ if(b.build_id!==row.build_id) G.DBX.upsert('builds',Object.assign(b,{mi_build:0})); }); G.DBX.upsert('builds',Object.assign({},rows('build_id=?',[row.build_id])[0]||row,{mi_build:on?1:0})); };
/** Si un personaje quedó sin ★ y hay builds propias, la recupera la última propia. */
const reponer=pid=>{ const L=rows('personaje_id=?',[String(pid)]); if(L.some(b=>b.mi_build)) return; const p=L.filter(b=>!b.dueno&&!/^ejemplo-/.test(b.build_id)); if(p.length) estrella(p[p.length-1],true); };
/** Equipos guardados que quedaron apuntando a la build ajena que había pisado a la propia: vuelven a la propia en cuanto existe. */
const repararEquipos=pid=>{ const P=CT.pisadas||{}; for(const id in P){ if(P[id]!==String(pid)) continue; const aj=rows('build_id=?',[id])[0]; const mia=rows('personaje_id=?',[String(pid)]).filter(b=>!b.dueno).sort((a,b)=>(b.mi_build||0)-(a.mi_build||0))[0]; if(!mia||(aj&&!aj.dueno)) continue; G.DBX.rows('equipos').forEach(e=>{ let z=0; for(let i=1;i<5;i++) if(e['build_'+i]===id){ e['build_'+i]=mia.build_id; z=1; } if(z) G.DBX.upsert('equipos',e,false); }); delete P[id]; G.DBX.kvPut('cuentas_builds',CT); } };
const limpio=t=>String(t||'').replace(/[<>"&]/g,'').trim().slice(0,40);
const conDueno=(n,d)=>String(n||'').includes(d)?n:`${n} · ${d}`;
/** Compara lo que se va a importar con lo guardado. */
function analizar(L){ return L.map(r0=>{ const r=Object.assign({},r0,{build_id:idCuenta(r0)}); const id=rows('build_id=?',[r.build_id])[0]; const row=id?Object.assign({},id,Object.fromEntries(Object.entries(r).filter(([k,v])=>v!==undefined))):r; const c=cuentaDe(row); const gem=rows('personaje_id=?',[String(row.personaje_id)]).find(b=>igual(b,row)&&(b.build_id===row.build_id||(c&&cuentaDe(b)===c))); return {row,orig:r0.build_id,previa:id||null,gem:gem||null,cuenta:c,estado:gem?'igual':id?'cambio':'nueva'}; }); }
/** o: {mia, dueno, conflicto:'aparte'|'reemplazar', estrella:true|false|'fila'} → {nuevas,reemplazadas,iguales,map} */
function importar(L,o){ const R={nuevas:0,reemplazadas:0,iguales:0,map:{}}; const toc=new Set(); for(const a of analizar(L)){ const row=a.row, quiere=o.mia&&!row.dueno&&(o.estrella==='fila'?!!+row.mi_build:!!o.estrella); toc.add(row.personaje_id); if(a.cuenta&&a.estado!=='igual') anotarCuenta(a.cuenta,o.mia&&!row.dueno);
    if(a.estado==='igual'){ R.iguales++; R.map[a.orig]=a.gem.build_id; if(quiere) estrella(a.gem,true); continue; }
    if(!o.mia){ row.dueno=limpio(o.dueno||a.cuenta)||'Otra persona'; row.nombre=conDueno(row.nombre,row.dueno); }
    const ajena=a.previa&&String(a.previa.dueno||'')!==String(row.dueno||''); const aparte=a.estado==='cambio'&&(ajena||o.conflicto!=='reemplazar');
    if(aparte){ row.build_id=nuevoId(row.build_id); if(rows('personaje_id=? AND nombre=?',[String(row.personaje_id),row.nombre]).length) row.nombre=`${row.nombre} · ${hoy()}`; }
    const st=quiere; row.mi_build=0; if(a.previa&&!aparte) row.mi_build=a.previa.mi_build; put(row,'reemplazada al importar'); if(st) estrella(row,true); R.map[a.orig]=row.build_id; if(a.estado==='cambio'&&!aparte) R.reemplazadas++; else R.nuevas++; }
  if(o.mia) toc.forEach(p=>{ reponer(p); repararEquipos(p); }); return R; }
function anotarCuenta(c,mia){ const a=mia?'mias':'ajenas', b=mia?'ajenas':'mias'; CT[b]=CT[b].filter(x=>x!==c); if(!CT[a].includes(c)) CT[a].push(c); G.DBX.kvPut('cuentas_builds',CT); }
/** Cuentas presentes que todavía no se sabe de quién son. */
function sinClasificar(){ const m=new Map(); rows().forEach(b=>{ const c=cuentaDe(b); if(c) m.set(c,(m.get(c)||0)+1); }); const p=[...m].filter(([c])=>!CT.mias.includes(c)&&!CT.ajenas.includes(c)); if(p.length&&m.size===1){ anotarCuenta(p[0][0],true); return []; } return p.map(([c,n])=>({c,n,pj:rows().filter(b=>cuentaDe(b)===c).map(b=>b.personaje||b.nombre)})); }
function clasificar(c,mia){ anotarCuenta(c,mia); if(mia) return; const toc=new Set(); rows().filter(b=>cuentaDe(b)===c&&!b.dueno).forEach(b=>{ toc.add(b.personaje_id); G.DBX.upsert('builds',Object.assign(b,{dueno:c,mi_build:0,nombre:conDueno(b.nombre,c)})); }); toc.forEach(p=>{ reponer(p); repararEquipos(p); }); }
const duplicar=id=>{ const b=rows('build_id=?',[id])[0]; if(!b) return null; const r=Object.assign({},b,{build_id:nuevoId('b'),mi_build:0,nombre:b.nombre+' (copia)'}); G.DBX.upsert('builds',r,false); return r.build_id; };
const recuperar=i=>{ const h=H[i]; if(!h) return; const r=Object.assign({},h.row,{mi_build:0}); if(rows('build_id=?',[r.build_id]).length){ r.build_id=nuevoId(r.build_id); r.nombre=`${r.nombre} · recuperada`; } G.DBX.upsert('builds',r,false); H.splice(i,1); guardaH(); reponer(r.personaje_id); };
/** Al abrir: carga el historial y pasa los códigos antiguos «…-uid» a códigos con cuenta (los equipos guardados siguen apuntando bien). */
async function iniciar(){ H=await G.DBX.kvGet('historial_builds')||[]; CT=Object.assign({mias:[],ajenas:[]},await G.DBX.kvGet('cuentas_builds')||{}); const map={}; rows().forEach(b=>{ const n=idCuenta(b); if(n===b.build_id) return; map[b.build_id]=n; (CT.pisadas=CT.pisadas||{})[n]=String(b.personaje_id); if(!rows('build_id=?',[n]).length) G.DBX.upsert('builds',Object.assign({},b,{build_id:n}),false); G.DBX.del('builds',{build_id:b.build_id}); });
  if(Object.keys(map).length) G.DBX.kvPut('cuentas_builds',CT);
  if(Object.keys(map).length) G.DBX.rows('equipos').forEach(e=>{ let z=0; for(let i=1;i<5;i++) if(map[e['build_'+i]]){ e['build_'+i]=map[e['build_'+i]]; z=1; } if(z) G.DBX.upsert('equipos',e,false); }); }
G.VB={limpio,iniciar,analizar,importar,put,borrar,estrella,reponer,duplicar,recuperar,sinClasificar,clasificar,cuentaDe,idCuenta,igual,nuevoId,get historial(){ return H; },get cuentas(){ return CT; },esMia:c=>CT.mias.includes(c),esAjena:c=>CT.ajenas.includes(c)};
})(window);
