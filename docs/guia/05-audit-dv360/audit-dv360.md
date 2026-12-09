---
id: audit-dv360
titulo: Audit DV360
seccion: Audit
video: /guia/05-auditorias.mp4
actualizado: 2026-12-09
---

# Audit DV360

## Para qué sirve
Comparar los placements de CM360 con las creatividades asignadas en los **line items Display de DV360**. **Solo lectura**: no modifica nada en CM360 ni en DV360.

## Qué ves en pantalla
- **Advertiser ID DV360** (por defecto **Automático**: lo deduce del anunciante de CM360).
- **Campañas a revisar**, con buscador.
- **Ejecutar revisión** y **CSV** (descarga las incidencias).
- Resultado por campaña: **Insertion Orders**, **Line items Display**, incidencias, y la lista **Placements con «dv360» o asignados en DV360**.

## Tarea: revisar una campaña antes o después de lanzarla
1. Elige el anunciante en el menú lateral.
2. Marca las campañas en **Campañas a revisar**.
3. Pulsa **Ejecutar revisión**.
4. Revisa las incidencias de cada campaña. **Sin incidencias** = todo cuadra.

## Tarea: descargar las incidencias
Después de **Ejecutar revisión**, pulsa **CSV**. Descarga una fila por incidencia con la campaña, la severidad (**Error** o **Aviso**), el mensaje, el Insertion Order, el placement y los line items. Sirve para pasárselo a quien monta DV360. El botón está desactivado si no hay incidencias.

## Qué significa cada incidencia y qué hacer
| Mensaje | Qué hacer |
|---|---|
| No hay ningún Insertion Order en DV360 cuyo nombre contenga el de la campaña | Revisa el nombre del IO en DV360 o si la campaña aún no está montada allí. |
| El IO usa «…» donde la campaña dice «…» | Naming distinto entre IO y campaña: corrige el que esté mal. |
| Line item activo sin creatividades | Asigna creatividades en DV360 o pausa el line item. |
| Creatividad no vinculada a un placement de CM360 | La creatividad de DV360 no lleva un ID de placement de CM360 reconocible. |
| El placement … no existe en CM360 o no es accesible | ID mal copiado o placement de otro anunciante. |
| Placement de otra campaña asignado en este IO | Quita esa creatividad del IO. |
| El placement está archivado en CM360 pero sigue asignado en DV360 | Desasígnalo en DV360. |
| El nombre en DV360 no coincide con el de CM360 | Renombra en DV360 para que coincida. |
| Estrategia distinta (IO vs placement) | Prospecting/retargeting no cuadra: revisa el montaje. |
| Dispositivo distinto (line item vs placement) | Desktop/mobile no cuadra: revisa el line item. |
| Placement de DV360 en CM360 que no está asignado en ningún line item | Falta asignarlo en DV360. |

## Guion del vídeo (DV360 y Quantcast)
Vídeo: `/guia/05-auditorias.mp4` · 3 min · demo: Aero Estelar ES → `ae-es_kpi360_black-friday_dis`. Sirve también para [Audit Quantcast](../06-audit-quantcast/audit-quantcast.md).

### Escena 1 — Qué hace
**Voz:** «Las auditorías comparan lo que hay en CM360 con lo que está montado en DV360 y en Quantcast. Solo leen: no cambian nada.»
**Pantalla:** menú → Audit DV360 → resaltar «Solo lectura».

### Escena 2 — Lanzar la revisión en DV360
**Voz:** «Elige las campañas que quieres revisar y pulsa Ejecutar revisión.»
**Pantalla:** marcar «black-friday» → Ejecutar revisión.

### Escena 3 — Leer las incidencias
**Voz:** «Cada incidencia dice qué no cuadra: un placement archivado que sigue asignado, un dispositivo distinto o un placement sin line item. La guía escrita explica qué hacer con cada una.»
**Pantalla:** resaltar las incidencias una a una.

### Escena 4 — Quantcast
**Voz:** «Audit Quantcast funciona igual, con las campañas y los ad sets de Quantcast.»
**Pantalla:** menú → Audit Quantcast → marcar «black-friday» → Ejecutar revisión → resaltar incidencias.
