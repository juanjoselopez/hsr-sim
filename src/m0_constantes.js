// =====================================================================
//  Motor v5 · 0. Constantes que el guion lee pero cuyo valor no viene en los datos públicos
//
//  tools/unset.py recorre los guiones y lista toda variable que se LEE y nadie ESCRIBE. Cada una se resuelve aquí
//  una sola vez, con su origen: 't' = lo dice el texto del juego · 'e' = estimado (el texto no da el número).
//  Si una versión nueva trae otra, el banco de pruebas la señala por su nombre.
// =====================================================================
(function(G){
const M=G.HSRM=G.HSRM||{};
M.CONST={
 'DV_Rank02_Effcet':[1,'t','Cerydra: la carga extra por la Definitiva del que tiene «Mérito militar» está disponible una vez por combate'],
 '~-892802453':[1,'e','Archer: factor base de la habilidad'],
 '~-1284454026':[10,'t','Jing Yuan: máximo de golpes del Señor del Rayo'],
 '~-489120839':[1,'t','Acheron: la definitiva reduce dureza sin debilidad'],
 '~1179583071':[150,'t','Mydei: carga para «Asesino de dioses»'],
 '~1838235328':[170,'t','Cipher: segundo umbral de VEL'],
 '~1838235329':[140,'t','Cipher: primer umbral de VEL'],
 '~-866407598':[3,'t','Rappa: tinta cromática al entrar en definitiva'],
 '~-905709724':[0.5,'t','Congelación: al descongelarse, avance del 50 %'],
 '~-1111177341':[100,'t','Mydei: VIT por cada escalón del rastro A6'],
 '~-355487391':[1,'e','Xueyi: la definitiva reduce dureza sin debilidad'],
 '~1113479596':[1,'e','Castorice E6: reducción de dureza sin debilidad'],
 '~745779149':[1,'t','Fugue: la definitiva reduce dureza sin debilidad'],
 '~-1335192354':[1,'t','Himeko • Nova: la asistencia reduce dureza sin debilidad'],
 '~-132227773':[6,'t','Ellen: máximo de «Shark\'s Gotta Bite»'],
 '~-1924041506':[1.5,'t','Cono 23032: umbral de Efecto de ruptura'],
 '~1975849861':[5,'t','La Herta: objetivos que cuentan para el rastro A2'],
 '~1370255962':[3,'t','Dan Heng • IL: máximo de «Squama Sacrosancta»'],
 '~560166466':[1,'t','Enredo: acumulación por golpe recibido'],
 '~-1569379363':[1,'t','Cerydra: repeticiones de la habilidad'],
 '~-2103128191':[1,'e','Castorice: retorno de «Newbud» sobrante'],
 '~1681150302':[5,'e','Silver Wolf LV.999: número de golpes (reparte el mismo daño)'],
 '~-2014921304':[1,'e','Moze: bucle visual'],
 '~1283247492':[100,'t','Mem: carga máxima'],
 'ElationTime_OverrideElationPointTemp':[-1,'t','Instante de Aha: −1 = usa los Chistes acumulados'],
 'ElationTime_OverrideElationPoint':[-1,'t','Instante de Aha: −1 = usa los Chistes acumulados'],
 'MDF_OverrideElationPoint':[-1,'t','Instante de Aha en espera: −1 = usa los Chistes acumulados'],
 'TP_OverrideElationPoint':[-1,'t','Instante de Aha en espera: −1 = usa los Chistes acumulados'],
 '_Himeko_Attack':[1,'t','Himeko: su seguimiento empieza disponible'],
 'Skill02_AddATKCount':[2,'t','Jing Yuan: golpes que suma la habilidad'],
 'Skill03_AddATKCount':[3,'t','Jing Yuan: golpes que suma la definitiva'],
 'Max_Count':[5,'t','Enredo: máximo de acumulaciones'],
 '#ADF_1':[1,'e','Boothill (técnica): acumulaciones'],
 '~138415046':[x=>x.c&&x.c.resum?1:0,'t','Aglaea: acumulación de VEL que conserva la modista al volver'],
 'StanceValue':[-1,'t','Superruptura: −1 = usar la dureza reducida por el ataque'],
 'ServantID':[18007,'t','Trazacaminos (Reminiscencia): Mem'],
 'HimekoNova_AssistEnergyMax':[1,'t','Himeko • Nova: usos de asistencia']
};
/** Parámetros del propio evento, no variables: cambio de VIT, daño recibido y VIT máxima. */
M.EVVAR={ '~-1411713971':'chg', '~-1000084691':'dmg', '~-1309888788':'maxhp' };
if(typeof module!=='undefined') module.exports=M;
})(typeof window!=='undefined'?window:globalThis);
