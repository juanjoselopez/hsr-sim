const T=require('./run.js'); const M=T.M; const w0=M.World.prototype.ability; let n=0; M.World.prototype.ability=function(e,nm,tg,o){ if(/DanHengIL_00_Skill0?[12]/.test(nm)&&n++<14) console.log(nm,'EX=',e.dyn.EXSkill01,'map',JSON.stringify(e.map),'dis',e.dis.length,'bp',this.bp); return w0.call(this,e,nm,tg,o); };
T.run(['Dan Heng • Imbibitor Lunae','Pela','Tingyun','Gepard'],{cycles:1});
