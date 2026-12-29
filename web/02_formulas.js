
// =====================================================================
//  Biblioteca de fórmulas (una sola fuente para la calculadora de la app y la hoja Excel)
//  Cada fórmula: entradas con valor por defecto y salidas con su versión JS y su versión Excel.
//  En Excel, c.x es la referencia a la celda de la entrada (o salida previa) x.
// =====================================================================
(function(G){
const LV=3767.5533, EL=7535.107;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const F=[
// ---------------------------------------------------------------- Daño
{id:'base',g:'Daño',n:'Daño base',e:'Base = Multiplicador × Estadística de escalado',d:'La estadística puede ser ATK, HP o DEF según la habilidad. Algunas suman un segundo término (p. ej. % de Efecto de Ruptura o Exultación).',
 i:[['m','Multiplicador',2.5,'pct'],['s','Estadística (ATK/HP/DEF)',3000,'num'],['m2','Multiplicador secundario',0,'pct'],['s2','Estadística secundaria',0,'num']],
 o:[['b','Daño base','num',v=>v.m*v.s+v.m2*v.s2,c=>`${c.m}*${c.s}+${c.m2}*${c.s2}`]]},
{id:'def',g:'Daño',n:'Multiplicador de DEF del enemigo',e:'DEF = (Nv + 20) / ((NvE + 20) × (1 − Reducción − Ignorar) + Nv + 20)',d:'A nivel 80 contra nivel 95 sin reducciones da 0,4651. Reducción e Ignorar suman y el término no baja de 0.',
 i:[['lv','Nivel del atacante',80,'int'],['lve','Nivel del enemigo',95,'int'],['red','Reducción de DEF',0,'pct'],['ign','Ignorar DEF',0,'pct']],
 o:[['dm','Multiplicador de DEF','dec',v=>(v.lv+20)/((v.lve+20)*Math.max(0,1-v.red-v.ign)+v.lv+20),c=>`(${c.lv}+20)/((${c.lve}+20)*MAX(0,1-${c.red}-${c.ign})+${c.lv}+20)`],
    ['de','DEF del enemigo (sin reducir)','num',v=>200+10*v.lve,c=>`200+10*${c.lve}`]]},
{id:'res',g:'Daño',n:'Multiplicador de RES elemental',e:'RES = 1 − (RES del enemigo − PEN RES), con la RES limitada entre −100% y 90%',d:'RES base 20%; 0% si el enemigo es débil al elemento; jefes pueden tener 40%. Reducciones de RES del enemigo restan a la RES; PEN RES del atacante también.',
 i:[['r','RES del enemigo',0.2,'pct'],['shred','Reducción de RES (debuffs)',0,'pct'],['pen','PEN RES del atacante',0,'pct']],
 o:[['rm','Multiplicador de RES','dec',v=>1-(clamp(v.r-v.shred,-1,0.9)-v.pen),c=>`1-(MAX(-1,MIN(0.9,${c.r}-${c.shred}))-${c.pen})`]]},
{id:'crit',g:'Daño',n:'Crítico',e:'Esperado = 1 + min(1, Prob. CRIT) × DMG CRIT · Golpe crítico = 1 + DMG CRIT',d:'La relación ideal suele ser 1 de Prob. CRIT por 2 de DMG CRIT. Por encima de 100% de Prob. CRIT no hay ganancia.',
 i:[['cr','Prob. CRIT',0.7,'pct'],['cd','DMG CRIT',1.5,'pct']],
 o:[['ce','Multiplicador esperado','dec',v=>1+Math.min(1,v.cr)*v.cd,c=>`1+MIN(1,${c.cr})*${c.cd}`],['cc','Multiplicador en crítico','dec',v=>1+v.cd,c=>`1+${c.cd}`],['cv','Valor crítico (2×CR + CD)','pct',v=>2*Math.min(1,v.cr)+v.cd,c=>`2*MIN(1,${c.cr})+${c.cd}`]]},
{id:'normal',g:'Daño',n:'Daño final (golpe normal)',e:'DMG = Base × (1 + Σ Bonos DMG) × CRIT × DEF × RES × (1 + Σ Vulnerabilidad) × Π(1 − Reducción) × Mitigación',d:'Mitigación: 0,9 con tenacidad, 1,0 roto. Sombra Apocalíptica: ×0,5 adicional hasta romper al jefe.',
 i:[['b','Daño base',7500,'num'],['dmg','Σ Bonos de DMG',0.6,'pct'],['ce','Multiplicador de crítico',2.05,'dec'],['dm','Multiplicador de DEF',0.4651,'dec'],['rm','Multiplicador de RES',1,'dec'],['vu','Σ Vulnerabilidad',0,'pct'],['dr','Reducción de daño del enemigo',0,'pct'],['mt','Mitigación por tenacidad',0.9,'dec'],['sf','Firmeza Inquebrantable (AS)',1,'dec']],
 o:[['d','Daño','num',v=>v.b*(1+v.dmg)*v.ce*v.dm*v.rm*(1+v.vu)*(1-v.dr)*v.mt*v.sf,c=>`${c.b}*(1+${c.dmg})*${c.ce}*${c.dm}*${c.rm}*(1+${c.vu})*(1-${c.dr})*${c.mt}*${c.sf}`]]},
{id:'true',g:'Daño',n:'Daño verdadero',e:'Verdadero = % indicado × daño de referencia (no le afectan DEF, RES, vulnerabilidad ni críticos)',d:'Ejemplos: Cyrene, Aeon ★ Aha (Yes Aha At Full Moon), efectos de sala.',
 i:[['p','Porcentaje',0.2,'pct'],['ref','Daño de referencia',100000,'num']],
 o:[['t','Daño verdadero','num',v=>v.p*v.ref,c=>`${c.p}*${c.ref}`]]},
{id:'dot',g:'Daño',n:'DoT de habilidad (Quemadura, Electrocución, Viento, Sangrado)',e:'DoT = Multiplicador × ATK × (1 + Bonos DMG + Bonos DoT) × DEF × RES × Vuln × Mitigación (no critica)',d:'Los DoT de habilidad no critican. Las detonaciones (Kafka, Black Swan) aplican un % del DoT inmediatamente.',
 i:[['m','Multiplicador',1.2,'pct'],['atk','ATK',3000,'num'],['dmg','Σ Bonos de DMG y DoT',0.5,'pct'],['dm','Multiplicador de DEF',0.4651,'dec'],['rm','Multiplicador de RES',0.8,'dec'],['vu','Σ Vulnerabilidad',0,'pct'],['mt','Mitigación',0.9,'dec']],
 o:[['d','Daño por tic','num',v=>v.m*v.atk*(1+v.dmg)*v.dm*v.rm*(1+v.vu)*v.mt,c=>`${c.m}*${c.atk}*(1+${c.dmg})*${c.dm}*${c.rm}*(1+${c.vu})*${c.mt}`]]},
// ---------------------------------------------------------------- Ruptura
{id:'tough',g:'Ruptura',n:'Reducción de tenacidad',e:'Reducción = Tenacidad de la habilidad × (1 + Eficiencia de ruptura) · solo si el enemigo es débil o la habilidad ignora debilidad',d:'Valores típicos: 10 (básico), 20 (habilidad individual), 10/20 en área, 30 (definitiva). Barra visible = interna / 3 en algunos datos.',
 i:[['t','Tenacidad de la habilidad',20,'num'],['wbe','Eficiencia de ruptura',0,'pct']],
 o:[['r','Reducción','dec',v=>v.t*(1+v.wbe),c=>`${c.t}*(1+${c.wbe})`]]},
{id:'break',g:'Ruptura',n:'Daño de ruptura',e:'Ruptura = Mult. elemento × 3767,5533 × (0,5 + Tenacidad máx / 40) × (1 + Ef. Ruptura) × DEF × RES × Vuln × 0,9',d:'Mult. elemento: Físico y Fuego 2 · Viento 1,5 · Hielo y Rayo 1 · Cuántico e Imaginario 0,5. 3767,5533 = multiplicador de nivel 80. Además retrasa al enemigo un 25%.',
 i:[['em','Mult. elemento',2,'dec'],['mt','Tenacidad máxima',160,'num'],['be','Efecto de Ruptura',1.5,'pct'],['dm','Multiplicador de DEF',0.4651,'dec'],['rm','Multiplicador de RES',1,'dec'],['vu','Σ Vulnerabilidad (incl. a ruptura)',0,'pct']],
 o:[['d','Daño de ruptura','num',v=>v.em*LV*(0.5+v.mt/40)*(1+v.be)*v.dm*v.rm*(1+v.vu)*0.9,c=>`${c.em}*${LV}*(0.5+${c.mt}/40)*(1+${c.be})*${c.dm}*${c.rm}*(1+${c.vu})*0.9`]]},
{id:'super',g:'Ruptura',n:'Superruptura',e:'Superruptura = 3767,5533 × (Tenacidad reducida / 10) × (1 + Ef. Ruptura) × (1 + Bono superruptura) × % Superruptura × DEF × RES × Vuln',d:'Solo contra enemigos rotos (sin mitigación de tenacidad). El % depende del efecto que la otorga (p. ej. Firefly 35–50%, TB Armonía 60–170%).',
 i:[['tr','Tenacidad reducida (con eficiencia)',30,'dec'],['be','Efecto de Ruptura',2.5,'pct'],['sbb','Bono de superruptura',0,'pct'],['sp','% de Superruptura',0.5,'pct'],['dm','Multiplicador de DEF',0.4651,'dec'],['rm','Multiplicador de RES',1,'dec'],['vu','Σ Vulnerabilidad',0,'pct']],
 o:[['d','Superruptura','num',v=>LV*(v.tr/10)*(1+v.be)*(1+v.sbb)*v.sp*v.dm*v.rm*(1+v.vu),c=>`${LV}*(${c.tr}/10)*(1+${c.be})*(1+${c.sbb})*${c.sp}*${c.dm}*${c.rm}*(1+${c.vu})`]]},
{id:'brdot',g:'Ruptura',n:'Efectos de ruptura por elemento',e:'Quemadura/Electrocución = 1 × 3767,5533 × (1+BE) · Desgarro (Viento) = 1 × 3767,5533 × (1+BE) por pila · Sangrado = mín(% HP máx, 2 × 3767,5533 × (0,5+Tmáx/40)) × (1+BE) · Congelación = 1 × 3767,5533 × (1+BE) · Enredo = 0,6 × pilas × 3767,5533 × (0,5+Tmáx/40) × (1+BE)',d:'Todos se multiplican además por DEF × RES × Vuln × 0,9. Sangrado: 16% del HP máx (normales) o 7% (élites y jefes). Desgarro: 1 pila (normales) o 3 (élites). Retrasos: Imaginario 30%×(1+BE) y −10% VEL; Cuántico 20%×(1+BE); Hielo pierde el turno.',
 i:[['be','Efecto de Ruptura',1.5,'pct'],['mt','Tenacidad máxima',160,'num'],['hp','HP máx del enemigo',3000000,'num'],['bl','% de HP para Sangrado',0.07,'pct'],['st','Pilas (Desgarro/Enredo)',3,'int'],['k','DEF × RES × Vuln × 0,9',0.4186,'dec']],
 o:[['bu','Quemadura / Electrocución (por tic)','num',v=>LV*(1+v.be)*v.k,c=>`${LV}*(1+${c.be})*${c.k}`],['ws','Desgarro de viento (por tic)','num',v=>v.st*LV*(1+v.be)*v.k,c=>`${c.st}*${LV}*(1+${c.be})*${c.k}`],
    ['bd','Sangrado (por tic)','num',v=>Math.min(v.hp*v.bl,2*LV*(0.5+v.mt/40))*(1+v.be)*v.k,c=>`MIN(${c.hp}*${c.bl},2*${LV}*(0.5+${c.mt}/40))*(1+${c.be})*${c.k}`],['fz','Congelación','num',v=>LV*(1+v.be)*v.k,c=>`${LV}*(1+${c.be})*${c.k}`],
    ['en','Enredo','num',v=>0.6*v.st*LV*(0.5+v.mt/40)*(1+v.be)*v.k,c=>`0.6*${c.st}*${LV}*(0.5+${c.mt}/40)*(1+${c.be})*${c.k}`],['im','Retraso de Prisión (Imaginario)','pct',v=>0.3*(1+v.be),c=>`0.3*(1+${c.be})`],['qd','Retraso de Enredo (Cuántico)','pct',v=>0.2*(1+v.be),c=>`0.2*(1+${c.be})`]]},
// ---------------------------------------------------------------- Efectos
{id:'ehr',g:'Efectos',n:'Probabilidad de aplicar un estado negativo',e:'Prob. real = Prob. base × (1 + Prob. Efecto) × (1 − RES Efecto del enemigo) × (1 − RES al estado)',d:'Si la probabilidad base es "fija" no aplica la fórmula. Muchos enemigos de contenido final tienen 30–40% de RES Efecto; algunos tienen RES a control.',
 i:[['b','Probabilidad base',1,'pct'],['ehr','Prob. Efecto del atacante',0.67,'pct'],['er','RES Efecto del enemigo',0.4,'pct'],['dr','RES al estado específico',0,'pct']],
 o:[['p','Probabilidad real','pct',v=>Math.min(1,v.b*(1+v.ehr)*(1-v.er)*(1-v.dr)),c=>`MIN(1,${c.b}*(1+${c.ehr})*(1-${c.er})*(1-${c.dr}))`],
    ['need','Prob. Efecto necesaria para 100%','pct',v=>Math.max(0,1/(v.b*(1-v.er)*(1-v.dr))-1),c=>`MAX(0,1/(${c.b}*(1-${c.er})*(1-${c.dr}))-1)`]]},
{id:'resist',g:'Efectos',n:'Probabilidad de resistir (aliado)',e:'Prob. de que el enemigo aplique = Prob. base × (1 + Prob. Efecto del enemigo) × (1 − RES Efecto del aliado) × (1 − RES al estado)',d:'Útil para saber cuánta RES Efecto necesitan tus personajes contra controles.',
 i:[['b','Probabilidad base del enemigo',1,'pct'],['ehr','Prob. Efecto del enemigo',0.4,'pct'],['er','RES Efecto del aliado',0.3,'pct'],['dr','RES al estado',0,'pct']],
 o:[['p','Probabilidad de recibirlo','pct',v=>Math.min(1,v.b*(1+v.ehr)*(1-v.er)*(1-v.dr)),c=>`MIN(1,${c.b}*(1+${c.ehr})*(1-${c.er})*(1-${c.dr}))`]]},
// ---------------------------------------------------------------- Velocidad
{id:'spd',g:'Velocidad',n:'Velocidad final',e:'VEL = VEL base × (1 + Σ VEL %) + Σ VEL plana',d:'Las botas de VEL dan +25 plano; cada secundaria de VEL ≈ 2,3.',
 i:[['b','VEL base',100,'num'],['p','Σ VEL %',0,'pct'],['f','Σ VEL plana',25,'num']],
 o:[['v','VEL final','dec',v=>v.b*(1+v.p)+v.f,c=>`${c.b}*(1+${c.p})+${c.f}`]]},
{id:'av',g:'Velocidad',n:'Valor de acción y turnos',e:'VA = 10000 / VEL · Ciclo 1 = 150 VA, siguientes 100 · Turnos hasta el ciclo N = ⌊(150 + 100 × (N − 1)) / VA⌋',d:'En Arbitraje de Anomalías el ciclo 1 dura 300 VA. Umbrales clásicos: 134 (2 turnos en el ciclo 1… y 1 por ciclo), 160 (3 turnos en 2 ciclos con adelantos), 200 (2 por ciclo).',
 i:[['v','VEL',134,'dec'],['n','Ciclos',5,'int']],
 o:[['va','Valor de acción','dec',v=>10000/v.v,c=>`10000/${c.v}`],['t','Turnos en N ciclos','int',v=>Math.floor((150+100*(v.n-1))/(10000/v.v)),c=>`FLOOR((150+100*(${c.n}-1))/(10000/${c.v}),1)`],
    ['nx','VEL para 1 turno más','dec',v=>10000*(Math.floor((150+100*(v.n-1))/(10000/v.v))+1)/(150+100*(v.n-1)),c=>`10000*(FLOOR((150+100*(${c.n}-1))/(10000/${c.v}),1)+1)/(150+100*(${c.n}-1))`]]},
{id:'adv',g:'Velocidad',n:'Adelantos, retrasos y cambios de VEL',e:'Adelantar X% → VA − X% × 10000/VEL (mín. 0) · Retrasar X% → VA + X% × 10000/VEL · Cambiar VEL → VA restante × VEL anterior / VEL nueva',d:'"Actuar de inmediato" = VA 0. Los adelantos se calculan sobre el VA base (no sobre el restante).',
 i:[['va','VA restante',40,'dec'],['v','VEL actual',134,'dec'],['x','Adelanto (negativo = retraso)',0.25,'pct'],['v2','VEL nueva',160,'dec']],
 o:[['a','VA tras adelanto/retraso','dec',v=>Math.max(0,v.va-v.x*10000/v.v),c=>`MAX(0,${c.va}-${c.x}*10000/${c.v})`],['c','VA tras cambio de VEL','dec',v=>v.va*v.v/v.v2,c=>`${c.va}*${c.v}/${c.v2}`]]},
{id:'cyc',g:'Velocidad',n:'Ciclo según el VA transcurrido',e:'Ciclo = 1 si VA ≤ 150; si no, 1 + ⌈(VA − 150) / 100⌉',d:'',
 i:[['t','VA transcurrido',420,'dec']],
 o:[['c','Ciclo','int',v=>v.t<=150?1:1+Math.ceil((v.t-150)/100),c=>`IF(${c.t}<=150,1,1+CEILING((${c.t}-150)/100,1))`]]},
// ---------------------------------------------------------------- Energía y PH
{id:'energy',g:'Energía y PH',n:'Energía',e:'Energía ganada = Energía base × (1 + Regen. de Energía) · Acciones para la Definitiva = ⌈(Energía máx − inicial) / energía por acción⌉',d:'Típico: Básico 20, Habilidad 30, Definitiva 5, recibir un golpe 10, derrotar a un enemigo 10. La cuerda de Regen. de Energía da +19,4%. Se empieza con 50%.',
 i:[['b','Energía base por acción',30,'num'],['err','Regen. de Energía',0.194,'pct'],['max','Energía máxima',120,'num'],['ini','Energía inicial',60,'num'],['ex','Energía extra por ciclo (golpes, aliados)',10,'num']],
 o:[['g','Energía por acción','dec',v=>v.b*(1+v.err),c=>`${c.b}*(1+${c.err})`],['n','Acciones hasta la Definitiva','int',v=>Math.ceil(Math.max(0,v.max-v.ini)/(v.b*(1+v.err)+v.ex)),c=>`CEILING(MAX(0,${c.max}-${c.ini})/(${c.b}*(1+${c.err})+${c.ex}),1)`]]},
{id:'sp',g:'Energía y PH',n:'Economía de Puntos de Habilidad',e:'Balance por ronda = Σ PH generados (básicos +1, efectos) − Σ PH gastados (habilidades −1, básicos potenciados −1 a −3)',d:'Máximo 5 PH (algunos efectos lo amplían). Un balance negativo obliga a usar básicos.',
 i:[['g','PH generados por ronda',2,'num'],['s','PH gastados por ronda',3,'num'],['ini','PH iniciales',3,'num']],
 o:[['b','Balance por ronda','num',v=>v.g-v.s,c=>`${c.g}-${c.s}`],['r','Rondas antes de quedar en 0','dec',v=>v.s>v.g?v.ini/(v.s-v.g):999,c=>`IF(${c.s}>${c.g},${c.ini}/(${c.s}-${c.g}),999)`]]},
// ---------------------------------------------------------------- Exultación
{id:'aha',g:'Exultación',n:'VEL de Aha (Instante de Aha)',e:'VEL Aha = Base + VEL1/5 + VEL2/10 + VEL3/20 + VEL4/40 (personajes de Exultación ordenados de mayor a menor VEL)',d:'Base 80; con Aeon ★ Aha en el equipo, la base pasa a ser la VEL base de Aeon ★ Aha (94). Aha entra en la barra de acción cuando hay Chistes; tras su turno se consumen. Su VA no se reinicia entre oleadas.',
 i:[['b','VEL base de Aha',80,'num'],['s1','VEL Exultación 1 (más rápido)',160,'dec'],['s2','VEL Exultación 2',140,'dec'],['s3','VEL Exultación 3',0,'dec'],['s4','VEL Exultación 4',0,'dec']],
 o:[['v','VEL de Aha','dec',v=>v.b+v.s1/5+v.s2/10+v.s3/20+v.s4/40,c=>`${c.b}+${c.s1}/5+${c.s2}/10+${c.s3}/20+${c.s4}/40`],['va','VA de Aha','dec',v=>10000/(v.b+v.s1/5+v.s2/10+v.s3/20+v.s4/40),c=>`10000/(${c.b}+${c.s1}/5+${c.s2}/10+${c.s3}/20+${c.s4}/40)`]]},
{id:'punch',g:'Exultación',n:'Multiplicador de Chistes',e:'Mult. Chiste = 1 + 5P / (P + 240)',d:'P = Chistes considerados (pozo + Hit Asegurado de los Instantes anteriores). Rendimiento decreciente: 60 Chistes ≈ ×2, 240 ≈ ×3,5, máximo ×6.',
 i:[['p','Chistes considerados',60,'num']],
 o:[['m','Multiplicador','dec',v=>1+5*v.p/(v.p+240),c=>`1+5*${c.p}/(${c.p}+240)`]]},
{id:'elation',g:'Exultación',n:'Daño de Exultación',e:'Exultación = 7535,107 × Mult × CRIT × (1 + Exultación) × (1 + 5P/(P+240)) × (1 + Jolgorio) × DEF × RES × Vuln × Mitigación',d:'No le afectan los bonos de DMG normales. 7535,107 = daño base de Exultación a nivel 80.',
 i:[['m','Multiplicador',1,'pct'],['ce','Multiplicador de crítico',2,'dec'],['el','Exultación',0.5,'pct'],['p','Chistes considerados',40,'num'],['mm','Jolgorio',0,'pct'],['dm','Multiplicador de DEF',0.4651,'dec'],['rm','Multiplicador de RES',1,'dec'],['vu','Σ Vulnerabilidad',0,'pct'],['mt','Mitigación',0.9,'dec']],
 o:[['d','Daño de Exultación','num',v=>EL*v.m*v.ce*(1+v.el)*(1+5*v.p/(v.p+240))*(1+v.mm)*v.dm*v.rm*(1+v.vu)*v.mt,c=>`${EL}*${c.m}*${c.ce}*(1+${c.el})*(1+5*${c.p}/(${c.p}+240))*(1+${c.mm})*${c.dm}*${c.rm}*(1+${c.vu})*${c.mt}`]]},
// ---------------------------------------------------------------- Supervivencia
{id:'heal',g:'Supervivencia',n:'Curación y escudos',e:'Curación = (Mult × Estadística + Plano) × (1 + Bono de curación) × (1 + Curación recibida) · Escudo = (Mult × Estadística + Plano) × (1 + Bono de escudo)',d:'',
 i:[['m','Multiplicador',0.1,'pct'],['s','Estadística (HP/ATK/DEF)',4000,'num'],['f','Plano',200,'num'],['hb','Bono de curación / escudo',0.35,'pct'],['hr','Curación recibida',0,'pct']],
 o:[['h','Curación','num',v=>(v.m*v.s+v.f)*(1+v.hb)*(1+v.hr),c=>`(${c.m}*${c.s}+${c.f})*(1+${c.hb})*(1+${c.hr})`],['sh','Escudo','num',v=>(v.m*v.s+v.f)*(1+v.hb),c=>`(${c.m}*${c.s}+${c.f})*(1+${c.hb})`]]},
{id:'taken',g:'Supervivencia',n:'Daño recibido por un aliado',e:'Mult. DEF del aliado = 1 − DEF / (DEF + 200 + 10 × Nivel del enemigo)',d:'Además: RES elemental del aliado, reducción de daño y 10% de reducción base al recibir un golpe con escudo.',
 i:[['def','DEF del aliado',1200,'num'],['lve','Nivel del enemigo',95,'int'],['raw','Daño bruto del enemigo',8000,'num'],['res','RES elemental del aliado',0,'pct'],['dr','Reducción de daño',0,'pct']],
 o:[['m','Multiplicador de DEF','dec',v=>1-v.def/(v.def+200+10*v.lve),c=>`1-${c.def}/(${c.def}+200+10*${c.lve})`],['d','Daño recibido','num',v=>v.raw*(1-v.def/(v.def+200+10*v.lve))*(1-v.res)*(1-v.dr),c=>`${c.raw}*(1-${c.def}/(${c.def}+200+10*${c.lve}))*(1-${c.res})*(1-${c.dr})`]]},
// ---------------------------------------------------------------- Estadísticas
{id:'stat',g:'Estadísticas',n:'Estadística final',e:'Final = (Base personaje + Base cono) × (1 + Σ %) + Σ planos',d:'Los % vienen de rastros, cono, sets, reliquias y buffs; los planos de cabeza (HP 705,6), manos (ATK 352,8), botas de VEL y secundarias.',
 i:[['b','Base del personaje',700,'num'],['lc','Base del cono',600,'num'],['p','Σ %',1.2,'pct'],['f','Σ planos',400,'num']],
 o:[['v','Estadística final','num',v=>(v.b+v.lc)*(1+v.p)+v.f,c=>`(${c.b}+${c.lc})*(1+${c.p})+${c.f}`]]},
{id:'enemyhp',g:'Estadísticas',n:'HP de un enemigo',e:'HP = HP base × Ratio de la plantilla × Ratio de nivel (HardLevelGroup) × Ratio de élite (EliteGroup)',d:'Así se calculan los HP de cada sala desde los datos del juego.',
 i:[['b','HP base',1000,'num'],['m','Ratio de la plantilla',30,'dec'],['l','Ratio de nivel',40,'dec'],['e','Ratio de élite',1.5,'dec']],
 o:[['h','HP','num',v=>v.b*v.m*v.l*v.e,c=>`${c.b}*${c.m}*${c.l}*${c.e}`]]},
];
function compute(f,vals){ const v={}; f.i.forEach(([k,,d])=>v[k]=vals&&vals[k]!==undefined?+vals[k]:d); const out={}; f.o.forEach(([k,,,js])=>{ out[k]=js(v); v[k]=out[k]; }); return out; }
G.FORMULAS={list:F,compute,groups:[...new Set(F.map(f=>f.g))]};
})(typeof window!=='undefined'?window:globalThis);

