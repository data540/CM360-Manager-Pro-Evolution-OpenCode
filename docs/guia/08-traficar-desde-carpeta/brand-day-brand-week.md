---
id: brand-day
titulo: Brand day y brand week
seccion: TrafficFolder
video: /guia/04-brand-day-brand-week.mp4
duracion: 2 min
actualizado: 2026-12-09
---

# Brand day y brand week

## Cuándo usarlo
Cuando la campaña lleva un **brand day** (BD) o **brand week** (BW): dos placements del **mismo tamaño**, uno para cada lado de la página (izquierda y derecha, por ejemplo 456x1000). Funciona en los tres modos de Traficar desde carpeta; aquí se enseña con **Completar Ads y Default Ads**.

## Antes de empezar
Lo único importante son los **nombres**:
- **Placements**: deben llevar `bd` o `bw` (o «brand day» / «brand week») y el lado: `izq` o `dch` (también valen izquierda, izda, der, dcha, derecha…).
  Ejemplo: `…_bd_elpais_desktop_gen_izq_456x1000` y `…_bd_elpais_desktop_gen_dch_456x1000`.
- **Archivos**: deben llevar el lado en el nombre: `…_BD_izq_456x1000.png` y `…_BD_dch_456x1000.png`.

Como las dos mitades miden lo mismo, **el lado escrito en el nombre es lo único que las empareja**. Un archivo con lado nunca va a un placement sin lado, ni al revés.

## Paso a paso

### 1. Lee la carpeta y elige la campaña
**Texto:** Igual que en las otras guías: pega el enlace, **Leer carpeta**, elige el modo y la campaña.
**Voz:** «Un brand day o un brand week son dos placements del mismo tamaño, izquierda y derecha. Lee la carpeta y elige la campaña como siempre.»
**Pantalla:** carpeta «Hogar Primavera 2027» → Completar Ads y Default Ads → `oc-es_kpi360_hogar-primavera_dis`.

### 2. Comprueba el emparejamiento
**Texto:** En la tabla del plan, los placements de brand day llevan una etiqueta **BD · Izq** / **BD · Dcha** (o **BW**). Comprueba que el archivo `izq` va al placement `izq` y el `dch` al `dch`.
**Voz:** «Fíjate en la etiqueta BD izquierda y BD derecha. Cada mitad tiene que recibir su archivo.»
**Pantalla:** resaltar las dos filas BD · Izq y BD · Dcha del plan con sus archivos.

### 3. Trafica
**Texto:** Continúa con **Completar en CM360…** → **Confirmar y ejecutar**, como en [Completar Ads](completar-ads.md).
**Voz:** «Si los lados cuadran, trafica como siempre.»
**Pantalla:** Completar en CM360… → Confirmar → Terminado.

## Cómo comprobar que ha ido bien
En **Ads**, el Ad del placement `izq` lleva la creatividad `izq` y el del `dch`, la `dch`.

## Errores frecuentes
- **«No hay placements activos de 456x1000 (lado izquierdo)».** El archivo tiene lado pero el placement no lo lleva en el nombre (o al revés). Revisa que ambos digan `izq`/`dch`.
- **Las dos mitades van al mismo placement.** Ningún nombre lleva el lado: añade `izq`/`dch` a los archivos.
- **Un placement normal recibe una mitad.** El placement no lleva `bd`/`bw`: las palabras cortas como `der` solo cuentan como lado en placements de brand day.
