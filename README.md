# Casa de Miau

App educativa familiar y gratuita para avanzar en lectura y escritura con juegos cortos. La guía es Miau, una gatita calicó. Ninguna pantalla infantil requiere saber leer.

| | |
|---|---|
| ![Mapa de juegos](docs/capturas/2-mapa.webp) | ![Juego de rimas](docs/capturas/3-rimas.webp) |
| ![Trazado con el dedo](docs/capturas/7-trazo.webp) | ![La casa](docs/capturas/11-comprado.webp) |

*Las capturas usan datos ficticios.*

## Qué incluye hoy (fase 1)
- Dos perfiles, cada uno con sus puntos y su casa.
- 15 ejercicios de Lenguajes: rimas, sonido inicial y trazado.
- 20 ejercicios de números del 1 al 10: contar tocando y trazar.
- Tres objetos para decorar.
- Uso sin internet después de la primera carga completa.
- Respaldo del progreso en un archivo.

## Privacidad
El progreso se queda en la tableta. No hay cuentas, anuncios, compras, analítica ni servidor. La app publicada solo puede conectarse a su propio sitio.

## Instalar en una tableta Android
1. Abre la página de la app en Chrome, con internet.
2. Espera a que el botón **Adultos** diga «✓ Lista sin internet».
3. En el menú ⋮ de Chrome elige **Agregar a pantalla principal** o **Instalar app**.

Desinstalar la app o borrar los datos de Chrome elimina el progreso: antes crea un respaldo en **Adultos**.

## Desarrollo
Requiere Node 22.18 o posterior.

```sh
npm ci
npm run preparar   # valida el contenido, optimiza imágenes y descarga las fotos aprobadas
npm run dev
npm test
npm run build && npm run e2e
```

- El contenido está en `contenido/*.json` y se valida antes de compilar.
- **Fotos:** `npm run fotos:buscar` consulta Openverse y `npm run revision` crea una página para elegir. Ninguna foto entra sin aprobación humana.
- **Audios:** se generan con `scripts/audio/generar.py`. Publicar está bloqueado mientras haya fonemas sin aprobar.
- El [diseño](docs/superpowers/specs/2026-12-31-casa-de-miau-design.md) explica las reglas de puntos y de guardado.

## Licencias y créditos
Código MIT; contenido CC BY 4.0; ilustraciones CC BY-NC-SA 4.0. Detalles en [LICENCIAS.md](LICENCIAS.md).
