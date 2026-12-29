// Evaluación de políticas. Solo entran resultados del simulador, nunca objetivos
// de daño, vídeos ni ajustes por sala o por personaje.
(function(G){
const M=G.HSRM;
const median=L=>{
  const a=L.slice().sort((a,b)=>a-b), i=a.length>>1;
  return !a.length?null:a.length%2?a[i]:(a[i-1]+a[i])/2;
};
function wilson(k,n){
  const z=1.95996398454, p=k/n, d=1+z*z/n, c=p+z*z/(2*n);
  const h=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n);
  return [Math.max(0,(c-h)/d),Math.min(1,(c+h)/d)];
}
// Semillas reproducibles dispersas. Evita agrupar los primeros lanzamientos
// del xorshift con semillas pequeñas consecutivas.
function seeds(n,exclude){
  if(!Number.isInteger(n)||n<1||n>1000) throw Error('Cantidad de ensayos inválida');
  const used=new Set([0,...exclude].map(x=>x>>>0)), out=[];
  for(let i=1;out.length<n;i++){
    let x=Math.imul(i,0x9e3779b9);
    x=Math.imul(x^(x>>>16),0x85ebca6b);
    x=Math.imul(x^(x>>>13),0xc2b2ae35);
    x=(x^(x>>>16))>>>0;
    if(!used.has(x)){ out.push(x); used.add(x); }
  }
  return out;
}
function reasons(f={}){
  return [...new Set([
    ...(f.fallo?['Fallo de ejecución. Se usó IA de respaldo.']:[]),
    ...Object.keys(f.raro||{}),...(f.pend||[]).map(k=>'Instrucción pendiente · '+k),
    ...(f.avisos||[]),...(f.estimadas||[]).map(k=>'Estimación · '+k),...(f.manual||[])
  ])];
}
function trial(r,seed){
  return {seed,cleared:r.cleared,wiped:r.wiped,cyc0:r.cyc0,av:r.av,pctHp:r.pctHp,
    kills:r.kills,downs:r.downs.length,level:r.fiab.nivel,issues:reasons(r.fiab)};
}
function summary(rows){
  if(!rows.length) throw Error('Faltan ensayos');
  const n=rows.length, won=rows.filter(x=>x.cleared), k=won.length;
  const issues=new Map();
  for(const x of rows) for(const s of x.issues) issues.set(s,1+(issues.get(s)||0));
  return {n,k,interval:wilson(k,n),wipes:rows.filter(x=>x.wiped).length,
    intact:won.filter(x=>!x.downs).length,cycles:median(won.map(x=>x.cyc0)),
    av:median(won.map(x=>x.av)),kills:median(rows.map(x=>x.kills)),
    progress:median(rows.map(x=>x.pctHp)),flags:rows.filter(x=>x.level!=='alta').length,
    severe:rows.filter(x=>x.level==='baja').length,issues:[...issues].sort((a,b)=>b[1]-a[1])};
}
// La elección usa solo las partidas de selección. El informe posterior es independiente.
function order(mode,rows){
  const ok=rows.filter(x=>x.cleared), sum=(L,key)=>L.reduce((a,x)=>a+x[key],0);
  const bad=rows.filter(x=>x.level==='baja').length;
  return mode==='pf'?[bad,-sum(rows,'kills'),-sum(rows,'pctHp'),sum(rows,'av')]:
    [bad,-ok.length,rows.filter(x=>x.wiped).length,sum(ok,'cyc0'),sum(ok,'av'),-sum(rows,'pctHp')];
}
function compare(mode,a,b){
  const u=order(mode,a),v=order(mode,b);
  for(let i=0;i<u.length;i++) if(u[i]!==v[i]) return u[i]-v[i];
  return 0;
}
M.validation={seeds,trial,summary,compare,reasons};
})(typeof window!=='undefined'?window:globalThis);
