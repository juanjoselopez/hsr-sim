# hsr-sim

Simulador de combate de Honkai: Star Rail en un solo archivo HTML. El motor ejecuta los guiones de combate del juego en vez de kits escritos a mano. Programa **5.8**, datos del juego **4.8**.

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
node test/familias.js           # avisos sin revisar en los guiones
node test/invariantes.js        # leyes que se cumplen con cualquier equipo
node test/auditoria.js todo     # las 42 salas con 6 equipos
node test/cobertura.js          # qué mecánicas se han visto en partidas reales
```

## Créditos

- Datos del juego: [DimbreathBot/TurnBasedGameData](https://github.com/DimbreathBot/TurnBasedGameData).
- Imágenes: [Mar-7th/StarRailRes](https://github.com/Mar-7th/StarRailRes).
- Honkai: Star Rail y todo su contenido pertenecen a HoYoverse. Este proyecto es gratuito, hecho por fans y sin afiliación.
