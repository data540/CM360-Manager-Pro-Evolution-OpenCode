---
id: creatives
titulo: Creatives
seccion: Creatives
video: /guia/04-creatives.mp4
actualizado: 2026-12-09
---

# Creatives

## Para qué sirve
Todo lo relacionado con creatividades del anunciante: subirlas y asignarlas a Ads, editarlas en masa (nombre, fechas, landing), desasignarlas y copiarlas a otro anunciante.

## Qué ves en pantalla
- Filtros en cascada: **Campaign**, **Site**, **Placement** y **Ad**, con **Cargar** y un botón para limpiar filtros.
- Vista **cuadrícula** o **lista**. Cada creatividad tiene **Copy name**, **View in CM360** y su estado de asignaciones.
- Botones: **Batch Upload**, **Edit (n)**, **Unassign (n)** y el menú **Upload** (**Add from advertiser**, **Upload one creative**).
- **Guía de Errores CM360**: traduce los errores técnicos de CM360.

## Tarea: ver las creatividades de una campaña
1. Elige **Campaign** (y si quieres Site, Placement o Ad).
2. Pulsa **Cargar**. Verás **«N creatividades cargadas»** y cuántos Ads coinciden con el filtro.

## Tarea: subir creatividades con Batch Upload
**Cuándo usarlo:** tienes los archivos en tu ordenador (no en una carpeta de Drive) y quieres subirlos y asignarlos por tamaño. Si vienen en Drive por países, usa [Traficar desde carpeta](../08-traficar-desde-carpeta/README.md).

1. Pulsa **Batch Upload** y elige los archivos.
2. En **Destination Context**, elige anunciante y campaña.
3. **Naming Convention**: prefijo, sufijo, **Append current date (DDMMYYYY)**; revisa **Final names preview**. Los **Sites** elegidos entran en el nombre y limitan a qué Ads se asigna.
4. **Ad Assignment**:
   - **Auto-match by size** (lo normal): cada archivo va a los Ads de su tamaño. Si un placement solo tiene Default Ad, se crea un Ad estándar con el nombre del placement.
   - **Assign all to one Ad**, **Upload only** o **No ad assignment**.
5. **Assignment Mode**: **Add (keep existing creatives)** o **Replace (overwrite current creatives in Ad)**.
6. Opcional: **Poner como Default** (y crear los Default Ads que falten). Si hay varios juegos del mismo tamaño, te pedirá cuál va al Default.
7. Continúa. En cada archivo puedes revisar los Ads (**Review Ads for file**) o **Skip this file**.
8. Al terminar, el **Batch Upload Report** separa **Uploaded & Assigned**, **Assignment Skipped** y **Upload Failed**.

**Errores frecuentes:**
- **«Filename size and real file dimensions differ. Using real dimensions.»** El nombre dice un tamaño y el archivo mide otro: se usa el real.
- **«Default Ad cannot be selected»** Los Default Ads (en gris) no se eligen como destino directo.
- **«Replace mode will overwrite current creative assignments…»** Confirma solo si quieres quitar las actuales.

## Tarea: editar creatividades en masa (Edit)
**Cuándo usarlo:** cambiar nombre, fechas o landing de muchas creatividades a la vez (por ejemplo, 2025 → 2026 en todos los nombres).

1. Selecciona las creatividades y pulsa **Edit (n)** (o abre el panel y busca la campaña, filtra por nombre, Site o tamaño y selecciona filas).
2. Activa solo los campos que quieres cambiar:
   - **Name**: **Find & Replace**, **Prefix** o **Suffix**. Ves la vista previa.
   - **Start date / Start time** y **End date**: se aplican a la creatividad dentro de cada Ad estándar al que está asignada; el resto del Ad conserva sus fechas. Los Default Ads no se programan.
   - **Landing page**: por **Site**; elige **De la lista** o **URL manual**. Los Sites no marcados conservan su landing.
3. Pulsa **Apply to n rows** (queda en borrador).
4. Pulsa **Publish n to CM360**.

**Cómo comprobar:** el aviso **Published n creatives**. Si dice **failed n**, revisa el detalle.
**Errores frecuentes:** **No changes to publish — Apply field changes first.** Pulsa Apply antes de Publish.

## Tarea: desasignar creatividades (Unassign)
**Cuándo usarlo:** quitar creatividades de sus Ads (fin de una pieza, cambio de creatividad).

1. Carga la campaña y, si quieres limitarlo, filtra por **Site** o **Placement**: el Unassign **respeta los filtros** y solo toca los Ads que coinciden.
2. Selecciona las creatividades y pulsa **Unassign (n)**.
3. Confirma el aviso (**«Unassign n creative(s) from N Ad assignment(s)?»**).
4. Espera a **«n creative(s) unassigned»**.

**Errores frecuentes:** **Unassigned with n failure(s)** — algunas asignaciones no se pudieron quitar; repite o revisa en CM360.

## Tarea: subir una sola creatividad
**Upload → Upload one creative**, elige el archivo y, si quieres, el Ad de destino.

## Tarea: copiar una creatividad de otro anunciante
**Upload → Add from advertiser**, busca la creatividad y usa **Assign to Advertiser**, **Assign to Campaign** o **Assign to Placement (Ad)**.

## Guion del vídeo
Vídeo: `/guia/04-creatives.mp4` · 4 min · demo: Ocaso Seguros → `oc-es_kpi360_hogar-invierno_dis`.

### Escena 1 — Cargar creatividades
**Voz:** «En Creatives ves las creatividades del anunciante. Elige la campaña y, si quieres, el site, el placement o el Ad, y pulsa Cargar.»
**Pantalla:** menú → Creatives → Campaign «hogar-invierno» → Cargar → resaltar «N creatividades cargadas».

### Escena 2 — Batch Upload
**Voz:** «Para subir archivos desde tu ordenador, usa Batch Upload. Eliges el destino, cómo se llamarán, y la app los asigna a los Ads de su mismo tamaño.»
**Pantalla:** Batch Upload → elegir los 5 banners estándar de `samples/ocaso/…Hogar Primavera 2027/España` → Destination Context → Naming Convention (prefijo «OC_») → Auto-match by size → Add (keep existing creatives).

### Escena 3 — Informe de subida
**Voz:** «Al terminar, el informe separa lo que se ha subido y asignado, lo que no se ha asignado y lo que ha fallado.»
**Pantalla:** continuar → Batch Upload Report.

### Escena 4 — Editar en masa
**Voz:** «Para cambiar muchas creatividades a la vez, selecciónalas y pulsa Edit. Activa solo los campos que quieras cambiar, por ejemplo buscar y reemplazar en el nombre. Apply deja el cambio en borrador y Publish lo sube a CM360.»
**Pantalla:** seleccionar 3 → Edit → Name → Find & Replace «2026» → «2027» → Apply → Publish to CM360.

### Escena 5 — Unassign
**Voz:** «Para quitar creatividades de sus Ads, filtra por site o placement si quieres limitarlo, selecciónalas y pulsa Unassign. Solo se tocan los Ads que coinciden con el filtro.»
**Pantalla:** enseñar el filtro Site → Cargar → seleccionar 2 de las creatividades recién subidas → Unassign → confirmar → aviso final.
