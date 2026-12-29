
// Interfaz del simulador v2
const $=(s,r=document)=>r.querySelector(s);
const fmt=n=>Math.round(n).toLocaleString('es-CL');
const pct=(n,d=1)=>(n*100).toFixed(d)+'%';
const ES_EL={Physical:'Físico',Fire:'Fuego',Ice:'Hielo',Lightning:'Rayo',Wind:'Viento',Quantum:'Cuántico',Imaginary:'Imaginario'};
const ES_PATH={Destruction:'Destrucción',Hunt:'Cacería',Erudition:'Erudición',Harmony:'Armonía',Nihility:'Nihilidad',Preservation:'Conservación',Abundance:'Abundancia',Remembrance:'Recuerdo',Elation:'Exultación'};
const ES_TYPE={Normal:'Ataque básico',BPSkill:'Habilidad',Ultra:'Definitiva',Talent:'Talento',Maze:'Técnica',MazeNormal:'Ataque de exploración',MemospriteSkill:'Habilidad de mnemoduende',MemospriteTalent:'Talento de mnemoduende',ElationDamage:'Habilidad de Exultación',Assist:'Habilidad de asistencia'};
const CAT={basic:['Básico','#8fb4ff'],skill:['Habilidad','#b9a6ff'],ult:['Definitiva','#ff9ec7'],fua:['Seguimiento','#7fd6c2'],dot:['DoT','#c7e07a'],break:['Ruptura','#ffb27a'],superbreak:['Superruptura','#ffd36e'],extra:['Adicional','#9aa1c4'],elation:['Exultación','#ff8fd0'],memo:['Mnemoduende','#6fd3a8'],true:['Verdadero','#ffffff'],technique:['Técnica','#7fd6c2'],elationSkill:['Hab. Exultación','#ff8fd0'],assist:['Asistencia','#a5b4ff'],super:['Superruptura','#ffd36e']};
const STATS_SHOW=[['atk','ATK'],['hp','HP'],['def','DEF'],['spd','VEL'],['cr','Prob. CRIT','%'],['cd','DMG CRIT','%'],['be','Ef. Ruptura','%'],['ehr','Prob. Efecto','%'],['err','Regen. Energía','%'],['elation','Exultación','%']];
const ADJ=[['spdFlat','VEL +'],['cr','Prob. CRIT %'],['cd','DMG CRIT %'],['atkPct','ATK %'],['hpPct','HP %'],['be','Ef. Ruptura %'],['ehr','Prob. Efecto %'],['elation','Exultación %'],['dmg','DMG %']];
const POL={enh:'Básico potenciado cuando está listo; si no, Habilidad',every:'Habilidad un turno sí y otro no',carry:'Definitiva reservada para el turno del DPS',own:'Definitiva solo en su turno',never:'Sin Definitiva',skill:'Habilidad siempre',basic:'Básico (ahorra PH)',smart:'Habilidad cuando falta su efecto; si no, Básico',asap:'Definitiva de inmediato',buffs:'Definitiva con buffs activos',broken:'Definitiva con enemigo roto'};
const TGT={boss:'El jefe o élite primero',lowest:'Menor HP primero',highest:'Mayor HP primero',break:'Priorizar ruptura',marks:'El que más marcas del atacante tenga (Nudos carmesí, Arcanos…)'};
let D={}, SCEN=[], cur={scen:null,waves:null,team:[]};
const norm=t=>(t||'').toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function wikiUrl(name){ let n=name; const m=/^Trailblazer • (\w+)/.exec(n); if(m) n='Trailblazer/'+m[1]; return 'https://honkai-star-rail.fandom.com/wiki/'+encodeURIComponent(n.replace(/ /g,'_')).replace(/%2F/g,'/'); }
function extLinks(kind,item){ const L=[`<a href="${wikiUrl(item.name)}" target="_blank" rel="noopener">Fandom Wiki</a>`];
  if(kind==='char') L.push(`<a href="https://hsr.nanoka.cc/character/${item.id}" target="_blank" rel="noopener">nanoka.cc</a>`);
  return `<div class="ext">🖼️ Ver con imágenes: ${L.join(' · ')}</div>`; }
const IMG='https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/';
const ELICON={Physical:'Physical',Fire:'Fire',Ice:'Ice',Lightning:'Thunder',Wind:'Wind',Quantum:'Quantum',Imaginary:'Imaginary'};
const elImg=(el,sz)=>el?`<img class="ico" src="${IMG}icon/element/${ELICON[el]}.png" alt="" title="${ES_EL[el]||el}" style="width:${sz||16}px;height:${sz||16}px" onerror="this.remove()">`:'';
const pathImg=(p,sz)=>p?`<img class="ico" src="${IMG}icon/path/${p}.png" alt="" title="${ES_PATH[p]||p}" style="width:${sz||16}px;height:${sz||16}px" onerror="this.remove()">`:'';
function pic(icon,name,el,size,round){ const sz=size||34; const fb=avatarTxt(name,el,sz);
  if(!icon) return fb;
  return `<span class="picw" data-fb='${fb.replace(/'/g,'&#39;')}' style="width:${sz}px;height:${sz}px"><img class="pic${round===false?' sq':''}" src="${/^https?:/.test(icon)?icon:IMG+icon}" alt="" loading="lazy" style="width:${sz}px;height:${sz}px;object-fit:cover;object-position:50% 18%;border-color:${el?`var(--${el})`:'var(--line)'}" onerror="this.parentNode.innerHTML=this.parentNode.dataset.fb"></span>`; }
function avatar(name,el,size,icon){ return pic(icon,name,el,size); }
function avatarTxt(name,el,size){ const ini=name.replace(/^Trailblazer • /,'TB ').split(/[\s•★]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase(); const c=el?`var(--${el})`:'var(--acc)';
  return `<span class="avt" style="width:${size||34}px;height:${size||34}px;background:radial-gradient(circle at 30% 30%,${c},#1e2340 75%);border-color:${c}">${ini}</span>`; }
const stars=n=>'<span class="stars">'+'★'.repeat(n||0)+'</span>';

function setupSearch(){
  document.querySelectorAll('header .gs').forEach(x=>x.remove());
  const box=document.createElement('div'); box.className='gs'; box.innerHTML='<input id="gsq" placeholder="🔎 Buscar personaje, cono de luz, set o enemigo (español o inglés)"><div id="gsr"></div>';
  document.querySelector('header').appendChild(box);
  const q=$('#gsq'), out=$('#gsr');
  document.addEventListener('click',ev=>{ if(!box.contains(ev.target)) out.innerHTML=''; });
  q.onfocus=()=>{ if(q.value.trim().length>=2) q.oninput(); };
  q.oninput=()=>{ const t=norm(q.value.trim()); if(t.length<2){ out.innerHTML=''; return; }
    const hit=x=>norm(x.name).includes(t)||norm(x.nameEs).includes(t);
    const R=[...D.chars.filter(hit).map(x=>['char',x,`${ES_PATH[x.path]} · ${ES_EL[x.element]}`]),...D.lcs.filter(hit).map(x=>['lc',x,`Cono de luz ${x.rarity}★ · ${ES_PATH[x.path]}`]),...D.sets.filter(hit).map(x=>['set',x,x.planar?'Ornamento planar (2 piezas)':'Reliquias (2 y 4 piezas)']),...D.enemies.filter(hit).map(x=>['enemy',x,`Enemigo · ${({boss:'Jefe',elite:'Élite',normal:'Normal'})[x.type]}`])].slice(0,14);
    out.innerHTML=R.length?R.map((r,i)=>`<div class="gi" data-i="${i}">${avatar(r[1].name,r[1].element||(r[1].weak&&r[1].weak[0]),30,r[1].icon||r[1].img)}<div><b>${r[1].nameEs&&r[1].nameEs!==r[1].name?r[1].nameEs+' <span class="note">· '+r[1].name+'</span>':r[1].name}</b><div class="note">${r[2]}</div></div></div>`).join(''):'<div class="note" style="padding:8px">Sin resultados</div>';
    out.querySelectorAll('.gi').forEach(d=>d.onclick=()=>{ const [k,x]=R[+d.dataset.i]; out.innerHTML=''; q.value=''; openItem(k,x); }); };
}
function openItem(kind,x){ tab('cat'); catTab({char:'chars',lc:'lcs',set:x.planar?'planars':'relics',enemy:'enemies'}[kind]); if(kind==='char') showChar(x.id); else if(kind==='lc') showLC(x.id); else if(kind==='set') showSet(x.id); else showEnemy(x.name); }
function tab(t){ if(t==='ver'&&D) setTimeout(renderVerify,0); document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('section.tab').forEach(s=>s.classList.toggle('on',s.id==='t-'+t));window.scrollTo(0,0);}
const charById=id=>D.chars.find(c=>c.id===id);
const charByName=n=>D.chars.find(c=>c.name===n);
const isManual=id=>{ const c=charById(id); return !!(c&&c.packed); }; // tiene guion oficial en el paquete de datos
const cname=c=>c.nameEs&&c.nameEs!==c.name&&!c.name.startsWith('Trailblazer')?`${c.name}`:c.name;

// ---------- texto de habilidad con parámetros al nivel ----------
function fillDesc(desc,row){ if(!row) return desc; return desc.replace(/#(\d+)\[(i|f\d)\](%?)/g,(m,i,f,p)=>{ const v=row[+i-1]; if(v===undefined) return m; return p?(+(v*100).toFixed(2))+'%':(+v.toFixed(2)).toString(); }); }
function levelOf(c,sk,eid){ const lv=HSR.skillLevels(c,eid||0); return lv[sk.id]||1; }
function opText(o){
  const T={st:'individual',blast:'expansión',aoe:'a todos',bounce:'rebote',random:'aleatorio',adj:'adyacentes'};
  if(o.op==='dmg') return `Daño${o.elation?' de Exultación':''} ${T[o.shape]||o.shape}${o.scale&&o.scale!=='elation'?' · escala '+({atk:'ATK',hp:'HP',def:'DEF'}[o.scale]):''}`;
  if(o.op==='buff') return `Buff ${o.stat} a ${({self:'sí mismo',ally:'aliado',team:'equipo',teammates:'compañeros',memo:'mnemoduende'})[o.target]}${o.cond?' (condicional)':''}`;
  if(o.op==='debuff') return `Debuff ${o.stat} a ${o.target==='all'?'todos':'un enemigo'}`;
  if(o.op==='advance') return o.immediate?'Acción inmediata':'Adelanto de acción';
  if(o.op==='energy') return 'Energía'; if(o.op==='sp') return 'Puntos de habilidad'; if(o.op==='punch') return 'Chistes'; if(o.op==='aha') return 'Turno extra de Aha'; if(o.op==='summon') return 'Invoca mnemoduende'; if(o.op==='extra') return 'Turno extra';
  return o.op;
}



// =============== ARRANQUE Y BASE DE DATOS ===============
async function boot(){
  document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>tab(b.dataset.t));
  try{ await window.HSR_LISTO; }catch(e){ $('#t-sim').innerHTML=`<div class="card warnbox">No se pudo abrir el paquete de datos del juego: ${e.message}. Usa un navegador actualizado (Chrome, Edge, Firefox o Safari recientes).</div>`; return; }
  try{ await DBX.init(); await VB.iniciar(); }catch(e){ $('#t-sim').innerHTML=`<div class="card warnbox">No se pudo iniciar la base de datos (sql.js): ${e.message}. Se necesita conexión a internet la primera vez para descargar el motor SQLite.</div>`; return; }
  DBX.onLink=()=>drawLink();
  drawLink();
  if(!DBX.count('personajes')){ onboarding(); return; }
  loadAll(); setupSearch();
}
// ---------- indicador de conexión ----------
const hhmm=d=>d?new Date(d).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'}):'';
function linkInfo(){ const L=DBX.linkStatus();
  if(L.state==='connected') return {cls:'ok',dot:'●',txt:`Conectado a <b>${L.name}</b>${L.lastSave?` · guardado ${hhmm(L.lastSave)}`:''}`,tip:'Cada cambio se guarda automáticamente en ese archivo.'};
  if(L.state==='needs-permission') return {cls:'warn',dot:'●',txt:`Archivo <b>${L.name}</b> vinculado · <button class="linkbtn" data-reconnect>Reconectar</button>`,tip:'El navegador pide confirmar el acceso al archivo cada vez que abres el HTML. Mientras tanto trabajas con la copia del navegador.'};
  if(L.state==='error') return {cls:'bad',dot:'●',txt:`Error con <b>${L.name||'el archivo'}</b>: ${L.error||''} · <button class="linkbtn" data-reconnect>Reintentar</button>`,tip:''};
  if(L.state==='unsupported') return {cls:'mut',dot:'○',txt:'Base guardada en este navegador (sin archivo: este navegador no permite vincular archivos; usa Chrome o Edge)',tip:''};
  return {cls:'mut',dot:'○',txt:'Base guardada solo en este navegador · <button class="linkbtn" data-golink>Vincular a un archivo .sqlite</button>',tip:'Sin archivo vinculado.'}; }
function drawLink(){ let el=$('#linkst'); if(!el){ el=document.createElement('div'); el.id='linkst'; $('#hdr').after(el); }
  const i=linkInfo(); el.className='linkst '+i.cls; el.title=i.tip; el.innerHTML=`<span class="dot">${i.dot}</span> ${i.txt}`;
  el.querySelectorAll('[data-reconnect]').forEach(b=>b.onclick=doReconnect); el.querySelectorAll('[data-golink]').forEach(b=>b.onclick=()=>tab('data'));
  if($('#linkCard')) drawLinkCard(); }
async function doReconnect(){ try{ const ok=await DBX.reconnect(); if(ok){ if(DBX.count('personajes')){ loadAll(); setupSearch(); } else onboarding(); } }catch(e){ alert('No se pudo reconectar: '+e.message); } }
function afterLinkChange(){ if(DBX.count('personajes')){ loadAll(); setupSearch(); } else onboarding(); drawLink(); }
function drawLinkCard(){ const L=DBX.linkStatus(); const box=$('#linkCard'); if(!box) return; const i=linkInfo();
  box.innerHTML=`<h2>Archivo de base de datos (.sqlite)</h2>
   <div class="linkst ${i.cls}" style="margin:0 0 10px"><span class="dot">${i.dot}</span> ${i.txt}</div>
   ${!L.supported?`<p class="note">Este navegador no permite que una página escriba en un archivo de tu computador. La base queda en el navegador; usa "Base SQLite (.sqlite)" en Exportar como respaldo. En Chrome o Edge puedes vincular un archivo.</p>`:`
   <p class="note">Al vincular un archivo, el simulador guarda ahí cada cambio (builds, equipos, plantillas importadas) y lo vuelve a leer cada vez que abres el HTML. Así tu base no depende del navegador y puedes ponerla en una carpeta respaldada (OneDrive, Google Drive). Por seguridad, el navegador pide confirmar el acceso con un clic al abrir la página (botón Reconectar).</p>
   <div class="row">${L.state==='connected'||L.state==='needs-permission'||L.state==='error'?`
     ${L.state!=='connected'?'<button class="btn" data-reconnect>Reconectar</button>':''}
     <button class="btn sec" id="lkNew">Guardar como otro archivo y vincular</button><button class="btn sec" id="lkOpen">Abrir otro .sqlite</button><button class="btn sec" id="lkOff">Desvincular</button>`:`
     <button class="btn" id="lkNew">💾 Crear archivo .sqlite con la base actual</button><button class="btn sec" id="lkOpen">📂 Abrir un .sqlite existente</button>`}</div>
   <p class="note">"Abrir un .sqlite existente" reemplaza la base de trabajo por la del archivo. Desvincular no borra nada: la base sigue en el navegador.</p>`}`;
  box.querySelectorAll('[data-reconnect]').forEach(b=>b.onclick=doReconnect);
  const on=(id,f)=>{ const b=box.querySelector('#'+id); if(b) b.onclick=async()=>{ try{ await f(); afterLinkChange(); }catch(e){ if(e.name!=='AbortError') alert(e.message); } }; };
  on('lkNew',DBX.linkNew); on('lkOpen',DBX.linkOpen); on('lkOff',DBX.unlink); }
function loadAll(){
  D=HSR.fuse(DBX.toEngine());
  D.enemies.forEach(e=>{ const s=e.stats||{}; Object.assign(e,{lvl:s.lvl||95,hp:s.hp||0,atk:s.atk||0,def:s.def||0,spd:s.spd||0,tough:s.tough||0}); });
  HSR.loadDB({chars:D.chars,lcs:D.lcs,sets:D.sets,kits:D.kits,constants:D.constants,endgame:null});
  SCEN=D.scenarios;
  const v=D.versions[0];
  $('#hdr').innerHTML=`Simulador 5.9 · Guiones ${HSR.pack.ver} · Base de datos ${v?v.version:'?'} · ${D.chars.length} personajes · ${D.lcs.length} conos · ${D.sets.length} sets · ${D.enemies.length} enemigos · ${SCEN.length} salas · ${DBX.count('builds')} builds${HSR.DB.errors.length?` · <span style="color:var(--warn)">${HSR.DB.errors.length} errores de código (ver Datos)</span>`:''}`;
  document.querySelectorAll('#nav button').forEach(b=>b.disabled=false);
  renderSim(); renderBuilds(); renderCatalog(); renderEnemies(); renderMech(); renderData();
  VF.id=null; $('#t-ver').innerHTML='';
}
function onboarding(){
  document.querySelectorAll('#nav button').forEach(b=>{ b.disabled=b.dataset.t!=='data'; });
  $('#hdr').textContent='Base de datos vacía';
  renderData(true); tab('data');
}
function download(blob,name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1500); }
const today=()=>new Date().toISOString().slice(0,10);
const setById=id=>D.sets.find(x=>x.id===String(id));
const lcById=id=>D.lcs.find(x=>x.id===String(id));
const setLabel=s=>s?(s.nameEs||s.name):'';

// =============== DATOS (plantillas, SQLite) ===============
function renderData(first){
  const counts=HSR_SCHEMA.activas().map(t=>[t.sheet,DBX.count(t.table),t.desc]);
  const vers=first?[]:D.versions;
  $('#t-data').innerHTML=`
  ${first?`<div class="card okbox" style="font-size:14px"><b>Primer uso:</b> carga la plantilla inicial (<span class="mono">plantilla_inicial_4.8.xlsx</span>) para crear la base de datos. Queda guardada en este navegador; después solo cargarás plantillas con lo nuevo de cada versión.</div>`:''}
  <div class="card"><h2>Importar plantillas Excel</h2>
    <p class="note">Puedes cargar varias a la vez. Cada fila se inserta o reemplaza a la existente con la misma clave; las columnas que no vengan en la plantilla se conservan. Para borrar: columna <span class="mono">_accion</span> = <span class="mono">borrar</span>.</p>
    <label class="btn" style="display:inline-block;cursor:pointer">📥 Elegir plantilla(s) .xlsx<input type="file" id="impX" accept=".xlsx" multiple style="display:none"></label>
    <div id="impRep"></div></div>
  <div class="card" id="linkCard"></div>
  <div class="card"><h2>Exportar</h2><div class="row">
    <button class="btn sec" id="expAll">📤 Base completa (.xlsx)</button>
    <button class="btn sec" id="expEmpty">📄 Plantilla vacía (.xlsx)</button>
    <button class="btn sec" id="expBuilds">🧩 Builds y equipos (.xlsx)</button>
    <button class="btn sec" id="expSql">🗄️ Base SQLite (.sqlite)</button></div>
    <p class="note">La base completa en Excel sirve como respaldo editable; la plantilla vacía, para preparar actualizaciones de versión con solo las filas nuevas.</p></div>
  <div class="card"><h2>Restaurar o vaciar</h2><div class="row">
    <label class="btn sec" style="cursor:pointer">Restaurar desde .sqlite<input type="file" id="impSql" accept=".sqlite,.db" style="display:none"></label>
    <button class="btn sec" id="rst1" style="border-color:var(--bad)">Vaciar base…</button><span id="rst2"></span></div>
    <p class="note">Restaurar copia la base desde un .sqlite sin vincularlo (si hay un archivo vinculado, también se escribe en él). Vaciar borra todo, incluidas tus builds.</p></div>
  <div class="card"><h2>Contenido de la base</h2><div class="tw"><table><tr><th>Hoja / tabla</th><th>Filas</th><th>Contenido</th></tr>${counts.map(([s,n,d])=>`<tr><td><b>${s}</b></td><td class="mono">${n}</td><td class="note">${d}</td></tr>`).join('')}</table></div>
    ${vers.length?`<h3>Versiones cargadas</h3>${vers.map(v=>`<div class="note"><b>${v.version}</b> · ${v.fecha||''} · ${v.notas||''}</div>`).join('')}`:''}
    ${!first&&HSR.DB.errors.length?`<h3>Errores al compilar código de kits/sets/conos</h3>${HSR.DB.errors.map(e=>`<div class="warnbox">${e}</div>`).join('')}`:''}</div>`;
  drawLinkCard();
  $('#impX').onchange=async ev=>{ const files=[...ev.target.files]; const box=$('#impRep'); box.innerHTML='<div class="note">Importando…</div>';
    let html=''; for(const f of files){ try{ const rep=await DBX.importXlsx(await f.arrayBuffer(),null,{alBuilds:L=>pedirImportar(L,f.name)});
        html+=`<h3>${f.name}</h3><div class="tw"><table><tr><th>Hoja</th><th>Nuevas</th><th>Actualizadas</th><th>Borradas</th><th>Omitidas</th></tr>${rep.map(r=>r.skipped===true?`<tr><td>${r.sheet}</td><td colspan="4" class="note">Hoja no reconocida (se ignoró)</td></tr>`:`<tr><td>${r.sheet}</td><td>${r.inserted}</td><td>${r.updated}</td><td>${r.deleted}</td><td>${r.skipped}${r.unknown.length?` <span class="note">columnas desconocidas: ${r.unknown.join(', ')}</span>`:''}</td></tr>`).join('')}</table></div>`;
      }catch(e){ html+=`<div class="warnbox">${f.name}: ${e.message}</div>`; } }
    box.innerHTML=html+'<div class="okbox">Listo. La base se recargó.</div>'; if(DBX.count('personajes')){ loadAll(); setupSearch(); $('#impRep').innerHTML=html+'<div class="okbox">Listo. La base se recargó.</div>'; } };
  $('#expAll').onclick=async()=>download(await DBX.exportXlsx(null,{title:'Simulador HSR — base completa'}),`hsr_base_completa_${today()}.xlsx`);
  $('#expEmpty').onclick=async()=>download(await DBX.exportXlsx(null,{empty:true,title:'Simulador HSR — plantilla vacía'}),'hsr_plantilla_vacia.xlsx');
  $('#expBuilds').onclick=async()=>download(await DBX.exportXlsx(['builds','equipos'],{title:'Simulador HSR — builds y equipos'}),`hsr_builds_${today()}.xlsx`);
  $('#expSql').onclick=()=>download(DBX.exportSqlite(),`hsr_simulador_${today()}.sqlite`);
  $('#impSql').onchange=async ev=>{ const f=ev.target.files[0]; if(!f) return; await DBX.importSqlite(await f.arrayBuffer()); await VB.iniciar(); if(DBX.count('personajes')){ loadAll(); setupSearch(); } else onboarding(); };
  $('#rst1').onclick=()=>{ $('#rst2').innerHTML='<span class="note">¿Seguro? Se borra todo, incluidas tus builds.</span> <button class="btn sec" id="rst3" style="border-color:var(--bad);color:var(--bad)">Sí, vaciar</button>'; $('#rst3').onclick=async()=>{ await DBX.reset(); onboarding(); }; };
}


// =============== SELECTOR CON BÚSQUEDA E IMÁGENES ===============
function pkBtn(f,img,txt,cls){ return `<button type="button" class="pk-btn ${cls||''}" data-pick="${f}">${img}<span class="pk-txt">${txt}</span><span class="pk-caret">▾</span></button>`; }
let PK=null;
function closePicker(){ if(PK){ PK.el.remove(); document.removeEventListener('mousedown',PK.out,true); document.removeEventListener('keydown',PK.key,true); PK=null; } }
// items: [{id,label,sub,img,group,search,badge,data}] · groups: [[key,label]] · filters: [{key,label,test,on}]
// Filtros compactos: una fila de texto (generales) y filas de solo iconos (elementos, roles) con nombre al pasar el mouse
function pkChips(F){ const rows={}; F.forEach((f,i)=>{ (rows[f.row||'gen']=rows[f.row||'gen']||[]).push([f,i]); });
  const lbl={gen:'',el:'Elemento',role:'Rol'};
  return `<div class="pk-chips">${Object.entries(rows).map(([k,L])=>`<div class="pk-row">${lbl[k]?`<span class="pk-rl">${lbl[k]}</span>`:''}${L.map(([f,i])=>`<span class="chip ${f.icon?'ico':''} ${f.on?'on':''}" data-fi="${i}" title="${(f.title||f.label).replace(/<[^>]+>/g,'').trim()}">${f.icon||f.label}</span>`).join('')}</div>`).join('')}</div>`; }
function openPicker(anchor,o){ closePicker();
  const el=document.createElement('div'); el.className='pk-pop';
  el.innerHTML=`<div class="pk-head"><b>${o.title}</b><button class="pk-x" title="Cerrar">×</button></div><input class="pk-q" placeholder="Buscar por nombre (español o inglés)…">
    ${o.filters&&o.filters.length?pkChips(o.filters):''}<div class="pk-list"></div>`;
  document.body.appendChild(el);
  const r=anchor.getBoundingClientRect(); const W=Math.min(480,window.innerWidth-16); el.style.width=W+'px';
  el.style.left=Math.max(8,Math.min(window.innerWidth-W-8,r.left))+'px';
  // Alto: casi toda la ventana (la lista necesita espacio); se ancla bajo el botón si cabe, si no se sube lo necesario
  const H=Math.min(window.innerHeight-16,720); el.style.height=H+'px'; el.style.maxHeight=H+'px';
  el.style.position='fixed'; el.style.top=Math.max(8,Math.min(r.bottom+4,window.innerHeight-H-8))+'px';
  const q=el.querySelector('.pk-q'), list=el.querySelector('.pk-list'); const F=(o.filters||[]).map(f=>Object.assign({},f));
  const draw=()=>{ const t=norm(q.value); const act=F.filter(f=>f.on);
    const items=o.items.filter(x=>(!t||norm(x.search||x.label).includes(t))&&act.every(f=>f.test(x)));
    const groups=(o.groups||[[null,'']]).map(([k,l])=>[l,items.filter(x=>k===null||x.group===k)]).filter(g=>g[1].length);
    list.innerHTML=(o.none&&!t?`<div class="pk-it ${!o.current?'cur':''}" data-id=""><span class="pk-ico">∅</span><div><b>${o.none}</b></div></div>`:'')+
      (groups.length?groups.map(([l,its])=>`${l?`<div class="pk-grp">${l} <span class="note">${its.length}</span></div>`:''}${its.map(x=>`<div class="pk-it ${String(x.id)===String(o.current)?'cur':''}" data-id="${x.id}">${x.img||''}<div class="pk-t"><b>${x.label}</b>${x.sub?`<span class="note">${x.sub}</span>`:''}</div>${x.badge||''}</div>`).join('')}`).join(''):'<div class="note" style="padding:10px">Sin resultados.</div>');
    list.querySelectorAll('.pk-it').forEach(d=>d.onclick=()=>{ const id=d.dataset.id; closePicker(); o.onPick(id); });
    const cur=list.querySelector('.pk-it.cur'); if(cur&&!t) cur.scrollIntoView({block:'center'}); };
  el.querySelectorAll('[data-fi]').forEach(ch=>ch.onclick=()=>{ const f=F[+ch.dataset.fi]; f.on=!f.on; if(f.on&&f.excl) F.forEach(g=>{ if(g!==f&&g.excl===f.excl) g.on=false; }); el.querySelectorAll('[data-fi]').forEach((c2,k)=>c2.classList.toggle('on',F[k].on)); draw(); });
  el.querySelector('.pk-x').onclick=closePicker;
  q.oninput=draw; q.onkeydown=ev=>{ if(ev.key==='Enter'){ const first=list.querySelector('.pk-it[data-id]:not([data-id=""])')||list.querySelector('.pk-it'); if(first) first.click(); } };
  PK={el,out:ev=>{ if(!el.contains(ev.target)&&!anchor.contains(ev.target)) closePicker(); },key:ev=>{ if(ev.key==='Escape') closePicker(); }};
  setTimeout(()=>{ document.addEventListener('mousedown',PK.out,true); document.addEventListener('keydown',PK.key,true); },0);
  draw(); q.focus(); }
const PATH_GROUPS=()=>PATH_ORDER.map(p=>[p,`${pathImg(p,16)} ${ES_PATH[p]}`]);
const ROLES=['DPS','Amplificador','Debilitador','Curación','Escudo','Ruptura','DoT','Seguimiento','Invocación','Energía','Adelanto','Exultación'];
const ROLE_ICON={DPS:'⚔️',Amplificador:'📣',Debilitador:'🕸️','Curación':'💚',Escudo:'🛡️',Ruptura:'💥',DoT:'☣️',Seguimiento:'⚡','Invocación':'🐾','Energía':'🔋',Adelanto:'⏩','Exultación':'🎭'};
function rolesHtml(c){ return (c.roles&&c.roles.length)?`<div class="roles">${c.roles.map(r=>`<span class="rl" title="${r}">${ROLE_ICON[r]||''} ${r}</span>`).join('')}</div>`:''; }
function charPicker(anchor,cur,onPick,showBuilds){ const B={}; DBX.rows('builds').forEach(b=>{ (B[b.personaje_id]=B[b.personaje_id]||{n:0,mine:false}); B[b.personaje_id].n++; if(b.mi_build) B[b.personaje_id].mine=true; });
  openPicker(anchor,{title:'Elegir personaje',current:cur,groups:PATH_GROUPS(),onPick,
    items:D.chars.map(c=>({id:c.id,label:c.name,sub:`${elImg(c.element,12)} ${ES_EL[c.element]} · ${stars(c.rarity)}${c.roles&&c.roles.length?' · '+c.roles.slice(0,3).join(', '):''}`,img:pic(c.icon,c.name,c.element,34),group:c.path,search:(c.roles||[]).join(' ')+' '+c.name+' '+(c.nameEs||'')+' '+ES_EL[c.element]+' '+ES_PATH[c.path],
      badge:B[c.id]?`<span class="tag ${B[c.id].mine?'man':''}">${B[c.id].mine?'★ ':''}${B[c.id].n} build${B[c.id].n>1?'s':''}</span>`:'',data:c})),
    filters:[{key:'mine',label:'🧩 Mis builds',test:x=>!!B[x.id],on:false},{key:'star',label:'★ Build por defecto',test:x=>B[x.id]&&B[x.id].mine},
      ...HSR.ELEMS.map(e=>({key:e,row:'el',icon:elImg(e,18),label:ES_EL[e],test:x=>x.data.element===e,excl:'el'})),
      ...ROLES.map(r=>({key:'r_'+r,row:'role',icon:ROLE_ICON[r]||r[0],label:r,test:x=>(x.data.roles||[]).includes(r),excl:'role'}))] }); }
function buildPicker(anchor,c,cur,onPick){ const bl=buildsOf(c.id);
  openPicker(anchor,{title:`Builds de ${c.name}`,current:cur||'',none:'Plantilla automática (según su rol)',onPick,
    items:bl.map(b=>{ const lc=lcById(b.cono_id), sa=setById(b.set_a), pl=setById(b.planar); return {id:b.build_id,label:`${b.mi_build?'★ ':''}${b.nombre}`,sub:`E${b.eidolon||0}${b.ex?' + EX':''} · ${lc?(lc.nameEs||lc.name)+' S'+(b.superposicion||1):'sin cono'} · ${sa?setLabel(sa):'—'}${b.modo_reliquias==='2+2'?' + '+setLabel(setById(b.set_b)):''} · ${pl?setLabel(pl):'—'}`,img:pic(lc&&lc.icon,lc?lc.name:'Build',null,34,false),search:b.nombre+' '+(b.notas||'')+' '+(b.dueno||''),badge:b.dueno?`<span class="tag">de ${b.dueno}</span>`:''}; }) }); }
function lcPicker(anchor,c,cur,onPick){ const L=D.lcs;
  openPicker(anchor,{title:`Cono de luz · ${ES_PATH[c.path]}`,current:cur||'',none:'Sin cono',groups:[[5,'5★'],[4,'4★'],[3,'3★']],onPick,
    items:L.map(l=>({id:l.id,label:l.nameEs||l.name,sub:`${l.name} · ${pathImg(l.path,12)} ${ES_PATH[l.path]}${l.path!==c.path?' · <span style="color:var(--warn)">otra vía: no da efecto</span>':''}`,img:pic(l.icon,l.name,null,38,false),group:l.rarity,search:l.name+' '+(l.nameEs||'')+' '+(l.desc||''),data:l})),
    filters:[{key:'path',label:`Solo ${ES_PATH[c.path]}`,test:x=>x.data.path===c.path,on:true}] }); }
function setPicker(anchor,planar,cur,c,onPick){ const L=D.sets.filter(x=>x.planar===planar);
  openPicker(anchor,{title:planar?'Ornamento planar (2 piezas)':'Set de reliquias',current:cur||'',none:'Ninguno',groups:BONUS_GROUPS.map(g=>[g[0],g[1]]),onPick,
    items:L.map(x=>({id:x.id,label:setLabel(x),sub:((x.descEs&&x.descEs[0])||x.desc[0]||'').slice(0,80),img:pic(x.icon,x.name,null,34,false),group:bonusGroup(x),search:x.name+' '+(x.nameEs||'')+' '+x.desc.join(' ')+' '+(x.descEs||[]).join(' ')})),
    filters:c?[{key:'el',label:`Encaja con ${ES_EL[c.element]}`,test:x=>new RegExp((c.element)+' DMG','i').test((D.sets.find(s=>s.id===x.id).desc[0])||'')}]:[] }); }

// =============== EDITOR DE PUESTO / BUILD (compartido) ===============
function previewStats(s){ const c=charById(s.id); try{ return HSR.panel(HSRB.cfgFromSlot(s,c)); }catch(e){ console.error(e); return {}; } }
function buildsOf(id){ return DBX.rows('builds','personaje_id=?',[String(id)]).sort((a,b)=>(b.mi_build||0)-(a.mi_build||0)||(a.dueno?1:0)-(b.dueno?1:0)||String(a.nombre).localeCompare(b.nombre)); }
function slotHtml(s,i,mode){ // mode: 'sim' | 'build'
  const c=charById(s.id); const st=previewStats(s);
  const relicSets=D.sets.filter(x=>!x.planar), planars=D.sets.filter(x=>x.planar);
  const byPath={}; D.chars.forEach(x=>{(byPath[x.path]=byPath[x.path]||[]).push(x);});
  const lc=lcById(s.lc), sa=setById(s.setA), sb=setById(s.setB), pl=setById(s.planar);
  const bl=mode==='sim'?buildsOf(s.id):[];
  const opt=(v,cur,label)=>`<option value="${v}" ${String(v)===String(cur)?'selected':''}>${label}</option>`;
  return `<div class="slot ${s.carry?'carry':''}" data-i="${i}">
    ${mode==='sim'?`<div class="top"><b>Puesto ${i+1}</b><label style="flex-direction:row;align-items:center;gap:5px"><input type="radio" name="carry" ${s.carry?'checked':''} data-f="carry"> DPS principal</label></div>`:''}
    <div class="pk-lbl">Personaje</div>${pkBtn('id',pic(c.icon,c.name,c.element,44),`<b>${c.name}</b><span class="note">${ES_EL[c.element]} · ${ES_PATH[c.path]}${buildsOf(c.id).length?` · ${buildsOf(c.id).length} build(s)`:''}</span>`)}
    ${mode==='sim'?`<div class="pk-lbl">Build</div>${pkBtn('build','<span class="pk-ico">🧩</span>',(()=>{ const b=bl.find(x=>x.build_id===s.buildId); return b?`<b>${b.mi_build?'★ ':''}${b.nombre}</b><span class="note">${b.notas?b.notas.slice(0,60):'Build guardada'}</span>`:`<b>Plantilla automática</b><span class="note">${bl.length?bl.length+' build(s) guardada(s) disponibles':'Sin builds guardadas para este personaje'}</span>`; })())}`:''}
    ${extLinks('char',c)}<div style="margin:4px 0">${isManual(c.id)?'':'<span class="tag auto">Sin guion: no se puede simular</span>'}<span class="tag">${elImg(c.element,13)} ${ES_EL[c.element]}</span><span class="tag">${pathImg(c.path,13)} ${ES_PATH[c.path]}</span>${c.memosprite?'<span class="tag">Mnemoduende: '+(c.memosprite.nameEs||c.memosprite.name)+'</span>':''}</div>
    <details><summary>Rastros · ${HSRB.LEVELS.map(([k,,,max])=>s.lv?.[k]||max).join(' / ')}</summary>
      <div class="note">Niveles base antes de eidolones. Vacío usa el máximo.</div>
      <div class="adj">${HSRB.LEVELS.map(([k,,label,max])=>`<label>${label}<select data-lv="${k}">${opt('',s.lv?.[k]||'','Máx. ('+max+')')}${Array.from({length:max},(_,i)=>opt(i+1,s.lv?.[k],i+1)).join('')}</select></label>`).join('')}</div>
    </details>
    <div class="note">Eidolón (activar uno incluye los anteriores)</div>
    <div class="eid">${[0,1,2,3,4,5,6].map(k=>`<button data-e="${k}" class="${k<=s.eid&&(k>0||s.eid===0)?'on':''}" title="${k&&c.eidolons[k-1]?c.eidolons[k-1].name:'Sin eidolones'}">E${k}</button>`).join('')}</div>
    ${c.ex?`<label class="exbox" title="${(c.ex.descEs||c.ex.desc).replace(/"/g,'&quot;')}"><input type="checkbox" data-f="ex" ${s.ex?'checked':''}> <b>EX</b> Eidolón de afinidad: ${c.ex.nameEs||c.ex.name} <span class="note">(opcional, independiente del E0–E6)</span></label>`:''}
    ${(c.enhanced&&c.enhanced.length)||c.enh?`<label style="flex-direction:row;align-items:center;gap:6px;margin:4px 0"><input type="checkbox" data-f="enhanced" ${s.enhanced?'checked':''}> Kit mejorado (cambia habilidades, rastros y eidolones)</label>`:''}
    <div class="pk-lbl">Cono de luz</div><div class="row" style="gap:6px;align-items:stretch">${pkBtn('lc',pic(lc&&lc.icon,lc?lc.name:'Cono',null,44,false),lc?`<b>${lc.nameEs||lc.name}</b><span class="note">${stars(lc.rarity)} ${lc.name}</span>`:'<b>Sin cono</b>','grow')}<label style="width:62px">S<select data-f="lcS">${[1,2,3,4,5].map(k=>opt(k,s.lcS,k)).join('')}</select></label></div>
    <div class="note" style="margin-top:6px">Reliquias</div>
    <div class="seg"><button data-rm="4" class="${s.relicMode!=='2+2'?'on':''}">4 piezas</button><button data-rm="2+2" class="${s.relicMode==='2+2'?'on':''}">2 + 2</button></div>
    <div class="pk-lbl">${s.relicMode==='2+2'?'Set A (2 piezas)':'Set de reliquias (4 piezas)'}</div>${pkBtn('setA',pic(sa&&sa.icon,sa?sa.name:'Set',null,40,false),sa?`<b>${setLabel(sa)}</b><span class="note">${sa.name}</span>`:'<b>Ninguno</b>')}
    ${s.relicMode==='2+2'?`<div class="pk-lbl">Set B (2 piezas)</div>${pkBtn('setB',pic(sb&&sb.icon,sb?sb.name:'Set',null,40,false),sb?`<b>${setLabel(sb)}</b><span class="note">${sb.name}</span>`:'<b>Ninguno</b>')}`:''}
    <div class="pk-lbl">Ornamento planar</div>${pkBtn('planar',pic(pl&&pl.icon,pl?pl.name:'Ornamento',null,40,false),pl?`<b>${setLabel(pl)}</b><span class="note">${pl.name}</span>`:'<b>Ninguno</b>')}
    <details ${mode==='build'?'open':''}><summary>Estadísticas de reliquias (principales y secundarias)</summary>
      <div class="adj">${['body','feet','sphere','rope'].map(k=>`<label>${({body:'Cuerpo',feet:'Pies',sphere:'Esfera',rope:'Cuerda'})[k]}<select data-m="${k}">${HSRB.MAIN_OPTS[k].map(o=>opt(o,s.main[k],HSRB.MAIN_LABEL[o])).join('')}</select></label>`).join('')}</div>
      <div class="note" style="margin-top:6px">Secundarias (totales de las 6 piezas)</div>
      <div class="adj">${HSRB.SUBKEYS.map(([k,col,l,p])=>`<label>${l}${p?' %':''}<input type="number" step="any" data-sub="${k}" value="${s.subs[k]?(p?+(s.subs[k]*100).toFixed(1):+(+s.subs[k]).toFixed(1)):''}"></label>`).join('')}<label>Exultación extra %<input type="number" step="any" data-ex="1" value="${s.extraElation?+(s.extraElation*100).toFixed(1):''}"></label></div>
      <div class="note">Cabeza (HP 705) y manos (ATK 352) se suman siempre.</div></details>
    <div class="stats">${STATS_SHOW.map(([k,l,p])=>`<div><span class="note">${l}</span><b>${p?pct(st[k]||0):fmt(st[k]||0)}</b></div>`).join('')}</div>
    ${mode==='sim'?`<div class="row" style="margin-top:8px"><input class="grow" data-bn placeholder="Nombre para guardar como build" value=""><label style="flex-direction:row;gap:4px;align-items:center"><input type="checkbox" data-bm> Mi build</label><button class="btn sec" data-bs>Guardar</button></div>`:''}
    ${(c.insights||[]).length?`<details><summary>💡 Insights (${c.insights.length})</summary>${c.insights.map(x=>`<div class="note" style="margin:4px 0">${INS_ICON[x.cat]||'•'} <b>${x.cat}:</b> ${x.text}</div>`).join('')}</details>`:''}
    <details><summary>Eidolones</summary>${HSR.kitOf(c,s.enhanced).eidolons.map(e=>`<div class="sk" style="${e.rank<=s.eid?'':'opacity:.6'}"><b>E${e.rank} · ${e.nameEs||e.name}</b>${e.rank<=s.eid?' <span class="tag man">activo</span>':''}<div class="desc">${e.descEs||e.desc}</div></div>`).join('')}</details>
  </div>`;
}
function bindSlot(div,s,rerender,mode){
  const c=()=>charById(s.id);
  const setChar=id=>{ const nc=charById(id); const mine=DBX.rows('builds','personaje_id=? AND mi_build=1',[nc.id])[0];
    const carry=s.carry; Object.keys(s).forEach(k=>delete s[k]); Object.assign(s, mine&&mode==='sim'?HSRB.slotFromBuild(mine):HSRB.slotFromTemplate(nc,HSRB.defaultTemplate(nc),D.lcs,D.sets),{carry}); rerender(); };
  div.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{ const f=btn.dataset.pick; const c0=c();
    if(f==='id') charPicker(btn,s.id,setChar,mode==='sim');
    else if(f==='build') buildPicker(btn,c0,s.buildId,id=>{ const carry=s.carry; if(!id) Object.assign(s,HSRB.slotFromTemplate(c0,HSRB.defaultTemplate(c0),D.lcs,D.sets),{carry,buildId:null}); else { const b=DBX.rows('builds','build_id=?',[id])[0]; if(b) Object.assign(s,HSRB.slotFromBuild(b),{carry}); } rerender(); });
    else if(f==='lc') lcPicker(btn,c0,s.lc,id=>{ s.lc=id||null; rerender(); });
    else setPicker(btn,f==='planar',s[f],c0,id=>{ s[f]=id||null; rerender(); }); });
  const cr=div.querySelector('[data-f=carry]'); if(cr) cr.onchange=()=>{ cur.team.forEach(t=>t.carry=false); s.carry=true; rerender(); };
  div.querySelectorAll('[data-lv]').forEach(el=>el.onchange=()=>{
    s.lv=s.lv||{};
    if(el.value) s.lv[el.dataset.lv]=+el.value;
    else delete s.lv[el.dataset.lv];
    rerender();
  });
  div.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{ s.eid=+b.dataset.e; rerender(); });
  const en=div.querySelector('[data-f=enhanced]'); if(en) en.onchange=()=>{ s.enhanced=en.checked; rerender(); };
  const exb=div.querySelector('[data-f=ex]'); if(exb) exb.onchange=()=>{ s.ex=exb.checked; rerender(); };
  ['lcS'].forEach(f=>{ const el=div.querySelector(`[data-f=${f}]`); if(el) el.onchange=()=>{ s[f]=f==='lcS'?+el.value:(el.value||null); rerender(); }; });
  div.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ s.relicMode=b.dataset.rm; if(s.relicMode==='4') s.setB=null; rerender(); });
  div.querySelectorAll('[data-m]').forEach(el=>el.onchange=()=>{ s.main[el.dataset.m]=el.value; rerender(); });
  div.querySelectorAll('[data-sub]').forEach(el=>el.onchange=()=>{ const k=el.dataset.sub; const p=(HSRB.SUBKEYS.find(x=>x[0]===k)||[])[3]; const v=+el.value||0; s.subs[k]=p?v/100:v; rerender(); });
  const ex=div.querySelector('[data-ex]'); if(ex) ex.onchange=()=>{ s.extraElation=(+ex.value||0)/100; rerender(); };
  const bs=div.querySelector('[data-bs]'); if(bs) bs.onclick=()=>{ const name=div.querySelector('[data-bn]').value.trim()||`${c().name} · ${today()}`; const mine=div.querySelector('[data-bm]').checked;
    const id=(s.buildId&&DBX.rows('builds','build_id=?',[s.buildId])[0]&&DBX.rows('builds','build_id=?',[s.buildId])[0].nombre===name)?s.buildId:`b-${Date.now().toString(36)}`;
    if(mine) DBX.rows('builds','personaje_id=? AND mi_build=1',[s.id]).forEach(b=>DBX.upsert('builds',Object.assign(b,{mi_build:0})));
    VB.put(HSRB.buildFromSlot(s,id,name,c().name,mine),'editada'); s.buildId=id; rerender(); renderBuilds(); };
}

// =============== SIMULADOR ===============
const PRESETS=[
  ['Exultación: Sparxie · Yao Guang · Aha · Aventurine • Waveflair',['Sparxie','Yao Guang','Aeon ★ Aha','Aventurine • Waveflair']],
  ['Superruptura: Firefly · TB Armonía · Ruan Mei · Gallagher',['Firefly','Trailblazer • Harmony','Ruan Mei','Gallagher']],
  ['Recuerdo: Castorice · Tribbie · Cyrene · Hyacine',['Castorice','Tribbie','Cyrene','Hyacine']],
  ['Phainon · Sunday · Cyrene · Hyacine',['Phainon','Sunday','Cyrene','Hyacine']],
  ['Himeko • Nova · Robin · Tribbie · Huohuo',['Himeko • Nova','Robin','Tribbie','Huohuo']],
  ['Seele · Sparkle · Silver Wolf · Huohuo',['Seele','Sparkle','Silver Wolf','Huohuo']],
];
const MODE_ES={moc:'Memoria del Caos',pf:'Ficción Pura',as:'Sombra Apocalíptica',aa:'Arbitraje de Anomalías'};
function renderSim(){
  const groups={}; SCEN.forEach(s=>{ const g=`${MODE_ES[s.mode]||s.mode} · ${s.groupEs||s.group}${s.current?' (vigente'+(s.end?' hasta '+s.end.slice(0,10):'')+')':s.upcoming?' (próximo, desde '+s.begin.slice(0,10)+')':' (anterior)'}`; (groups[g]=groups[g]||[]).push(s); });
  const eq=DBX.rows('equipos');
  $('#t-sim').innerHTML=`
  <div class="card"><h2>1 · Modo, sala y enemigos</h2>
    <div class="row"><label class="grow">Sala<select id="scen">${Object.entries(groups).map(([g,l])=>`<optgroup label="${g}">${l.map(s=>`<option value="${s.key}">${s.nodeName}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label>Ciclos máx.<input type="number" id="cycles" min="1" max="45"></label>
    <label title="Evento de la 4.8: en las etapas corroídas el jefe de la última oleada revive en estado de Voracidad y hay que reducirle la vida máxima. Míralo en el juego: al entrar aparece «Corrosión de la Voracidad · Niv. de contaminación». El número que sale en la insignia del jefe es el nivel.">Corrosión de la Voracidad<select id="corroN"><option value="0">No</option><option value="1">Nivel I</option><option value="2">Nivel II</option><option value="3">Nivel III</option><option value="4">Nivel IV</option></select></label>
    <label title="La mejora que acompaña al evento. Nivel 1: +150 ATQ, +120 DEF, +300 VIT, +15 % Daño CRIT. Nivel 2: añade +8 VEL. Nivel 3: +300 ATQ, +240 DEF, +600 VIT, +12 VEL, +30 % Daño CRIT.">Ayuda de Aha<select id="corroA"><option value="0">No</option><option value="1">Nivel 1</option><option value="2">Nivel 2 (pequeña)</option><option value="3">Nivel 3 (gran ayuda)</option></select></label></div><div id="scenInfo"></div><div id="enemies"></div></div>
  <div class="card"><h2>2 · Equipo</h2>
    <div class="row" style="margin-bottom:8px"><label class="grow">Equipo<select id="preset"><optgroup label="Ejemplos">${PRESETS.map((p,i)=>`<option value="p${i}">${p[0]}</option>`).join('')}</optgroup>${eq.length?`<optgroup label="Mis equipos">${eq.map(e=>`<option value="e:${e.equipo_id}">${e.nombre}</option>`).join('')}</optgroup>`:''}</select></label></div>
    <div class="row" style="margin-bottom:10px"><input id="eqName" class="grow" placeholder="Nombre para guardar este equipo (guarda las 4 builds)"><button class="btn sec" id="eqSave">Guardar equipo</button></div>
    <div class="grid4" id="team"></div>
    <p class="note">Al elegir un personaje se carga su build marcada como ★ Mi build si existe; si no, una plantilla automática según su rol. Las estadísticas salen de la base del personaje + cono + rastros + sets (4 piezas o 2+2) + ornamento + reliquias.</p></div>
  <div class="card"><h2>3 · Simular</h2>
    <div class="row"><label>Crítico<select id="critMode"><option value="expected">Valor esperado</option><option value="random" selected>Aleatorio (semilla)</option></select></label>
    <label>Energía inicial<select id="startE"><option value="1">50% (normal)</option><option value="2">100%</option></select></label>
    <label style="flex-direction:row;gap:6px;align-items:center" title="Los enemigos hacen daño según sus habilidades, los aliados pueden caer, cuentan curas, escudos y efectos de sala sobre la vida"><input type="checkbox" id="hpOn" checked> Considerar la vida de los aliados</label>
    <label>Técnicas<select id="tech"><option value="1">Según el plan de abajo</option><option value="0">No usar ninguna</option></select></label>
    <label>Búsqueda<select id="prof"><option value="90">Jugada a jugada (hasta 1 min y medio)</option><option value="300">A fondo (hasta 5 min)</option><option value="0">Rápida (solo estrategias generales)</option></select></label>
    <label>Validación por plan<select id="validationRuns"><option value="12">12 ensayos</option><option value="32" selected>32 ensayos</option><option value="100">100 ensayos</option></select></label>
    <button class="btn" id="run">Comparar estrategias</button><span class="spin" id="spin">Probando combinaciones…</span></div>
    <p class="note">La selección y la validación usan semillas distintas. La validación ocurre después de la búsqueda y suma tiempo. Para decidir una inversión, conserva los críticos aleatorios y la vida de los aliados.</p>
    <div id="techPlan"></div></div>`;
  $('#preset').onchange=()=>{ const v=$('#preset').value; if(v.startsWith('p')) loadTeam(PRESETS[+v.slice(1)][1]); else loadEquipo(v.slice(2)); };
  $('#scen').onchange=()=>loadScen($('#scen').value);
  $('#eqSave').onclick=saveEquipo;
  $('#run').onclick=run;
  loadScen((SCEN.find(s=>s.current)||SCEN[0]).key); $('#scen').value=cur.scen.key;
  if(!cur.team.length) loadTeam(PRESETS[0][1]); else renderTeam();
}
function loadScen(key){
  const s=SCEN.find(x=>x.key===key); cur.scen=s; cur.waves=JSON.parse(JSON.stringify(s.waves)); $('#cycles').value=s.cycles; { const c=(HSR.CORRO_SALA||{})[key]||{nivel:0,ayuda:0}; $('#corroN').value=c.nivel; $('#corroA').value=c.ayuda; }
  const b=s.buff;
  $('#scenInfo').innerHTML=`${confSala(s.key)}${b?`<div class="okbox"><b>${b.nameEs||b.name||'Efecto de sala'}</b><br>${(b.descEs||b.desc||'').replace(/\n/g,'<br>')}</div>`:''}<p class="note">${s.mode==='as'?'Sombra Apocalíptica: el jefe recibe −50% de daño hasta romper su tenacidad.':s.mode==='pf'?'Ficción Pura: oleadas continuas con jefe al final.':s.mode==='aa'?'Arbitraje de Anomalías: cada caballero y el rey con equipos distintos.':'Memoria del Caos: dos oleadas por nodo.'}</p>`;
  renderEnemyEdit();
}
function slotFor(c){ const mine=DBX.rows('builds','personaje_id=? AND mi_build=1',[c.id])[0]; return mine?HSRB.slotFromBuild(mine):HSRB.slotFromTemplate(c,HSRB.defaultTemplate(c),D.lcs,D.sets); }
function loadTeam(names){ cur.team=names.map((n,i)=>{ const c=charByName(n)||D.chars[i]; return Object.assign(slotFor(c),{carry:i===0}); }); renderTeam(); }
function loadEquipo(id){ const e=DBX.rows('equipos','equipo_id=?',[id])[0]; if(!e) return;
  cur.team=[e.build_1,e.build_2,e.build_3,e.build_4].map((bid,i)=>{ const b=bid&&DBX.rows('builds','build_id=?',[bid])[0]; return Object.assign(b?HSRB.slotFromBuild(b):Object.assign(slotFor(D.chars[i])),{carry:(e.dps||1)===i+1}); });
  $('#eqName').value=e.nombre; renderTeam(); }
function saveEquipo(){ const name=$('#eqName').value.trim()||cur.team.map(s=>charById(s.id).name.split(' ')[0]).join(' · ');
  const ids=cur.team.map(s=>{
    const prev=s.buildId&&DBX.rows('builds','build_id=?',[s.buildId])[0];
    const c=charById(s.id), id=VB.nuevoId('b');
    const row=HSRB.buildFromSlot(s,id,c.name+' · equipo '+name,c.name,false);
    if(prev&&VB.igual(row,prev)) return s.buildId;
    // Una variante de inversión no debe sobrescribir la build de origen.
    DBX.upsert('builds',row,false);
    s.buildId=id;
    return id;
  });
  const eid='e-'+norm(name).replace(/[^a-z0-9]+/g,'-').slice(0,40);
  DBX.upsert('equipos',{equipo_id:eid,nombre:name,build_1:ids[0],build_2:ids[1],build_3:ids[2],build_4:ids[3],dps:cur.team.findIndex(s=>s.carry)+1,sala_id:cur.scen&&cur.scen.key},false);
  renderSim(); renderBuilds(); }
function renderTeam(){
  setTimeout(renderTech,0);
  $('#team').innerHTML=cur.team.map((s,i)=>slotHtml(s,i,'sim')).join('');
  $('#team').querySelectorAll('.slot').forEach(div=>bindSlot(div,cur.team[+div.dataset.i],renderTeam,'sim'));
  let ch=$('#cohesion'); if(!ch){ ch=document.createElement('div'); ch.id='cohesion'; ch.style.marginTop='8px'; $('#team').after(ch); }
  ch.innerHTML=cohesionHtml(cur.team);
}
function renderEnemyEdit(){
  const box=$('#enemies'); const items=[];
  cur.waves.forEach((w,wi)=>{ if(Array.isArray(w)) w.forEach(e=>items.push({e,label:`Oleada ${wi+1}`})); else { const u={}; w.pool.forEach(e=>{ u[e.name]=u[e.name]||{e,n:0}; u[e.name].n++; }); Object.values(u).forEach(x=>items.push({e:x.e,label:`Oleada ${wi+1} · ×${x.n}`,group:w.pool.filter(p=>p.name===x.e.name)})); } });
  box.innerHTML=items.map((it,i)=>{ const e=it.e; return `<div class="enemy" data-i="${i}"><div class="ch">${pic(e.img,e.name,e.weak[0],40)}<div><b>${e.nameEs||e.name}</b> <span class="note">${e.nameEs&&e.name!==e.nameEs?e.name:''}</span><br><span class="tag">${it.label}</span><span class="tag">${{boss:'Jefe',elite:'Élite',normal:'Normal'}[e.type]||e.type} · Nv ${e.lvl}</span></div></div>
    <div class="row" style="margin-top:6px"><label>HP<input type="number" data-k="hp" value="${e.hp}" style="width:110px"></label><label>Tenacidad<input type="number" data-k="tough" value="${e.tough}"></label><label>VEL<input type="number" step="any" data-k="spd" value="${e.spd}"></label><label>RES Efecto<input type="number" step="any" data-k="effRes" value="${e.effRes}"></label></div>
    <div style="margin-top:6px" class="chips">${HSR.ELEMS.map(el=>`<span class="chip ${e.weak.includes(el)?'on':''}" data-el="${el}" style="${e.weak.includes(el)?`background:var(--${el});border-color:var(--${el})`:''}">${elImg(el,12)} ${ES_EL[el]}</span>`).join('')}</div>
    <details><summary>Habilidades del enemigo (${e.skills.length})</summary>${e.skills.map(s=>`<div class="sk"><b>${s.nameEs||s.name}</b><div class="desc">${s.descEs||s.desc}</div></div>`).join('')}</details></div>`; }).join('');
  box.querySelectorAll('.enemy').forEach(div=>{ const it=items[+div.dataset.i]; const tg=it.group||[it.e];
    div.querySelectorAll('input').forEach(inp=>inp.onchange=()=>tg.forEach(e=>e[inp.dataset.k]=+inp.value));
    div.querySelectorAll('.chip').forEach(ch=>ch.onclick=()=>{ const el=ch.dataset.el; tg.forEach(e=>{ const i=e.weak.indexOf(el); if(i>=0){ e.weak.splice(i,1); e.res[el]=0.2; } else { e.weak.push(el); e.res[el]=0; } }); renderEnemyEdit(); }); });
}
// Plan de técnicas: solo un personaje entra en combate atacando; lo demás se combina
const TECH_ES={ATK:['⚔️','Ataque de entrada','Ataca al enemigo para iniciar el combate: solo uno por combate.'],DIM:['🌀','Dimensión especial','Crea una dimensión alrededor del personaje. En el mapa solo se ve una, pero el efecto de combate de cada técnica usada se conserva.'],FIELD:['🎯','Campo / estado en área','Afecta a enemigos en un área; se mantiene al cambiar de personaje.'],BUFF:['✨','Efecto para el combate','Se aplica al iniciar el próximo combate; se puede combinar.']};
function techSig(){ return cur.team.map(s=>s.id).join(','); }
function renderTech(){ const box=$('#techPlan'); if(!box||!cur.team.length) return; const chars=cur.team.map(s=>charById(s.id));
  if(!cur.tech||cur.tech.sig!==techSig()){ const p=HSR.techPlan(chars,Math.max(0,cur.team.findIndex(s=>s.carry))); cur.tech={use:p.use,entry:p.entry,types:p.types,sig:techSig()}; }
  const T=cur.tech;
  box.innerHTML=`<details class="grp" open style="margin-top:10px"><summary>🎬 <b>Plan de técnicas (antes del combate)</b> <span class="note">quién entra atacando y qué técnicas se usan</span></summary><div class="tw" style="margin:0 12px 12px"><table><tr><th>Personaje</th><th>Técnica</th><th>Tipo</th><th>Usar</th><th>Entra en combate</th></tr>
    ${chars.map((c,i)=>{ const tk=c.skills.find(x=>x.type==='Maze'); const ty=T.types[i]; if(!ty) return `<tr><td>${c.name}</td><td colspan="4" class="note">Sin técnica</td></tr>`; const [ic,lab,help]=TECH_ES[ty];
      return `<tr><td>${avatar(c.name,c.element,26,c.icon)} ${c.name}</td><td><b>${tk.nameEs||tk.name}</b><div class="note">${fillDesc(tk.descEs||tk.desc,tk.params&&tk.params[0]).slice(0,170)}…</div></td><td title="${help}">${ic} ${lab}</td>
        <td><input type="checkbox" data-tu="${i}" ${T.use[i]&&(ty!=='ATK'||T.entry===i)?'checked':''} ${ty==='ATK'?'disabled title="Las técnicas de ataque se usan solo si ese personaje entra en combate"':''}></td>
        <td>${ty==='ATK'?`<label style="flex-direction:row;gap:5px;align-items:center"><input type="radio" name="techEntry" data-te="${i}" ${T.entry===i?'checked':''}> entra atacando</label>`:'<span class="note">—</span>'}</td></tr>`; }).join('')}
    <tr><td colspan="5"><label style="flex-direction:row;gap:5px;align-items:center"><input type="radio" name="techEntry" data-te="-1" ${T.entry<0?'checked':''}> Nadie usa técnica de ataque (entra con un ataque normal)</label><div class="note">Solo una técnica de ataque puede iniciar el combate; las demás de ataque no se usan. Varias Dimensiones especiales sí se combinan: aunque en el mapa solo se vea la última, al entrar en combate se aplican todas las técnicas usadas (comprobado con partidas grabadas).</div></td></tr></table></div></details>`;
  box.querySelectorAll('[data-te]').forEach(r=>r.onchange=()=>{ T.entry=+r.dataset.te; T.types.forEach((ty,j)=>{ if(ty==='ATK') T.use[j]=j===T.entry; }); renderTech(); });
  box.querySelectorAll('[data-tu]').forEach(cb=>cb.onchange=()=>{ const i=+cb.dataset.tu; T.use[i]=cb.checked; renderTech(); });
}
function corroUI(){ const n=+(($('#corroN')||{}).value||0), a=+(($('#corroA')||{}).value||0); return n||a?{nivel:n,ayuda:a}:null; }
function buildSetup(){ const sc=cur.scen; return {packVer:String(HSR.pack.ver),dataVer:String(D.versions[0]?.version||'?'),scenario:{name:`${MODE_ES[sc.mode]} · ${sc.groupEs||sc.group} · ${sc.nodeName}`,mode:sc.mode,cycles:+$('#cycles').value||sc.cycles,buff:sc.buff,corro:corroUI(),waves:JSON.parse(JSON.stringify(cur.waves))},
  team:cur.team.map(s=>HSRB.cfgFromSlot(s,charById(s.id))), maxCycles:+$('#cycles').value||sc.cycles, owned:DBX.rows('builds').filter(b=>b.mi_build&&!b.dueno).map(b=>String(b.personaje_id)), hp:!!($('#hpOn')&&$('#hpOn').checked), tech:cur.tech&&cur.tech.sig===techSig()?{use:cur.tech.use.map((u,i)=>u&&(cur.tech.types[i]!=='ATK'||cur.tech.entry===i)),entry:cur.tech.entry}:undefined}; }
async function run(){
  const sp=$('#spin'); sp.style.display='inline'; $('#run').disabled=true; sp.textContent='Preparando…'; await new Promise(z=>setTimeout(z,30));
  try{ const setup=buildSetup(), slots=JSON.parse(JSON.stringify(cur.team)), scen=cur.scen; const t0=performance.now(); const tech=$('#tech').value==='1';
      const o=await HSR.optimizeAsync(setup,{validationRuns:+$('#validationRuns').value,critMode:$('#critMode').value,startEnergy:+$('#startE').value,techniques:tech,refine:+$('#prof').value?2000:0,ms:+$('#prof').value*1000},(n,b,phase)=>{ if(phase){ sp.textContent=phase+' · '+n+' simulaciones'; return; } sp.textContent=`${n} variantes probadas · mejor hasta ahora: ${headline(setup.scenario.mode,b.r,setup).join(' ')}`; });
      const best=o.sel||o.ranked[0]; const sample={}; const det=HSR.simulate(setup,best.policy,{log:true,seed:o.sel?o.sel.seed:7,sample});
      LAST={setup,o,det,sample,slots,scen,ms:performance.now()-t0};
      renderResults(setup,o,det,sample,performance.now()-t0); tab('res');
  }catch(e){ console.error(e); $('#t-res').innerHTML=`<div class="card warnbox">Error en la simulación: ${e.message}</div>`; tab('res'); }
  sp.style.display='none'; sp.textContent='Probando combinaciones…'; $('#run').disabled=false;
}
let LAST=null;

// =============== MIS BUILDS ===============
let BED=null, BF=null; // build en edición
function renderBuilds(){
  if(D.versions) $('#hdr').innerHTML=$('#hdr').innerHTML.replace(/\d+ builds/,DBX.count('builds')+' builds');
  if($('#bq')) BF={q:$('#bq').value,p:$('#bp').value,e:$('#be').value,so:$('#bstarOnly').checked,d:$('#bd').value};
  const B=DBX.rows('builds'); const E=DBX.rows('equipos');
  const byChar={}; B.forEach(b=>(byChar[b.personaje_id]=byChar[b.personaje_id]||[]).push(b));
  $('#t-builds').innerHTML=`
  <div class="card"><h2>Mis builds</h2>
    <p class="note">Guarda la build de cada personaje (eidolón, cono, sets 4 piezas o 2+2, ornamento y estadísticas de reliquias). Puedes tener <b>todas las que quieras por personaje</b>, tuyas o de otras personas. La marcada con ★ es la que el simulador carga sola; en el Simulador, el botón «Build» de cada puesto deja cambiar a cualquier otra. Puedes exportarlas a Excel, editarlas y volver a importarlas.</p>
    <div class="row"><button class="btn" id="bNew">+ Nueva build…</button>
    <button class="btn sec" id="bExp">📤 Exportar builds (.xlsx)</button><label class="btn sec" style="cursor:pointer">📥 Importar builds<input type="file" id="bImp" accept=".xlsx" style="display:none"></label></div>
    <details class="grp" style="margin-top:10px"><summary>🔗 <b>Importar desde Enka.Network</b> <span class="note">pega el enlace de una build o tu UID</span></summary><div style="margin:0 12px 12px">
      <div class="row"><input id="enkaUrl" class="grow" placeholder="https://enka.cc/Usuario/xxxx/1308/7283610/  ·  o tu UID (p. ej. 600123456)"><button class="btn sec" id="enkaGo">Buscar</button></div>
      <div id="enkaStep" class="note" style="margin-top:6px"></div>
      <textarea id="enkaJson" rows="4" style="width:100%;margin-top:6px;display:none" placeholder="Pega aquí el texto JSON que se abrió en la otra pestaña (Ctrl+A, Ctrl+C)"></textarea>
      <div id="enkaPrev"></div></div></details>
    <div id="bCuentas"></div><div id="bEditor"></div>
    <div class="row" style="margin-top:12px"><input id="bq" class="grow" placeholder="Buscar por personaje o nombre de build…"><label>Vía<select id="bp"><option value="">Todas</option>${PATH_ORDER.map(p=>`<option value="${p}">${ES_PATH[p]}</option>`).join('')}</select></label><label>Elemento<select id="be"><option value="">Todos</option>${HSR.ELEMS.map(e=>`<option value="${e}">${ES_EL[e]}</option>`).join('')}</select></label><label>De quién<select id="bd"><option value="">Todas</option><option value="m">Mías</option><option value="o">De otras personas</option></select></label><label style="flex-direction:row;gap:5px;align-items:center"><input type="checkbox" id="bstarOnly"> Solo ★</label></div>
    <div class="note" id="bCount" style="margin-top:6px"></div><div id="bList"></div>${historialHtml()}</div>
  <div class="card"><h2>Mis equipos</h2>${E.length?`<div class="tw"><table><tr><th>Equipo</th><th>Builds</th><th></th></tr>${E.map(e=>`<tr><td><b>${e.nombre}</b></td><td class="note">${[e.build_1,e.build_2,e.build_3,e.build_4].map((id,i)=>{ const b=DBX.rows('builds','build_id=?',[id||''])[0]; return `${(e.dps||1)===i+1?'⚔ ':''}${b?b.nombre:'—'}`; }).join(' · ')}</td><td style="white-space:nowrap"><button class="btn sec" data-eu="${e.equipo_id}">Usar</button> <button class="btn sec" data-edel="${e.equipo_id}">Borrar</button></td></tr>`).join('')}</table></div>`:'<p class="note">Guarda un equipo desde el Simulador para verlo aquí.</p>'}</div>`;
  if(BF){ $('#bq').value=BF.q; $('#bp').value=BF.p; $('#be').value=BF.e; $('#bstarOnly').checked=BF.so; $('#bd').value=BF.d||''; }
  bindEnka(); drawBuildList(); drawCuentas(); $('#t-builds').querySelectorAll('[data-rec]').forEach(b=>b.onclick=()=>{ VB.recuperar(+b.dataset.rec); renderBuilds(); });
  ['bq','bp','be','bstarOnly','bd'].forEach(id=>{ const el=$('#'+id); el.oninput=el.onchange=drawBuildList; });
  $('#bNew').onclick=()=>charPicker($('#bNew'),null,id=>{ const c=charById(id); BED={slot:HSRB.slotFromTemplate(c,HSRB.defaultTemplate(c),D.lcs,D.sets),id:null,name:'',mine:!buildsOf(c.id).some(b=>b.mi_build),notes:''}; drawEditor(); });
  $('#t-builds').querySelectorAll('[data-eu]').forEach(b=>b.onclick=()=>{ tab('sim'); loadEquipo(b.dataset.eu); });
  $('#t-builds').querySelectorAll('[data-edel]').forEach(b=>b.onclick=()=>{ DBX.del('equipos',{equipo_id:b.dataset.edel}); renderBuilds(); renderSim(); });
  $('#bExp').onclick=async()=>download(await DBX.exportXlsx(['builds','equipos'],{title:'Simulador HSR — mis builds y equipos'}),`hsr_builds_${today()}.xlsx`);
  $('#bImp').onchange=async ev=>{ const f=ev.target.files[0]; if(!f) return; await DBX.importXlsx(await f.arrayBuffer(),null,{alBuilds:L=>pedirImportar(L,f.name)}); renderBuilds(); renderSim(); };
  if(BED) drawEditor();
}
/** ¿De quién son? y ¿qué hago con las que ya existen? Se usa al importar de Enka y de Excel. */
function duenoHtml(mia,nombre,cambios,excel){ return `<div class="vb"><b>¿De quién son estas builds?</b><label><input type="radio" name="vbQ" value="m" ${mia?'checked':''}> Son mías</label><label><input type="radio" name="vbQ" value="o" ${mia?'':'checked'}> Son de otra persona: <input class="vbN" value="${VB.limpio(nombre)}" placeholder="Nombre de tu amigo"></label>
  ${excel?'':'<label class="vbM"><input type="checkbox" class="vbE" checked> Usarlas como mis builds por defecto (★)</label>'}
  ${cambios?`<b style="margin-top:6px">Algunas ya existen con otras estadísticas:</b><label><input type="radio" name="vbC" value="aparte" checked> Guardarlas aparte y conservar las que tengo</label><label><input type="radio" name="vbC" value="reemplazar"> Actualizar las que tengo (la versión anterior se puede recuperar)</label>`:''}</div>`; }
function bindDueno(box){ const f=()=>{ const m=box.querySelector('[name=vbQ]:checked').value==='m'; const e=box.querySelector('.vbM'); if(e) e.style.display=m?'':'none'; }; box.querySelectorAll('[name=vbQ]').forEach(x=>x.onchange=f); const n=box.querySelector('.vbN'); n.oninput=()=>{ box.querySelector('[name=vbQ][value=o]').checked=true; f(); }; f(); }
function leerDueno(box){ const m=box.querySelector('[name=vbQ]:checked').value==='m', c=box.querySelector('[name=vbC]:checked'), e=box.querySelector('.vbE'); return {mia:m,dueno:m?null:box.querySelector('.vbN').value.trim()||'Otra persona',conflicto:c?c.value:'aparte',estrella:e?e.checked:'fila'}; }
function avisoBuilds(R,o){ const d=$('#bCuentas'); if(!d) return; const t=[R.nuevas?`${R.nuevas} build(s) agregada(s)`:'',R.reemplazadas?`${R.reemplazadas} actualizada(s)`:'',R.iguales?`${R.iguales} ya la(s) tenías igual`:''].filter(Boolean).join(' · ')||'Nada que guardar'; d.insertAdjacentHTML('afterbegin',`<div class="okbox">${t}${o&&!o.mia?`. Quedaron como de <b>${VB.limpio(o.dueno)}</b>; tus ★ no cambiaron.`:'.'}</div>`); }
/** Importar builds desde Excel: pregunta solo si hay algo que decidir. */
function pedirImportar(L,archivo){ const ej=L.filter(r=>/^ejemplo-/.test(r.build_id||'')), R=L.filter(r=>!/^ejemplo-/.test(r.build_id||'')); const fin=o=>{ const q=R.length?VB.importar(R,o):{nuevas:0,reemplazadas:0,iguales:0,map:{}}; ej.forEach(r=>{ if(DBX.upsert('builds',r,true)==='inserted') q.nuevas++; }); return q; };
  const A=VB.analizar(R), n=k=>A.filter(a=>a.estado===k).length; const propias=DBX.rows('builds').filter(b=>!/^ejemplo-/.test(b.build_id)); if(!R.length||!propias.length||n('igual')===A.length) return Promise.resolve(fin({mia:true,conflicto:'aparte',estrella:'fila'}));
  const cu=[...new Set(A.map(a=>a.row.dueno||a.cuenta).filter(Boolean))], ext=cu.filter(c=>!VB.esMia(c)); const mia=!cu.length||cu.some(c=>VB.esMia(c))||!VB.cuentas.mias.length;
  return new Promise(ok=>{ const d=document.createElement('dialog'); d.className='card vb-d'; d.innerHTML=`<h2 style="margin-top:0">Importar builds</h2><p class="note">${archivo||''}: ${[n('nueva')?n('nueva')+' nueva(s)':'',n('cambio')?n('cambio')+' que ya existe(n) y cambió':'',n('igual')?n('igual')+' igual(es) a las que tienes':''].filter(Boolean).join(' · ')}.</p>${duenoHtml(mia,ext[0]||'',n('cambio')>0,true)}<div class="row" style="margin-top:12px"><button class="btn" data-ok>Importar</button><button class="btn sec" data-no>No importar las builds</button></div>`;
    document.body.appendChild(d); bindDueno(d); const cierra=v=>{ d.close(); d.remove(); ok(v); }; d.querySelector('[data-ok]').onclick=()=>cierra(fin(leerDueno(d))); d.querySelector('[data-no]').onclick=()=>cierra(null); d.oncancel=e=>{ e.preventDefault(); cierra(null); }; d.showModal(); }); }
/** Si hay builds de varias cuentas y no se sabe cuáles son propias, lo pregunta una vez. */
function drawCuentas(){ const d=$('#bCuentas'); if(!d) return; const L=VB.sinClasificar(); if(!L.length){ d.innerHTML=''; return; } d.innerHTML=`<div class="warnbox"><b>Hay builds de más de una cuenta. Marca solo las tuyas:</b>${L.map((x,i)=>`<label style="flex-direction:row;gap:6px;align-items:flex-start;margin-top:6px"><input type="checkbox" data-cu="${i}" checked><span><b>${x.c}</b> · ${x.n} build(s)<br><span class="note">${x.pj.slice(0,6).join(', ')}${x.pj.length>6?'…':''}</span></span></label>`).join('')}<div class="note" style="margin:6px 0">Las que no marques quedarán con el nombre de su cuenta y sin ★. No se borra nada.</div><button class="btn sec" id="cuOk">Guardar</button></div>`;
  $('#cuOk').onclick=()=>{ const q=[...d.querySelectorAll('[data-cu]')].map(x=>[L[+x.dataset.cu].c,x.checked]); q.forEach(([c,m])=>VB.clasificar(c,m)); renderBuilds(); renderTeam(); }; }
function historialHtml(){ const H=VB.historial; if(!H.length) return ''; return `<details class="grp" style="margin-top:12px"><summary>🕘 <b>Versiones anteriores y borradas</b> <span class="note">${H.length}</span></summary><div class="tw" style="margin:0 12px 12px"><table><tr><th>Build</th><th>Qué pasó</th><th></th></tr>${H.slice(0,60).map((h,i)=>{ const lc=lcById(h.row.cono_id), sa=setById(h.row.set_a); return `<tr><td><b>${h.row.nombre}</b><div class="note">E${h.row.eidolon||0} · ${lc?lc.nameEs||lc.name:'sin cono'} · ${sa?setLabel(sa):'—'}</div></td><td class="note">${h.motivo}<br>${new Date(h.t).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'})}</td><td><button class="btn sec" data-rec="${i}">Recuperar</button></td></tr>`; }).join('')}</table></div></details>`; }
function enkaApi(txt){ txt=(txt||'').trim(); if(/^\d{9,10}$/.test(txt)) return {url:`https://enka.network/api/hsr/uid/${txt}`,uid:txt};
  const m=/enka\.(?:cc|network)\/(?:u\/)?([^/]+)\/([^/]+)(?:\/(\d+))?(?:\/(\d+))?/i.exec(txt); if(m) return {url:`https://enka.network/api/profile/${m[1]}/hoyos/${m[2]}/builds/`,avatar:m[3],build:m[4],user:m[1]}; return null; }
function bindEnka(){ const go=$('#enkaGo'); if(!go) return;
  const parse=(json,info)=>{ let list; try{ list=HSRB.buildsFromEnka(typeof json==='string'?JSON.parse(json):json,id=>{ const c=charById(id); return c?c.name:id; }); }catch(e){ $('#enkaPrev').innerHTML=`<div class="warnbox">No se pudo leer el JSON: ${e.message}</div>`; return; }
    if(info&&info.avatar) list=list.filter(x=>x.row.personaje_id===info.avatar); if(info&&info.build) list.sort((a,b)=>(b.enkaId==info.build)-(a.enkaId==info.build));
    if(!list.length){ $('#enkaPrev').innerHTML='<div class="warnbox">No encontré builds en ese JSON.</div>'; return; }
    const AN=VB.analizar(list.map(x=>x.row)), CU=AN.find(a=>a.cuenta), cu=CU?CU.cuenta:null, nick=(()=>{ try{ const j=typeof json==='string'?JSON.parse(json):json; return j.detailInfo&&j.detailInfo.nickname||cu||''; }catch(e){ return cu||''; } })(); const mia0=cu?VB.esMia(cu)||(!VB.esAjena(cu)&&!DBX.rows('builds').some(b=>VB.cuentaDe(b))):!DBX.count('builds'); const EST={nueva:'<span class="tag man">nueva</span>',cambio:'<span class="tag" style="color:var(--warn)">ya existe y cambió</span>',igual:'<span class="tag">ya la tienes igual</span>'};
    $('#enkaPrev').innerHTML=`<div class="tw" style="margin-top:8px"><table><tr><th></th><th>Personaje</th><th>Build</th><th>E</th><th>Cono</th><th>Reliquias</th><th>Ornamento</th><th>Avisos</th></tr>${list.map((x,i)=>{ const r=x.row, c=charById(r.personaje_id), lc=lcById(r.cono_id), sa=setById(r.set_a), pl=setById(r.planar);
      return `<tr><td><input type="checkbox" data-ei="${i}" ${!info||!info.build||x.enkaId==info.build?'checked':''}></td><td>${c?avatar(c.name,c.element,26,c.icon)+' '+c.name:r.personaje_id}</td><td>${r.nombre}<div class="note">${x.label||''} ${EST[AN[i].estado]}</div></td><td>E${r.eidolon}${r.ex?' + EX':''}</td><td>${lc?(lc.nameEs||lc.name)+' S'+r.superposicion:'—'}</td><td>${sa?setLabel(sa):'—'}${r.modo_reliquias==='2+2'?' + '+setLabel(setById(r.set_b)):''}</td><td>${pl?setLabel(pl):'—'}</td><td class="note">${x.warn.join('; ')||'—'}</td></tr>`; }).join('')}</table></div>
      ${duenoHtml(mia0,nick,AN.some(a=>a.estado==='cambio'))}<div class="row" style="margin-top:8px"><button class="btn" id="enkaSave">Guardar seleccionadas</button><button class="btn sec" id="enkaXls">Descargar como plantilla (.xlsx)</button></div><div id="enkaOk"></div>`; bindDueno($('#enkaPrev'));
    const sel=()=>[...$('#enkaPrev').querySelectorAll('[data-ei]')].filter(x=>x.checked).map(x=>list[+x.dataset.ei].row);
    $('#enkaSave').onclick=()=>{ const o=leerDueno($('#enkaPrev')); const R=VB.importar(sel(),o); renderBuilds(); renderTeam(); avisoBuilds(R,o); };
    $('#enkaXls').onclick=async()=>{ const rows=sel(); const o=leerDueno($('#enkaPrev')); rows.forEach(r=>{ r.mi_build=o.mia&&o.estrella?1:0; r.dueno=o.mia?null:o.dueno; }); const wb=new ExcelJS.Workbook(); const T=HSR_SCHEMA.tables.find(t=>t.table==='builds'); const ws=wb.addWorksheet('Builds');
      ws.addRow(T.cols.map(c=>c[0])); ws.getRow(1).font={name:'Calibri',bold:true,color:{argb:'FF2F3550'}}; ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE3DCF5'}}; rows.forEach(r=>ws.addRow(T.cols.map(c=>r[c[0]]??null))); ws.columns.forEach(c=>c.width=14);
      download(new Blob([await wb.xlsx.writeBuffer()]),`builds_enka_${today()}.xlsx`); }; };
  go.onclick=async()=>{ const info=enkaApi($('#enkaUrl').value); const st=$('#enkaStep'); if(!info){ st.innerHTML='<span class="warnbox">No reconozco ese enlace. Usa uno de enka.cc / enka.network o tu UID.</span>'; return; }
    st.innerHTML='Consultando Enka…';
    try{ const r=await fetch(info.url); if(!r.ok) throw new Error('HTTP '+r.status); parse(await r.json(),info); st.textContent='Listo.'; }
    catch(e){ st.innerHTML=`El navegador no permite leer Enka directamente desde este archivo. Abre <a href="${info.url}" target="_blank" rel="noopener">este enlace</a>, copia todo el texto (Ctrl+A, Ctrl+C) y pégalo abajo.`; const ta=$('#enkaJson'); ta.style.display=''; ta.oninput=()=>{ if(ta.value.trim().startsWith('{')) parse(ta.value,info); }; } };
}
function drawBuildList(){ const box=$('#bList'); if(!box) return; const q=norm($('#bq').value), p=$('#bp').value, e=$('#be').value, so=$('#bstarOnly').checked, du=$('#bd').value;
  const B=DBX.rows('builds').filter(b=>{ const c=charById(b.personaje_id); if(!c) return !p&&!e&&!du; return (!p||c.path===p)&&(!e||c.element===e)&&(!so||b.mi_build)&&(!du||(du==='o')===!!b.dueno)&&(!q||norm(c.name+' '+(c.nameEs||'')+' '+b.nombre+' '+(b.dueno||'')+' '+(b.notas||'')).includes(q)); });
  const nChars=new Set(B.map(b=>b.personaje_id)).size; $('#bCount').textContent=`${B.length} build(s) de ${nChars} personaje(s)${q||p||e||so||du?' (filtrado)':''} · ${new Set(DBX.rows('builds').map(b=>b.personaje_id)).size} de ${D.chars.length} personajes tienen build`;
  const row=b=>{ const c=charById(b.personaje_id); const lc=lcById(b.cono_id); const sa=setById(b.set_a), pl=setById(b.planar);
    return `<tr><td>${c?avatar(c.name,c.element,32,c.icon):''}</td><td><b>${b.mi_build?'★ ':''}${b.nombre}</b>${b.dueno?` <span class="tag">de ${b.dueno}</span>`:''}<div class="note">${c?c.name:b.personaje_id}${b.notas?' · '+b.notas.slice(0,80):''}</div></td><td>E${b.eidolon||0}${b.ex?' + EX':''}${b.mejorado?' · mejorado':''}</td>
      <td>${lc?`<div class="ch">${pic(lc.icon,lc.name,null,28,false)}<span>${lc.nameEs||lc.name} S${b.superposicion||1}</span></div>`:'—'}</td>
      <td>${sa?`<div class="ch">${pic(sa.icon,sa.name,null,26,false)}<span>${setLabel(sa)}${b.modo_reliquias==='2+2'?` (2) + ${b.set_b&&setById(b.set_b)?setLabel(setById(b.set_b))+' (2)':'—'}`:' (4)'}</span></div>`:'—'}</td>
      <td>${pl?`<div class="ch">${pic(pl.icon,pl.name,null,26,false)}<span>${setLabel(pl)}</span></div>`:'—'}</td>
      <td style="white-space:nowrap"><button class="btn sec" data-be="${b.build_id}">Editar</button> <button class="btn sec" data-bdup="${b.build_id}">Duplicar</button> <button class="btn sec" data-bstar="${b.build_id}">${b.mi_build?'Quitar ★':'★'}</button> <button class="btn sec" data-bdel="${b.build_id}">Borrar</button></td></tr>`; };
  const filtering=!!(q||p||e||so||du);
  const groups=PATH_ORDER.map(pp=>[pp,B.filter(b=>{ const c=charById(b.personaje_id); return c&&c.path===pp; }).sort((x,y)=>(charById(x.personaje_id).name).localeCompare(charById(y.personaje_id).name)||(y.mi_build||0)-(x.mi_build||0)||(x.dueno?1:0)-(y.dueno?1:0))]).filter(g=>g[1].length);
  GOPEN.builds=GOPEN.builds||{};
  box.innerHTML=groups.length?groups.map(([pp,l])=>`<details class="grp" data-g="${pp}" ${filtering||GOPEN.builds[pp]!==false?'open':''}><summary>${pathImg(pp,18)} <b>${ES_PATH[pp]}</b> <span class="note">${l.length} build(s) · ${new Set(l.map(b=>b.personaje_id)).size} personaje(s)</span></summary><div class="tw" style="margin:0 12px 12px"><table><tr><th></th><th>Build</th><th>Eidolón</th><th>Cono</th><th>Reliquias</th><th>Ornamento</th><th></th></tr>${l.map(row).join('')}</table></div></details>`).join(''):'<p class="note">'+(filtering?'Sin resultados con estos filtros.':'Aún no hay builds guardadas.')+'</p>';
  box.querySelectorAll('details.grp').forEach(d=>d.ontoggle=()=>{ if(!filtering) GOPEN.builds[d.dataset.g]=d.open; });
  box.querySelectorAll('[data-be]').forEach(b=>b.onclick=()=>{ const r=DBX.rows('builds','build_id=?',[b.dataset.be])[0]; BED={slot:HSRB.slotFromBuild(r),id:r.build_id,name:r.nombre,mine:!!r.mi_build,notes:r.notas||'',owner:r.dueno||''}; drawEditor(); $('#bEditor').scrollIntoView({behavior:'smooth'}); });
  box.querySelectorAll('[data-bdel]').forEach(b=>b.onclick=()=>{ const q=DBX.rows('builds','build_id=?',[b.dataset.bdel])[0]; VB.borrar(b.dataset.bdel); if(q) VB.reponer(q.personaje_id); renderBuilds(); });
  box.querySelectorAll('[data-bdup]').forEach(b=>b.onclick=()=>{ VB.duplicar(b.dataset.bdup); renderBuilds(); });
  box.querySelectorAll('[data-bstar]').forEach(b=>b.onclick=()=>{ const r=DBX.rows('builds','build_id=?',[b.dataset.bstar])[0]; VB.estrella(r,!r.mi_build); renderBuilds(); });
}
function drawEditor(){
  const box=$('#bEditor'); if(!BED){ box.innerHTML=''; return; }
  box.innerHTML=`<div class="card" style="background:var(--panel2);margin-top:10px"><h3>${BED.id?'Editar build':'Nueva build'}</h3>
    <div class="row"><label class="grow">Nombre<input id="beName" value="${BED.name||''}" placeholder="Ej. Sparxie E0 Velocidad"></label><label style="flex-direction:row;gap:5px;align-items:center"><input type="checkbox" id="beMine" ${BED.mine?'checked':''}> ★ Mi build por defecto</label><label>De quién es<input id="beOwn" value="${BED.owner||''}" placeholder="vacío = mía"></label></div>
    <label style="margin-top:6px">Notas<input id="beNotes" value="${BED.notes||''}"></label>
    <div id="beSlot" style="margin-top:8px">${slotHtml(BED.slot,0,'build')}</div>
    <div class="row" style="margin-top:8px"><button class="btn" id="beSave">Guardar build</button><button class="btn sec" id="beCancel">Cancelar</button></div></div>`;
  const keep=()=>{ BED.name=$('#beName').value; BED.mine=$('#beMine').checked; BED.notes=$('#beNotes').value; BED.owner=$('#beOwn').value.trim(); };
  bindSlot($('#beSlot .slot'),BED.slot,()=>{ keep(); drawEditor(); },'build');
  $('#beCancel').onclick=()=>{ BED=null; drawEditor(); };
  $('#beSave').onclick=()=>{ keep(); const c=charById(BED.slot.id); const id=BED.id||`b-${Date.now().toString(36)}`; const name=BED.name.trim()||`${c.name} · ${today()}`;
    if(BED.mine) DBX.rows('builds','personaje_id=? AND mi_build=1',[c.id]).forEach(x=>{ if(x.build_id!==id) DBX.upsert('builds',Object.assign(x,{mi_build:0})); });
    const row=HSRB.buildFromSlot(BED.slot,id,name,c.name,BED.mine); row.notas=BED.notes; row.dueno=VB.limpio(BED.owner)||null; VB.put(row,'editada'); BED=null; renderBuilds(); renderTeam(); };
}

// =============== ENEMIGOS Y SALAS ===============
// ¿Cómo se calculó? — factores del primer golpe (tubería de daño del núcleo)
function traceHtml(l){ if(!l.trace||!l.trace.length) return ''; const f=x=>Math.abs(x)>=100?fmt(x):(+x).toFixed(3).replace(/\.?0+$/,'');
  const v=l.trace.reduce((a,[,x])=>a*x,1);
  return `<details class="trc"><summary>¿cómo se calculó?</summary><div class="note">Golpe más grande, sobre ${l.traceT||'el objetivo'}:</div><table>${l.trace.map(([k,x],i)=>`<tr><td>${i?'×':''}</td><td>${k}</td><td class="mono">${f(x)}</td></tr>`).join('')}<tr><td>=</td><td><b>Daño del golpe</b></td><td class="mono"><b>${fmt(v)}</b></td></tr></table>${srcsHtml(l.srcs)}</details>`; }
// IA y golpes decodificados del juego para cada enemigo
const AI_T={target:'individual',adjacent:'adyacentes',blast:'expansivo',enemies:'todo el equipo'};
const _ELH={}; function enemyLogicHtml(e){ const L=e.logic; if(!L||!L.skills) return ''; if(_ELH[e.id]!==undefined) return _ELH[e.id]; return _ELH[e.id]=enemyLogicHtml0(e,L); }
function enemyLogicHtml0(e,L){
  const sk=Object.entries(L.skills).filter(([k,v])=>Object.keys(v.phases||{}).length);
  const ph=[...new Set(sk.flatMap(([k,v])=>Object.keys(v.phases)))].sort();
  const rows=sk.map(([k,v])=>`<tr><td><b>${v.nameEs||v.name||k}</b><div class="note">${k}${v.threat?' · ⚠ amenaza':''}</div></td>${ph.map(p=>{ const d=v.phases[p]; if(!d) return '<td class="note">—</td>';
      const hits=d.hits||[]; const by={}; hits.forEach(h=>{ by[h.t]=(by[h.t]||0)+h.pct; });
      return `<td>${Object.entries(by).map(([t,x])=>`${Math.round(x*100)}% ATK · ${AI_T[t]||t}`).join('<br>')||'<span class="note">sin daño</span>'}${(d.delay||[]).length?`<br>⏪ retrasa ${d.delay.map(x=>Math.round(x[1]*100)+'%').join(', ')}`:''}${(d.mods||[]).length?`<br><span class="note">aplica ${d.mods.map(m=>m[1]).join(', ')}</span>`:''}</td>`; }).join('')}<td class="mono">${v.sp||''}</td></tr>`).join('');
  let rot='';
  { try{ const b=HSR_CORE.enemyBrain(L)||HSR_CORE.averageBrain(L,e.skills,e.type), r=HSR_CORE.rng(1); const seq=p=>{ if(p>1) b.onPhase(p); const o=[]; for(let i=0;i<8;i++){ const n=b.next({phase:p,rng:r,allies:4,foes:3}); if(!n) break; o.push((L.skills[n.key]||{}).nameEs||(L.skills[n.key]||{}).name||n.key); } return o; };
      rot=ph.map(p=>`<div><b>Fase ${p}:</b> ${seq(+p).join(' → ')} …</div>`).join('')+(b.avg?`<div class="note">Sin IA decodificable: comportamiento promedio (rota sus ataques y usa los de amenaza cada 3 turnos).</div>`:'')+((b.unmapped||[]).length?`<div class="note">Dependen de lógica interna no decodificada y se usan con frecuencia promedio (1 de cada 4 turnos): ${b.unmapped.map(k=>(L.skills[k]||{}).nameEs||k).join(', ')}.</div>`:'')+`<div class="note">Condiciones que no se pueden leer se resuelven al azar (50%).</div>`; }catch(err){} }
  return `<tr><td colspan="6"><details class="trc"><summary>🧠 IA y habilidades decodificadas del juego</summary>${rot?`<div class="okbox"><b>Rotación según su IA</b> (decisiones por variables y fase; la de mayor puntuación que cumpla sus condiciones; muestra con semilla fija)${rot}</div>`:''}
    <div class="tw"><table><tr><th>Habilidad</th>${ph.map(p=>`<th>Fase ${p}</th>`).join('')}<th>Energía al golpear</th></tr>${rows}</table></div>
    <div class="note">Inicio de la barra de acción: ${Math.round((L.init||1)*100)}% · ${L.phases||1} fase(s). Fuente: Config/ConfigAbility/Monster y Config/ConfigAI.</div></details></td></tr>`; }
function renderEnemies(){
  const card=e=>`<tr><td><div class="ch">${pic(e.img,e.name,e.weak[0],28)}<div><b>${e.nameEs||e.name}</b><div class="note">${e.name}</div></div></div></td><td>${{boss:'Jefe',elite:'Élite',normal:'Normal'}[e.type]||e.type}</td><td class="mono">${fmt(e.hp)}</td><td>${e.tough}</td><td>${e.spd}</td><td>${e.weak.map(w=>elImg(w,16)).join('')}</td></tr>${enemyLogicHtml(e)}`;
  const modes={}; SCEN.forEach(s=>{ (modes[s.mode]=modes[s.mode]||{}); const k=s.group; (modes[s.mode][k]=modes[s.mode][k]||[]).push(s); });
  const ORDER=['moc','pf','as','aa'];
  $('#t-ene').innerHTML=`<div class="card note">HP, tenacidad, VEL y debilidades por sala, desde la base de datos. Se actualizan con las hojas Salas, SalaEnemigos y Enemigos. Para agregar imágenes de enemigos, llena la columna imagen_url de la hoja Enemigos.
    <div class="row" style="margin-top:8px"><button class="btn sec" id="eneOpen">Expandir todo</button><button class="btn sec" id="eneClose">Contraer todo</button><button class="btn sec" id="eneCur">Solo vigentes</button></div></div>`+
    ORDER.filter(m=>modes[m]).map(m=>{ const groups=Object.values(modes[m]).sort((a,b)=>(b[0].current?1:0)-(a[0].current?1:0)||String(b[0].version).localeCompare(String(a[0].version),undefined,{numeric:true}));
      return `<details class="card mode" open><summary><h2 style="display:inline">${MODE_ES[m]||m}</h2> <span class="note">${groups.length} período(s)</span></summary>`+
      groups.map(l=>{ const g=l[0]; return `<details class="grp" data-cur="${g.current?1:0}" ${g.current?'open':''}><summary><b>${g.groupEs||g.group}</b> ${g.current?'<span class="tag man">vigente</span>':g.upcoming?`<span class="tag">próximo · ${g.begin.slice(0,10)}</span>`:`<span class="tag">${g.version||'anterior'}</span>`} <span class="note">${l.length} sala(s)</span></summary>
        ${g.buff?`<div class="okbox"><b>${g.buff.nameEs||g.buff.name||''}</b><br>${(g.buff.descEs||g.buff.desc||'').replace(/\n/g,'<br>')}</div>`:''}
        ${l.map(s=>{ const foes=s.waves.flatMap(w=>Array.isArray(w)?w:[...new Map(w.pool.map(e=>[e.name,e])).values()]); const hp=s.waves.reduce((a,w)=>a+(Array.isArray(w)?w:w.pool).reduce((x,e)=>x+e.hp,0),0);
          return `<details class="node"><summary>${s.nodeName} <span class="note">· ${s.cycles} ciclos · ${s.waves.length} oleada(s) · HP total ${fmt(hp)} · debilidades ${[...new Set(foes.flatMap(e=>e.weak))].map(w=>elImg(w,14)).join('')}</span></summary>
            <div class="tw"><table><tr><th>Enemigo</th><th>Tipo</th><th>HP</th><th>Tenac.</th><th>VEL</th><th>Debilidades</th></tr>${s.waves.map((w,wi)=>`<tr><td colspan="6" class="note"><b>Oleada ${wi+1}</b>${!Array.isArray(w)?' · continua':''}</td></tr>`+(Array.isArray(w)?w.map(card).join(''):[...new Map(w.pool.map(e=>[e.name,e])).values()].map(card).join(''))).join('')}</table></div></details>`; }).join('')}</details>`; }).join('')+`</details>`; }).join('');
  const all=()=>$('#t-ene').querySelectorAll('details');
  $('#eneOpen').onclick=()=>all().forEach(d=>d.open=true); $('#eneClose').onclick=()=>$('#t-ene').querySelectorAll('details.grp,details.node').forEach(d=>d.open=false);
  $('#eneCur').onclick=()=>{ $('#t-ene').querySelectorAll('details.mode').forEach(d=>d.open=true); $('#t-ene').querySelectorAll('details.grp').forEach(d=>d.open=d.dataset.cur==='1'); $('#t-ene').querySelectorAll('details.node').forEach(d=>d.open=false); };
}


function refsHtml(setup,r){ const R=window.HSR_REFS||[]; if(!R.length) return ''; const names=setup.team.map(t=>(charById(t.id)||{}).name).filter(Boolean); const key=cur.scen&&cur.scen.key||'';
  const same=x=>x.team.length&&x.team.every(n=>names.includes(n))&&(!x.sala||x.sala===key||key.startsWith(x.sala));
  const hits=R.filter(same); if(!hits.length) return '';
  return `<div class="okbox"><b>Runs reales de referencia con este equipo</b><br>${hits.map(x=>`${x.cycles} ciclo(s) real(es)${x.eid.length?' ('+x.eid.join('/')+')':''} vs ${r.cleared?r.cyc0+' simulados':'no completa en la simulación'}${x.src?` · <a href="${x.src}" target="_blank" rel="noopener">${x.src.replace(/^https?:\/\//,'').slice(0,40)}</a>`:''}`).join('<br>')}<div class="note">Si la diferencia es grande, revisa primero que las builds sean las mismas (las automáticas son conservadoras).</div></div>`; }
function headline(mode,r,setup){
  if(r.wiped) return ['Equipo derrotado',`en el ciclo ${r.cyclesUsed} (${pct(r.pctHp)} del HP enemigo)`];
  if(mode==='moc'||mode==='aa') return r.cleared?[r.cyc0===0?'0 ciclos':`${r.cyc0} ciclo${r.cyc0===1?'':'s'}`,`para completar (contador del juego) · VA ${Math.round(r.av)}`]:['No completa',`en ${setup.maxCycles} ciclos (${pct(r.pctHp)} del HP)`];
  if(mode==='pf') return [`${r.kills}`,`enemigos derrotados en ${setup.maxCycles} ciclos`];
  return [pct(r.pctHp),`del HP del jefe en ${setup.maxCycles} ciclos`];
}
function polText(p,team){ return team.map((s,i)=>`<b>${s.name}</b>: ${POL[p.skill[i]]}${p.ult[i]!=='asap'?' · '+POL[p.ult[i]]:''}`).join('<br>')+`<br><span class="note">Objetivo: ${TGT[p.target]}</span>`; }
const cicTxt=x=>x.wiped?'cae el equipo':x.cleared?(x.cyc0===1?'1 ciclo':x.cyc0+' ciclos'):`no completa (${pct(x.pctHp)})`;
/** Con otra suerte: la misma forma de jugar cuando el enemigo elige otros objetivos. */
/** Qué tan confiable es una sala: lo que dijo la auditoría (6 equipos por sala) y lo que se vio en esta simulación. */
const PENDIENTE={AttachAvatarChange:'un aliado transformado por el jefe sigue usando sus habilidades de siempre',DetachAvatarChange:'un aliado transformado por el jefe sigue usando sus habilidades de siempre',EOCFKGFAPHJ:'no se usa la habilidad especial que el jefe le presta a un aliado',MHJOIIOMENF:'no se usa la habilidad especial que el jefe le presta a un aliado',MOPOKJECALI:'no se usa la habilidad especial que el jefe le presta a un aliado',DGAOCHGKJKJ:'no se usa la habilidad especial que el jefe le presta a un aliado',ShowBattleCardBuffSelection:'no se eligen las cartas que ofrece el jefe',IMNNDJAAKBC:'una condición del escenario del jefe no se pudo identificar'};
const pendTxt=L=>[...new Set((L||[]).map(k=>PENDIENTE[k]||'una instrucción del guion no se interpretó ('+k+')'))].join('; ');
function confSala(key){
  const c=HSR.pack.conf?.[key];
  if(!c) return '';
  const count=c.v.media+c.v.baja;
  return `<div class="${count?'warnbox':'okbox'}">Pruebas de esta sala · ${count} de ${count+c.v.alta} combates con avisos. ${c.video?'Existe una grabación de referencia para una composición específica. ':''}${asText([pendTxt(c.pend),...c.raro,...(c.avisos||[])].filter(Boolean).join(' · '))}</div>`;
}
function fiabHtml(r){ const f=r.fiab; if(!f) return ''; if(f.fallo) return `<div class="warnbox"><b>Resultado poco fiable</b> · Falló la ejecución y se usó la IA de respaldo.</div>`; const raro=Object.entries(f.raro||{}).map(([k,v])=>`${k} durante ${v} VA`); if(raro.length) return `<div class="warnbox"><b>Resultado poco fiable:</b> pasó algo que en el juego no debería ocurrir (${raro.join('; ')}). Probablemente hay una mecánica mal ejecutada en esta sala o en este equipo.</div>`; if(f.avisos?.length||f.estimadas?.length) return `<div class="warnbox">Avisos de esta partida · ${HSRM.validation.reasons(f).map(asText).join(' · ')}</div>`; if((f.pend||[]).length) return `<div class="warnbox"><b>Fiabilidad media:</b> ${pendTxt(f.pend)}.</div>`; return ''; }
/** Cuánto de lo que usa este equipo en esta sala ya se vio funcionar en una partida grabada. Va por pieza de guion, no por equipo (test/cobertura.js). */
function cobHtml(setup){ const C=(window.HSR_PACK||{}).cob; if(!C||!C.ch) return ''; const L=[]; setup.team.forEach(t=>{ const c=C.ch[t.id]; if(!c) return; const x=t.lc&&C.lc[t.lc.id||t.lc]; L.push([t.name||(HSR.DB&&HSR.DB.chars[t.id]||{}).name||t.id,c[0]+(x?x[0]:0),c[1]+(x?x[1]:0),c[2]]); }); const ya=new Set(); (setup.scenario.waves||[]).flatMap(x=>Array.isArray(x)?x:x.pool||[]).forEach(e=>{ const id=String(e.mid||e.id), c=C.en[id]; if(!c||ya.has(id)) return; ya.add(id); L.push([e.nameEs||e.name,c[0],c[1],c[2],true]); }); if(!L.length) return ''; const pc=(a,b)=>b?Math.round(100*a/b):'—'; const T=pc(L.reduce((s,q)=>s+q[1],0),L.reduce((s,q)=>s+q[2],0));
  const F={}; L.forEach(q=>q[3].forEach(([f,a,b])=>{ if(f===C.fam.length-1||b-a<2||a/b>0.7) return; (F[f]=F[f]||[]).push(q[0]); })); const peor=Object.entries(F).sort((a,b)=>b[1].length-a[1].length).slice(0,5); return `<details class="${T>=85?'okbox':'warnbox'}" id="cobBox"><summary><b>Cobertura histórica · ${T} %</b> de los componentes de guion catalogados para esta selección.${peor.length?' Lo menos comprobado: '+peor.slice(0,3).map(q=>C.fam[q[0]].toLowerCase()).join(', ')+'.':''}</summary><div style="margin-top:6px">${L.map(q=>`${q[0]}: ${pc(q[1],q[2])} %`).join(' · ')}</div>${peor.length?'<div style="margin-top:6px">'+peor.map(q=>`<b>${C.fam[q[0]]}</b>: ${[...new Set(q[1])].join(', ')}`).join('<br>')+'</div>':''}<div class="note" style="margin-top:6px">Se mide si un componente se ejecutó en simulaciones de referencia. Este porcentaje no mide aciertos ni valida las interacciones del equipo.</div></details>`; }
function suerteHtml(o){ const S=o.suerte; if(!S||!S.plan.length||(o.mode!=='moc'&&o.mode!=='aa')) return ''; return `<div class="note">Con otra suerte (a quién ataca el enemigo, golpes al azar), la misma rotación da: <b>${S.plan.map(cicTxt).join(' · ')}</b>.${S.base.length?` Jugando solo con la estrategia general: ${S.base.map(cicTxt).join(' · ')}.`:''}</div>`; }
function guiaHtml(r,o){ const G=r.guide||[]; if(!G.length) return ''; let w=0,c=-1; const col={Básico:'#8fa3b8',Habilidad:'#5aa9e6',Definitiva:'#c58bff',Exultación:'#ffb347'}; const rows=G.slice(0,140).map((g,i)=>{ let h=''; if(g.wave!==w){ w=g.wave; h+=`<tr><td colspan="6" style="padding-top:12px"><b>Oleada ${w}</b></td></tr>`; } const nc=g.c!==c; c=g.c; const cu=g.ty==='Definitiva'&&g.en?`<br><span class="note">lánzala ${g.foe?'durante el turno enemigo de':'en el turno de'} ${g.en}${g.foe?', antes de que termine':''}</span>`:''; return h+`<tr${g.pl?' style="background:rgba(255,214,102,.10)"':''}><td class="mono">${i+1}</td><td class="mono">${nc?'<b>C'+g.c+'</b> ':''}${Math.round(g.av)}</td><td>${g.who}${g.ex?' <span class="note">(turno extra)</span>':''}</td><td><b style="color:${col[g.ty]||'inherit'}">${g.ty}</b>${g.pl?' ★':''}${cu}</td><td>${g.tgs.join(' → ')||'—'}</td><td class="mono" style="text-align:right">${g.v+g.auto>0?fmt(g.v+g.auto):'—'}</td></tr>`; }).join('');
  return `<details class="card grp"><summary><h2 style="display:inline">Detalle de cada jugada</h2> <span class="note">con valor de acción y daño</span></summary><p class="note">Todo lo que decides tú, en orden. ★ y fondo amarillo = jugada clave que se aparta de la estrategia general (cambiarla empeora el resultado). VA = valor de acción acumulado; C0 son los primeros ${o.mode==='aa'?300:150} VA (0 ciclos usados). El daño incluye lo que esa jugada desencadena (seguimientos, mnemoduende, armadura rota) hasta la siguiente.</p><div style="overflow-x:auto"><table><tr><th>#</th><th>VA</th><th>Personaje</th><th>Qué usar</th><th>Objetivo</th><th>Daño</th></tr>${rows}</table></div></details>`; }
/** Cuántas veces salió cada resultado: «1 ciclo en 9 de 10 · 2 ciclos en 1 de 10». */
function repartoTxt(L){
  if(LAST?.o?.mode==='pf') return 'Mediana de bajas · '+readable(HSRM.validation.summary(L).kills);
  const m=new Map(); L.forEach(x=>{ const k=x.wiped?'equipo derrotado':x.cleared?cicTxt(x):'sin completar'; m.set(k,(m.get(k)||0)+1); }); return [...m].sort((a,b)=>(parseInt(a[0])||99*(!/^0/.test(a[0])))-(parseInt(b[0])||99*(!/^0/.test(b[0])))).map(([k,n])=>`${k}: ${n} de ${L.length}`).join(' · '); }
const VAR_ES={
  rapida:['Plan inicial','Mejor resultado en la semilla de búsqueda.'],
  segura:['Plan multisemilla','Rotación afinada bajo varias condiciones de azar.'],
  general1:['Alternativa 1','Segunda rotación de la búsqueda inicial.'],
  general2:['Alternativa 2','Tercera rotación de la búsqueda inicial.']
};

/** Secuencia para jugar: turno a turno, quién, qué botón y a quién. */
function secuenciaHtml(r,o){ const S=r.secuencia; if(!S||!S.turnos.length) return ''; const col={Básico:'#8fa3b8',Habilidad:'#5aa9e6',Definitiva:'#c58bff',Exultación:'#ffb347'}; const ico=n=>{ const c=D.chars.find(q=>q.name===n); return c?avatar(c.name,c.element,26,c.icon):''; };
  const tg=q=>`<b>${q.n}</b>${q.lado?` <span class="note">(${q.lado})</span>`:''}${q.x>1?` ×${q.x}`:''}`; const jug=(a,dueno,corta)=>a.auto?`<div class="sq-a"><span class="note">🎭 ${a.auto} (automático)</span></div>`:`<div class="sq-a">${dueno?'':`<span class="sq-o">${corta?'':'⚡ '}${ico(a.who)}<b>${a.who}</b></span>`}<span class="sq-b" style="background:${col[a.ty]}">${a.ty}${a.pot?(a.ty==='Básico'?' potenciado':' potenciada'):''}</span>${a.tgs.length?`<span>→ ${a.tgs.map(tg).join(', luego ')}</span>`:''}${a.pl?'<span title="Jugada clave">★</span>':''}</div>`;
  let ol=0,c=-1,i=0; const F=S.turnos.slice(0,160).map(t=>{ let h=''; if(t.ol!==ol){ ol=t.ol; c=-1; h+=`<div class="sq-ol">Oleada ${ol}</div>`; } if(t.c!==c){ c=t.c; h+=`<div class="sq-c">${c} ciclo${c===1?'':'s'} usado${c===1?'':'s'}</div>`; } if(t.foe&&!t.acts.length) return h+`<div class="sq-e">Actúa el enemigo: ${t.quien.join(', ')}</div>`;
    const quien=t.libre?`<span class="note">${t.libre}</span>`:t.foe?`<span class="note">Mientras actúa el enemigo <b>${t.quien[0]}</b></span>`:t.auto?`<span class="note">Cuando actúa ${t.quien[0]} (sin decisión tuya)</span>`:`${ico(t.quien[0])}<b>${t.quien[0]}</b>${t.extra?' <span class="note">turno extra</span>':''}`;
    return h+`<div class="sq-t${t.foe||t.auto?' sq-foe':''}" role="button" tabindex="0"><span class="sq-n">${++i}</span><div class="sq-m"><div class="sq-q">${quien}</div>${t.acts.map((a,k)=>{ const suyo=!t.libre&&!t.foe&&a.who===t.quien[0], ant=t.acts[k-1]; return jug(a,suyo&&!(ant&&ant.who&&ant.who!==a.who),suyo); }).join('')}</div><div class="sq-s">${t.ph!==null?`<span title="Puntos de habilidad al terminar">PH ${t.ph}</span>`:''}${t.jefe?`<span title="Vida del enemigo principal al terminar: ${t.jefe[0]}">${t.jefe[1]} % VIT</span>`:''}</div></div>`; }).join('');
  const V=o.variantes||[]; const chips=V.length>1?`<div class="row" style="gap:8px;margin:8px 0">${V.map(v=>`<button class="btn sec sq-v${o.sel&&o.sel.id===v.id?' on':''}" data-var="${v.id}"><b>${VAR_ES[v.id][0]}</b><br><span class="note">${repartoTxt(v.suerte)}</span></button>`).join('')}</div><p class="note">${VAR_ES[(o.sel||V[0]).id][1]} Cada botón resume ${V[0].suerte.length} ensayos reservados.</p>`:'';
  return `<div class="card" id="sq"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Secuencia para jugar</h2><button class="btn sec" id="sqC">Copiar como texto</button></div>${chips}
   <p class="note">Toca cada paso para marcarlo. ⚡ = lanza esa Definitiva en ese momento, aunque no sea su turno. ×3 = tres golpes que apuntas tú. PH y VIT son los que deberías ver al terminar el paso: si no coinciden, tu partida se desvió.</p>
   ${S.tecnicas.length?`<div class="sq-e">Antes de entrar, usa la técnica de: <b>${S.tecnicas.join(', ')}</b></div>`:''}${F}
   <div class="okbox"><b>Si se te descuadra, sigue estas reglas:</b><br>${polText((o.sel||o.ranked[0]).policy,r.team)}</div></div>`; }
function secuenciaOn(){ const b=$('#sqC'); if(!b) return; b.onclick=async()=>{ const t=HSR.secuenciaTxt(LAST.det.secuencia,'Secuencia · '+LAST.setup.team.map(q=>q.name).join(' / ')+' · '+LAST.setup.scenario.name); try{ await navigator.clipboard.writeText(t); b.textContent='Copiado'; }catch(e){ const a=document.createElement('textarea'); a.value=t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); b.textContent='Copiado'; } setTimeout(()=>b.textContent='Copiar como texto',1500); };
  document.querySelectorAll('#sq .sq-t').forEach(e=>{ e.onclick=()=>e.classList.toggle('ok'); e.onkeydown=k=>{ if(k.key==='Enter'||k.key===' '){ k.preventDefault(); e.onclick(); } }; });
  document.querySelectorAll('#sq [data-var]').forEach(q=>q.onclick=()=>{ const v=LAST.o.variantes.find(z=>z.id===q.dataset.var); elegirVariante(v); renderResults(LAST.setup,LAST.o,LAST.det,LAST.sample,LAST.ms); }); }
/** Repite la variante elegida con detalle: todo lo que se ve (y el Excel) sale de ella. */
function elegirVariante(v,seed=v.seed){ const sample={}; const det=HSR.simulate(LAST.setup,v.policy,{log:true,seed,sample}); LAST.replaySeed=seed; LAST.o.sel=v; LAST.det=det; LAST.sample=sample; }
// Solo vive en la pestaña. La referencia no guarda el UID ni se escribe en la base.
let reference=null;
const asText=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const readable=n=>n==null?'—':n.toLocaleString('es-CL',{maximumFractionDigits:1});
function snapshotOf(setup,o){
  const v=o.sel, p=v.policy;
  const names=setup.team.map((t,i)=>{
    const slot=LAST.slots[i], lc=t.lc&&HSR.DB.lcs[t.lc];
    const name=slot.buildId&&DBX.rows('builds','build_id=?',[slot.buildId])[0]?.nombre;
    return HSR.DB.chars[t.id].name+' E'+t.eid+(t.ex?' EX':'')+(lc?' · '+(lc.nameEs||lc.name)+' S'+t.lcS:'')+(name?' ('+name+')':'');
  }).join(' / ');
  const key=JSON.stringify([setup.scenario,setup.maxCycles,setup.hp,p.critMode,p.startEnergy,p.techniques,setup.packVer,setup.dataVer,v.suerte.map(x=>x.seed)]);
  return {key,names,rows:v.suerte,summary:v.summary,plan:VAR_ES[v.id][0]};
}
function comparisonHtml(setup,o){
  const now=snapshotOf(setup,o), a=reference, s=now.summary;
  const pf=o.mode==='pf', selected=o.sel, qa=s.flags||!setup.hp||selected.policy.critMode!=='random'||setup.dataVer!==setup.packVer;
  const win=x=>x.k+'/'+x.n+' · '+pct(x.k/x.n,0);
  const col=(label,value)=>`<div class="kpi"><div class="v">${value}</div><div class="l">${label}</div></div>`;
  const stat=x=>pf?readable(x.kills):readable(x.cycles);
  const result=pf?'Bajas enemigas · mediana':'Ciclos al ganar · mediana';
  let diff='';
  if(a&&a.key!==now.key) diff='<p class="warnbox">La referencia usa otra sala, versión, cantidad de ensayos o condiciones. Iguala los ajustes para comparar.</p>';
  if(a&&a.key===now.key){
    let better=0,worse=0;
    now.rows.forEach((x,i)=>{
      const y=a.rows[i];
      if(pf){ better+=+(x.kills>y.kills); worse+=+(x.kills<y.kills); }
      else { better+=+(x.cleared&&!y.cleared); worse+=+(!x.cleared&&y.cleared); }
    });
    diff=`<h3>Comparación con las mismas ${s.n} semillas</h3>
    <div class="tw"><table><tr><th>Equipo y plan</th><th>Victorias</th><th>${result}</th><th>VA al ganar · mediana</th><th>VIT retirada · mediana</th><th>Con aviso</th></tr>
    ${[a,now].map((t,i)=>`<tr><td><b>${i?'B · Actual':'A · Referencia'}</b> · ${t.plan}<br>${asText(t.names)}</td><td>${win(t.summary)}</td><td>${stat(t.summary)}</td><td>${readable(t.summary.av)}</td><td>${pct(t.summary.progress)}</td><td>${t.summary.flags}</td></tr>`).join('')}</table></div>
    <p>${pf?`Más bajas con B en ${better} ensayos y con A en ${worse}.`:`Solo B ganó en ${better} ensayos y solo A en ${worse}.`} Empates en ese criterio · ${s.n-better-worse}.</p>
    <p class="note">Cada plan puede consumir el azar en otro orden. Las medianas de victorias pueden incluir partidas distintas.</p>`;
  }
  const auto=LAST.slots.filter(t=>!t.buildId).map(t=>HSR.DB.chars[t.id].name);
  const assumed=setup.team.filter(t=>Object.keys(t.lv||{}).length<4).map(t=>HSR.DB.chars[t.id].name);
  return `<div class="card" id="validation"><h2>Prueba de estrategia · ${VAR_ES[selected.id][0]}</h2>
    <div class="note">${asText(now.names)} · ${o.recommended===selected.id?'Plan elegido antes de la validación':'Plan alternativo seleccionado manualmente'}</div>
    <div class="kpis">${col(pf?'Sala completada':'Victorias',win(s))}${col(result,stat(s))}${s.k===0?col('VIT retirada · mediana',pct(s.progress)):''}${col('VA al ganar · mediana',readable(s.av))}${col('Equipo derrotado',s.wipes+'/'+s.n)}${setup.hp?col('Victorias sin bajas',s.intact+'/'+s.n):''}</div>
    <p class="note">Intervalo de Wilson del 95 % para victorias simuladas · ${s.interval.map(x=>pct(x,1)).join(' a ')}. Mide la incertidumbre por muestreo dentro del modelo. La precisión frente al juego requiere evidencia independiente.</p>
    <div class="${qa?'warnbox':'okbox'}"><b>${s.flags} de ${s.n} ensayos con avisos del motor</b>${s.severe?' · '+s.severe+' con anomalías graves. Evita decidir una inversión con este resultado.':''}
    ${s.issues.length?`<details><summary>Ver mecánicas y frecuencia</summary>${s.issues.map(([k,n])=>`<div>${n}/${s.n} · ${asText(k.startsWith('Instrucción pendiente · ')?pendTxt([k.split(' · ')[1]]):k)}</div>`).join('')}</details>`:''}
    ${setup.hp?'':'<div>Aliados inmortales. La supervivencia queda fuera de esta prueba.</div>'}
    ${selected.policy.critMode==='random'?'':'<div>Daño crítico promediado. Puede cambiar el turno en que cae un enemigo.</div>'}
    ${setup.dataVer!==setup.packVer?'<div>La versión de la plantilla difiere del paquete de guiones. Verifica los datos antes de comparar.</div>':''}
    </div>
    <div class="note">Motor 5.9 · Guiones ${asText(setup.packVer)} · Plantilla ${asText(setup.dataVer)} · Niveles base del personaje y cono a 80. ${auto.length?'Sin build guardada · '+asText(auto.join(', '))+'. ':''}${assumed.length?'Algún rastro al máximo por defecto · '+asText(assumed.join(', '))+'.':''}</div>
    <div class="row" style="margin-top:10px"><label class="grow">Partida para ver en detalle y exportar
      <select id="trialSeed"><option value="${selected.seed}">Ejemplo de búsqueda · ${selected.seed}</option>
      ${selected.suerte.map((x,i)=>`<option value="${x.seed}" ${x.seed===LAST.replaySeed?'selected':''}>Ensayo ${i+1} · ${pf?x.kills+' bajas':cicTxt(x)} · VA ${Math.round(x.av)}${x.level==='alta'?'':' · aviso'}</option>`).join('')}</select></label></div>
    ${diff}
    <div class="row" style="margin-top:10px"><button class="btn sec" id="pinPlan">${a?'Reemplazar referencia A':'Fijar como referencia A'}</button>${a?'<button class="btn sec" id="unpinPlan">Quitar referencia</button>':'<span class="note">Luego cambia la build o equipo y simula de nuevo en esta pestaña.</span>'}</div></div>`;
}
function bindComparison(){
  const refresh=()=>{
    const {setup,o}=LAST;
    $('#validation').outerHTML=comparisonHtml(setup,o);
    bindComparison();
  };
  $('#trialSeed').onchange=event=>{
    elegirVariante(LAST.o.sel,+event.target.value);
    renderResults(LAST.setup,LAST.o,LAST.det,LAST.sample,LAST.ms);
  };
  $('#pinPlan').onclick=()=>{ reference=snapshotOf(LAST.setup,LAST.o); refresh(); };
  if($('#unpinPlan')) $('#unpinPlan').onclick=()=>{ reference=null; refresh(); };
}

function renderResults(setup,o,r,sample,ms){
  const mode=o.mode; const [hv,hl]=headline(mode,r,setup); const total=r.totalDmg; const maxT=Math.max(...r.team.map(t=>t.total))||1;
  const bars=r.team.map(t=>`<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><b>${t.name}${t.memo?' + '+t.memo:''}</b><span class="mono">${fmt(t.total)} · ${pct(t.total/Math.max(1,total))} · ${t.actions} acciones · VEL ${t.spd.toFixed(1)}</span></div>
     <div class="bar" style="width:${Math.max(4,t.total/maxT*100)}%">${Object.entries(t.dmgBy).map(([k,v])=>`<span title="${(CAT[k]||[k])[0]}: ${fmt(v)}" style="width:${v/Math.max(1,t.total)*100}%;background:${(CAT[k]||[0,'#888'])[1]}"></span>`).join('')}</div></div>`).join('');
  const byC={}; r.turns.forEach(t=>(byC[t.cycle]=byC[t.cycle]||[]).push(t));
  const ev={}; r.log.forEach(l=>{ if(/^🌟|^🎭/.test(l.s)) (ev[l.c]=ev[l.c]||[]).push(l.s); });
  const tl=Object.keys(byC).slice(0,15).map(c=>`<div class="cyc"><b>C${c}</b><div class="acts">${byC[c].map(t=>`<span class="act ${t.extra?'x':''} ${t.act==='memo'?'m':''}">${t.who.split(' ')[0]} · ${({skill:'Hab.',basic:'Bás.',memo:'Mnemo'})[t.act]||t.act}</span>`).join('')}${(ev[c]||[]).map(u=>`<span class="act ${u.startsWith('🎭')?'a':'u'}">${u.startsWith('🎭')?'🎭 Instante de Aha':'★ '+u.replace('🌟 ','').split(' usa')[0]}</span>`).join('')}</div></div>`).join('');
  const top=o.ranked.slice(0,8).map((x,i)=>{ const h=headline(mode,x.r,setup); return `<tr><td>${i+1}</td><td><b>${h[0]}</b> <span class="note">${h[1]}</span><br><span class="note">${fmt(x.r.totalDmg)} DMG</span></td><td class="note">${polText(x.policy,x.r.team)}</td></tr>`; }).join('');
  const s=sample.data, e=sample.edata;
  $('#t-res').innerHTML=`
  ${comparisonHtml(setup,o)}
  <div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Partida de ejemplo · ${setup.scenario.name} · semilla ${LAST.replaySeed||o.sel.seed}</h2><button class="btn" id="xlsSim">📊 Descargar Excel de la simulación</button></div>
   <div class="kpis"><div class="kpi"><div class="v">${hv}</div><div class="l">${hl}</div></div><div class="kpi"><div class="v">${fmt(total)}</div><div class="l">daño total</div></div><div class="kpi"><div class="v">${fmt(total/Math.max(1,r.cyclesUsed))}</div><div class="l">daño por ciclo</div></div><div class="kpi"><div class="v">${r.breaks}</div><div class="l">rupturas</div></div><div class="kpi"><div class="v">${o.tested}</div><div class="l">simulaciones (${(ms/1000).toFixed(1)} s)</div></div></div>
   <h3>Rotación de esta partida</h3><div>${polText((o.sel||o.ranked[0]).policy,r.team)}</div>${o.sel?`<div class="note">Con otra suerte, esta misma forma de jugar da: <b>${repartoTxt(o.sel.suerte)}</b>.</div>`:suerteHtml(o)}
   <div class="note">Calculado con los guiones de combate oficiales del juego. Para comparar un golpe concreto con tu partida, usa la pestaña <b>Verificar daño</b>.</div>${r.stageDmg?`<div class="note">${fmt(r.stageDmg)} del daño total viene del efecto de sala.</div>`:''}${r.mecDmg?`<div class="note">${fmt(r.mecDmg)} viene de mecánicas del enemigo (Armadura de guerra rota, lanzas o piezas destruidas). No se suma a ningún personaje.</div>`:''}
   ${fiabHtml(r)}${cobHtml(setup)}
   ${refsHtml(setup,r)}
   ${r.hpOn?`<div class="${r.downs.length?'warnbox':'okbox'}">Vida de los aliados activada: ${r.downs.length?'cayeron '+r.downs.join(', '):'nadie cayó en combate'}.</div>`:''}
   ${r.notes.length?`<div class="note">${r.notes.join('<br>')}</div>`:''}</div>
  ${secuenciaHtml(r,o)}
  ${guiaHtml(r,o)}
  <div class="card"><h2>Daño por personaje y tipo</h2><div class="legend">${Object.values(CAT).slice(0,11).map(([n,c])=>`<span><span class="dot" style="background:${c}"></span>${n}</span>`).join('')}</div>${bars}</div>
  <div class="card"><h2>Línea de tiempo por ciclo</h2><p class="note">Ciclo 1 = ${mode==='aa'?300:150} de valor de acción, los siguientes 100${mode==='moc'?'; al aparecer una oleada nueva la barra de acción y el ciclo en curso se reinician':mode==='aa'?'; la barra no se reinicia entre oleadas, y desde el 3.er ciclo usado el equipo gana Furia (+50 % de daño por ciclo)':''}. Borde punteado = turno extra. Verde = mnemoduende. ★ Definitiva · 🎭 Instante de Aha.</p><div class="timeline">${tl}</div></div>
  ${s?`<div class="card"><h2>Desglose de un golpe (${s.who} · ${s.type} → ${s.target})</h2><div class="formula">DMG = Base × Bono DMG × CRIT × DEF × RES × Vulnerabilidad × Mitigación
Base        = ${s.mult.toFixed(3)} × ${fmt(s.scaleVal)} = ${fmt(s.base)}
Bono DMG    = ${s.dmgB.toFixed(3)}
CRIT        = ${s.critM.toFixed(3)} (prob. ${pct(s.cr)} · daño CRIT ${pct(s.cd)})
DEF         = ${s.dM.toFixed(4)}    RES (${ES_EL[s.el]}) = ${s.rM.toFixed(3)}
Vulnerab.   = ${s.vM.toFixed(3)}    Mitigación = ${s.mM.toFixed(3)}
Resultado   = ${fmt(s.dmg)}</div></div>`:''}
  ${e?`<div class="card"><h2>Desglose de daño de Exultación (${e.who} → ${e.target})</h2><div class="formula">DMG = ${HSR.ELATION_BASE} × Mult × CRIT × (1+Exultación) × Mult. Chiste × (1+Jolgorio) × DEF × RES × Vuln × Mitig.
Mult = ${e.mult.toFixed(3)} · Chistes considerados = ${Math.round(e.P)} → Mult. Chiste = 1 + 5P/(P+240) = ${e.pm.toFixed(3)}
Exultación = ${pct(e.elat)} · CRIT = ${e.critM.toFixed(3)} · Jolgorio = ${pct(e.merry)}
Resultado = ${fmt(e.dmg)}</div></div>`:''}
  <div class="card"><h2>Búsqueda inicial · una semilla</h2><div class="tw"><table><tr><th>#</th><th>Resultado</th><th>Rotación</th></tr>${top}</table></div></div>
  <div class="card"><h2>Repetición animada</h2><p class="note">La partida simulada acción por acción: quién actúa, a quién golpea y cuánto daño hace, rupturas, derrotas, energía (anillo dorado), PH y el orden de acción a la izquierda. Usa la barra para saltar a cualquier momento.</p><div id="replay"></div></div>
  <div class="card" id="match"></div>
  <div class="card"><details><summary>Registro compacto (texto)</summary><div class="log">${r.log.map(l=>`<div>[C${l.c} · ${l.t}] ${l.s}</div>`).join('')}</div></details></div>`;
  bindComparison();
  MATCH={actions:r.actions,filter:'all',shown:60,team:r.team.map(t=>t.name)}; renderMatch();
  if(window.RP) RP.destroy&&RP.destroy(); window.RP=REPLAY.create($('#replay'),{actions:r.actions,team:setup.team.map(c=>{ const ch=HSR.DB.chars[c.id]; return {name:ch.name,element:ch.element,icon:ch.icon}; })});
  secuenciaOn();
  $('#xlsSim').onclick=async()=>{ const bt=$('#xlsSim'); bt.disabled=true; bt.textContent='Generando…'; try{ const blob=await XSIM.exportSimulation(LAST,XSIM.recommendations(LAST)); download(blob,`simulacion_hsr_${today()}.xlsx`); }catch(e){ console.error(e); alert('Error al generar el Excel: '+e.message); } bt.disabled=false; bt.textContent='📊 Descargar Excel de la simulación'; };
  const recs=XSIM.recommendations(LAST); $('#t-res').insertAdjacentHTML('beforeend',`<div class="card"><h2>Recomendaciones</h2>${recs.map(x=>`<div class="${x.level==='warn'?'warnbox':x.level==='good'?'okbox':'note'}" style="margin:6px 0">${x.text}</div>`).join('')}</div>`);
}
// =============== PARTIDA (línea de tiempo narrada) ===============
let MATCH=null;
const KIND={start:['🏁','Inicio'],ally:['🗡️','Aliado'],ult:['🌟','Definitiva'],memo:['✦','Mnemoduende'],aha:['🎭','Instante de Aha'],enemy:['👹','Enemigo'],cd:['⏳','Cuenta regresiva'],event:['•','Evento']};
const elEs=e=>ES_EL[e]||e;
function lineHtml(l){
  if(l.type==='dmg'){ const tg=Object.entries(l.targets).map(([k,v])=>`<b>${k}</b> ${fmt(v)}`).join(' · '); const extraHits=l.hits>Object.keys(l.targets).length?` <span class="note">(${l.hits} golpes)</span>`:'';
    return `<div class="ml dm" style="border-color:${(CAT[l.cat]||[0,'#888'])[1]}">${l.trig?`<span class="trig">↳ activado por ${l.trig}</span> `:''}<b>${l.src}</b>${l.owner?` <span class="note">(de ${l.owner})</span>`:''} · <i>${l.label}</i> <span class="note">[${(CAT[l.cat]||[l.cat])[0]}]</span><br>→ ${tg}${extraHits} <span class="tot">= ${fmt(l.total)}</span>${traceHtml(l)}</div>`; }
  if(l.type==='expire') return `<div class="ml ex"><span class="fxi off">✖</span> ${l.kind==='buff'?'Efecto positivo':'Efecto negativo'} ${l.why==='se retira'?'retirado':'terminado'} en <b>${l.target}</b>: <s>${l.desc}</s></div>`;
  if(l.type==='buff') return `<div class="ml bf"><span class="fxi up">▲</span> <b>${l.src}</b> → ${l.target}: ${l.desc} <span class="note">(${l.turns})</span></div>`;
  if(l.type==='debuff') return `<div class="ml db"><span class="fxi down">▼</span> <b>${l.src}</b> → ${l.target}: ${l.desc} <span class="note">(${l.turns})</span></div>`;
  if(l.type==='implant') return `<div class="ml im">◆ <b>${l.src}</b> implanta debilidad <span style="color:var(--${l.elem})">${elEs(l.elem)}</span> en <b>${l.target}</b> por ${l.turns} turno(s)${l.label?` — ${l.label}`:''}</div>`;
  if(l.type==='break') return `<div class="ml br">⚡ <b>${l.src}</b> rompe la tenacidad de <b>${l.target}</b> (${elEs(l.elem)}): ${l.effect}, retrasa su acción 25%</div>`;
  if(l.type==='kill') return `<div class="ml kl">💀 <b>${l.target}</b> derrotado por ${l.by}</div>`;
  if(l.type==='punch') return `<div class="ml pu">🎭 ${l.src} gana ${l.n} Chiste(s) — pozo: ${l.total}</div>`;
  if(l.type==='wave') return `<div class="ml wv">🌊 ${l.text}</div>`;
  if(l.type==='hurt') return `<div class="ml hu">💢 <b>${l.target}</b> recibe ${fmt(l.dmg)} de daño${l.shield?` (${fmt(l.shield)} absorbido por escudo)`:''} de ${l.src}${l.skill?' · «'+l.skill+'»':''} <span class="note">HP ${fmt(l.hp)}/${fmt(l.hpMax)}</span></div>`;
  if(l.type==='heal') return `<div class="ml he">💚 <b>${l.src}</b> cura ${fmt(l.amt)} a <b>${l.target}</b> <span class="note">HP ${fmt(l.hp)}/${fmt(l.hpMax)}${l.label?' · '+l.label:''}</span></div>`;
  if(l.type==='shield') return `<div class="ml he">🛡️ <b>${l.src}</b> da un escudo de ${fmt(l.amt)} a <b>${l.target}</b></div>`;
  if(l.type==='down') return `<div class="ml kl">☠ <b>${l.target}</b> cae en combate</div>`;
  if(l.type==='delay') return `<div class="ml db">⏪ <b>${l.target}</b> retrasa su acción ${Math.round(l.pct*100)}% <span class="note">(VA ${l.from} → ${l.to}${l.src?' · '+l.src:''})</span></div>`;
  if(l.type==='advance') return `<div class="ml bf">⏩ <b>${l.target}</b> adelanta su acción ${Math.round(l.pct*100)}% <span class="note">(VA ${l.from} → ${l.to}${l.src?' · '+l.src:''})${l.wasted?' — sin efecto real: ya era su turno':''}</span></div>`;
  if(l.type==='enemy') return `<div class="ml en">${l.text}${l.note?`<div class="note">${l.note}</div>`:''}</div>`;
  return `<div class="ml nt">${l.text||''}</div>`;
}
function compress(lines){ // agrupa buffs/debuffs iguales a varios objetivos en una sola línea
  const out=[];
  for(const l of lines){ const prev=out[out.length-1];
    if(prev&&(l.type==='buff'||l.type==='debuff'||l.type==='implant')&&prev.type===l.type&&prev.src===l.src&&prev.desc===l.desc&&prev.turns===l.turns&&prev.elem===l.elem){ prev._t.push(l.target); continue; }
    if(l.type==='buff'||l.type==='debuff'||l.type==='implant'){ out.push(Object.assign({},l,{_t:[l.target]})); } else out.push(l); }
  out.forEach(l=>{ if(l._t){ const all=MATCH.team.every(n=>l._t.includes(n)); l.target=l.type==='buff'&&all?'todo el equipo':l._t.join(', '); } });
  return out; }
function renderMatch(){
  const M=MATCH; if(!M) return;
  const F={all:'Todo',ally:'Aliados',enemy:'Enemigos',ult:'Definitivas e Instantes',dmg:'Solo daño'};
  const pass=a=>M.filter==='all'||(M.filter==='ally'&&['ally','ult','memo','aha','start'].includes(a.kind))||(M.filter==='enemy'&&a.kind==='enemy')||(M.filter==='ult'&&['ult','aha'].includes(a.kind))||(M.filter==='dmg'&&a.lines.some(l=>l.type==='dmg'));
  const list=M.actions.filter(pass); const shown=list.slice(0,M.shown);
  let lastC=0;
  const cards=shown.map(a=>{ const tot=a.lines.filter(l=>l.type==='dmg').reduce((s,l)=>s+l.total,0); const [ic,kl]=KIND[a.kind]||KIND.event;
    const cyc=a.c!==lastC?`<div class="cycsep">Ciclo ${a.c}</div>`:''; lastC=a.c;
    const sn=a.snap;
    return `${cyc}<div class="ac k-${a.kind}"><div class="ah"><span class="av">VA ${String(a.t).replace('.',',')}</span><span class="note">#${a.n} · ${kl}</span>${tot?`<span class="tot">${fmt(tot)}</span>`:''}</div>
      <div class="at">${ic} ${a.title}</div>${compress(a.lines).map(lineHtml).join('')}
      ${sn?`<details class="snap"><summary>Estado tras la acción · PH ${sn.sp}/${sn.spMax}${sn.punch?` · Chistes ${sn.punch}`:''}</summary>
        <div class="note">${sn.en.map(x=>`${x[0]}: ${x[1]}/${x[2]}${x[3]&&x[3]!=='Energía'?' '+x[3]:''}`).join(' · ')}</div>
        ${sn.foes.map(f=>`<div class="foe"><span>${f[0]}${f[5]?' <b style="color:var(--warn)">ROTO</b>':''}</span><div class="hpb"><span style="width:${(f[1]/f[2]*100).toFixed(1)}%"></span></div><span class="mono">${fmt(f[1])} · T ${f[3]}/${f[4]}</span></div>`).join('')}</details>`:''}
    </div>`; }).join('');
  $('#match').innerHTML=`<h2>Partida simulada (mejor estrategia)</h2>
    <p class="note">Cada tarjeta es una acción en la barra de valor de acción (VA): quién actúa, con qué habilidad, el daño a cada enemigo, los ataques activados por otros, debilidades implantadas, rupturas, buffs y debuffs. Abre "Estado tras la acción" para ver PH, energía y HP/tenacidad de los enemigos.</p>
    <div class="chips" style="margin-bottom:10px">${Object.entries(F).map(([k,v])=>`<span class="chip ${M.filter===k?'on':''}" data-f="${k}" style="${M.filter===k?'background:var(--acc);border-color:var(--acc)':''}">${v}</span>`).join('')}</div>
    <div class="note">${list.length} acciones${list.length>shown.length?` · mostrando ${shown.length}`:''}</div>
    <div class="matchlist">${cards}</div>
    ${list.length>shown.length?`<button class="btn sec" id="more" style="margin-top:10px;width:100%">Ver 60 acciones más</button>`:''}`;
  $('#match').querySelectorAll('[data-f]').forEach(c=>c.onclick=()=>{ M.filter=c.dataset.f; M.shown=60; renderMatch(); });
  const mb=$('#more'); if(mb) mb.onclick=()=>{ M.shown+=60; renderMatch(); };
}

// =============== CATÁLOGO ===============
function renderCatalog(){
  CT={open:[],active:'list',section:CT&&CT.section||'chars'};
  $('#t-cat').innerHTML=`<div class="ctabs" id="ctabs"></div><div id="catListPane"><div class="chips subtabs" style="margin-bottom:10px">${[['chars','Personajes ('+D.chars.length+')'],['lcs','Conos de luz ('+D.lcs.length+')'],['relics','Reliquias ('+D.sets.filter(x=>!x.planar).length+')'],['planars','Ornamentos planares ('+D.sets.filter(x=>x.planar).length+')'],['enemies','Enemigos ('+D.enemies.length+')']].map(([k,l])=>`<span class="chip" data-ct="${k}">${l}</span>`).join('')}</div><div id="catBody"></div></div><div id="catDetail" style="display:none"></div>`;
  $('#t-cat').querySelectorAll('[data-ct]').forEach(c=>c.onclick=()=>catTab(c.dataset.ct)); catTab(CT.section); drawCtabs();
}
// Pestañas del catálogo: cada ficha abierta queda como pestaña (se puede cerrar)
let CT=null;
const KIND_ICON={char:'👤',lc:'💠',set:'🧿',enemy:'👾'};
function drawCtabs(){ const box=$('#ctabs'); if(!box) return;
  box.innerHTML=`<button class="ctab ${CT.active==='list'?'on':''}" data-k="list">📚 Lista</button>`+CT.open.map(t=>`<button class="ctab ${CT.active===t.key?'on':''}" data-k="${t.key}">${t.icon?`<img src="${IMG}${t.icon}" onerror="this.remove()">`:KIND_ICON[t.kind]} ${t.label}<span class="x" data-x="${t.key}" title="Cerrar">×</span></button>`).join('')+(CT.open.length>1?`<button class="ctab" data-closeall>Cerrar todas</button>`:'');
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=ev=>{ if(ev.target.dataset.x) return; activateCtab(b.dataset.k); });
  box.querySelectorAll('[data-x]').forEach(x=>x.onclick=ev=>{ ev.stopPropagation(); closeCtab(x.dataset.x); });
  const ca=box.querySelector('[data-closeall]'); if(ca) ca.onclick=()=>{ CT.open=[]; activateCtab('list'); };
}
function activateCtab(k){ CT.active=k; const list=k==='list'; $('#catListPane').style.display=list?'':'none'; $('#catDetail').style.display=list?'none':'';
  if(!list){ const t=CT.open.find(x=>x.key===k); if(t){ CT.rendering=true; t.render(); CT.rendering=false; } }
  drawCtabs(); $('#t-cat').scrollIntoView({block:'start'}); window.scrollTo(0,0); }
function closeCtab(k){ const i=CT.open.findIndex(x=>x.key===k); if(i<0) return; CT.open.splice(i,1);
  if(CT.active===k) activateCtab(CT.open.length?CT.open[Math.max(0,i-1)].key:'list'); else drawCtabs(); }
// llamada por cada ficha: registra/actualiza su pestaña y la muestra
function catOpen(kind,id,label,icon,render){ const key=kind+':'+id; let t=CT.open.find(x=>x.key===key);
  if(!t){ t={key,kind,label,icon}; CT.open.push(t); if(CT.open.length>12) CT.open.shift(); }
  t.render=render; t.label=label; if(CT.rendering) return; CT.active=key; $('#catListPane').style.display='none'; $('#catDetail').style.display=''; drawCtabs(); window.scrollTo(0,0); }
function catTab(k){ CT.section=k; document.querySelectorAll('[data-ct]').forEach(c=>{ const on=c.dataset.ct===k; c.classList.toggle('on',on); c.style.background=on?'var(--acc)':''; c.style.borderColor=on?'var(--acc)':''; });
  if(CT.active!=='list') activateCtab('list'); ({chars:catChars,lcs:catLCs,relics:catSets,planars:catPlanars,sets:catSets,enemies:catEnemies})[k](); }
let CATOPEN=null;
function catChars(){
  $('#catBody').innerHTML=`<div class="card"><h2>Personajes</h2>
   <div class="row"><label class="grow">Buscar<input id="q" placeholder="Nombre, mecánica o personaje mencionado"></label>
   <label>Vía<select id="fp"><option value="">Todas</option>${Object.entries(ES_PATH).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
   <label>Elemento<select id="fe"><option value="">Todos</option>${HSR.ELEMS.map(e=>`<option value="${e}">${ES_EL[e]}</option>`).join('')}</select></label>
   <label>Rol<select id="fr"><option value="">Todos</option>${ROLES.map(r=>`<option>${r}</option>`).join('')}</select></label>
   </div>
   <p class="note">Cada ficha sale de los datos del juego: estadísticas a nivel 80, habilidades con sus valores, rastros, eidolones, técnica, mnemoduende y el <b>mapa del kit</b>: cuándo ocurre cada ataque, con qué condición y qué hace, tal como lo ejecuta el simulador. "Interactúa con" lista a los personajes que aparecen nombrados en su kit.</p>
   <div class="cat" id="catList"></div></div>`;
  const draw=()=>{ const q=norm($('#q').value), p=$('#fp').value, e=$('#fe').value, ro=$('#fr').value;
    const l=D.chars.filter(c=>(!p||c.path===p)&&(!e||c.element===e)&&(!ro||(c.roles||[]).includes(ro))&&(!q||norm(c.name+' '+(c.nameEs||'')+' '+c.tags.join(' ')+' '+c.mentions.join(' ')).includes(q)));
    const card=c=>`<div class="cc" data-id="${c.id}"><div class="ch">${avatar(c.name,c.element,44,c.icon)}<div><b>${c.name}</b><div class="note">${stars(c.rarity)}</div><div class="note">${elImg(c.element,14)} ${pathImg(c.path,14)} ${ES_PATH[c.path]}</div>${rolesHtml(c)}</div></div><div>${isManual(c.id)?'':'<span class="tag auto">sin guion</span>'}${c.tags.slice(0,3).map(t=>`<span class="tag">${t}</span>`).join('')}</div></div>`;
    const ORDER=['Destruction','Hunt','Erudition','Harmony','Nihility','Preservation','Abundance','Remembrance','Elation'];
    const groups=ORDER.map(pp=>[pp,l.filter(c=>c.path===pp)]).filter(([,v])=>v.length); const filtering=!!(q||p||e||ro);
    CATOPEN=CATOPEN||{}; $('#catList').className=''; $('#catList').innerHTML=(groups.length?groups.map(([pp,v])=>`<details class="grp" data-p="${pp}" ${filtering||CATOPEN[pp]!==false?'open':''}><summary>${pathImg(pp,20)} <b>${ES_PATH[pp]}</b> <span class="note">${v.length} personaje(s)</span></summary><div class="cat">${v.map(card).join('')}</div></details>`).join(''):'<p class="note">Sin resultados.</p>')+(groups.length>1?'<div class="row" style="margin-top:6px"><button class="btn sec" id="grpOpen">Expandir todo</button><button class="btn sec" id="grpClose">Contraer todo</button></div>':'');
    $('#catList').querySelectorAll('details.grp').forEach(d=>d.ontoggle=()=>{ if(!filtering) CATOPEN[d.dataset.p]=d.open; });
    const go=$('#grpOpen'), gc=$('#grpClose'); if(go){ go.onclick=()=>$('#catList').querySelectorAll('details.grp').forEach(d=>d.open=true); gc.onclick=()=>$('#catList').querySelectorAll('details.grp').forEach(d=>d.open=false); }

    $('#catList').querySelectorAll('.cc').forEach(d=>d.onclick=()=>showChar(d.dataset.id)); };
  ['q','fp','fe','fr'].forEach(id=>$('#'+id).oninput=draw); draw();
}
// =============== LÓGICA DEL JUEGO (reglas decodificadas) Y COHESIÓN DE EQUIPO ===============
const INS_ICON={Rol:'🎯',Estadísticas:'📊',Velocidad:'⚡',Energía:'🔋',PH:'🔷',Ruptura:'💥',Mecánica:'⚙️',Umbral:'📈',Eidolones:'🌟',Kit:'🔁',Sinergia:'🤝',Contenido:'🗺️',Equipo:'🧩',Simulador:'🖥️',Exultación:'🎭'};
function insightsHtml(c,open){ const L=c.insights||[]; if(!L.length) return '';
  return `<details class="grp ins" ${open?'open':''}><summary>💡 <b>Insights</b> <span class="note">${L.length} consejos y hallazgos${L.some(x=>x.src==='manual')?' · incluye tuyos':''}</span></summary><div class="inslist">${L.map(x=>`<div class="insi"><span class="ic">${INS_ICON[x.cat]||'•'}</span><div><span class="tag${x.src==='manual'?' man':''}">${x.cat}${x.src==='manual'?' · tuyo':''}</span> ${x.text}</div></div>`).join('')}</div><div class="note" style="margin:0 12px 10px">Se generan desde sus estadísticas, su kit, su vía y el contenido vigente en cada plantilla (hoja Insights). Puedes agregar los tuyos con fuente = manual.</div></details>`; }
function showChar(id,eid=0,enh=false){
  const c0=charById(id); const hasEnh=!!((c0.enhanced&&c0.enhanced.length)||c0.enh); enh=enh&&hasEnh; const c=HSR.kitOf(c0,enh);
  catOpen('char',id,c0.name,c0.icon,()=>showChar(id,eid,enh));
  const lv=HSR.skillLevels(c,eid);
  // agrupa sub-golpes repetidos (p. ej. Acheron: «Pluviespada» ×3 dentro de la Definitiva)
  const groups=[]; c.skills.filter(s=>s.type!=='MazeNormal').forEach(s=>{ const g=groups.find(x=>x.s.type===s.type&&x.s.name===s.name&&x.s.desc===s.desc); if(g) g.n++; else groups.push({s,n:1}); });
  const ult=c.skills.filter(s=>s.type==='Ultra'); const ultMain=ult[0];
  const block=({s,n})=>{ const L=lv[s.id]||1; const row=s.params&&s.params.length?s.params[Math.min(s.params.length,L)-1]:null; const sub=s.type==='Ultra'&&ultMain&&s!==ultMain;
    const isNew=enh&&s.id.length===7;
    return `<div class="sk" ${sub?'style="margin-left:22px;border-left:2px solid var(--line);padding-left:10px"':''}><div class="h"><b>${s.icon?`<img class="ico" src="${IMG}${s.icon}" style="width:26px;height:26px;margin-right:6px" onerror="this.remove()">`:''}${sub?'↳ Parte de la Definitiva':(ES_TYPE[s.type]||s.typeText)} · ${s.nameEs||s.name}${n>1?` <span class="tag">×${n} golpes</span>`:''}${isNew?' <span class="tag man">mejorado</span>':''}</b><span class="note">Nv ${L}/${s.maxLevel}${s.energy?` · Energía +${s.energy}`:''}${s.spCost?` · PH −${s.spCost}`:''}${s.spGain?` · PH +${s.spGain}`:''}${s.toughness&&s.toughness[0]?` · Tenacidad ${s.toughness.filter(x=>x).join('/')}`:''}</span></div>
     <div class="desc">${fillDesc(s.descEs||s.desc,row)}</div>${s.descEs?`<details><summary>Texto original (inglés)</summary><div class="desc">${fillDesc(s.desc,row)}</div></details>`:''}
     </div>`; };
  const eidState=()=>'';
  const changed=(a,b)=>enh&&a&&b&&a.desc!==b.desc;
  $('#catDetail').innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0"><span class="dot" style="background:var(--${c.element})"></span>${c.name} ${c.nameEs&&c.nameEs!==c.name?`<span class="note">(${c.nameEs})</span>`:''}${enh?' <span class="tag man">Kit mejorado</span>':''}</h2><button class="btn sec" onclick="closeCtab(CT.active)">Cerrar pestaña</button></div>
   <div class="hero">${c.preview?`<img src="${IMG}${c.preview}" alt="" loading="lazy" onerror="this.remove()">`:''}<div>${stars(c.rarity)} ${elImg(c.element,20)} ${pathImg(c.path,20)}<br>${extLinks('char',c)}</div></div>
   <p>${ES_PATH[c.path]} · ${ES_EL[c.element]} · ${c.rarity}★ · Energía máx. ${c.energy}${c0.special?' · carga su Definitiva con un recurso propio':''}</p>${rolesHtml(c0)}
   <div class="row" style="align-items:center"><span class="note">Eidolón:</span>${[0,1,2,3,4,5,6].map(k=>`<button class="btn sec" style="padding:4px 9px;${k===eid?'background:var(--acc);color:#15122a':''}" onclick="showChar('${c.id}',${k},${enh})">E${k}</button>`).join('')}
   ${hasEnh?`<div class="seg" style="margin-left:10px"><button class="${!enh?'on':''}" onclick="showChar('${c.id}',${eid},false)">Kit original</button><button class="${enh?'on':''}" onclick="showChar('${c.id}',${eid},true)">Kit mejorado</button></div>`:''}</div>
   ${hasEnh?`<div class="note" style="margin-top:6px">${enh?'Mostrando el kit mejorado: habilidades, rastros, bonos menores y eidolones de la versión mejorada (marcados como «mejorado» o «cambia»).':'Este personaje tiene kit mejorado: cámbialo arriba para ver las diferencias.'}</div>`:''}
   ${mapHtml(c0,enh,eid)}
   ${insightsHtml(c0,false)}
   <h3>Estadísticas base (nivel 80)</h3><div class="stats">${[['hp','HP'],['atk','ATK'],['def','DEF'],['spd','VEL'],['cr','Prob. CRIT','%'],['cd','DMG CRIT','%'],['taunt','Provocación']].map(([k,l,p])=>`<div><span class="note">${l}</span><b>${p?pct(c.base[k]||0):fmt(c.base[k]||0)}</b></div>`).join('')}</div>
   <div class="note" style="margin-top:6px">Rastros menores: ${Object.entries(c.traceStats).map(([k,v])=>`${k.replace('AddedRatio','%').replace('Base','').replace('Delta',' +')} ${v<1?pct(v):v}`).join(' · ')}</div>
   <h3>Mecánicas detectadas</h3><div>${c.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div>
   ${c.mentions.length?`<h3>Interactúa con</h3><div>${c.mentions.map(m=>`<span class="tag" style="cursor:pointer" onclick="showChar('${charByName(m).id}')">${m}</span>`).join('')}</div>`:''}
   ${c.memosprite?`<h3>Mnemoduende</h3><div>${c.memosprite.nameEs||c.memosprite.name} · HP ${c.memosprite.hpInherit!=='0'?'heredado ('+c.memosprite.hpInherit+')':c.memosprite.hpBase} · VEL ${c.memosprite.spdBase!=='0'?c.memosprite.spdBase:(c.memosprite.spdInherit!=='0'?'heredada ('+c.memosprite.spdInherit+')':'0 (no aparece en la barra)')}</div>`:''}
   <h3>Habilidades</h3>${groups.map(block).join('')}
   <h3>Rastros mayores</h3>${c.traces.map((t,i)=>`<div class="sk"><b>${t.icon?`<img class="ico" src="${IMG}${t.icon}" style="width:24px;height:24px;margin-right:6px" onerror="this.remove()">`:''}${t.name}</b>${changed(t,c0.traces[i])?' <span class="tag man">cambia</span>':''}<div class="desc">${fillDesc(t.desc,Array.isArray(t.params[0])?t.params[0]:t.params)}</div></div>`).join('')}
   <h3>Eidolones</h3>${c.eidolons.map((e,i)=>`<div class="sk" style="${e.rank<=eid?'':'opacity:.6'}"><b>${e.icon?`<img class="ico" src="${IMG}${e.icon}" style="width:30px;height:30px;margin-right:6px;border-radius:50%" onerror="this.remove()">`:''}E${e.rank} · ${e.nameEs||e.name}</b>${e.rank<=eid?' <span class="tag man">activo</span>':''}${changed(e,c0.eidolons[i])?' <span class="tag man">cambia</span>':''} ${eidState(e)}<div class="desc">${e.descEs||e.desc}</div>${e.descEs?`<details><summary>Texto original (inglés)</summary><div class="desc">${e.desc}</div></details>`:''}${changed(e,c0.eidolons[i])?`<details><summary>Versión original</summary><div class="desc">${c0.eidolons[i].descEs||c0.eidolons[i].desc}</div></details>`:''}</div>`).join('')}
   ${c0.ex?`<div class="sk exsk"><b><span class="tag ex">EX</span> Eidolón de afinidad · ${c0.ex.nameEs||c0.ex.name}</b> 
     <div class="note">Mejora opcional que se desbloquea con un material propio, no con copias. Es independiente de E0–E6: actívala o desactívala con la casilla «EX» del puesto en el simulador o en Mis builds.</div>
     <div class="desc">${c0.ex.descEs||c0.ex.desc}</div>${c0.ex.descEs?`<details><summary>Texto original (inglés)</summary><div class="desc">${c0.ex.desc}</div></details>`:''}</div>`:''}</div>`;
}
// Lista agrupada y colapsable, reutilizable (vías, tipos de bono…)
const GOPEN={};
function groupedList(box,store,groups,filtering,cardFn,onClick){
  GOPEN[store]=GOPEN[store]||{};
  box.className=''; box.innerHTML=(groups.length?groups.map(([k,label,items])=>`<details class="grp" data-g="${k}" ${filtering||GOPEN[store][k]!==false?'open':''}><summary>${label} <span class="note">${items.length}</span></summary><div class="cat">${items.map(cardFn).join('')}</div></details>`).join(''):'<p class="note">Sin resultados.</p>')+
    (groups.length>1?'<div class="row" style="margin-top:6px"><button class="btn sec" data-ga="1">Expandir todo</button><button class="btn sec" data-ga="0">Contraer todo</button></div>':'');
  box.querySelectorAll('details.grp').forEach(d=>d.ontoggle=()=>{ if(!filtering) GOPEN[store][d.dataset.g]=d.open; });
  box.querySelectorAll('[data-ga]').forEach(bt=>bt.onclick=()=>box.querySelectorAll('details.grp').forEach(d=>d.open=bt.dataset.ga==='1'));
  box.querySelectorAll('.cc').forEach(d=>d.onclick=()=>onClick(d.dataset.id));
}
const PATH_ORDER=['Destruction','Hunt','Erudition','Harmony','Nihility','Preservation','Abundance','Remembrance','Elation'];
function catLCs(){
  $('#catBody').innerHTML=`<div class="card"><h2>Conos de luz</h2><div class="row"><label class="grow">Buscar<input id="lq" placeholder="Nombre (español o inglés) o efecto"></label><label>Vía<select id="lp"><option value="">Todas</option>${Object.entries(ES_PATH).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label>Rareza<select id="lr"><option value="">Todas</option><option>5</option><option>4</option><option>3</option></select></label></div><p class="note">Agrupados por vía: un cono solo da su efecto y estadísticas a personajes de la misma vía.</p><div id="lcList"></div></div>`;
  const draw=()=>{ const q=norm($('#lq').value), p=$('#lp').value, r=$('#lr').value;
    const l=D.lcs.filter(x=>(!p||x.path===p)&&(!r||x.rarity===+r)&&(!q||norm(x.name+' '+x.nameEs+' '+x.desc+' '+x.descEs).includes(q)));
    const groups=PATH_ORDER.map(pp=>[pp,`${pathImg(pp,20)} <b>${ES_PATH[pp]}</b>`,l.filter(x=>x.path===pp).sort((a,b)=>b.rarity-a.rarity||(a.nameEs||a.name).localeCompare(b.nameEs||b.name))]).filter(g=>g[2].length);
    groupedList($('#lcList'),'lcs',groups,!!(q||p||r),x=>`<div class="cc" data-id="${x.id}"><div class="ch">${pic(x.icon,x.name,null,44,false)}<div><b>${x.nameEs||x.name}</b><div class="note">${x.name}</div><div class="note">${stars(x.rarity)}</div></div></div></div>`,showLC); };
  ['lq','lp','lr'].forEach(id=>$('#'+id).oninput=draw); draw(); }
function showLC(id,S=1){ const x=D.lcs.find(l=>l.id===id); const row=x.params&&x.params[S-1]; catOpen('lc',id,x.nameEs||x.name,x.icon,()=>showLC(id,S));
  const users=D.chars.filter(c=>c.path===x.path).length;
  $('#catDetail').innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${x.nameEs||x.name}</h2><button class="btn sec" onclick="closeCtab(CT.active)">Cerrar pestaña</button></div>
   <div class="hero">${x.preview?`<img src="${IMG}${x.preview}" alt="" loading="lazy" onerror="this.remove()">`:''}<div class="note">${x.name} · ${stars(x.rarity)} · ${pathImg(x.path)} Vía ${ES_PATH[x.path]||x.path} (${users} personajes pueden usar su efecto)${extLinks('lc',x)}</div></div>
   <h3>Estadísticas base (nivel 80)</h3><div class="stats"><div><span class="note">HP</span><b>${fmt(x.base.hp||0)}</b></div><div><span class="note">ATK</span><b>${fmt(x.base.atk||0)}</b></div><div><span class="note">DEF</span><b>${fmt(x.base.def||0)}</b></div></div>
   <div class="row" style="margin-top:8px"><span class="note">Superposición:</span>${[1,2,3,4,5].map(k=>`<button class="btn sec" style="padding:4px 9px;${k===S?'background:var(--acc);color:#15122a':''}" onclick="showLC('${id}',${k})">S${k}</button>`).join('')}</div>
   <h3>${x.skillEs||x.skill}</h3><div class="desc">${fillDesc(x.descEs||x.desc,row)}</div>${x.descEs?`<details><summary>Texto original (inglés)</summary><div class="desc">${fillDesc(x.desc,row)}</div></details>`:''}
   <p class="note">En la simulación se aplican las estadísticas base y los bonos incondicionales del efecto; los efectos condicionales del cono son referencia.</p></div>`;
  }
// ---- Sets
// Reliquias y ornamentos por separado, agrupados por el bono de 2 piezas
const BONUS_GROUPS=[['el','Daño elemental',/(Physical|Fire|Ice|Lightning|Wind|Quantum|Imaginary) DMG/i],['fua','Ataques de seguimiento',/Follow-up/i],['atk','ATK',/ATK by/i],['crit','Crítico',/CRIT/i],['spd','Velocidad',/SPD/i],['be','Efecto de Ruptura',/Break Effect/i],['ehr','Prob. Efecto / estados',/Effect Hit Rate|DoT|debuff/i],
  ['err','Energía',/Energy Regeneration/i],['elation','Exultación',/Elation|Punchline/i],['memo','Mnemoduendes',/memosprite/i],['heal','Curación',/Outgoing Healing|heal/i],['hp','HP',/Max HP/i],['def','DEF / escudos',/DEF by|Shield/i],['other','Otros',/./]];
function bonusGroup(x){ const t=(x.desc&&x.desc[0])||''; return (BONUS_GROUPS.find(g=>g[2].test(t))||BONUS_GROUPS[BONUS_GROUPS.length-1])[0]; }
function catSetsOf(planar){
  const T=planar?'Ornamentos planares':'Reliquias (cavernas)';
  $('#catBody').innerHTML=`<div class="card"><h2>${T}</h2><p class="note">${planar?'Ornamentos: 2 piezas (esfera planar y cuerda de enlace). Se consiguen en el Universo Divergente/Simulado y solo tienen un efecto de 2 piezas.':'Reliquias: 4 piezas (cabeza, manos, cuerpo y pies). Tienen efecto de 2 y de 4 piezas; puedes combinar dos sets en 2 + 2.'} Agrupados por el bono de 2 piezas.</p>
    <div class="row"><label class="grow">Buscar<input id="sq" placeholder="Nombre (español o inglés) o efecto"></label><label>Bono<select id="sb"><option value="">Todos</option>${BONUS_GROUPS.map(g=>`<option value="${g[0]}">${g[1]}</option>`).join('')}</select></label></div><div id="setList"></div></div>`;
  const draw=()=>{ const q=norm($('#sq').value), bg=$('#sb').value;
    const l=D.sets.filter(x=>x.planar===planar&&(!bg||bonusGroup(x)===bg)&&(!q||norm(x.name+' '+x.nameEs+' '+x.desc.join(' ')+' '+(x.descEs||[]).join(' ')).includes(q)));
    const groups=BONUS_GROUPS.map(([k,lab])=>[k,`<b>${lab}</b>`,l.filter(x=>bonusGroup(x)===k).sort((a,b)=>(a.nameEs||a.name).localeCompare(b.nameEs||b.name))]).filter(g=>g[2].length);
    groupedList($('#setList'),planar?'planars':'relics',groups,!!(q||bg),x=>`<div class="cc" data-id="${x.id}"><div class="ch">${pic(x.icon,x.name,null,40,false)}<div><b>${x.nameEs||x.name}</b><div class="note">${x.name}</div></div></div><div class="note" style="margin-top:4px">2p: ${((x.descEs&&x.descEs[0])||x.desc[0]||'').slice(0,90)}</div></div>`,showSet); };
  ['sq','sb'].forEach(id=>$('#'+id).oninput=draw); draw(); }
function catSets(){ catSetsOf(false); }
function catPlanars(){ catSetsOf(true); }
function showSet(id){ const x=D.sets.find(s=>s.id===id); catOpen('set',id,x.nameEs||x.name,x.icon,()=>showSet(id));
  $('#catDetail').innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${x.nameEs||x.name}</h2><button class="btn sec" onclick="closeCtab(CT.active)">Cerrar pestaña</button></div>
   <div class="ch" style="margin:8px 0">${pic(x.icon,x.name,null,64,false)}<div class="note">${x.name} · ${x.planar?'Ornamento planar':'Set de reliquias'}${extLinks('set',x)}</div></div>
   ${x.desc.map((d,i)=>`<h3>${x.planar?'2 piezas':(i?'4 piezas':'2 piezas')}</h3><div class="desc">${(x.descEs&&x.descEs[i])||d}</div>${x.descEs&&x.descEs[i]?`<details><summary>Texto original (inglés)</summary><div class="desc">${d}</div></details>`:''}`).join('')}
   <p class="note">Bonos de estadística incondicionales: se aplican siempre. Efectos condicionales: simulados para los sets más usados (Mosquetero, Erudito, Genio, Caballería de Hierro, Buzo Pionero, Cazador Glacial, Águila, Ladrón, Arena Rutilante, Salsotto, Glamoth, Izumo, Talia, Quilla Rota, Flota, Penacony, Vonwacq, Lushaka, Estación de Sellado); el resto queda como referencia.</p></div>`;
  }
// ---- Enemigos (catálogo)
function catEnemies(){
  $('#catBody').innerHTML=`<div class="card"><h2>Enemigos del contenido final</h2><div class="row"><label class="grow">Buscar<input id="eq" placeholder="Nombre (español o inglés)"></label><label>Tipo<select id="et"><option value="">Todos</option><option value="boss">Jefes</option><option value="elite">Élites</option><option value="normal">Normales</option></select></label><label>Debilidad<select id="ew"><option value="">Todas</option>${HSR.ELEMS.map(e=>`<option value="${e}">${ES_EL[e]}</option>`).join('')}</select></label></div><div class="cat" id="enList"></div></div>`;
  const draw=()=>{ const q=norm($('#eq').value), t=$('#et').value, w=$('#ew').value;
    const l=D.enemies.filter(x=>(!t||x.type===t)&&(!w||x.weak.includes(w))&&(!q||norm(x.name+' '+x.nameEs).includes(q)));
    $('#enList').innerHTML=l.map(x=>`<div class="cc" data-n="${encodeURIComponent(x.name)}">${pic(x.img,x.name,x.weak[0],44)}<b>${x.nameEs||x.name}</b><div class="note">${x.name}</div><div>${x.weak.map(e=>`<span class="dot" style="background:var(--${e})" title="${ES_EL[e]}"></span>`).join('')} <span class="note">${({boss:'Jefe',elite:'Élite',normal:'Normal'})[x.type]}</span></div></div>`).join('');
    $('#enList').querySelectorAll('.cc').forEach(d=>d.onclick=()=>showEnemy(decodeURIComponent(d.dataset.n))); };
  ['eq','et','ew'].forEach(id=>$('#'+id).oninput=draw); draw(); }
function showEnemy(name){ const x=D.enemies.find(e=>e.name===name); catOpen('enemy',name,x.nameEs||x.name,null,()=>showEnemy(name));
  $('#catDetail').innerHTML=`<div class="card"><div class="row" style="justify-content:space-between"><div class="row" style="align-items:center">${pic(x.img,x.name,x.weak[0],64)}<h2 style="margin:0">${x.nameEs||x.name}</h2></div><button class="btn sec" onclick="closeCtab(CT.active)">Cerrar pestaña</button></div>
   <div class="note">${x.name} · ${({boss:'Jefe',elite:'Élite',normal:'Normal'})[x.type]} · Nivel ${x.lvl}</div>${extLinks('enemy',x)}
   <h3>Aparece en</h3><div>${[...x.where].map(w=>`<span class="tag">${w}</span>`).join('')}</div>
   <h3>Estadísticas (en la primera sala donde aparece)</h3><div class="stats"><div><span class="note">HP</span><b>${fmt(x.hp)}</b></div><div><span class="note">Tenacidad</span><b>${x.tough}</b></div><div><span class="note">VEL</span><b>${x.spd}</b></div><div><span class="note">ATK</span><b>${fmt(x.atk)}</b></div><div><span class="note">DEF</span><b>${fmt(x.def)}</b></div><div><span class="note">RES Efecto</span><b>${pct(x.effRes||0)}</b></div></div>
   <h3>Debilidades y resistencias</h3><div class="chips">${HSR.ELEMS.map(e=>`<span class="tag" style="${x.weak.includes(e)?`background:var(--${e});color:#15122a`:''}">${ES_EL[e]} ${pct(x.res[e]||0,0)}</span>`).join('')}</div>
   <h3>Habilidades</h3>${x.skills.map(s=>`<div class="sk"><b>${s.nameEs||s.name}</b> <span class="note">${s.name}</span><div class="desc">${s.descEs||s.desc}</div></div>`).join('')}</div>`;
  }


// =============== MECÁNICAS ===============
// Calibración nivel 0 (panel): misma idea que los archivos L0 de FateSky12/hsr-sim.
// Si el panel calculado no coincide con el del juego, la diferencia está en la build o en los datos, no en el motor de combate.
const CAL_KEYS=[['hp','VIT','int'],['atk','ATK','int'],['def','DEF','int'],['spd','VEL','dec'],['cr','Prob. CRIT','pct'],['cd','DMG CRIT','pct'],['be','Ef. de ruptura','pct'],['ehr','Prob. de efecto','pct'],['effRes','RES de efecto','pct'],['err','Regen. de energía','pct'],['dmg','Bonif. de daño elemental','pct']];
function renderCalib(){ const box=$('#calib'); if(!box) return; const B=DBX.rows('builds');
  box.innerHTML=box.querySelector('summary').outerHTML+(B.length?`<p class="note">Elige una build (por ejemplo, una importada de Enka) y escribe los valores del panel del personaje en el juego (sin buffs de combate). Los porcentajes como % (67 = 67%).</p>
    <div class="row"><select id="calB">${B.map(b=>`<option value="${b.build_id}">${b.nombre}</option>`).join('')}</select></div><div id="calT"></div>`:'<p class="note">Primero guarda o importa una build en «Mis builds».</p>');
  const draw=()=>{ const b=DBX.rows('builds','build_id=?',[$('#calB').value])[0]; if(!b) return; const c=charById(b.personaje_id); const sl=HSRB.slotFromBuild(b,c); const st=previewStats(sl);
    const val=k=>k==='dmg'?(st['dmg_'+c.element]||0)+(st.dmg||0):(st[k]||0);
    const KEY='calib_'+b.build_id; let obs={}; try{ obs=JSON.parse(localStorage.getItem(KEY)||'{}'); }catch(e){}
    $('#calT').innerHTML=`<div class="tw"><table><tr><th>Estadística</th><th>Simulador</th><th>Juego</th><th>Diferencia</th></tr>${CAL_KEYS.map(([k,l,f])=>{ const v=val(k), o=obs[k]; const ov=o===undefined||o===''?null:(f==='pct'?o/100:+o);
      const d=ov===null?'':(f==='pct'?((v-ov)*100).toFixed(1)+' pp':(v-ov).toFixed(f==='dec'?1:0)); const bad=ov!==null&&Math.abs(f==='pct'?(v-ov)*100:(v-ov)/(ov||1)*100)>(f==='pct'?0.6:1);
      return `<tr><td>${l}</td><td class="mono">${f==='pct'?(v*100).toFixed(1)+'%':f==='dec'?v.toFixed(1):Math.round(v).toLocaleString('es-CL')}</td><td><input data-k="${k}" style="width:90px" value="${o??''}"></td><td class="mono" style="color:${bad?'#ff9e9e':'#8fe0b5'}">${d}</td></tr>`; }).join('')}</table></div>
      <div class="note">Tolerancia: 1% en valores planos y 0,6 puntos en porcentajes. Lo que escribas se guarda en este navegador.</div>`;
    $('#calT').querySelectorAll('input').forEach(i=>i.onchange=()=>{ obs[i.dataset.k]=i.value; try{ localStorage.setItem(KEY,JSON.stringify(obs)); }catch(e){} draw(); }); };
  if($('#calB')){ $('#calB').onchange=draw; draw(); } }
function renderMech(){
  const FL=FORMULAS.list; const fv=(x,f)=>f==='pct'?(x*100).toFixed(2).replace(/\.?0+$/,'')+'%':f==='int'?Math.round(x).toLocaleString('es-CL'):f==='dec'?(+x).toFixed(4).replace(/\.?0+$/,''):Math.round(x).toLocaleString('es-CL');
  $('#t-mec').innerHTML=`<div class="card"><h2>Biblioteca de fórmulas</h2><p class="note">${FL.length} fórmulas del juego con calculadora: cambia los valores y el resultado se actualiza. Los porcentajes se escriben como % (p. ej. 67 = 67%). Las mismas fórmulas van al Excel de la simulación (hoja Fórmulas), editables.</p>
    <div class="row"><input id="fq" class="grow" placeholder="Buscar fórmula (DEF, ruptura, Aha, energía, Prob. Efecto…)"><button class="btn sec" id="fOpen">Expandir todo</button><button class="btn sec" id="fClose">Contraer todo</button></div></div>
    <div id="flib"></div>
    <details class="card mode" id="calib"><summary><h2 style="display:inline">📏 Calibración con el juego</h2> <span class="note">compara el panel de una build con el que ves en el juego</span></summary></details>
    <details class="card mode"><summary><h2 style="display:inline">Conceptos del sistema de combate</h2></summary>${MECH_NOTES}</details>`;
  renderCalib();
  const draw=()=>{ const q=norm($('#fq').value);
    $('#flib').innerHTML=FORMULAS.groups.map(g=>{ const l=FL.filter(f=>f.g===g&&(!q||norm(f.n+' '+f.e+' '+f.d+' '+g).includes(q))); if(!l.length) return '';
      return `<details class="grp" ${q||g==='Daño'?'open':''}><summary><b>${g}</b> <span class="note">${l.length} fórmula(s)</span></summary><div class="fgrid">${l.map(f=>`<div class="fcard" data-f="${f.id}"><b>${f.n}</b><div class="formula" style="margin:6px 0">${f.e}</div>${f.d?`<div class="note">${f.d}</div>`:''}
        <div class="adj" style="margin-top:6px">${f.i.map(([k,l,d,t])=>`<label>${l}<input type="number" step="any" data-k="${k}" data-t="${t}" value="${t==='pct'?+(d*100).toFixed(4):d}"></label>`).join('')}</div>
        <div class="fout">${f.o.map(([k,l,t])=>`<div><span class="note">${l}</span><b data-o="${k}" data-t="${t}"></b></div>`).join('')}</div></div>`).join('')}</div></details>`; }).join('')||'<div class="card note">Sin resultados.</div>';
    $('#flib').querySelectorAll('.fcard').forEach(card=>{ const f=FL.find(x=>x.id===card.dataset.f); const upd=()=>{ const vals={}; card.querySelectorAll('[data-k]').forEach(inp=>{ const v=+inp.value||0; vals[inp.dataset.k]=inp.dataset.t==='pct'?v/100:v; });
        const out=FORMULAS.compute(f,vals); card.querySelectorAll('[data-o]').forEach(o=>o.textContent=fv(out[o.dataset.o],o.dataset.t)); };
      card.querySelectorAll('input').forEach(i=>i.oninput=upd); upd(); }); };
  $('#fq').oninput=draw; $('#fOpen').onclick=()=>$('#flib').querySelectorAll('details').forEach(d=>d.open=true); $('#fClose').onclick=()=>$('#flib').querySelectorAll('details').forEach(d=>d.open=false); draw();
}
const MECH_NOTES=`<div class="card"><h2>Daño de Exultación</h2><div class="formula">DMG Exultación = ${HSR.ELATION_BASE} (nivel 80) × Mult × CRIT × (1 + Exultación) × Mult. Chiste × (1 + Jolgorio) × DEF × RES × Vuln × Mitig.
Mult. Chiste = 1 + 5P / (P + 240)       (P = Chistes considerados)
No usa Bono de DMG. Puede ser crítico.</div>
  <ul class="note"><li>Los Chistes son un recurso de todo el equipo. Al ganarlos, Aha entra en la barra de acción.</li><li>Turno de Aha = Instante de Aha: cada personaje de Exultación usa su Habilidad de Exultación en orden de prioridad, con los Chistes acumulados más los de sus Hits Asegurados.</li><li>Después, cada uno entra en Hit Asegurado con esos Chistes (2 turnos, se cuentan por separado) y el pozo vuelve a 0.</li><li>VEL de Aha = 80 + VEL de los personajes de Exultación ordenadas /5, /10, /20, /40 (fórmula comunitaria).</li><li>Rostros de la Exultación (Aha) asciende la Vía y potencia los Rastros innatos.</li></ul></div>
  <div class="card"><h2>Velocidad y turnos</h2><div class="formula">VA base = 10000 / VEL · actúa el menor VA · cambio de VEL prorratea el VA restante
Adelanto X% = −VA base × X · Retraso X% = +VA base × X · "Actúa de inmediato" = VA 0
Ciclo 1 = 150 VA (300 en Arbitraje de Anomalías), siguientes = 100 VA</div>
  <ul class="note"><li>Turnos extra (Seele, mnemoduendes con VEL 0 como Demiurgo o Pequeña Ica) no consumen ni reinician el VA.</li><li>Los mnemoduendes son unidades propias: HP y VEL según su talento (heredados del invocador o fijos).</li><li>Daño verdadero: ignora DEF, RES, vulnerabilidad y mitigación (p. ej. Zona de Cyrene, Aha).</li></ul></div>
  <div class="card"><h2>Ruptura y superruptura</h2><div class="formula">Ruptura = Mult. elemento × 3767,5533 × (0,5 + Tenacidad máx./40) × (1 + Ef. Ruptura) × DEF × RES × Vuln × 0,9
Físico/Fuego 2 · Viento 1,5 · Hielo/Rayo 1 · Cuántico/Imaginario 0,5
Superruptura = 3767,5533 × (Reducción de tenacidad/10) × (1 + Ef. Ruptura) × Mult. × DEF × RES × Vuln</div>
  <p class="note">DoT de ruptura: Quemadura 1×, Electrocución 2×, Desgarro 1× por acumulación, Sangrado % HP (tope), Congelación 1× al descongelar, Enredo 0,6× por acumulación, Encarcelamiento retrasa 30%×(1+EfR). Toda ruptura retrasa 25%.</p></div>`;


boot();

