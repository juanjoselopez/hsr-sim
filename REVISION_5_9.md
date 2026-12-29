# Qué se puede concluir de una simulación

La 5.9 mantiene el intérprete de guiones y las plantillas. Corrige reglas compartidas y mide el riesgo de que un plan falle al cambiar el azar. Sigue pendiente medir el error frente al juego con builds y partidas independientes.

## Diferencias que afectan a varios equipos

| Caso | Efecto anterior | Cambio y prueba |
|---|---|---|
| Rastros importados | Enka escribía los niveles en una nota. El adaptador omitía esos niveles. | Cuatro niveles editables en Excel y en la app. El árbol vincula ataques derivados y el bono del eidolón se suma una vez. |
| Reliquias incompletas de Enka | Tres piezas podían activar el bono de cuatro y un ornamento podía activar el de dos. | Solo se aplican bonos de grupos completos. Las builds anteriores requieren revisar los sets o reimportar si el dato original se perdió. |
| Retirada de un aumento de PH máximos | Podían quedar 6 o 7 PH al bajar el máximo a 5. | Se limita el saldo al retirar el efecto, sin simular gasto. |
| Energía al recibir un impacto | El motor resolvía el objetivo otra vez después del golpe. | Se conserva la lista de entidades alcanzadas para acreditar energía. |
| Efecto que desaparece al morir el lanzador | La condición de retirada quedaba sin interpretar. | Se identifica el retiro por muerte del lanzador y se evalúa también su condición inversa. |
| Guardar un equipo modificado | Podía quedar vinculado a la versión anterior de la build. | Se crea una copia cuando cambiaron estadísticas o niveles. |
| Elegir una rotación | La búsqueda rápida se quedaba con una semilla. La detallada elegía y mostraba la misma muestra de prueba. | La selección y la evaluación final usan muestras separadas. Se puede inspeccionar una derrota concreta. |

## Auditoría reproducible con la plantilla pública 4.8

Se usó la plantilla del repositorio sin Excel personal, con las builds automáticas. El banco de auditoría conserva la semilla 7, la vida de aliados habilitada y el daño crítico esperado para comparar con la ejecución inicial. En la interfaz nueva los críticos son aleatorios por defecto.

- Se ejecutaron 42 salas por 6 equipos, 252 combates sin excepciones ni reintentos por error. Hubo 177 sin avisos, 74 con avisos de nivel medio y uno con alerta grave, Evernight en `12-aa-4` por un tramo sin daño. Los avisos más amplios explican que solo 6 salas queden sin alertas en los seis ensayos.
- En 31 combates se usó una constante estimada. En 31 hubo una decisión enemiga aproximada, en 10 se detectó una definición ausente, en uno hubo un aviso de energía y en 10 aparecieron instrucciones pendientes. Estas categorías se superponen.
- Las instrucciones pendientes se observaron en `3023-as-3`, `11-aa-4` y `11-aa-5`. En las dos últimas faltan decisiones especiales del jugador. Evita basar una inversión en una ventaja pequeña en esas salas.
- Las pruebas de invariantes combinan 252 encuentros de salas y 404 de kits. Inicialmente aparecieron tres turnos con PH fuera de rango. Después del cambio hubo cero incumplimientos detectados. La lista de habilidades que no se activaron sigue apareciendo en el informe de la prueba.
- En Chromium se probó la importación del Excel, el guardado de variantes, la comparación A/B, la repetición de un ensayo reservado, el ancho móvil del panel y la exportación y reimportación de niveles. Se verificaron los 36 ensayos del Excel de resultados de la búsqueda rápida con tres planes y 12 ensayos por plan.

### Control de sensibilidad

En `1037-moc-2`, Acheron, Robin • Summeretto, Silver Wolf y Gallagher con las builds automáticas, un ciclo, semilla 7, críticos aleatorios, técnicas activadas y vida habilitada. Acheron usa habilidad y los demás la regla inteligente. El daño de Acheron fue 297.663 con Habilidad 10 y 289.912 con Habilidad 7. Es una comprobación de que el motor reacciona al dato importado. No hay una medición en el juego para estos dos valores.

## Protocolo para las siguientes versiones

1. Tras actualizar guiones y Excel, ejecutar los comandos del README. Revisar primero los avisos nuevos, los cambios de orden y los valores de energía, PH y dureza.
2. Para una discrepancia real, guardar build, grupo de enemigos, oleada, acción, objetivo, VA aproximado y el primer valor diferente. Un registro parcial sirve para aislar una regla. No ajustar el daño global hasta igualar el total.
3. Escribir una prueba mínima de la regla y probar su efecto en otro equipo y otra sala. Mantener partidas independientes fuera del ajuste para evaluar el error de ciclos y VA.
4. Al valorar una inversión, comparar el cambio de victorias y las derrotas con las mismas semillas. Si ninguno gana, usar el progreso como exploración. Si ambas opciones ganan, contrastar ciclos, VA y bajas. En Ficción Pura se optimizan bajas y en Sombra Apocalíptica se muestran señales de progreso, sin reproducir el puntaje oficial completo.

Los datos de personajes y conos se calculan a nivel 80 y las principales de reliquias se asumen al máximo. Las mecánicas especiales de jefes, las técnicas sorteadas y las pasivas fuera del equipo tienen excepciones descritas en [la documentación](DOCUMENTACION.md). Importar una hoja de una versión nueva no actualiza los guiones incluidos en el HTML.

Para repetir la prueba web con Python, Playwright y openpyxl instalados, indicar en `HSR_CHROME` la ruta de Chrome o Chromium y ejecutar lo siguiente desde la raíz.

```sh
npm --prefix tmp/cdn install sql.js@1.10.3 exceljs@4.4.0 paper@0.12.17
python3 test/web59.py
```
