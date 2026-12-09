---
id: traficar-completar
titulo: "Traficar desde carpeta · Completar Ads y Default Ads"
seccion: TrafficFolder
video: /guia/03-traficar-completar-ads.mp4
duracion: 4 min
actualizado: 2026-12-09
---

# Traficar desde carpeta · Completar Ads y Default Ads

## Cuándo usarlo
Los **placements ya existen** pero faltan Ads, Default Ads o ambos (por ejemplo, alguien creó los placements y no los traficó). Funciona como el Batch Upload de Creatives: sube las creatividades, **crea los Ads que falten** y actualiza los que ya hay. Además permite poner la **landing de tracking** y **fechas por creatividad**.

## Antes de empezar
- El **enlace de la carpeta de Drive** (una subcarpeta por país).
- Opcional: los **archivos de tracking (.xlsx)** con la «URL de clic (por redirección)» de cada soporte y país. Si están dentro de la carpeta de Drive se leen solos.
- Opcional: las **fechas** de cada creatividad, si no van durante toda la campaña.

## Paso a paso

### 1. Lee la carpeta y elige el modo
**Texto:** En **Traficar desde carpeta**, pega el enlace, pulsa **Leer carpeta** y elige **Completar Ads y Default Ads**.
**Voz:** «Pega el enlace, pulsa Leer carpeta y elige Completar Ads y Default Ads.»
**Pantalla:** pegar «Ocaso Seguros · Hogar Primavera 2027» → Leer carpeta → Completar Ads y Default Ads.

### 2. Configura los nombres y los Ads
**Texto:**
- **Prefix / Suffix / Añadir fecha**: cómo se llamarán las creatividades. Debajo ves un **Ejemplo**.
- **Ads estándar existentes**: las creatividades *se añaden en rotación* o *sustituyen a las actuales*.
- **Poner como Default** y **Crear Default Ads donde falten**: márcalos para que los Default Ads también queden traficados; elige si sus creatividades sustituyen o se añaden.
**Voz:** «Arriba defines cómo se llamarán las creatividades, con prefijo, sufijo y fecha. Luego eliges si sustituyen o se añaden en los Ads que ya existen, y si también se ponen como Default, creando los Default Ads que falten.»
**Pantalla:** escribir un prefijo → resaltar el Ejemplo → marcar Poner como Default y Crear Default Ads donde falten.

### 3. Sube los archivos de tracking (opcional)
**Texto:** En **Landings**, pulsa **Subir archivos de tracking (.xlsx)**. Puedes subir varios a la vez (uno por soporte). La app indica cuántas URLs, soportes y países ha leído. Las creatividades **nuevas** llevarán esa landing; las que ya están en rotación conservan la suya. El formato .xls antiguo no se admite: guárdalo como .xlsx.
**Voz:** «Si tienes los archivos de tracking, súbelos aquí. Las creatividades nuevas llevarán la URL de clic de su soporte y país.»
**Pantalla:** subir `tracking-demo-ES.xlsx` → resaltar «1 archivo · N URLs · soportes…».

### 4. Elige la campaña, los sites y los placements
**Texto:** Elige la campaña en el bloque del país. Aparecen los **Sites** de sus placements activos: desmarca los que no quieras traficar. Con **Elegir placements** puedes buscar por nombre y quedarte solo con algunos; **Volver a todos** deshace la selección.
**Voz:** «Elige la campaña. Si solo quieres traficar algunos sites o algunos placements, desmárcalos o usa el buscador de placements.»
**Pantalla:** elegir `oc-es_kpi360_hogar-primavera_dis` → resaltar Sites → Elegir placements → buscar «300x250» → Volver a todos.

### 5. Pon fechas a las creatividades (opcional)
**Texto:** En **Fechas de las creatividades**, deja vacío para que duren lo que el Ad, o pon **Inicio** y **Fin** por creatividad. Con **Todas:** y **Aplicar** pones las mismas fechas a todas; **Quitar fechas** las borra. Las fechas solo se aplican a los Ads estándar; los Default Ads no se programan.
**Voz:** «Si una creatividad no va toda la campaña, ponle fecha de inicio y de fin. Vacío significa mientras dure el Ad.»
**Pantalla:** poner fecha de fin a una creatividad → resaltar la fila.

### 6. Revisa el plan
**Texto:** Las tarjetas resumen **Ads a crear**, **Ads a actualizar**, **Default Ads crear / actualizar**, **Placements sin creatividad** y, si hay tracking, **Ads con landing de tracking**. En la tabla, por placement: qué creatividades recibe y qué se hace con su **Ad estándar** y su **Default Ad** (*Crear*, *Actualizar*, *Actualizar y activar* si el Ad estaba inactivo, *Sin Default*).
**Voz:** «Revisa el plan. Para cada placement verás si su Ad se crea, se actualiza o se reactiva, y lo mismo con el Default Ad.»
**Pantalla:** resaltar las tarjetas → columnas Ad estándar y Default Ad → columna Landing.

### 7. Completa
**Texto:** Pulsa **Completar en CM360…**, lee el resumen y **Confirmar y ejecutar**. No cierres la pestaña hasta **Terminado**.
**Voz:** «Pulsa Completar en CM360, revisa el resumen y confirma. Espera a que ponga Terminado.»
**Pantalla:** Completar en CM360… → Confirmar y ejecutar → «Terminado».

## Cómo comprobar que ha ido bien
- Panel final con **Creatividades** y **Ads** en x/x ok.
- En **Ads**, filtra por la campaña: cada placement tiene su Ad estándar y su Default Ad, y las creatividades llevan la landing del tracking.

## Errores frecuentes
- **«La fecha de fin es anterior a la de inicio.»** La fila se marca en rojo: corrige las fechas.
- **«Sus fechas quedan fuera de la campaña.»** Pon fechas dentro del periodo de la campaña.
- **«El Ad … también sirve N placements que no has elegido…»** Ese Ad comparte placements que has dejado fuera; al tocarlo también les llegan las creatividades. Revisa si es lo que quieres.
- **«Elige al menos un site para traficar.»** Has desmarcado todos los sites.
- **«El formato .xls antiguo no se admite.»** Abre el tracking en Excel y guárdalo como .xlsx.
- **Tracking con avisos.** Pulsa el enlace de avisos: suelen ser filas sin soporte o sin país.
