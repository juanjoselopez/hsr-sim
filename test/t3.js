const T=require('./run.js'); const M=T.M; const w=T.run(['Evernight','Cyrene','Hyacine','Pela'],{cycles:1});
for(const e of w.ents) console.log(e.name,e.alive,e.mods.filter(m=>/Cyrene/.test(m.name)).map(m=>m.name).join(' '));
let n=0; const o=M.T.SetDynamicValueByDamageDataProperty; M.T.SetDynamicValueByDamageDataProperty=(x,t)=>{ o(x,t); if(n++<4) console.log('orig',x.o.name,x.m&&x.m.name,x.m.dyn._originalDamage,x.m.dyn.MDF_OriginDamagePercentage); };
T.run(['Evernight','Cyrene','Hyacine','Pela'],{cycles:1});
