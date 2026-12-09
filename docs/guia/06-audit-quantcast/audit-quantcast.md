---
id: audit-quantcast
titulo: Audit Quantcast
seccion: AuditQuantcast
video: /guia/05-auditorias.mp4
actualizado: 2026-12-09
---

# Audit Quantcast

## Para qué sirve
Comparar los placements de CM360 con las creatividades asignadas en los **ad sets de Quantcast**. **Solo lectura**: no modifica nada en CM360 ni en Quantcast.

## Qué ves en pantalla
- **Account ID Quantcast**.
- **Campañas a revisar**, con buscador.
- **Ejecutar revisión** y **CSV** (descarga las incidencias).
- Resultado por campaña: **Campañas de Quantcast**, **Ad sets**, incidencias y la lista **Placements con «quantcast» o asignados en Quantcast**.

## Tarea: revisar una campaña
1. Elige el anunciante en el menú lateral y comprueba el **Account ID Quantcast**.
2. Marca las campañas y pulsa **Ejecutar revisión**.
3. Revisa las incidencias. **Sin incidencias** = todo cuadra.

Si aparece **«Algunas campañas tienen más de 100 ad sets…»**, la revisión no se ha leído completa: revisa a mano lo que falte.

## Tarea: descargar las incidencias
Después de **Ejecutar revisión**, pulsa **CSV**. Descarga una fila por incidencia con la campaña, la severidad, el mensaje y el placement. Sirve para pasárselo a quien monta Quantcast. El botón está desactivado si no hay incidencias.

## Qué significa cada incidencia y qué hacer
| Mensaje | Qué hacer |
|---|---|
| No hay ninguna campaña en Quantcast cuyo nombre contenga el de la campaña de CM360 | Revisa el nombre en Quantcast o si aún no está montada. |
| La campaña de Quantcast usa «…» donde la de CM360 dice «…» | Naming distinto: corrige el que esté mal. |
| Ad set activo sin creatividades | Asigna creatividades o pausa el ad set. |
| Asignación en pausa, la creatividad no se sirve | Activa la asignación en Quantcast si debe servir. |
| Creatividad sin tag de CM360 reconocible | La creatividad no lleva el tag de CM360: vuelve a subirla con el tag correcto. |
| El placement … no existe en CM360 o no es accesible | ID mal copiado o de otro anunciante. |
| Placement de otra campaña asignado en esta campaña de Quantcast | Quita esa creatividad. |
| El placement está archivado en CM360 pero sigue asignado en Quantcast | Desasígnalo en Quantcast. |
| El nombre en Quantcast no coincide con el de CM360 | Renombra en Quantcast (o usa [Quantcast Nativa · Actualizar existentes](../09-quantcast-nativa/quantcast-nativa.md) si es nativa). |
| Estrategia distinta / Dispositivo distinto | El ad set no cuadra con el placement: revisa el montaje. |
| Placement de Quantcast en CM360 que no está asignado en ningún ad set | Falta subirlo/asignarlo en Quantcast. |
