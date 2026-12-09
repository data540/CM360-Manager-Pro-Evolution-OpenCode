---
id: quantcast-nativa
titulo: Quantcast Nativa
seccion: QuantcastNative
video: /guia/05-quantcast-nativa.mp4
duracion: 4 min
actualizado: 2026-12-09
---

# Quantcast Nativa

## Cuándo usarlo
Para **crear creatividades nativas en Quantcast** a partir de los tags de CM360 y asociarlas a su ad set, sin hacerlo a mano en Quantcast. También sirve para **actualizar** creatividades nativas que ya existen (título, descripción, landing, pixel o idioma).

## Antes de empezar
- El **archivo de tags de CM360** (CSV o XLSX) con las columnas **Placement Name**, **Click Tag**, **Impression Tag (image)**, **Title** y **Description**. Title y Description se añaden a mano al export de CM360.
- Límites: Title hasta 100 caracteres, Description hasta 300, Advertiser hasta 30.
- La **carpeta de Drive con las imágenes**: JPEG, PNG o GIF, de **1000x600** y menos de 5 MB.
- Los nombres de placement deben llevar `_prs_` o `_rtg_`: de ahí se saca la campaña de Quantcast.
- Usuario de Quantcast.

## Paso a paso

### 1. Conecta con Quantcast
**Texto:** En **Quantcast Nativa**, revisa **Account ID Quantcast** y **Advertiser** y pulsa **Conectar con Quantcast**. Se abre un navegador en la nube dentro de la app: si ves el login de Quantcast, inicia sesión ahí dentro. Se recuerda para la próxima vez.
**Voz:** «Entra en Quantcast Nativa y pulsa Conectar con Quantcast. Si te pide iniciar sesión, hazlo en la ventana que aparece dentro de la app. Solo hace falta la primera vez.»
**Pantalla:** menú → Quantcast Nativa → resaltar el estado de la sesión (en la demo ya está conectada: «Sesión de Quantcast guardada» / «Renovar sesión»).

### 2. Elige «Subir nuevas creatividades»
**Texto:** Deja seleccionado **Subir nuevas creatividades**. (Para cambiar textos de creatividades que ya existen, usa **Actualizar existentes**: ver el final de la guía.)
**Voz:** «Deja seleccionado Subir nuevas creatividades.»
**Pantalla:** resaltar el selector.

### 3. Carga el archivo de tags
**Texto:** En **1. Archivo de tags de CM360**, elige el CSV o XLSX. La app indica cuántas filas ha leído y, en rojo, si falta alguna columna.
**Voz:** «En el paso uno, carga el archivo de tags de CM360 con el título y la descripción.»
**Pantalla:** cargar `nativa-black-friday-ES.csv` → «N fila(s)».

### 4. Lee las imágenes de Drive
**Texto:** En **2. Imágenes (Drive, 1000x600)**, pega el enlace de la carpeta y pulsa **Leer**. Las imágenes que no cumplen salen en rojo y no se pueden marcar. La app detecta el **país de la carpeta** y, con él, el idioma. Si hay varias imágenes, se crea una creatividad por imagen y placement (_v1, _v2…).
**Voz:** «En el paso dos, pega la carpeta de imágenes y pulsa Leer. Tienen que medir mil por seiscientos. Si alguna sale en rojo, no se usará.»
**Pantalla:** pegar la carpeta de nativa Black Friday → Leer → resaltar la lista.

### 5. Busca las campañas y revisa el plan
**Texto:** En **3. Plan**, pulsa **Buscar campañas en Quantcast**. Para cada fila la app propone **Idioma**, **Campaña Quantcast** y **Ad set**; lo que elige sola aparece como **«auto · revisa»**: compruébalo. El **Estado** debe decir **Lista**. Si marcas **Sustituir las creatividades actuales del ad set**, las que hay ahora dejan de servir.
**Voz:** «Pulsa Buscar campañas en Quantcast. La app propone la campaña y el ad set de cada fila. Lo que pone auto revisa, compruébalo. Cada fila tiene que estar en estado Lista.»
**Pantalla:** Buscar campañas en Quantcast → resaltar «auto · revisa» → columna Estado.

### 6. Haz una prueba
**Texto:** Pulsa **Prueba (rellena sin guardar)**: el navegador rellena los formularios de Quantcast pero no guarda nada. Sirve para ver que todo encaja. Cada paso tiene un enlace **captura**.
**Voz:** «Antes de subir, haz una prueba. Rellena todo en Quantcast sin guardar, y puedes ver una captura de cada paso.»
**Pantalla:** Prueba → ejecución → abrir una captura.

### 7. Sube y asocia
**Texto:** Pulsa **Subir y asociar en Quantcast** y confirma el aviso (cuántas creatividades se crean y cuántos ad sets se editan). Sigue el progreso en **Ejecución**; puedes **Detener** si algo va mal.
**Voz:** «Si la prueba ha ido bien, pulsa Subir y asociar en Quantcast y confirma. Espera a que la ejecución ponga terminada.»
**Pantalla:** Subir y asociar → aceptar → «Ejecución · terminada».

### Actualizar creatividades existentes
**Texto:** Elige **Actualizar existentes**, carga el archivo y pulsa **Buscar campañas en Quantcast**. En **4. Cambios detectados** ves, por creatividad, el valor **Ahora en Quantcast** y el **Nuevo (archivo)**; solo se edita lo que es distinto. Haz **Prueba (cambia sin guardar)** y luego **Aplicar cambios en Quantcast**.
**Voz:** «Para corregir textos de creatividades ya subidas, usa Actualizar existentes. La app compara el archivo con Quantcast y solo cambia lo que es distinto.»
**Pantalla:** Actualizar existentes → resaltar la tabla de cambios.

### Ver y cerrar el navegador en la nube
Mientras trabaja, el bloque **Navegador en la nube (en directo)** enseña lo que hace en Quantcast. Se abre un navegador por paso y puedes intervenir haciendo clic dentro (por ejemplo, para iniciar sesión). Al terminar, pulsa **Desconectar** para cerrarlo; la sesión de Quantcast sigue guardada para la próxima vez.

## Cómo comprobar que ha ido bien
- **Ejecución · terminada** y todos los pasos en verde.
- En Quantcast, el ad set tiene las creatividades nuevas asociadas (la app enseña cuántas hay asignadas ahora al volver a buscar).

## Errores frecuentes
- **«Falta la columna «Title»»** (o Description, Click Tag, Impression Tag): el archivo no trae esa columna con ese nombre.
- **«El nombre no lleva _prs_ ni _rtg_: no se puede sacar la campaña.»** El placement no sigue la nomenclatura; elige la campaña a mano o corrige el nombre.
- **«Mide …, no 1000x600.»** / **«Pesa más de 5 MB.»** / **«Solo se admiten JPEG, PNG o GIF.»** Pide la imagen correcta a creatividad.
- **«Elige el idioma.» / «Elige la campaña de Quantcast.» / «Elige el ad set.»** Completa esa columna en la fila.
- **«No se completó el inicio de sesión en Quantcast…»** Vuelve a pulsar **Conectar con Quantcast** e inicia sesión en la ventana de dentro.
- **«Ya está asignada en el ad set.»** Esa creatividad ya estaba; no hace falta subirla.
