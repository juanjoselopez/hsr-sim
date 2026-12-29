# Simulador de combate · Honkai: Star Rail

Documentación técnica y de mantenimiento: programa **5.9 de prueba**, guiones de combate **4.8**, plantilla de datos **4.8** (`plantilla_inicial_4.8.xlsx`), diciembre 2026.

## 1. Qué cambió en la versión 5

Hasta la 4.1 cada kit era código o reglas que yo escribía a partir del texto de las habilidades. Ahí nacían los errores: el texto no dice en qué instante ocurre cada cosa, en qué orden ni sobre quién exactamente.

La versión 5 no reescribe kits. El juego guarda, para cada personaje, mnemoduende, cono y set, un **guion de combate**: la lista de pasos que ejecuta al usar una habilidad y los eventos a los que reacciona. Esos guiones son públicos en los datos del cliente. El motor nuevo los lee y los ejecuta.

Consecuencias prácticas:

- Un personaje nuevo funciona al actualizar los datos, sin programarlo, salvo que use una mecánica que el motor no conozca.
- La cohesión del equipo sale sola: si un guion dice «cuando un aliado termina un ataque, inserta un seguimiento», eso pasa con cualquier aliado.
- El **mapa del kit** que ves en el catálogo se genera del mismo guion que se ejecuta. No puede decir una cosa y simular otra.

## 2. Cómo está clasificado un kit

Todo kit se expresa con el mismo patrón: **CUANDO** (momento) · **SI** (condiciones) → **ACCIÓN**.

### 2.1 Tipos de ataque

| En el simulador | En los datos | Qué es |
|---|---|---|
| Básico, Habilidad, Definitiva | `Normal`, `BPSkill`, `Ultra` | Acciones elegidas por el jugador |
| Seguimiento | `Insert` | Ataque insertado: se pone en cola y sale en cuanto termina la acción en curso |
| Daño adicional | `Pursued` | Golpe extra dentro del ataque de otro o del propio; no es un ataque nuevo ni activa «al atacar» |
| DoT | `DOT` | Al empezar el turno del enemigo, o al detonarlo |
| Mnemoduende | `Servant` | Ataque de una invocación con turno propio |
| Exultación | `ElationDamage` | Fórmula propia con Chistes; durante el Instante de Aha |
| Ruptura y Superruptura | `ElementDamage` | Al llevar la dureza a 0, y con la dureza que se siga quitando |
| Daño verdadero | `TrueDamage` | Porcentaje de otro daño; ignora DEF y RES |
| Asistencia, Técnica | `Assist`, `Maze` | Golpe de apoyo; antes del combate |

Un golpe puede contar como dos tipos a la vez (Feixiao: su Definitiva también es Seguimiento). El motor lo respeta para los aumentos.

### 2.2 Instancias (en qué momento ocurre)

Orden dentro de una acción:

1. Antes de actuar → antes de usar la habilidad → pago de PH o energía.
2. Antes de atacar → por cada golpe: antes del golpe, daño, después del golpe, dureza y ruptura.
3. Después de atacar → después de usar la habilidad.
4. Cola de ataques insertados (seguimientos), por prioridad.
5. Ventana de Definitivas.
6. Fin del turno: bajan las duraciones.
7. Cola de turnos extra.

Las Definitivas pueden entrar entre dos acciones cualesquiera. Los adelantos mueven el valor de acción; «actúa de inmediato» lo deja en 0; un turno extra no toca la barra.

### 2.3 Acciones del código estándar

`GOLPE[tipo]`, `INSERTA`, `TURNO`, `ADELANTA`, `RETRASA`, `ENERGÍA`, `PH`, `ESTADO+`, `ESTADO−`, `CURA`, `ESCUDO`, `DISIPA`, `INVOCA`, `EN EL GOLPE`, `VIT`, `DUREZA`, `CHISTES`, `REGLA`.

Ejemplo (talento de Feixiao, sin las condiciones secundarias):

```
CUANDO Cuando alguien termina un ataque
    SI los demás aliados incluye a esa unidad → INSERTA lanza un ataque de seguimiento
        ESTADO+ «Cazatruenos» (Daño infligido +60 %) a sí mismo por 2 turno(s)
        GOLPE[Seguimiento] 110 % ATQ → el objetivo (Viento) · dureza 10
```

Los nombres entre corchetes que no están en español (por ejemplo `[SurgePoint]`) son contadores internos del guion.

## 3. Arquitectura

```
Datos del juego ──build_pack.py──► dist/pack.json ──armar.py──► simulador-hsr.html
                ├─enemigos_guion.py► dist/en.json ────┤
                ├─mecanicas.py────► dist/mec.json ────┤
                └─auditoria.js────► dist/conf.json ───┘
                                        │
          m0 constantes · m1 lenguaje · m2 mundo · m3 objetivos y condiciones
          m4 tareas (golpes, estados, recursos) · m5 turnos, guiones de enemigos, vigilancia y plan de jugadas
          m6 adaptador (salas, enemigos, estrategia, resultados) · m7 mapa del kit
```

| Archivo | Qué contiene |
|---|---|
| `src/m0_constantes.js` | Valores que el juego calcula en su servidor o cliente y no publica |
| `src/m1_lenguaje.js` | Lee expresiones y parámetros por nivel, rastro o eidolón |
| `src/m2_mundo.js` | Unidades, estadísticas, estados, acumulaciones, auras y eventos |
| `src/m3_objetivos.js` | A quién apunta cada cosa y condiciones |
| `src/m4_tareas.js` | Un bloque por tipo de instrucción: `T.NombreDeInstruccion` |
| `src/m5_turnos.js` | Barra de acción, colas, Definitivas, mnemoduendes, Aha |
| `src/m5_zn_guion.js` | **Enemigos con su propio guion:** pasivas, habilidades, fases, invocaciones, VIT compartida, cuerpos enlazados, escudos mecánicos, duelos y ayudantes que presta el combate |
| `src/m5_zvigila.js` | Detecta en pleno combate situaciones que en el juego no pasan (sección 9.2) |
| `src/m5_zmecanicas.js` | Mecánicas de enemigos escritas a mano en la 5.2. Solo se usan como respaldo si un guion falla |
| `src/m5_zplan.js` | Clave de cada decisión del jugador, para cambiarlas una por una |
| `src/m6_adaptador.js` | Une la base con el motor: salas, IA enemiga, búsqueda de estrategia y registro |
| `src/m7_mapa.js` | Traduce guiones a reglas legibles |
| `web/` | Interfaz: esquema, fórmulas, IA enemiga, builds y Enka, base local, Excel, repetición animada, mapa y verificación, pantallas |
| `tools/` | Compilación del paquete y utilidades para leer guiones |
| `test/` | Comprobaciones (sección 9) |

## 4. Cálculo de un golpe

```
Base × reparto × (1 + bonos de daño) × crítico × DEF × RES × daño recibido × dureza (0,9 si no está roto) × debilitación
```

En «¿cómo se calculó?» y en «Verificar daño» se ve cada factor. Una misma fuente aporta un solo valor por estadística y objetivo; si se recalcula, reemplaza al anterior.

## 5. Estrategia

La interfaz separa búsqueda, selección y validación.

1. **Búsqueda.** El motor explora políticas de habilidad, definitiva y objetivo. En modo rápido conserva hasta tres candidatas de una semilla de búsqueda. En modo detallado también cambia decisiones concretas. Fuera de Ficción Pura entrena un segundo plan con hasta 12 semillas. El presupuesto en segundos limita el refinamiento y no incluye el tiempo de la validación.
2. **Selección.** Compara las candidatas en 10 semillas comunes. Primero reduce los casos con anomalías graves. Luego prioriza completar, evitar derrotas del equipo y reducir ciclos y VA en las victorias. El progreso sirve para desempatar. En Ficción Pura prioriza bajas enemigas, una aproximación al objetivo del modo. La etiqueta de plan elegido queda fijada antes de validar.
3. **Validación.** Evalúa cada finalista en 12, 32 o 100 semillas distintas de las de búsqueda y selección. El valor predeterminado es 32. Se conserva cada ensayo para repetirlo o exportarlo. El intervalo de Wilson al 95 % describe la tasa de victoria bajo este modelo y con estas condiciones. Ciclos y VA se resumen solo en victorias. La mediana de bajas enemigas incluye todos los ensayos. Si se elige otro plan mirando estos resultados, esa elección ya usó la muestra de validación.
4. **Comparación A/B.** La referencia se mantiene en memoria. Sala, versiones, límite de ciclos, crítico, vida, energía, uso de técnicas y semillas deben coincidir. Cada política puede consumir los números aleatorios en distinto orden. Cambiar una sola variable facilita interpretar la diferencia. Si se cambia la composición se vuelve a buscar una estrategia.

En Node, pasar `validationRuns` a `HSR.optimize` o `HSR.optimizeAsync` activa la evaluación independiente. `o.sel` identifica la selección, `o.variantes[].suerte` guarda los ensayos y `o.variantes[].summary` los resume. En pruebas, `HSR.simulate(setup, policy, {seed, strict:true})` propaga errores en vez de reintentar con IA de respaldo.

**Secuencia para jugar** (app y hoja «Secuencia» del Excel): turno a turno, quién actúa, si usa Básico, Habilidad o Definitiva y a quién apunta (con su lado en pantalla), sin nombres de habilidades. ⚡ marca una Definitiva que se lanza fuera del turno de ese personaje. A la derecha van los puntos de habilidad y la VIT del enemigo principal que deberías ver al terminar cada paso. Al final está la regla general de cada personaje, por si la partida se desvía. «Detalle de cada jugada» conserva la tabla con VA y daño.

**Ciclos.** El tramo inicial (150 VA) es el ciclo 0. En Memoria del Caos, al aparecer una oleada nueva la barra de acción se reinicia y el ciclo en curso vuelve a durar 150 VA sin gastar otro.

**Arbitraje de Anomalías** usa otras reglas, tomadas del guion `BattleEventAbility_ChallengePeakBattle_CountDown` y vistas en video: el tramo inicial dura 300 VA y los siguientes 100, la barra no se reinicia entre oleadas y el límite es de 6 ciclos después del inicial (2 en la versión difícil del Rey). Desde el tercer ciclo usado el equipo gana Furia: +50 % de daño, y +50 % más en cada ciclo siguiente. La versión difícil del Rey no tiene Furia.

## 6. Verificar daño

1. Entra a un combate con un solo personaje y anota el nivel del enemigo y si es débil a tu elemento.
2. En la pestaña, elige personaje, build, nivel y debilidad.
3. Escribe el número que viste junto al golpe. Se compara con el valor crítico y el no crítico.
4. Si no coincide, propone qué factor lo explicaría y «Copiar informe» deja todo listo para corregirlo.

El botón «Equipo y sala del simulador» hace lo mismo con el equipo completo. Ahí es normal que varíe si tu orden de acciones fue otro.

## 7. Actualizar a una versión nueva del juego

1. Descargar `DimbreathBot/TurnBasedGameData` en `tbgd/`.
2. `python3 tools/build_pack.py`: crea `dist/pack.json`. Luego `python3 tools/mecanicas.py`: crea `dist/mec.json` (respaldo). Después `python3 tools/enemigos_guion.py` (necesita `tmp/rows.json`, que sale del paso 4): crea `dist/en.json` con los guiones de todos los enemigos de las salas y de lo que invocan.
3. `node test/bench.js .`: compara los números de daño del texto oficial con los que ejecuta el motor. Los personajes nuevos con ✗ son los que hay que mirar.
4. `python3 tools/xlsx2rows.py tmp/rows.json plantilla.xlsx builds.xlsx` (una vez, prepara tu plantilla y tus builds para las pruebas) y luego `node test/labels.js`: combates de prueba con todos. Si aparece una instrucción sin interpretar, se agrega en `src/m4_tareas.js`.
5. `node test/auditoria.js todo`: juega las 42 salas con 6 equipos y escribe `dist/conf.json`, la fiabilidad que muestra la app. Lista qué enemigos traen instrucciones nuevas o situaciones imposibles. `node test/enemigo.js SALA 80` muestra paso a paso qué hace cada enemigo.
   Además: `node test/familias.js`, `node test/invariantes.js` y `node test/cobertura.js` (qué buscan, en 9.3; el último escribe `dist/cob.json`, el porcentaje comprobado que muestra la app).
6. `python3 tools/armar.py`: genera el HTML.
7. Plantilla de datos:
   - En `tools/plantilla.py` se editan `VER`, `HOY`, la lista de salas (`ORDEN`) y fechas de Arbitraje de Anomalías (`AA`, no vienen en los datos). Los consejos y etiquetas de personajes nuevos van en `NUEVO`, `ROL` y `ETI`.
   - `python3 tools/plantilla.py plantilla_anterior.xlsx`: toma la plantilla anterior, agrega lo nuevo y vuelve a calcular salas y enemigos. Avisa si un grupo de VIT no tiene multiplicador.
   - `node tools/plantilla_xlsx.js plantilla_inicial_X.Y.xlsx`: escribe el Excel. No conviene hacerlo con openpyxl: sus comentarios de celda no los puede leer el simulador.
   - `node test/salas48.js` simula todas las salas y muestra qué reglas de sala se aplicaron.

## 8. Base de datos y plantillas Excel

### 8.1 Funcionamiento

- `web/01_esquema.js` define cada tabla: `table`, `sheet` (nombre de la hoja Excel), `key` (clave primaria), `cols` (`[nombre, tipo, descripción]`, con tipo `text|int|real|json`) y `defaults`.
- **Una hoja = una tabla.** Importar una plantilla hace *upsert* por clave: si la fila existe se actualiza (las columnas que no vienen se conservan); si no existe, se inserta.
- **Borrar:** columna `_accion` = `borrar` en la fila.
- **Migraciones automáticas:** al abrir, si el esquema trae columnas nuevas se agregan. Si cambió una clave primaria, la tabla se reconstruye conservando los datos y rellenando los valores por defecto.
- **Persistencia:**
  1. IndexedDB (siempre).
  2. Archivo `.sqlite` vinculado (opcional, Chrome/Edge): cada cambio se escribe ahí y se lee al abrir; el navegador pide un clic ("Reconectar") en cada sesión. El indicador bajo el título muestra el estado: 🟢 conectado · 🟡 vinculado sin permiso · ⚪ solo navegador.
  3. Exportar e importar `.sqlite` y Excel manualmente.

### 8.2 Tablas (hojas)

| Hoja | Clave | Contenido |
|---|---|---|
| **Versiones** | version | Versiones cargadas, fecha y notas. |
| **Constantes** | clave | Constantes de fórmulas (p. ej. `exultacion_base_80`). |
| **Personajes** | id | Estadísticas base a nivel 80, vía, elemento, energía, etiquetas, menciones, imágenes. |
| **RastrosStats** | personaje_id + propiedad + variante | Suma de rastros menores (variante `base` o `mejorado`). |
| **Habilidades** | habilidad_id | Habilidades por nivel: tipo, energía, PH, tenacidad, parámetros por nivel, textos EN/ES, variante. Es material de consulta: el combate usa los guiones del HTML. |
| **Rastros** | rastro_id | Rastros mayores con parámetros (variante `base` o `mejorado`). |
| **Eidolones** | personaje_id + rango + variante | E1–E6 (`base` y `mejorado`) y **Eidolón de afinidad** (`ex`, rango 7). `niveles` = +niveles de habilidad; `parametros` = valores #1, #2… |
| **Mnemoduendes** | personaje_id | Invocaciones: HP/VEL propios o heredados, habilidades. |
| **Insights** | insight_id | Consejos y hallazgos por personaje. `fuente = auto` se regeneran en cada plantilla (`auto-<id>-<n>`); `fuente = manual` son tuyos y nunca se sobrescriben. |
| **Conos** | id | Estadísticas a nivel 80, efecto por superposición, bonos incondicionales. |
| **Sets** | id | Reliquias (2 y 4 piezas) y ornamentos (2): textos EN/ES, bonos incondicionales. |
| **Enemigos** | id | Catálogo: tipo, debilidades, RES por elemento, RES a efectos, habilidades, `imagen_url`. |
| **Salas** | sala_id | Nodos de contenido final: versión, modo (`moc|pf|as|aa`), período, vigente, ciclos, efecto de sala. |
| **SalaEnemigos** | sala_id + oleada + pos | Enemigos por oleada con HP, ATK, DEF, VEL y tenacidad en esa sala; `infinito` y `campo` para Ficción Pura. |
| **Builds** | build_id | Builds del usuario: eidolón, `ex`, kit mejorado, cono, sets (4 o 2+2), ornamento, principales y secundarias, ★ por defecto. |
| **Equipos** | equipo_id | Equipos guardados: build por puesto, DPS principal, sala. |

Las hojas **Kits** y **ReglasKit** y las columnas `codigo_js`, `firma`, `bloques`, `bloques_pendientes`, `logica` (de Personajes), `cobertura_logica`, `escucha` y `operaciones` se retiraron en la 5.1: el motor no las usa. Si importas una plantilla antigua que las traiga, se aceptan sin efecto.

La descripción de cada columna está en la fila de comentarios de cada hoja de la plantilla y en `web/01_esquema.js`.

En **Builds** se pueden agregar cuatro columnas enteras opcionales. Usa `nivel_basico` de 1 a 6 y `nivel_habilidad`, `nivel_definitiva`, `nivel_talento` de 1 a 10. Son niveles anteriores al bono de eidolón. El motor resuelve el vínculo con habilidades derivadas mediante los IDs de `tr[].sk`. Las celdas vacías usan el máximo. Al exportar builds desde la app aparecen las cuatro columnas. Si una build antigua de Enka solo trae niveles en notas, completa los campos o reimporta el JSON original. El orden de esas notas antiguas es ambiguo.

### 8.2.1 Varias builds por personaje

Un personaje puede tener cualquier cantidad de builds, propias o de otras personas (`web/055_varias_builds.js`).

- **Código por cuenta.** Lo importado por UID se guarda como `enka-<personaje>-u<UID>`. Hasta la 5.5 era `enka-<personaje>-uid`, igual para todas las cuentas, y una importación pisaba a otra. Al abrir la 5.6 los códigos antiguos se convierten solos y los equipos guardados siguen apuntando bien.
- **Dueño.** La columna `dueno` vacía significa build propia. Las ajenas llevan el nombre de su dueño, no toman la ★ al importarse y no activan las pasivas globales de «tus personajes».
- **Al importar** (Enka o Excel) se pregunta de quién son. Si una build ya existe con otras estadísticas, por defecto se guarda aparte; también se puede actualizar la existente. Las idénticas no se duplican.
- **Versiones anteriores y borradas.** Todo lo que se reemplaza, edita o borra queda en esa lista (hasta 300) y se puede recuperar. Vive en el navegador, no en el `.sqlite` ni en el Excel.

Prueba: `test/web56.py`.

### 8.3 Formatos JSON dentro de celdas

- `parametros` (Habilidades): `[[nivel1_p1, nivel1_p2,…],[nivel2_p1,…],…]`. `#n[i]` en la descripción = parámetro n.
- `stats_*` (Sets/Conos): `[{"type":"CriticalChanceBase","value":0.08}]`.
- `res` (Enemigos/SalaEnemigos): `{"Fire":0.2,"Ice":0}`.

## 9. Comprobaciones

Los valores de la tabla corresponden a la 5.8. Los ensayos de la 5.9 y sus condiciones se detallan en [la revisión](REVISION_5_9.md).

| Prueba | Resultado histórico |
|---|---|
| Números de daño del texto oficial que el motor reproduce (`bench.js`) | 582 de 599. Los 17 restantes son en su mayoría valores que el juego combina antes de golpear (por ejemplo 12 % por punto de Memoria) y no se ven sueltos |
| Aportes de estadísticas cotejados con el texto (`buffs.js`) | 467, de los que 442 coinciden con un número directo; los otros 25 son fórmulas revisadas a mano |
| Números de conos y sets vistos en combate (`equip.js`) | 758 de 779; los 21 restantes piden condiciones que los combates de prueba no crean |
| Datos del guion que el motor recibe y no mira (`campos.js`) | Revisión de 431 tipos de instrucción. Los que quedan son visuales o sin efecto conocido en el combate; la lista completa sale al ejecutarlo |
| Combates con los 101 personajes sin errores ni instrucciones pendientes (`labels.js todo`) | 404 |
| 42 salas × 6 equipos muy distintos, vida de aliados activada (`auditoria.js todo`) | 252 combates sin errores. 37 salas con fiabilidad alta, 5 media |
| Página en navegador real: importar, simular en los 4 modos, Excel, repetición, móvil (`web*.py`) | Sin errores |

### 9.1 Comparación con partidas reales

Resultados históricos con builds privadas de la 5.8. Se conservaron como referencia y no se reprodujeron con la plantilla pública de la 5.9.

Cuatro partidas grabadas: tres de Memoria del Caos «Eco de la oscuridad» (4.8), una por nodo, y una de Arbitraje de Anomalías, Caballero III. El motor repite las mismas acciones y objetivos, y los enemigos solo ejecutan su guion.

| Partida | Orden | Real | Repetición en el motor | Optimizador (con la misma build) |
|---|---|---|---|---|
| Nodo 1: Evernight, Cyrene, Trailblazer • Remembrance, Hyacine | `node test/video2.js eve 1 random` | 1 ciclo, VA ~315 | 12 de 12 con 1 ciclo, VA 331 a 341 | 1 ciclo; con otras 10 suertes, 10 de 10 con 1 ciclo |
| Nodo 2: Acheron, Robin • Summeretto, Silver Wolf, Gallagher | `node test/video.js video x 77777777` | 2 ciclos, VA ~402 | De 20: 9 con 2 ciclos, 9 con 3 y 2 con 4 | Mejor marca: 1 ciclo. Plan seguro con otras 10 suertes: 2 con 1 ciclo, 2 con 2 y 6 con 3 |
| Nodo 3: Evanescia, Yao Guang, Aeon ★ Aha, Huohuo | `node test/video2.js exu 1 random` | 1 ciclo, VA ~326 | De 20: 1 con 1 ciclo, 16 con 2 y 3 con 3 | Aha E1: 1 ciclo en 9 de 10 suertes. Aha E0: entre 2 y 3 ciclos |

| Caballero III: Silver Wolf LV.999, Yao Guang, Trailblazer • Elation, Pearl | `node test/video3.js 6 random` (20 suertes: `video3_serie.js`) | Video cortado en VA 292 con el jefe al 35 % de su primera barra; oleada 2 en VA 94 | Oleada 2 en VA 94 en 18 de 20. Jefe en VA 292: entre 33 y 73 %, mediana 40 % | Mejor marca: 3 ciclos; con otras 10 suertes, 1 con 3 y 9 con 4 |

El video de Caballero III no muestra el final, así que los ciclos totales de esa sala no están comprobados.

Golpes sueltos leídos en pantalla:

| Golpe | Partida | Motor |
|---|---|---|
| Acheron, primer seguimiento / primera Definitiva | 651.353 / 808.432 | 651.353 / 808.432 |
| Un golpe de Pluviespada, tres objetivos | 105.973 / 73.393 / 56.576 | 105.973 / 73.393 / 56.577 |
| Nodo 3, daño total de las primeras acciones | 120.287, 248.972, 151.269, 256.383, 727.644 | iguales, con los mismos críticos |
| Nodo 3, golpes individuales | 40.863 / 49.036, 102.204 / 122.645, 57.278 / 63.642, 168.091 | iguales (a veces difieren en 1 por redondeo) |
| Nodo 3, contraataques «Bien hecho» | 294, 301, 316, 366, 388, 395, 417, 467, 481 | iguales |
| Nodo 3, VA 48: Definitiva de Aha / Definitiva de Evanescia | 727.644 / 1.821.240 | 714.916 / 1.772.806 (con otros críticos) |
| Caballero III, daño recibido: Yao Guang / jefe a Yao Guang | 203 / 447 | 203 / 447 |
| Caballero III, MMR oculto de Loba Plateada en su primera transformación | 26, 29, 84, 68, 71, 74 | iguales |
| Caballero III, VA 101: ataque de Perla | 61.506 | 61.781 |
| Caballero III, VA 51: Disparo explosivo de Loba | 22.912 / 11.456 | 22.912 / 11.456 |
| Caballero III, VA 38: golpe de Perla, normal / crítico | 921 / 1.804 | 921 / 1.804 |
| Caballero III, VA 38: golpe conjunto de Perla y Loba | 27.068 | 27.125 |
| Caballero III, VA 38: bonificación de Yao Guang | 1.918 | 1.919 |
| Nodo 3, fase 2 de Rey Pom-Pom: vida con la que empieza | 90 % (88 % tras el primer golpe) | 90 % |

**Por qué la repetición del nodo 3 suele terminar más tarde.** Hasta el VA 71 sigue al video casi golpe a golpe. Después cambia qué enemigo recibe cada golpe. En la partida, la primera oleada cayó durante el turno de Aha; en la repetición suele caer justo antes, y ese turno se pierde porque la barra se reinicia. Desde ahí las acciones grabadas ya no llegan en el momento bueno.

**Lo que no está comprobado:** son cuatro partidas y quince personajes. Los demás kits usan el mismo motor, pero no se han contrastado con el juego.

### 9.2 Cómo se anticipan errores en las demás salas

Un video por sala y equipo no escala. Lo que se hace en su lugar:

1. **Guiones enemigos.** Se registra si una decisión usó una aproximación, si faltó una instrucción y si hubo un fallo que obligó a repetir con IA de respaldo. Todavía puede haber diferencias en reglas que sí se ejecutaron.
2. **Auditoría.** `test/auditoria.js` juega todas las salas con seis equipos de estilos distintos: Definitiva sin energía, mnemoduende, superruptura, daño en el tiempo, transformación y Exultación.
3. **Situaciones imposibles.** `m5_zvigila.js` busca cosas que en el juego no ocurren: nadie recibe daño durante 90 VA, no queda ningún enemigo visible durante 100 VA, un enemigo con menos de 2 % de VIT que no muere en 150 VA o una Definitiva llena sin poder usarse durante 200 VA.
4. **La app avisa.** Las mismas comprobaciones corren con tu equipo. Si algo salta, el resultado aparece como «poco fiable».

| Fiabilidad | Qué significa |
|---|---|
| Comparada con una partida real | Además de lo de abajo, se cotejó con un video |
| Alta | Sin avisos detectados en los seis ensayos. La exactitud queda por verificar |
| Media | Apareció alguna aproximación, aviso, instrucción pendiente o un caso con anomalía grave |
| Baja | Varios equipos mostraron situaciones imposibles, o falló el guion |

**Errores que encontró esta auditoría y ya están corregidos:** jefes que no cambiaban de fase; Definitivas bloqueadas para siempre tras el ataque de un jefe; enemigos ocultos que nunca volvían; eventos del combate con velocidad 0; invocaciones que mataban a su invocador; el duelo del Líder Lobo sin la VIT extra del campeón; inmunidad a control ignorada; efectos puestos al crear un estado que se perdían al instante; Phainon atascado dentro de su transformación y sin golpe final; oleadas que no terminaban si el último enemigo caía por daño en el tiempo.

5. **Datos ignorados.** `test/campos.js` juega todas las salas y todos los personajes y anota qué campos de cada instrucción lee el motor. Lo que nadie lee es sospechoso.

**Qué tenían en común los errores de las tres partidas.** Casi todos son de cuatro familias:

| Familia | Ejemplo en los videos | Cómo se busca en el resto |
|---|---|---|
| El dato venía en el guion y el programa no lo leía | La fase en la IA de Rey Pom-Pom, habilidades con nombre repetido | `campos.js` y un solo intérprete para condiciones de personajes y enemigos |
| Orden y momento | Instante de Aha, técnicas, quién va primero con el mismo VA | Solo se confirma con video |
| Qué cuenta como un ataque | Daño indirecto de Yao Guang, Definitiva de Acheron | Reglas generales, no por personaje |
| Qué hereda una unidad de otra | VIT y VEL de mnemoduendes y piezas | Reglas generales, no por personaje |

**Lo que encontró `campos.js` (5.5):**

| Error | A quién afecta |
|---|---|
| El número de aliados vivos en la IA no se leía: la decisión se echaba a la suerte | 30 enemigos que invocan o cambian de ataque |
| «Proteger debilidad» agregaba la debilidad en vez de bloquearla | Sam, Pólux, Cocolia, Claymore y otros (18 estados) |
| Piezas y mecánicas que bajan la tenacidad del jefe no hacían nada | Superídolo, Pólux, serpiente, Pom-Pom aliado (50 instrucciones) |
| Segunda barra de ruptura de Fugue | Fugue y Rappa, y equipos de superruptura |
| Daño repartido | Fu Xuan, la modista de Aglaea, el duelo del Líder Lobo |
| Duración extra de estados | Aventurine • Waveflair, Evanescia E6, Serval |
| Bono de la Definitiva según la tenacidad que quita | Xueyi |
| Jefes que solo aceptan adelantos o solo retrasos, sorteos sin repetir, ataques que no matan, debilidades heredadas por invocaciones | Varios jefes |

**Errores que encontraron los videos de los nodos 1 y 3 (5.4):**

| Error | Alcance |
|---|---|
| La IA de los jefes no respetaba el bloque de decisiones de cada fase: Rey Pom-Pom repetía en la fase 2 la protección de la fase 1 | 27 enemigos con varias fases |
| Faltaba el evento «Corrosión de la Voracidad» | Salas del evento |
| Habilidades enemigas con el mismo nombre se pisaban (clones sin fin de los Ascendentes) | Varios enemigos |
| Orden de las habilidades de Exultación, qué puede actuar durante el Instante de Aha y su nivel | Todos los equipos de Exultación |
| La barra de Aha se reiniciaba al cambiar de oleada | Equipos con Aeon ★ Aha |
| El daño indirecto contaba como un ataque nuevo | Yao Guang y efectos «tras un ataque» |
| Los mnemoduendes heredaban mal la VIT y la VEL | Equipos de Recuerdo |
| Solo se permitía una técnica de dimensión | Todos |

**Errores que encontró el video de Caballero III (5.7):**

| Error | Alcance |
|---|---|
| Arbitraje usaba los ciclos de Memoria del Caos (150 VA y reinicio por oleada) y no tenía Furia | Todas las salas de Arbitraje |
| El ataque enemigo de Arbitraje estaba sin multiplicador: es ×1,10 | Salas de Arbitraje sin dato propio |
| «Pierden un 50 % de sus PV al comenzar» no se aplicaba: la vida se rellenaba después | Salas con Ponzoña residual |
| Los efectos ligados a otro no se iban con él. Loba Plateada Niv. 999 se quedaba para siempre en Modo Dios | También Cerydra, Mydei, Phainon y Cyrene |
| Efectos que solo pueden ponerse mientras exista otro se ponían igual | 12 estados de personajes |
| Los Chistes fijos de un Momento Aha no contaban para las condiciones de la habilidad de Exultación | Loba Plateada Niv. 999 |
| El turno extra de Perla sumaba 60 Chistes al terminar, en vez de restarlos | Perla |
| El tope propio de «¡Bien hecho!» no se respetaba | Perla (50) |
| La técnica que actúa sobre el personaje con el que entras no encontraba a nadie. Se supone que entras con el portador del daño | Perla, Cerydra, Dan Heng • Permansor Terrae |
| El debilitamiento («−X % de daño infligido») se aplicaba también al daño de Exultación | Equipos de Exultación |
| Se permitían más de 5 enemigos en el campo | 9 enemigos que invocan |
| Un enemigo derrotado durante su última voluntad seguía contando como presente y la oleada no terminaba | Argenti en Ficción Pura y casos parecidos |

### 9.3 Errores por categoría: cómo se generaliza sin probar cada equipo contra cada jefe

Hay 101 personajes y 42 salas; probar cada combinación es imposible y además innecesario. Todos los kits y jefes están hechos con las mismas piezas: unos 550 tipos de instrucción, 166 momentos y unas pocas fórmulas. **Un error está en una pieza, no en un equipo.** Si se corrige la pieza, se corrige para todos los que la usan. Por eso las revisiones van por categoría de error y la cobertura se mide por pieza.

**Las diez categorías.** Cada error encontrado hasta hoy cae en una. La última columna dice qué revisión la busca sola.

| # | Categoría | Pregunta que hace | Ejemplo real | Revisión |
|---|---|---|---|---|
| 1 | Dato que no se lee | ¿El motor mira todos los campos? | Fase en la IA de Rey Pom-Pom | `campos.js`, `familias.js 1` |
| 2 | Dato leído pero no entendido | ¿Conoce ese valor o lo trata como otro? | Perla sumaba 60 Chistes en vez de restarlos | `familias.js 2` |
| 3 | Referencia que nadie cumple | ¿Alguien pone el estado, emite el momento o usa la estadística? | Marca del personaje de entrada; Deuda de Exultación | `familias.js 3, 4, 5` |
| 4 | Condición imposible | ¿Se compara con un valor que nunca aparece? | Habilidades especiales de jefes de Sombra Apocalíptica | `familias.js 6` |
| 5 | Pieza que nunca se usa | ¿Hay habilidades que nadie llama o estados que nunca salen? | Técnica del Trazacaminos de la Exultación | `familias.js 7`, `invariantes.js kits` |
| 6 | Destinatario equivocado | ¿De quién es el valor: del que lanza o del que lleva? | Deuda de Aha, marca de Anaxa, escudo de Aventurine | `familias.js 8` |
| 7 | Cuentas que no cuadran | ¿La estadística es la suma de sus efectos? | Loba NV. 999 con 57 % de PROB. CRIT de más; ATQ de Asta sin fin | `invariantes.js` |
| 8 | Algo que no termina | ¿Queda un efecto sin su origen, o un enemigo derrotado en campo? | Modo Dios eterno | `invariantes.js`, `auditoria.js` |
| 9 | Regla del modo | ¿Ciclos, topes y multiplicadores son los de ese modo? | Ciclos de 300 VA en Arbitraje | Solo con video o texto oficial |
| 10 | Orden y momento | ¿Quién va primero con el mismo VA? | Instante de Aha | Solo con video |

De la 1 a la 8 se buscan solas en **todos** los personajes, conos, conjuntos y enemigos. La 9 y la 10 no: los datos del juego no las escriben, y ahí es donde sirve un video.

**Leyes que se vigilan en cada turno (`test/invariantes.js`).** Valen para cualquier equipo: no más de 5 enemigos; PH, energía y Chistes dentro de rango; vida no mayor que su máximo; ningún efecto con más acumulaciones de las permitidas; ningún efecto ligado sin su principal; nadie derrotado y agonizando a la vez; y cada estadística igual a la suma exacta de los efectos activos. Se comprueban en 42 salas × 6 equipos y en los 101 personajes. Resultado en la 5.8: 0 incumplimientos (en la 5.7 fallaban las cuentas de 7 unidades).

**Cobertura por mecánica (`test/cobertura.js`).** Repite las 4 partidas grabadas y anota qué piezas se ejecutaron. Después lo cruza con lo que usa cada personaje, cono, conjunto y enemigo. «Comprobada» quiere decir que se ejecutó en una repetición que se cotejó con un video.

| Mecánica | Piezas comprobadas |
|---|---|
| Exultación | 22 de 25 (88 %) |
| Mnemoduendes e invocaciones | 8 de 12 (67 %) |
| Adelantos, retrasos y turnos extra | 15 de 25 (60 %) |
| Vida propia: pérdidas, topes y bloqueos | 27 de 48 (56 %) |
| Transformaciones y fases | 12 de 22 (55 %) |
| Golpes y crítico | 47 de 87 (54 %) |
| Energía y puntos de habilidad | 13 de 29 (45 %) |
| Escudos y curación | 14 de 33 (42 %) |
| Ruptura y superruptura | 19 de 47 (40 %) |
| Ataques adicionales | 13 de 39 (33 %) |
| Control y debilidades | 10 de 34 (29 %) |
| Daño en el tiempo | 1 de 9 (11 %) |

El 86 % de los componentes de personaje y el 85 % de los de enemigo, en promedio, aparecieron en estas repeticiones. La coincidencia de componentes no cuantifica exactitud. Los más bajos: Black Swan e Himeko • Nova (74 %) y Anaxa (75 %). La app muestra este porcentaje en cada simulación, para el equipo y la sala elegidos.

**Qué partidas comprobarían más.** El mismo programa elige equipos que cubren piezas nuevas, con los personajes de la plantilla cargada. Orden actual: 1) Black Swan, Rin Tohsaka, The Dahlia y Cipher en Memoria, nodo 1 de la rotación 1038; 2) Hysilens, Firefly, Aeon ★ Aha y Dan Heng • Permansor Terrae contra Señor de Espíritus. No hace falta copiar el equipo exacto: basta con que haya daño en el tiempo, ruptura y ataques adicionales.

**Al llegar una versión, personaje o jefe nuevo:**

1. `node test/familias.js` muestra solo lo que nadie ha revisado. Lo ya visto está explicado en `familias_reglas.js` y `familias_revisadas.json`. Si sale algo, se corrige la pieza o se anota el motivo con `FIJAR="motivo"`.
2. `node test/invariantes.js` juega con todos y lista las leyes incumplidas, las habilidades que no salieron y los estados que nunca se pusieron.
3. `node test/auditoria.js todo` revisa las salas.
4. `node test/cobertura.js` dice cuánto de lo nuevo usa piezas ya comprobadas y qué video conviene.

**Lo que encontraron estas revisiones (5.8):**

| Error | Cat. | A quién afecta |
|---|---|---|
| Un efecto que se recalcula dentro de su propio recálculo se sumaba dos veces | 7 | Loba Plateada NV. 999 y Asta |
| Las técnicas con efecto sorteado no hacían nada. Se usa la variante de «alta probabilidad» | 5 | Trailblazer • Elation (+20 % de Exultación al equipo, comprobado en video) y Aventurine |
| «Deuda de Exultación» y «Voracidad» no recortaban la vida. Ocupan la barra por arriba y la fase siguiente empieza con un 10 % menos | 3 | Equipos con Aeon ★ Aha contra jefes con fases |
| Un estado que cambia el valor de otro sin decir de quién usaba el de quien lo lanzó | 6 | Aeon ★ Aha, Anaxa, Aventurine, Constance |
| Un estado que reinicia su propia variable escribía en la del personaje | 6 | 28 estados: Enredo, Yanqing, Rin Tohsaka, Himeko • Nova, Mortenax Blade y otros |
| En un golpe con estadísticas de otro, los «¡Bien hecho!» son de quien lanza el efecto | 6 | Perla |
| Sombra Apocalíptica: a tres jefes les faltaba el nivel de dificultad y no usaban sus habilidades especiales | 4 | Inmortal Nuncaocaso, Superídolo y Revisor Martirizado |
| La carga extra una vez por combate no estaba disponible | 4 | Cerydra |
| Al reinvocar un mnemoduende se perdían los efectos que otros le tenían puestos y la regla de sala | 7 | Equipos de Recuerdo en la sala Olvido |
| La energía no bajaba al reducirse el máximo | 7 | Robin • Summeretto E6 |
| «Daño final fijado en 0» se ignoraba | 3 | Escudos de Patrulla Filonoche |
| Provocaciones y duelos no fijaban el objetivo | 1 | Boothill, Sparxie y quien provoca |
| Acumulaciones que copian las del efecto principal | 1 | Astra Yao E2 y Perla |
| «RES base 0» de Debilidad absoluta | 3 | Loba Plateada NV. 999 E6 |
| Aviso previo al Instante de Aha y aviso de golpe mortal | 3 | Aventurine • Waveflair, Grupo de Chicas Mágicas |
| Cargas de Siete de Marzo por las técnicas de los compañeros | 5 | Siete de Marzo (Cacería) |

**Por qué una sala pasó de 1 ciclo a más.** Mismo equipo (Loba NV. 999, Yao Guang, Trailblazer • Elation y Perla), misma forma de jugar y 20 suertes:

| Sala | 5.6 | 5.7 | 5.8 | Real |
|---|---|---|---|---|
| Memoria, nodo 1 | 20 con 1 ciclo | 4 con 1 y 16 con 2 | 1 con 1 y 19 con 2 | Sin video |
| Arbitraje, Caballero III | 7 con 3, 11 con 4, 1 con 5 y 1 sin completar | 5 con 3 y 15 con 4 | 8 con 3 y 12 con 4 | Video sin el final |

Son dos salas distintas: el 1 era de Memoria y el 3 es de Caballero III, donde la 5.6 ya daba 3 o 4. En Memoria, quitar una corrección cada vez mostró cuánto pesaba cada fallo: que Perla sumara Chistes en vez de restarlos (sin esa corrección, 17 de 20 vuelven a 1 ciclo) y que Loba no saliera del Modo Dios (13 de 20). En Caballero III los errores iban en direcciones opuestas y se compensaban: el total parecía bueno por casualidad. Por eso un número final correcto no basta como prueba, y se compara golpe a golpe.

## 10. Estimaciones y límites

| Tema | Estado |
|---|---|
| Constantes no publicadas | 36 valores que no vienen en los datos: 29 se tomaron del texto oficial y 7 son estimados. Están marcados con `t` y `e` en `m0_constantes.js` |
| Corrosión de la Voracidad (evento de la 4.8) | Las cifras salen de los datos, pero no qué salas la tienen. Viene activada en el nodo 3 del «Eco de la oscuridad» porque se ve en el video; en otra sala se elige a mano. No se simula la bonificación de Yao Guang tras el ataque del Pom-Pom aliado (20.000 a 50.000 de daño por ataque) |
| Efectos de sala | Las cifras salen de los datos; cómo se reparten (Recuerdo turbulento) es una lectura mía |
| IA enemiga | Decide con las variables reales de su guion. A quién ataca entre varios aliados es al azar, según la probabilidad de ser atacado |
| Mecánicas especiales de jefes | Salen de sus guiones. Pendiente: la habilidad especial que Asat Pramad y Murata le prestan a un aliado y las cartas de Asat Pramad (decide el jugador); aliados transformados por Yabuli, que siguen usando sus habilidades normales; una condición de escenario del Superídolo |
| Instrucciones con nombre cifrado | Unas 40 instrucciones de enemigos vienen sin nombre en los datos. Se dedujo qué hacen por sus parámetros y por dónde se usan; casi todas son visuales |
| VIT de las invocaciones | Se calcula con la misma proporción que tienen en los datos base respecto de su invocador |
| Reinicio de la barra por oleada | Solo en Memoria del Caos (visto en partida). En Arbitraje no ocurre (visto en partida) y en Ficción Pura no se aplica |
| Estrategia | Se elige entre las candidatas probadas. El tiempo de búsqueda y las semillas pueden afectar la selección |
| Crítico | La interfaz usa por defecto críticos aleatorios. La API conserva el valor esperado si no se le indica un modo |
| Pasivas globales | La de Aeon ★ Aha se aplica si está en el equipo o en tus builds ★. Las de Castorice y Silver Wolf LV.999 (evitar una caída, inmunidad a control) no se aplican fuera de su equipo |
| Salas | La plantilla 4.8 trae las vigentes, las próximas ya publicadas en los datos y las anteriores. MoC, FP y SA salen completas de los datos del juego |
| Arbitraje de Anomalías: VIT | Los datos públicos no incluyen sus multiplicadores. Se dedujeron dividiendo la VIT publicada (namu.wiki, bittopup.com) entre la VIT base; el valor de cada grupo está en `EL_AA`, en `tools/salas.py`. El de Sam (grupo 378) sale de una cifra redondeada |
| Arbitraje de Anomalías: ataque | ×1,10, medido en Caballero III e igual al de los grupos antiguos que sí traen el dato. En los Reyes podría ser ×1,20, como en la primera edición |
| Niveles de rastros | Se leen cuatro niveles base de Enka y Excel. Los mnemoduendes conservan sus niveles predeterminados, y se suponen desbloqueados los rastros de estadísticas y pasivas |
| Arbitraje de Anomalías: Rey | La bendición que se elige antes del combate no se simula. Cada fase cuenta con su barra de VIT completa; el jefe de la 4.8 revive en la fase 2 con barras menores, y eso se simplifica |
| Repertorio Pasado, Presente y Eterno (MoC desde el 25-01-2027) | Desde la 5.3 aparecen sus marionetas por separado, con la VIT compartida |
| Set «Loyal Dreamward Empressguard» | Figura en los datos de 4.8 sin texto ni valores de efecto: no se puede simular |
| Técnicas sorteadas | Se supone la variante de «alta probabilidad» (Trailblazer • Elation y Aventurine). En el juego puede salir otra |
| Mecánicas secundarias de jefes sin comprobar | 28 estados que algún jefe consulta y ningún guion pone (`familias_revisadas.json`): Superídolo, Patrulla Filonoche, Nikador, Murata y otros. Puede faltar alguna reacción concreta |
| Situaciones que no se simulan | Enemigos que huyen, aliados controlados por el enemigo y daño a un aliado que luego se recupera atacando |

## 11. Requisitos

Navegador reciente (Chrome, Edge, Firefox o Safari) e internet para librerías e imágenes. El archivo pesa 2,3 MB. El archivo `.sqlite` vinculado solo funciona en Chrome y Edge.

## 12. Diccionario

### 12.1 Términos del juego

| Término (ES) | Inglés | Definición |
|---|---|---|
| Vía | Path | Rol del personaje: Destrucción, Cacería, Erudición, Armonía, Nihilidad, Conservación, Abundancia, Recuerdo, Exultación. |
| Elemento | Type | Físico, Fuego, Hielo, Rayo, Viento, Cuántico, Imaginario. |
| Ataque básico | Basic ATK | Genera 1 PH. |
| Habilidad | Skill | Normalmente gasta 1 PH. |
| Definitiva | Ultimate | Se usa con la energía llena; puede usarse fuera de turno. |
| Talento | Talent | Efecto pasivo o de activación. |
| Técnica | Technique | Efecto al entrar en combate. |
| Ataque de seguimiento / adicional | Follow-up ATK | Ataque fuera de turno activado por una condición. |
| Daño adicional | Additional DMG | Daño extra sin tenacidad, ligado a otro golpe. |
| PH | Skill Points | Recurso compartido del equipo (máx. 5). |
| Energía | Energy | Recurso para la Definitiva. |
| Regen. de Energía | Energy Regeneration Rate | Multiplica la energía ganada. |
| VEL | SPD | Velocidad. |
| VA | Action Value | 10000/VEL; distancia hasta el próximo turno. |
| Ciclo | Cycle | 150 VA el primero, 100 los siguientes. |
| Adelanto / retraso | Action Advance/Delay | Mover el VA en % del VA base. |
| Tenacidad | Toughness | Barra que, al vaciarse con golpes del elemento débil, provoca la ruptura. |
| Ruptura | Weakness Break | Daño y efecto según el elemento; retrasa al enemigo un 25%. |
| Superruptura | Super Break | Daño extra por reducir tenacidad a un enemigo ya roto. |
| Efecto de Ruptura | Break Effect | Estadística que aumenta el daño de ruptura. |
| Prob. CRIT / DMG CRIT | CRIT Rate / CRIT DMG | Probabilidad y multiplicador de crítico. |
| Prob. Efecto / RES Efecto | Effect Hit Rate / Effect RES | Aplicar o resistir estados. |
| PEN RES | RES PEN | Ignora parte de la resistencia elemental. |
| Vulnerabilidad | Vulnerability | +% de daño recibido. |
| Eidolón (E1–E6) | Eidolon | Mejoras por copias duplicadas; acumulativas. |
| **Eidolón de afinidad (EX)** | Affinitive Eidolon | Mejora opcional (4.7+) que se desbloquea con un material propio; independiente de E0–E6. |
| **Kit mejorado** | Enhanced | Rework oficial de habilidades, rastros y eidolones de algunos personajes. |
| Rastros | Traces | Mejoras pasivas: mayores (efectos) y menores (estadísticas). |
| Cono de luz / Superposición | Light Cone / Superimposition | Arma; S1–S5. |
| Reliquias / Ornamentos | Relics / Planar Ornaments | Sets de 4 piezas (2p/4p) y de 2 piezas. |
| Mnemoduende | Memosprite | Invocación de la vía del Recuerdo. |
| Chistes | Punchline | Recurso de Exultación. |
| Instante de Aha | Aha Instant | Turno especial donde los personajes de Exultación usan su habilidad de Exultación. |
| Hit Asegurado | Certified Banger | Estado de Exultación con Chistes acumulados. |
| Jolgorio | Merrymake | Bono de daño de Exultación. |
| Firmeza Inquebrantable | Steadfast Safeguard | Sombra Apocalíptica: el jefe recibe −50% de daño hasta romperlo. |
| MoC / PF / AS / AA | — | Memoria del Caos / Ficción Pura / Sombra Apocalíptica / Arbitraje de Anomalías. |

### 12.2 Términos de personajes

| Término | Personaje | Significado |
|---|---|---|
| Sueño cortado | Acheron | Recurso de la Definitiva (máx. 9) en vez de energía. |
| Rojo sacrificial | Acheron | Pilas sobre enemigos; la Definitiva las consume. |
| Ascensión cuadrivalente | Acheron | Sueño cortado sobrante, que se recupera tras la Definitiva. |
| El Abismo | Acheron | ×1,15 o ×1,60 de daño con 1 o 2 aliados de Nihilidad. |
| Caballero divino | Jing Yuan | Unidad que ataca con N golpes; su VEL sube con los golpes. |
| Escama sacrosanta | Imbibitor Lunae | Sustituye PH en sus básicos potenciados. |
| Corazón justo / Rugido | Imbibitor Lunae | +daño por golpe / +DMG CRIT desde el 4.º golpe. |
| Combustión total | Firefly | Estado de la Definitiva con superruptura. |

### 12.3 Términos del programa

| Término | Definición |
|---|---|
| Plantilla | Excel con una hoja por tabla; se importa con upsert. |
| Plantilla inicial / vacía | Con todos los datos hasta la versión / sin filas. |
| Upsert | Insertar o actualizar por clave primaria. |
| `_accion = borrar` | Columna para eliminar filas al importar. |
| Esquema | `data/schema.json`: definición única de tablas y columnas. |
| Variante | `base`, `mejorado` o `ex` en las tablas de kit. |
| Puesto (slot) | Configuración editable de un personaje en el equipo. |
| Build | Puesto guardado en la base; ★ = por defecto del personaje. |
| Equipo | 4 builds + DPS principal. |
| cfg | Configuración que recibe el motor (salida de `cfgFromSlot`). |
| Política | Regla de decisión del optimizador (acción, Definitiva, objetivo). |
| Registro (log) | Acciones y líneas de la simulación detallada. |
| snap | Instantánea del estado tras cada acción. |
| Cuenta regresiva | Unidad no combatiente en la barra de acción (con `keep`, persistente). |
| Archivo vinculado | `.sqlite` en disco que el programa lee y escribe (Chrome/Edge). |
| `DBX`, `HSR`, `HSRB`, `XSIM`, `REPLAY` | Globales de `db.js`, `engine.js`, `builds.js`, `xlsx_sim.js` y `replay.js`. |

### 12.4 Claves de estadísticas internas

| Clave | Significado | Clave | Significado |
|---|---|---|---|
| `hp`, `atk`, `def`, `spd` | Valores finales | `hpPct`, `atkPct`, `defPct`, `spdPct` | % |
| `hpFlat`, `atkFlat`, `defFlat`, `spdFlat` | Planos | `cr`, `cd` | Prob./DMG CRIT |
| `be` | Efecto de Ruptura | `wbe` | Eficiencia de ruptura (tenacidad) |
| `ehr`, `effRes` | Prob./RES Efecto | `err` | Regen. de Energía |
| `dmg`, `dmg_<tipo>`, `dmg_<Elemento>` | Bonos de daño | `resPen`, `defIgnore` | PEN RES, ignorar DEF |
| `elation`, `merry` | Exultación, Jolgorio | `vuln`, `defShred`, `resShred`, `breakVuln`, `cdTaken`, `spdDown` | Debuffs en enemigos |

Tipos de daño (`cat`): `basic`, `skill`, `ult`, `fua`, `dot`, `break`, `superbreak`, `extra`, `elation`, `elationSkill`, `memo`, `true`, `technique`.

## 13. Historial de versiones

| Versión | Cambios |
|---|---|
| **5.9 de prueba** | Rastros por build, corrección de PH y energía, avisos de aproximación, selección de estrategias y validación independiente con comparación A/B. |
| **5.8** | **Revisión por categorías de error** en todos los personajes y enemigos (`familias.js`), leyes vigiladas en cada turno (`invariantes.js`) y cobertura por mecánica (`cobertura.js`), visible en la app. 16 correcciones generales listadas en 9.3. |
| **5.7** | Reglas propias de Arbitraje de Anomalías (ciclos, Furia, vida inicial, ataque) y las correcciones que salieron del video de Caballero III, listadas en 9.2. |
| **5.6** | Varias builds por personaje, propias o ajenas, sin pisarse. Historial de versiones anteriores y borradas, botón Duplicar y filtro por dueño. |
| **5.5** | **Secuencia para jugar** en la app y en el Excel. Plan seguro medido con suertes nuevas. Revisión automática de datos ignorados (`campos.js`) con las correcciones de 9.2. |
| **5.4** | Comparación con dos partidas más (Evernight y Exultación). Evento «Corrosión de la Voracidad» con selector de nivel. IA de jefes separada por fase. Correcciones de Exultación, mnemoduendes, técnicas y clones, listadas en 9.2. |
| **5.3** | **Cada enemigo ejecuta su guion oficial** (186 enemigos y sus invocaciones) en vez de mecánicas escritas a mano. Auditoría de las 42 salas con 6 equipos, detector de situaciones imposibles y fiabilidad visible en la app. Correcciones listadas en 9.2; varias también mejoran a personajes (Phainon, equipos de daño en el tiempo). |
| **5.2** | Primera comparación con una partida real. **Enemigos:** Armadura de guerra, invocaciones, jefe con lanzas, Cuerpo titánico, Gloria, segunda acción de élites y jefes, barridos de 3 objetivos. **Motor:** reinicio de barra y ciclo por oleada; energía de los ataques de mnemoduende para su invocador; la Fiebre de Robin • Summeretto ya no termina en la primera cuenta regresiva y su Bullicio cuenta por ataque; la Definitiva de Acheron cuenta como un ataque, se cierra aunque ya no queden enemigos y conserva los Sueños rotos sobrantes; el evento de acumulación salta también la primera vez; el set 117 duplica su efecto; solo una técnica de ataque abre el combate. **Estrategia:** jugada a jugada, guion de la run y resultado con otras suertes. |
| **5.1** | Plantilla 4.8 y su generador (`tools/plantilla.py`, `tools/plantilla_xlsx.js`). Reglas de sala nuevas: Olvido, Estabilidad, Equilibrio, Interferencia+, Perforación, Tenacidad y el adelanto de acción de Ascuas de la ruina. VIT de Arbitraje de Anomalías corregida (la plantilla 4.7 la traía entre 4 y 13 veces más baja). Builds por defecto de Ellen y Astra Yao. Se retiran hojas y columnas sin uso. |
| **5.0** | **Motor nuevo.** Ejecuta los guiones de combate del propio juego (datos 4.8) en vez de kits reescritos a mano; mapa del kit y código estándar generados desde esos guiones; pestaña «Verificar daño»; estrategia por búsqueda con más opciones; se retiran los kits manuales, automáticos y por bloques. |
| 1.x | Artifact inicial: fórmula de daño, barra de acción, optimizador básico. |
| 2.x | Artifact con datos del juego, kits automáticos, partida narrada, búsqueda. |
| 2.1 | HTML único con imágenes de StarRailRes. |
| 3.0 | Base SQLite + plantillas Excel, Mis builds, reliquias 2+2, Excel de simulación con fórmulas. |
| 3.1 | Archivo `.sqlite` vinculado con indicador de conexión; corrección de la barra de búsqueda duplicada. |
| 3.2 | Kit mejorado completo (habilidades, rastros, bonos y eidolones); textos por xxHash64; eidolones con efecto de datos; pestañas en el catálogo; corrección de rastros duplicados. |
| 3.5 | Plan de técnicas (una de ataque, una dimensión); adelantos registrados y visibles; conos condicionales; kit de Gallagher; recursos propios (Sueño cortado) en vez de energía; imágenes públicas de enemigos; «Cota de escamas»; repetición agrupada por fuente con ataques activados visibles; selectores con búsqueda e imágenes; importación desde Enka. |
| 4.1 | **Kits por bloques y IA promedio de enemigos.** Patrón universal disparador → condición → acción en `js/kit_blocks.js`; `tools/infer_blocks.py` infiere bloques para 20 personajes (seguimientos, cargas, umbrales de VIT, unidades propias, básico potenciado, Habilidad repetida o sin fin de turno, PH máximos, energía excedente) con referencias a parámetros; columnas `bloques` y `bloques_pendientes`; ficha legible y filtro «Por bloques». Enemigos: condiciones ilegibles al 50%, habilidades inalcanzables 1 de cada 4 turnos, cerebro promedio para enemigos sin IA y daño promedio para ataques sin números. Parser: básicos «X% de ATK como daño» y daño «suma de ATK y VIT». Kits manuales de Evernight (Memoria, Nox, «Disolverse como rocío», Enigma más oscuro) y Hyacine (contador de curación de Ica, «Tras la lluvia», curas de Ica al perder VIT); Cyrene muestra su Recolección en la barra y en la repetición y recibe Recolección de los mnemoduendes; la VIT de los mnemoduendes sigue a la de su dueño y a sus propios buffs. **Código incorporado:** el HTML trae los kits, el código de conos y sets y los bloques (`js/kits_builtin.js`, generado por `make_template.py`); una base importada con una plantilla antigua usa igual el código nuevo, y una fila editada a mano se respeta gracias a la columna `firma`. Eidolones E1/E2/E6 de Evernight; conos «A la estrella de la larga noche», «Que el arcoíris siempre esté en el cielo» y «Amor eterno como este momento». |
| 4.0 | **Rework del motor y de la base de información.** Núcleo modular (RNG determinista, tubería de daño trazable con «¿cómo se calculó?», barra de acción, bus de eventos para todos los ganchos de kits); IA real de los enemigos decodificada (decisiones por variables y fase para 68 enemigos, golpes por fase para 159 habilidades, energía al golpear, retrasos, estados que aplican a los aliados, inicio de barra); estados enemigos sobre aliados (control, DoT, resistencia por RES de efecto); calibración de panel (L0); kits manuales de Saber y Archer; corrección de buffs «% de la VIT de X» (Fu Xuan); desglose del daño en Excel. |
| 3.8 | Sala vigente según el calendario del juego (ScheduleDataChallenge*: el grupo vigente se calcula en el navegador por fecha; los grupos futuros se marcan «próximo»); jefes con varias fases (PhaseList; p. ej. Hoolay ×2); buffs y debuffs decodificados ejecutados por el motor (op `stat`, 63 efectos; reemplazan al texto cuando coinciden); kit manual de Kafka (seguimientos); Epifanía de Black Swan; hoja Referencias para comparar con runs reales. |
| 3.7 | Lógica del juego decodificada (reglas «cuando · si → efecto» de 95 personajes y sus mnemoduendes, 82,8% de cobertura; hoja ReglasKit); motor genérico de adelantos/retrasos/energía; «actúa de inmediato» visible; retrasos de enemigos; DoT de personajes; kit manual de Robin • Summeretto; cohesión del equipo; conos Ninjutsu y Levántate y canta. |
| 3.6 | Vida de los aliados opcional (daño enemigo por habilidad, provocación, curas, escudos, caídas, equipo derrotado, efecto de sala que drena VIT); símbolos ▲ ▼ ✖ al aplicarse y terminar efectos en aliados y enemigos (partida narrada y repetición); roles por personaje (12 roles, filtros en catálogo y selector); kits manuales de Silver Wolf, Pela y Jiaoqiu; vulnerabilidad por tipo de daño. |
| 3.4 | Instante de Aha completo (base de VEL con Aeon ★ Aha, enemigos que dan Chistes, Carga interrumpida, Interpretación frenética, Sabelotodo); biblioteca de 26 fórmulas (app + Excel); insights por personaje (hoja Insights); repetición animada sin textos encimados. |
| 3.3 | Eidolones de afinidad (EX) de Acheron, Jing Yuan e Imbibitor Lunae con kits manuales; estados negativos genéricos; secciones colapsables (vías y contenido final); repetición animada con Paper.js; builds por personaje (`CHAR_PREF`). |
