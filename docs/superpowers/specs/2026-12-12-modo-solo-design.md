# Juegos: modo Solo contra la computadora — Diseño (etapa 1)

Fecha: 2026-12-12 · Estado: aprobado por el usuario en la conversación

## Objetivo

Que Trivia y La Ruleta se puedan jugar aunque no haya nadie conectado, con puntos separados de los que se ganan contra personas.

Etapas siguientes, cada una con su propio diseño: 2) salas privadas con enlace, 3) Ahorcado en línea.

## Qué ve el jugador

- En `/juegos`, las tarjetas de Trivia y Ruleta tienen dos botones: **En línea** (lo de hoy) y **Solo**.
- Páginas nuevas: `/juegos/solo/trivia` y `/juegos/solo/ruleta`. Exigen sesión y la regla general aceptada.
- Se elige Fácil, Normal o Difícil. Si hay una partida a medias, se ofrece continuarla o empezar otra.
- El rival siempre se muestra como "Computadora 🤖".
- Hay una tabla "Solo" por juego, aparte de la de en línea.

## Reglas

| | Fácil | Normal | Difícil |
|---|---|---|---|
| Trivia: la computadora acierta | 45% | 65% | 85% |
| Ruleta: resuelve cuando ve | 90% de la frase | 75% | 60% |
| Puntos de la tabla Solo | x1 | x2 | x3 |

- **Trivia:** 10 preguntas de 15 s del nivel elegido; puntos por rapidez con la fórmula de en línea. El tiempo lo mide el servidor. Entre preguntas no corre el reloj.
- **Ruleta:** 3 rondas, por turnos y sin reloj; mismas casillas, costo de vocal y premio por resolver que en línea. La computadora escoge letras por su frecuencia en español, nunca mirando la frase.
- El marcador de la partida se muestra sin multiplicar, para que el duelo sea parejo. El multiplicador se aplica al sumar a la tabla Solo.
- Suma al terminar, ganes o pierdas. Una partida a medias no suma.
- **Liga:** al terminar, la mitad de lo que daría en línea, redondeada hacia abajo, con máximo de 10 por partida. Usa las claves `trivia` y `ruleta`, así el tope diario de 40 por juego se comparte con en línea.
- Campeones de la semana, Ahorcado y Palabra del Día no cambian.

## Banco de preguntas

Una partida en línea se cierra si sus jugadores ya vieron todo el banco (unas 300 preguntas). Por eso el modo Solo **no** escribe en `trivia_vistas`: recuerda sus preguntas en `solo_partidas.preguntas`. Evita las vistas en línea y en Solo; cuando se acaban, repite las menos recientes. Costo aceptado: en línea puede salir una pregunta que la persona ya vio en Solo.

La Ruleta tiene 33 frases, unas 11 partidas sin repetir. Conviene agregar más.

## Por dentro

- `solo_partidas` (0088): una fila por partida con el estado en JSON. RLS sin políticas y sin permisos para anon/authenticated, porque el estado guarda la respuesta y la frase. Índice único: una partida en curso por persona y juego. `version` evita que dos toques a la vez se pisen.
- Vista `solo_tabla_posiciones`, que solo lee el servidor.
- No se tocan las salas, la sala de espera, `tabla_posiciones` ni los campeones.
- `src/lib/juegos/solo/`: `config`, `tipos`, `trivia-logica` y `ruleta-logica` (puras, con el azar como parámetro), `partidas.server` (base de datos), `trivia.server`, `ruleta.server`, `tabla.server`.
- `POST /api/juegos/solo/trivia` y `/ruleta` reciben `{ accion, ... }` y devuelven solo el estado público.

## Errores

- Toque doble o dos pestañas: 409 y aviso de recargar la página; la jugada que ganó no se pierde.
- Fallo de red: mensaje y botón para reintentar; al recargar la partida sigue donde iba.
- Sin la migración 0088: `/juegos` sigue funcionando, con la tabla Solo vacía.

## Pruebas

1. Lógica pura: puntos, multiplicador, mitad de la Liga, turnos, bancarrota, vocales, resolver, y partidas completas simuladas que siempre terminan.
2. Que el estado público nunca lleve la respuesta ni la frase antes de tiempo.
3. `next build` y prueba en pantalla de computadora y teléfono.
4. Con la migración aplicada: una partida real de cada juego y verificar tabla, Liga y que en línea no cambió.
