---
id: conceptos-clave
titulo: Conceptos clave
seccion: (todas)
video: no
actualizado: 2026-12-09
---

# Conceptos clave

Lo que conviene saber antes de tocar nada. Se aplica a todas las secciones.

## Anunciante y campaña activos
En el menú lateral eliges el **CM360 Advertiser** (con buscador) y, debajo, la **Active Campaign**. Campaigns, Placements, Ads y Creatives trabajan siempre sobre esa selección. **SYNC** (junto al selector de anunciante) vuelve a leer los anunciantes de CM360 y **CREATE** (junto a la campaña) abre **Create New Campaign** (ver [Campaigns · crear una campaña](../01-campaigns/campaigns.md#tarea-crear-una-campaña)).
Abajo del menú, **CM360 Link** indica la conexión: punto verde y *Synchronized with Live API* = conectado; ámbar = todavía conectando.

## Sesión
- Arriba a la derecha ves tu nombre, tu correo y el **Profile ID** de CM360 con el que trabajas.
- El icono de salida (**Logout**) cierra la sesión. Úsalo en ordenadores compartidos.
- **Token Access** (en la pantalla de entrada) permite entrar pegando un **Manual OAuth Token** y pulsando **Apply Token**. Es solo para soporte o pruebas, cuando quien administra la app te da un token; lo normal es **Sign in with Google**. Si el token ha caducado verás «Token inválido o expirado.».

## La guía y el botón «?»
En el menú, **Guía** abre esta guía. En la cabecera de cada sección, el botón **?** abre a la derecha un panel con la guía de esa sección (texto y vídeo), para seguirla mientras trabajas. Ver [Usar la guía](../10-guia/guia.md).

## Borradores y «Push to CM360»
En **Campaigns, Placements y Ads** los cambios no se guardan en CM360 al momento: quedan como **borrador** en la app (verás el aviso «Draft … prepared»).
Para publicarlos, selecciona las filas y pulsa **Push to CM360 (n)**. Hasta entonces, CM360 no ha cambiado.
En **Creatives → Edit** pasa lo mismo: **Apply** deja el borrador y **Publish n to CM360** lo publica.

Las secciones **Traficar desde carpeta** y **Quantcast Nativa** no usan borradores: enseñan un plan y, al confirmar, ejecutan directamente.

## Bulk actions
Las tablas de Campaigns, Placements y Ads tienen un menú **Bulk actions** que actúa sobre las filas seleccionadas.

### Bulk naming
Disponible en Campaigns, Placements y Ads. Abre la **Bulk Naming Tool**: eliges cómo cambiar el nombre y ves, por fila, **Current Name** → **New Name** (o *NO CHANGE*). El cambio queda en borrador hasta el **Push to CM360**.

## Ads estándar y Default Ads
- **Ad estándar**: el que sirve normalmente en el placement, con sus creatividades en rotación y, si quieres, con fechas por creatividad.
- **Default Ad**: el que CM360 sirve cuando no hay otro Ad que servir. Las fechas por creatividad **no** se aplican a los Default Ads.
Muchas opciones te preguntan si las creatividades nuevas **sustituyen a las actuales** o **se añaden en rotación**: la primera quita las que había; la segunda las deja y añade las nuevas.

## Nomenclatura
La app lee mucha información del **nombre**:
- **País**: el prefijo de la campaña (`ae-es`, `ae-fr`…) y el nombre de la carpeta de Drive (España, Francia, RD, USA…).
- **Site** y **tamaño** de un placement: `…_dv360_desktop_gen_300x250`.
- **Estrategia**: `_prs_` (prospecting) o `_rtg_` (retargeting).
- **Brand day / week**: `bd` / `bw` y el lado `izq` / `dch`.
Si un nombre está mal escrito, la app no puede emparejar las cosas: lo primero que revisar cuando algo «no encaja».

Placements con `_kpi361_` u otra variante incorrecta: Placements y Ads muestran un aviso con **Corregir en CM360**, que los cambia a `kpi360`.

## Pestañas antiguas
Si se publica una versión nueva de la app mientras tienes una pestaña abierta, al ejecutar verás **«Hay una versión nueva de la app publicada y esta pestaña usa la anterior…»**. Recarga (F5) y repite: no se ha tocado nada en CM360.

## Notificaciones
Abajo a la derecha aparecen avisos de progreso, éxito o error. Si algo falla, el aviso explica el motivo; en Creatives tienes además la **Guía de Errores CM360**, que traduce los errores técnicos.
