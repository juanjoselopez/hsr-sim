# hsr-sim

Simulador de combate de Honkai: Star Rail en un solo archivo HTML. El motor ejecuta los guiones de combate del juego en vez de kits escritos a mano. Programa **5.9 de prueba**, datos del juego **4.8**.

Proyecto de aficionado, sin relación con HoYoverse.

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| `src/` | Motor de combate |
| `web/` | Interfaz, base de datos, Excel, importación de builds |
| `tools/` | Generan los datos desde los archivos del juego y arman el HTML |
| `dist/` | El simulador armado y los datos del juego compilados |
| `plantilla_inicial_4.8.xlsx` | Personajes, conos, sets, enemigos y salas de la 4.8 |
| `test/` | Comprobaciones: auditorías, leyes del combate, cobertura y repetición de partidas reales |
| `DOCUMENTACION.md` | Documentación técnica completa |

## Cómo usarlo

Descarga `dist/simulador-hsr.html` y ábrelo en el navegador. La primera vez, importa `plantilla_inicial_4.8.xlsx` desde la app. Tus builds se guardan en tu navegador.

## Comparar una inversión

1. En **Simular**, elige la sala, tu equipo y los rastros base. Revisa los conos, eidolones y reliquias. La plantilla pública usa builds ilustrativas.
2. Deja la vida de aliados y los críticos aleatorios activados. Usa 12 ensayos para explorar o 100 para afinar la comparación. Presiona **Comparar estrategias**.
3. En resultados, pulsa **Fijar como referencia A**. Cambia un personaje, cono, eidolón o build y simula otra vez con los mismos ajustes. La referencia se conserva en la pestaña hasta recargarla.
4. Compara victorias, bajas y medianas. En **Partida para ver en detalle y exportar** puedes revisar por qué falló un ensayo. El Excel incluye la hoja **Validación**.

Las victorias miden el desempeño dentro de la simulación. Un intervalo estrecho puede coexistir con una mecánica faltante. Revisa los avisos antes de gastar recursos. Consulta [el informe de la revisión](REVISION_5_9.md).

## Qué no está incluido

Builds personales. Las pruebas necesitan `tmp/rows.json`, que se crea con la plantilla y, si quieres, tu propio Excel de builds:

```
mkdir -p tmp
python3 tools/xlsx2rows.py tmp/rows.json plantilla_inicial_4.8.xlsx mis_builds.xlsx
```

Los archivos originales del juego (`tbgd/`) solo hacen falta para actualizar de versión: sección 7 de `DOCUMENTACION.md`.

## Armar el simulador

```
python3 tools/armar.py      # crea dist/simulador-hsr.html
```

## Comprobar

```
node test/validacion.js        # niveles, PH, objetivos, selección y repetición en los cuatro modos
node test/familias.js           # avisos sin revisar en los guiones
node test/invariantes.js        # leyes que se cumplen con cualquier equipo
node test/auditoria.js todo     # las 42 salas con 6 equipos
node test/cobertura.js          # qué mecánicas se han visto en partidas reales
```

## Créditos

- Datos del juego: [DimbreathBot/TurnBasedGameData](https://github.com/DimbreathBot/TurnBasedGameData).
- Imágenes: [Mar-7th/StarRailRes](https://github.com/Mar-7th/StarRailRes).
- Honkai: Star Rail y todo su contenido pertenecen a HoYoverse. Este proyecto es gratuito, hecho por fans y sin afiliación.
