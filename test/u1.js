const U=require('./ui.js'); const {HSR}=U; const F=x=>x>=1e6?(x/1e6).toFixed(2)+'M':(x/1e3).toFixed(0)+'k';
console.log('errores',HSR.DB.errors.length,'personajes',U.D.chars.length);
const T=(process.argv[2]||'Evernight,Cyrene,Robin • Summeretto,Hyacine').split(','); const key=process.argv[3]||'1037-moc-1'; const s=U.setup(T,key,{hp:!!process.env.HP});
if(process.env.PANEL) s.team.forEach((t,i)=>console.log(T[i],Object.entries(HSR.panel(t)).map(([k,v])=>k+':'+(v>10?Math.round(v*10)/10:(v*100).toFixed(1)+'%')).join(' ')));
const t0=Date.now(); const o=HSR.optimize(s,{}); console.log('estrategias',o.tested,'en',Date.now()-t0,'ms');
for(const x of o.ranked.slice(0,3)) console.log(x.r.cleared?'✔':'✗','ciclos',x.r.cyc0,'av',x.r.av.toFixed(0),F(x.r.totalDmg),(x.r.pctHp*100).toFixed(1)+'%',x.policy.skill.join(),x.policy.ult.join(),x.policy.target);
const b=o.ranked[0]; const sample={}; const r=HSR.simulate(s,b.policy,{log:true,sample}); r.team.forEach(t=>console.log(' ',t.name.padEnd(22),F(t.total).padStart(8),(t.total/r.totalDmg*100).toFixed(1)+'%',t.actions,'acc',Object.entries(t.dmgBy).map(([k,v])=>k+' '+F(v)).join(' · '))); console.log('HP',F(r.totalHp),'sala',F(r.stageDmg),'notas',r.notes,Object.entries(r.warn).slice(0,5),r.unk,'acciones',r.actions.length);
if(process.env.TL) for(const a of r.actions.slice(0,+process.env.TL)){ console.log(`#${a.n} C${a.c} VA${a.t} [${a.kind}] ${a.title}`); for(const l of a.lines) console.log('    ',l.type,l.type==='dmg'?`${l.src}${l.owner?'('+l.owner+')':''} ${l.label} [${l.cat}] ${F(l.total)} (${l.hits})`:JSON.stringify(l).slice(0,170)); }
