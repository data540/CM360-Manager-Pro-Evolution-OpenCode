---
id: traficar-crear
titulo: "Traficar desde carpeta · Crear desde cero"
seccion: TrafficFolder
video: /guia/02-traficar-crear-desde-cero.mp4
duracion: 3 min
actualizado: 2026-12-09
---

# Traficar desde carpeta · Crear desde cero

## Cuándo usarlo
La campaña existe en CM360 pero **todavía no tiene placements**. La app crea los placements a partir de sus nombres, sube las creatividades y genera los Default Ads.

## Antes de empezar
- La **campaña creada** en CM360.
- El **enlace de la carpeta de Drive** con las creatividades (una subcarpeta por país).
- La **lista de nombres de placement** que hay que crear, uno por línea, con la nomenclatura de la casa. De cada nombre se sacan el **site** (dv360, quantcast, seedtag…) y el **tamaño** (…_300x250), así que tienen que venir bien escritos.

## Paso a paso

### 1. Lee la carpeta y elige el modo
**Texto:** En **Traficar desde carpeta**, pega el enlace, pulsa **Leer carpeta** y, en **Modo de tráfico**, elige **Crear desde cero**.
**Voz:** «Pega el enlace de la carpeta, pulsa Leer carpeta y elige el modo Crear desde cero.»
**Pantalla:** pegar el enlace de «Ocaso Seguros · Decesos Primavera 2027» → Leer carpeta → Crear desde cero.

### 2. Elige la campaña
**Texto:** En el bloque del país, busca y elige la campaña vacía.
**Voz:** «Elige la campaña en la que vas a crear los placements.»
**Pantalla:** buscar «decesos-primavera» → elegir `oc-es_kpi360_decesos-primavera_dis`.

### 3. Pega los nombres de los placements
**Texto:** En **Nombres de placements a crear (uno por línea)** pega la lista. Debajo verás cuántos placements se han detectado. Si alguno sale **«sin site reconocido»**, el site de su nombre no existe en CM360 para ese anunciante: corrige el nombre.
**Voz:** «Pega la lista de nombres de placement, uno por línea. La app saca de cada nombre el site y el tamaño. Si alguno sale sin site reconocido, revisa cómo está escrito.»
**Pantalla:** pegar los 7 nombres del README de la demo → resaltar «7 placements detectados».

### 4. Decide los Default Ads
**Texto:** **Crear Default Ads** viene marcado. Si hay varios sites, puedes limitarlo con **Crear Default Ad solo para los sites:**. Elige también si sus creatividades *sustituyen a las actuales* o *se añaden en rotación*.
**Voz:** «Por defecto se crean los Default Ads. Si solo los quieres en algunos sites, desmarca el resto.»
**Pantalla:** resaltar la casilla y los sites (dv360, quantcast, seedtag).

### 5. Revisa el plan
**Texto:** La tabla muestra cada placement con su **formato**, su **site**, la **creatividad** que recibirá y si tendrá **Default Ad**. Los placements que dicen **«Sin archivo»** no tienen creatividad de su tamaño en la carpeta. Debajo, **Archivos sin placement** son creatividades de un tamaño que no está en la lista: no se subirán.
**Voz:** «Revisa la tabla. Cada placement tiene que tener su creatividad. Si pone Sin archivo, falta ese tamaño en la carpeta.»
**Pantalla:** resaltar las tarjetas → la tabla → una fila «Sin archivo» si la hay.

### 6. Crea
**Texto:** Pulsa **Crear en CM360 desde cero…**, revisa el resumen y **Confirmar y ejecutar**. Verás el avance en tres columnas: Placements, Creatividades y Default Ads. No cierres la pestaña hasta **Terminado**.
**Voz:** «Pulsa Crear en CM360 desde cero y confirma. Verás cómo se crean los placements, las creatividades y los Default Ads. Espera a que ponga Terminado.»
**Pantalla:** Crear en CM360 desde cero… → Confirmar y ejecutar → esperar a «Terminado».

## Cómo comprobar que ha ido bien
- Panel final con **Placements**, **Creatividades** y **Default Ads** en x/x ok.
- En **Placements**, filtra por la campaña: están los placements nuevos con su tamaño y site.

## Errores frecuentes
- **«N placements con site no reconocido en CM360. No se podrán crear.»** El site del nombre no coincide con ninguno del anunciante. Corrige el nombre (o da de alta el site en CM360) y vuelve a pegar la lista.
- **El botón «Crear en CM360 desde cero…» no aparece.** No hay ningún placement válido o ninguna creatividad encaja con sus tamaños.
- **«Sin archivo» en varios placements.** Faltan esos tamaños en la carpeta de Drive: pídelos a creatividad antes de crear, o créalos ahora y añade las creatividades después con **Completar Ads y Default Ads**.
