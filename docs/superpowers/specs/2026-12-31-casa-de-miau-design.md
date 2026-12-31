# Casa de Miau: diseño

**Propósito.** PWA familiar y gratuita para avanzar en lectura y escritura con sesiones cortas. Los puntos reflejan aprendizaje, no toques en la pantalla. La guía es Miau, una gatita calicó original.

**No es.** Una red social, un ranking ni un juego con vidas, cronómetro, azar, anuncios, compras o cuentas.

## Restricciones
- Ninguna pantalla infantil requiere leer: instrucciones, opciones y resultados tienen audio repetible.
- 100 % usable sin internet después de la primera carga completa.
- Progreso solo en la tableta (IndexedDB). Las actualizaciones no lo borran.
- Zonas táctiles de 128 px CSS como mínimo. Animación solo como retroalimentación, con `transform` y `opacity`.
- Miau nunca pasa de 200 px CSS de alto.
- Se prueba en 1280x800, 1280x854, sus versiones verticales 960x600 y 416x873. En un celular los botones miden al menos 92 px.
- En este repositorio se habla de «Perfil 1», «Perfil 2» y niveles. Ningún dato real.

## Enfoques considerados
| Tema | Elegido | Descartado y por qué |
|---|---|---|
| Progreso | Historial de eventos que solo crece | Guardar totales: al unir dos tabletas se pierden o duplican puntos |
| Voz | Kokoro-82M `ef_dora` (Apache 2.0), audios incluidos | Voz del sistema: cambia en cada tableta. Piper `es_MX-ald`: el reconocimiento de voz falló en la mayoría de las palabras |
| Fotos | Openverse con aprobación manual | Pexels: la entrega de claves nuevas está en pausa (consultado el 2026-12-31) |

## Reglas
- 10 puntos al primer intento, 6 al segundo y 3 con pista (tras dos fallos). Trazo completado: 10.
- Cada ejercicio da puntos una vez al día; repetirlo es repaso.
- Estrellas: 3 con 80 % o más al primer intento, 2 con 50 %, 1 por terminar.
- Lo fallado reaparece al final de la ronda, sin pasar de 8 ejercicios.
- Total ganado: suma de puntos, nunca baja. Saldo: se obtiene recorriendo el historial por fecha.
- Al unir historiales, un objeto repetido se cobra una vez y el saldo no baja de 0.

## Juegos y niveles
- Cuatro mundos; cada juego tiene de 1 a 4 niveles. El primero siempre usa 2 opciones y los demás hasta 3.
- Un nivel se supera con 2 estrellas, o tras 3 vueltas para que nadie se atore. Con todo superado, toca el que lleva más tiempo sin jugarse.
- Ordenar y clasificar: cada dos tropiezos cuentan como un intento. Memorama: voltear de más no es un error, siempre da 10.

## Miau y la casa
- Terminar una ronda que dio puntos da una comida, distinta en cada mundo. Así conviene variar.
- El antojo cambia cada día en orden fijo, sin azar: vale 2 corazones; lo demás, 1.
- Los corazones nunca bajan y traen regalos con metas fijas. Miau no pasa hambre, no enferma y no reclama ausencias.
- Los cuartos se abren con el total ganado, no con el saldo: gastar nunca cierra una puerta.

## Fases
1. Dos perfiles, cuatro mundos por niveles, casa con cuatro cuartos, dar de comer a Miau e instalación.
2. Diagnóstico, dificultad adaptable, álbum, bloques de tiempo.
3. Zona de adultos completa, pasar progreso y revisión en ambas tabletas.

## Por revisar
- Vigencia oficial de los programas sintéticos de la SEP para 2026-2027.
- Fonemas: ninguno se da por bueno sin aprobación humana (`aprobado` en `contenido/voces.json`).
- Relación de los mundos nuevos con los programas de la SEP (`revisarSEP`).
