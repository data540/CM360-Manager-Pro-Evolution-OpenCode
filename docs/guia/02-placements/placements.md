---
id: placements
titulo: Placements
seccion: Placements
video: /guia/02-placements.mp4
actualizado: 2026-12-09
---

# Placements

## Para qué sirve
Ver, crear y editar los placements de la campaña activa, publicarlos en CM360 y agruparlos en packages.

## Qué ves en pantalla
- Buscador **Search placements in this campaign...** y filtro **Filter by Site** (con **Sync all campaign sites** para refrescar el catálogo de sites).
- Tabla con **Placement ID**, nombre, site, tamaño, tipo, estado y **Flight Dates**. Las columnas se ensanchan arrastrando (doble clic para restablecer). Por fila: **Link Creative** y **Open in CM360**.
- Botones: **Bulk actions**, **Export CSV**, **Push to CM360 (n)**, **Package** y **New Placement**.
- Si hay placements con `kpi36x` mal escrito, un aviso con **Corregir en CM360**.

## Tarea: crear placements (New Placement)
**Cuándo usarlo:** quieres crear placements sin subir creatividades todavía. (Si también tienes las creatividades, usa [Traficar desde carpeta · Crear desde cero](../08-traficar-desde-carpeta/crear-desde-cero.md).)

1. Con la campaña activa elegida, pulsa **New Placement**.
2. Elige el modo:
   - **Plain Text Import** (lo habitual): pega un nombre de placement por línea. El **site** y el **tamaño** se leen del nombre: la app busca en el nombre una palabra del **Site Catalog** o del **Tech Catalog** (por ejemplo `dv360`). Si no la encuentra, elige el site a mano en **CM360 Site Mapping**.
   - **Taxonomy Builder**: construye el nombre campo a campo (ISO país, campaña, site, formato…).
3. Revisa **Naming Preview**, la **Compatibility** (Display, Display Interstitial, In-Stream Video…) y el **Batch Summary**.
4. Crea. Las líneas sin tamaño o sin site reconocido **se quedan en el cuadro de texto** para que las corrijas.
5. Los placements nuevos quedan en la tabla: selecciónalos y pulsa **Push to CM360 (n)**.

**Errores frecuentes:**
- **«No valid plain-text placements detected…»** Cada línea necesita un tamaño (728x90) y un site que exista en CM360.
- **«N lines could not be created (missing size or unresolved CM360 site)»** Corrige esas líneas, que siguen en el cuadro.

## Tarea: cambiar estado, duplicar o renombrar en masa
1. Selecciona los placements.
2. **Bulk actions**:
   - **Set status**: Active, Paused, Draft o Completed.
   - **Duplicate**: crea copias como borrador.
   - **Add placement ID**: añade el ID del placement al final del nombre.
   - **Bulk naming**: ver [Bulk naming](../00-inicio/conceptos-clave.md#bulk-naming).
   - **Delete selected**: quita los borradores seleccionados.
3. **Push to CM360 (n)** para publicar.

## Tarea: asignar una creatividad a un placement (Link Creative)
En la fila del placement, **Link Creative** → busca la creatividad → elígela. La app crea un Ad y lo asigna (**Creative Linked!**).

## Tarea: crear un package
**Cuándo usarlo:** varios placements del mismo site deben compartir coste y fechas.
1. Filtra por un site (**Filter by Site**) y selecciona sus placements.
2. Pulsa **Package**.
3. Rellena **Package name**, **Start date**, **End date** y **Cost structure** (CPM, vCPM, CPC, CPA, Flat rate…). Opcional: **Cap cost**, **Automatic flighting** (CM360 calcula los flights) o flights manuales.
4. Confirma. Si algún placement no se pudo asignar, se indica en **No se pudieron asignar**.

**Errores frecuentes:** el botón **Package** está desactivado si no hay campaña, si no has filtrado por un site o si no hay placements de ese site.

## Tarea: exportar
**Export CSV** descarga los placements de la tabla.

## Guion del vídeo
Vídeo: `/guia/02-placements.mp4` · 3 min · demo: Ocaso Seguros → `oc-es_kpi360_decesos-primavera_dis` (sin placements).

### Escena 1 — La tabla
**Voz:** «En Placements ves los placements de la campaña activa. Puedes buscar por nombre o filtrar por site.»
**Pantalla:** menú → Placements → campaña activa «hogar-invierno» → buscar «300x250» → Filter by Site.

### Escena 2 — New Placement
**Voz:** «Para crear placements, pulsa New Placement y pega los nombres, uno por línea. La app saca el site y el tamaño de cada nombre.»
**Pantalla:** cambiar a «decesos-primavera» → New Placement → Plain Text Import → pegar 3 nombres → Naming Preview.

### Escena 3 — Borrador y Push to CM360
**Voz:** «Los placements nuevos quedan como borrador. Selecciónalos y pulsa Push to CM360 para crearlos de verdad.»
**Pantalla:** crear → seleccionar las filas nuevas → Push to CM360 → aviso «Publish Successful».

### Escena 4 — Bulk actions
**Voz:** «Con Bulk actions cambias el estado, duplicas, añades el ID al nombre o renombras muchos placements a la vez. Recuerda publicar con Push to CM360.»
**Pantalla:** seleccionar 2 → Bulk actions → resaltar Set status / Duplicate / Add placement ID / Bulk naming.
