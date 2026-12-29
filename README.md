# hsr-sim

Simulador de combate de Honkai: Star Rail en un solo archivo HTML. El motor ejecuta los guiones de combate del juego en vez de kits escritos a mano. Programa **5.8**, datos del juego **4.8**.

Proyecto de aficionado, sin relación con HoYoverse.

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| `src/` | Motor de combate |
| `web/` | Interfaz, base de datos, Excel, importación de builds |
| `tools/` | Generan los datos desde los archivos del juego y arman el HTML |
| `test/` | Comprobaciones: auditorías, leyes del combate, cobertura y repetición de partidas reales |
| `DOCUMENTACION.md` | Documentación técnica completa |

## Qué no está incluido

- **Datos del juego** (`dist/pack.json`, `dist/en.json`, `dist/mec.json`, la plantilla Excel) y el HTML armado, que los lleva dentro.
- **Builds personales** (`tmp/rows.json`).

Sin esos archivos el código no se ejecuta. Para generarlos, sigue la sección 7 de `DOCUMENTACION.md`.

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
