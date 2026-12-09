---
id: traficar-reutilizar
titulo: "Traficar desde carpeta · Reutilizar placements existentes"
seccion: TrafficFolder
video: /guia/01-traficar-reutilizar.mp4
duracion: 3 min
actualizado: 2026-12-09
---

# Traficar desde carpeta · Reutilizar placements existentes

## Cuándo usarlo
La campaña ya tiene sus placements **y sus Ads** en CM360, y solo hay que poner las creatividades nuevas que llegan en una carpeta de Drive. Es el caso más habitual: cambio de creatividades en una campaña que ya está en marcha.

## Antes de empezar
- El **enlace de la carpeta de Drive** con las creatividades, tal como llega. Puede tener **una subcarpeta por país** a cualquier nivel (España, Francia, RD, USA…): cada una se asocia sola al anunciante de su país.
- Los archivos con el **tamaño en el nombre** o en la imagen (300x250, 728x90…). Se admiten imágenes, HTML5 en .zip y vídeo.
- Saber en qué **campaña** va cada país.

## Paso a paso

### 1. Pega el enlace de la carpeta
**Texto:** Ve a **Traficar desde carpeta**, pega el enlace de la carpeta de Google Drive y pulsa **Leer carpeta**. La primera vez Google te pedirá permiso para leer Drive.
**Voz:** «Entra en Traficar desde carpeta. Pega el enlace de la carpeta de Drive tal como te ha llegado y pulsa Leer carpeta.»
**Pantalla:** menú → Traficar desde carpeta → pegar el enlace de banners de Navidad de Aero Estelar → Leer carpeta.

### 2. Revisa los países detectados
**Texto:** La app muestra un bloque por cada carpeta de país, con su anunciante y el número de archivos. Si una carpeta sale como **«País no reconocido»**, su nombre no corresponde a ningún país conocido: renómbrala en Drive (por ejemplo «España», «Francia», «RD») y vuelve a leer.
**Voz:** «Cada carpeta de país aparece como un bloque con su anunciante. Si ves País no reconocido, cambia el nombre de esa carpeta en Drive y vuelve a leerla.»
**Pantalla:** resaltar el bloque España y el bloque Alemania.

### 3. Elige el modo «Reutilizar placements existentes»
**Texto:** Arriba, en **Modo de tráfico**, deja seleccionado **Reutilizar placements existentes**. Decide dos cosas:
- **Incluir Default Ads**: márcalo si las creatividades nuevas también deben ir a los Default Ads.
- **Creatividades nuevas**: *sustituyen a las actuales* (lo normal en un cambio de creatividad) o *se añaden en rotación* (conviven con las que ya hay).
**Voz:** «Deja el modo Reutilizar placements existentes. Elige si incluyes los Default Ads y si las creatividades nuevas sustituyen a las actuales o se añaden en rotación.»
**Pantalla:** resaltar el selector de modo → marcar Incluir Default Ads → dejar «sustituyen a las actuales».

### 4. Elige la campaña de cada país
**Texto:** En cada bloque, busca y elige la campaña en el buscador **«Buscar campaña de…»**. Puedes escribir parte del nombre.
**Voz:** «En cada país, busca la campaña escribiendo parte de su nombre y elígela.»
**Pantalla:** en el bloque España, escribir «navidad» → elegir `ae-es_kpi360_navidad-canarias_dis`.

### 5. Revisa el plan
**Texto:** La app cruza los archivos con los placements activos por tamaño y enseña el plan:
- **Creatividades a subir** y **Anuncios a actualizar**.
- **Formatos extra (no se suben)**: archivos de un tamaño que no tiene ningún placement activo en la campaña.
- **Placements sin creatividad**: placements activos a los que no llega ningún archivo.
- La tabla dice, por archivo, el nombre que tendrá la creatividad y a cuántos placements y anuncios va.
Abre **avisos** para ver detalles (tamaños que no cuadran, placements sin Ad activo…).
**Voz:** «La app empareja cada archivo con los placements de su tamaño. Arriba tienes el resumen. Fíjate sobre todo en Placements sin creatividad y en los Formatos extra: son lo que no va a quedar cubierto.»
**Pantalla:** resaltar las cuatro tarjetas → la tabla → abrir «avisos».

### 6. Trafica
**Texto:** Pulsa **Traficar en CM360…**, lee el resumen (cuántas creatividades se suben y cuántos anuncios se tocan) y pulsa **Confirmar y ejecutar**. **No cierres la pestaña** hasta que ponga **Terminado**. Las creatividades que ya existan con el mismo nombre se reutilizan, no se duplican.
**Voz:** «Pulsa Traficar en CM360, lee el resumen y confirma. No cierres la pestaña hasta que ponga Terminado.»
**Pantalla:** Traficar en CM360… → resaltar el resumen → Confirmar y ejecutar → esperar a «Terminado».

## Cómo comprobar que ha ido bien
- En el panel final, **Creatividades x/x ok** y **Anuncios x/x ok**, sin «con error».
- En **Creatives** filtra por la campaña: aparecen las creatividades nuevas asignadas a sus Ads.

## Errores frecuentes
- **«La carpeta es de ES pero la campaña es de FR.»** Has elegido una campaña de otro país. Elige la del país de la carpeta.
- **«No se pudo saber el tamaño de …»** El archivo no lleva tamaño en el nombre y no se puede medir. Renómbralo con su tamaño (…_300x250).
- **«… no tiene ningún ad activo: sus creatividades no se asignarán ahí.»** El placement existe pero no tiene Ad. Usa el modo **Completar Ads y Default Ads** ([guía](completar-ads.md)).
- **«La sesión de CM360 ha caducado…»** Cierra sesión y vuelve a entrar.
- **«Hay una versión nueva de la app publicada…»** Recarga la página (F5) y vuelve a generar el plan. No se ha tocado nada en CM360.
