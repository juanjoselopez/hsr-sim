const T=require('./run.js'); const M=T.M; const o=M.World.prototype.addSP; let n=0; M.World.prototype.addSP=function(e,r,s,src){ if((r>50||s>50)&&n++<3){ console.log('addSP',e.name,r,s,new Error().stack.split('\n').slice(2,9).map(q=>q.trim().split(' ')[1]).join('<'), this.lastT&&JSON.stringify(this.lastT).slice(0,300)); } return o.apply(this,arguments); };
const h=M.T.ModifySPNew; M.T.ModifySPNew=(x,t)=>{ x.w.lastT=[x.m&&x.m.name,x.a&&x.a.name,t]; return h(x,t); };
T.run(process.argv[2].split(','),{cycles:1});
