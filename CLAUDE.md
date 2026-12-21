# Correr (repo Carrera-virtual)

> Archivo de instrucciones para Claude (y para cualquiera que trabaje en este repo). Se lee solo al arrancar una conversación con este repo. Si algo de acá deja de ser cierto, actualizalo en el mismo cambio.


Correr en cinta, pista, sendero o al aire libre: pulso y cadencia por BLE (HRM-Pro+, Polar H7), GPS, zonas y VMA, previsión de carrera, fantasma, carrera virtual, TCX, retos y la animación del corredor desde atrás, con su Editor.

## Lo propio de este repo

- Versión visible: `<span class="ver">vNNN</span>`, con historial en un comentario. Seguir ese formato.
- Lo pesado va en IndexedDB `correr_almacen`. En localStorage queda `correr_sesiones` como resumen sin muestras (`_resumen:true`), porque Mi plan lo lee de ahí.
- `fecha` de la sesión = cuando se toca Finalizar, no el inicio real. Para la hora de inicio, usar `inicioISO`.
- La animación lee `correr_editor_keyframes_v3`. **No cambiar poses ni proporciones** sin pedido explícito.
- Lo que más le importa a Hugo en vivo: correr contra sus propias sesiones (fantasma), realista y consistente.
- Recorridos desde Rumbo (v134): `rumboImport()` arma la ruta con `construirRuta()` y le guarda `ruta.paisaje` (horizonte, cerros, suelo, escenas). `roadBands` recibe la ruta en el parámetro `routeName` y dibuja el horizonte real, el suelo y el agua; `drawSideDecorBici` trae los decorados de Bici.
- Costados reales (v136): con `ruta.paisaje.land`, `roadBands` dibuja cada franja con su suelo, vereda, cerco, casas en 3D a la distancia real y el ancho y piso del camino. El bloque `landDec`/`landFranja`/`landDecorFranja`/`landCasa`… es **el mismo que en Bici**: si se cambia acá, copiarlo allá.
- v150: ☀️ luz de la escena. `LUZ` + `luzCuadro(camB,f,W)` (una vez por cuadro, en `roadBands`) fijan de qué lado viene el sol (mismo rumbo que `dibujarSol`; con clima nublado o lluvia `LUZ.k` baja). `luzCara` (caras de las casas), `luzSombra` (sombra en el piso de árboles, faroles), `luzVia`/`luzHuellas` (asfalto con parches, huellas y bruma), `luzSol`. Viven **dentro del bloque land** (el mismo que en Bici). `shadeHex` devuelve `rgb()`, no hex: no encadenarlo con `mixHex`. `LUZ.bob` = sube y baja de la cámara con la zancada (se pone antes de llamar a `roadBands`, que lo consume). La sombra y la luz del corredor en `dibujarPoseDesdeD` (solo con `detalle`) usan `LUZ`; poses intactas.
- v138: 🌬️ clima real del recorrido (Open-Meteo): se ve en la escena, la flecha dice la pendiente equivalente para la cinta (`pendienteEquivViento`) y, opcional, `velCorrerConViento` cambia la distancia virtual. Claves `correr_wx` y `correr_wx_ultimos`. El bloque `wxTraer`/`wxRelativo`/`wxCielo`/`wxAire`/`wxEspuma`/`wxFlecha` es **el mismo que en Bici y Kayak**.
- v142: 🎨 editor de escenarios del recorrido (`abrirEditorEscenas`): guarda `ruta.paisaje.scenes` (también en GPX comunes). `landDesdeEscenas` → `landConEscenas` (bloque land): lados a mano por tramo (`izq`/`der`: casas, edificios, parque, campo, bosque) y calle de barrio en los tramos urbanos sin datos; el diagnóstico usa `P.landReal`.
- v151: 🧭 navegación común (Correr, Bici y Kayak): barra fija abajo, bloque `/*NAVB-INI*/…/*NAVB-FIN*/` en el CSS y en el JS, **idéntico en las tres apps** (copiarlo si se cambia). `navbArmar({acento, items, mas, actual, enSesion})` al final del script. En Correr `correrIr(vista)` cierra las superpuestas (`correrCerrarSuperpuestas`) y llama a `cambiarTab`; Carrera y Editor abren sus `overlay`. Entrenos lleva al Plan de carrera (no hay pantalla aparte). Se esconde corriendo (vuelve en pausa) y con `overlayResumenPost`. `#barraSesion`, avisos y overlays se corren arriba de la barra; la tarjeta `#cardMasAccesos` queda escondida.
- v152: 🏃‍♂️ cinta por ESP32 con **tandas** (firmware `firmware/correr_cinta_ble_v7.ino`, ahora en el repo): Correr manda la referencia `S60` (décimas de km/h) y el destino `V150`; el ESP32 da los toques él mismo, uno cada 300 ms (probado por Hugo, preciso), y avisa cada uno por la característica TX (`6e400003…`, `C123`). Al conectar, Correr manda `?`: si responde `v7`, `cintaTanda` = true y `moverCintaA`, el toque manual y `segundosRampaCinta` usan tandas; con firmware viejo sigue la cola de toques sueltos (`INTERVALO_COLA_CINTA_MS` 400). `X` frena la tanda; al cortarse el Bluetooth el ESP32 frena solo. Si se cambia el protocolo, cambiarlo en los dos lados.
- v161: 🧊 vista 3D (WebGL) del Recorrido: bloque `/*GLR-INI*/…/*GLR-FIN*/` = el `GLR` de Bici (v210) con un **corredor** en vez del ciclista (poses del Editor por `S.pose` = `poseCorredor3D`; el adelante-atrás se calcula, el costado y la altura son las del Editor), llegada (`S.meta`) y cámara lateral (`camMode` 5). No es copia exacta: lo que se mejore en Bici se trae a mano. `dibujarRutaGL` (desde `dibujarEscenaRuta`) arma los datos; si falla, `glVivoFalla` y vuelve a `roadBands`. Claves `correr_gl_ruta`, `correr_gl_cam`. Faltan pista, sendero y Carrera virtual en 3D.
- v167/v168: ⌚ el Plan por bloques (y desde la v168 las Pasadas, `pasosRelojDePasadas`) se exporta al reloj Garmin como entrenamiento .FIT (`exportarPlanReloj`, `pasosRelojDePlan`, `fitEntrenamiento`; usa el `fitCrc` del Plan de carrera, que ya exportaba su `.fit` con `generarWorkoutFIT`). Tope de 50 pasos. Garmin Connect no importa entrenamientos: va a `GARMIN/NewFiles` por USB o por Intervals.icu. Prueba: `node tests/fit.js`.
- v169: ⌚ el Historial muestra las carreras de Garmin importadas en Mi plan (`sesionesGarminMiPlan`: entradas `garmin_…` con deporte `carrera` del registro de la Forma; detalle con `leerDetalleMiPlan`, base `miplan_actividades` de Mi plan en solo lectura). Solo para ver: no entran en umbral, VMA, mejores esfuerzos ni fantasma. Si Mi plan cambia ese formato, adaptar acá.
- v170: 📏 ritmo por kilómetro (`parcialesKm` pura + `htmlParcialesKm`) en el detalle de las sesiones (`#cardParcialesDetalle`) y de las carreras de Garmin; `cadPasos` muestra la cadencia de Garmin en pasos/min. Prueba: `node tests/parciales.js`.
- Problema conocido: el umbral calculado solo puede quedar muy por debajo de la VMA medida (toma el esfuerzo más largo). Revisarlo antes de tocar las zonas.

- **Barra de zonas del HUD** (v166): escala real del 70 % al 112 % del pulso de umbral (`CINTA_DESDE`/`CINTA_HASTA`), cada tramo con el ancho de su zona, la marca continua (`posCintaPulso`; sin banda, `posCintaRitmo` dentro de la zona de ritmo) y los pulsos de los bordes debajo. Con 7 zonas 5a/5b/5c son rojo, magenta y violeta (`COLOR_ZONA`, `COLORES_HEX_ZONA7`). Pruebas: `node tests/cinta.js`, `node tests/zonas.js`.

## Quién y cómo trabajamos

- Usuario: Hugo (profe de educación física y entrenador de triatlón en Ushuaia). Escribe en castellano rioplatense; la app, los textos y los comentarios del código también van en rioplatense.
- Prueba todo en el teléfono: Brave para Android (Samsung S26 Ultra). Manda capturas o videos de pantalla. En Android no hay herramientas de desarrollador: cualquier diagnóstico tiene que estar **adentro de la app** (una tarjeta o un botón de "copiar").
- Si Hugo pega código o un prompt que viene de otra conversación, **primero mirá cómo está el repo ahora** y después actuá. No lo apliques a ciegas.
- **GitHub es la única fuente de verdad.** Arrancá siempre desde lo que está en `main`, nunca desde una copia vieja de otra conversación. Ya pasó: dos versiones de Mi plan se separaron y hubo que unirlas a mano.
- **Pendientes en Issues de GitHub** (Hugo, 3-dic: "a veces no recuerdo en qué chat te hice peticiones"). Al arrancar, mirar los últimos commits y los issues abiertos de este repo (`gh api repos/profehugotdf/Carrera-virtual/issues`; si la sesión no tiene acceso, `add_repo` con `access:"push"`). Lo que Hugo pida y no quede terminado en ese momento, o una propuesta que espera su respuesta, se anota como issue con sus palabras (y lo que mostraba la captura, si hubo). El commit que lo resuelve lo cierra con `Closes #N` en el mensaje (GitHub solo entiende la palabra en inglés). Si un pedido toca varias apps: un issue en cada repo, enlazados entre sí. Al terminar, decirle a Hugo qué issues se cerraron y cuáles siguen abiertos.

## Filosofía de las apps (todas iguales)

- **Un solo `index.html`** con el CSS y el JS adentro. Sin dependencias externas ni build. Funciona sin conexión.
- Hosting: GitHub Pages en `profehugotdf.github.io/<repo>/`. Lo que se sube a `main` se publica solo, en un minuto.
- Pensada para el celular: botones grandes, tolerante a pantallas apagadas y a cortes de señal.
- **No perder datos nunca.** Si guardar falla, que se vea en pantalla, y la sesión no se descarta. Nada de `catch(e){}` mudos en lo que guarda.
- Cambios aditivos: no tocar lo que ya anda (poses, fórmulas calibradas, claves de almacenamiento) salvo que el pedido sea justo eso.

## Cómo entregar un cambio

1. Leer el código que se va a tocar (y lo que lo usa) antes de editar.
2. Si es un bug, primero reproducirlo con una prueba (Node con el pedazo de JS, o Playwright con la página). Después arreglarlo y ver que la prueba pase.
3. Chequear la sintaxis de cada `<script>` (por ejemplo con `node -e "new Function(código)"` o `node --check` sobre el JS extraído).
4. Si la app muestra un número de versión, subirlo y anotar en el comentario de historial **qué se cambió y por qué** (incluido lo que dijo o mostró Hugo).
5. Commit en castellano, directo a `main`, y avisarle a Hugo en pocas líneas qué cambió y cómo probarlo en el teléfono.

## Lo usan otras personas

Además de Hugo, usan las apps su primo, su hermano y compañeros, cada uno en su teléfono y con sus datos (que quedan solo en ese teléfono).

- **Nada personal en el código.** Nada de valores por defecto pensados para Hugo: peso, edad, umbrales, calibraciones de sus equipos, su ciudad, su nombre en los ejemplos. Lo personal se pregunta o se toma del perfil compartido (`entrenamiento_perfil`, `entrenamiento_umbrales`), y si no hay nada, se usa un valor neutro.
- **Los cambios en cómo se guardan los datos tienen que leer lo viejo** (migrar), nunca empezar de cero ni borrar. Una actualización les llega a todos al instante.
- Lo que depende de un equipo (rodillo, sensor, ergómetro) tiene que decir qué hace falta y cómo calibrarlo, para quien no lo tiene configurado.

## Ecosistema compartido (mismo origen profehugotdf.github.io)

Todas las apps comparten `localStorage` (unos 5 MB en total para todas) y pueden leer las claves de las otras.

- `entrenamiento_forma_registro`: `[{fecha:'AAAA-MM-DD', deporte, tss, id, calorias?}]`. Es la Forma combinada (CTL/ATL/TSB con EWMA). Cada app hace upsert **por id** y **nunca** pisa las entradas de otra. La fecha es **local**: no usar `toISOString().slice(0,10)`, porque corre el día (bug que ya pasó).
- `entrenamiento_umbrales`: `{ritmoUmbralCarreraSegKm, pulsoUmbralCarrera, ftpBici, pulsoUmbralBici, pulsoUmbralKayak, historial}`. Se leen como respaldo cuando la app no tiene uno propio. Al escribir, leer el objeto entero y tocar solo lo propio.
- `entrenamiento_perfil`: `{pesoKg, fechaNacimiento, sexo, historialPeso…}`. Mismo criterio que umbrales.
- **Zonas de pulso** (Hugo, 6-dic: "consistente y adecuada para cada disciplina y que no genere confusiones en Garmin"): una tabla por disciplina, la de Friel sobre el pulso de umbral (LTHR), **igual en Correr, Bici, Kayak y Mi plan**. Cortes en % del umbral (cada zona es [desde, hasta)): carrera y kayak 85 / 90 / 95 / 100; ciclismo 81 / 90 / 94 / 100; en las dos, Z5a 100–103, Z5b 103–106, Z5c desde 106. Nombres en 5 zonas: Z1 Recuperación, Z2 Aeróbico, Z3 Tempo, **Z4 Subumbral**, **Z5 Umbral y superior**; en 7 zonas: Z5a Umbral, Z5b Capacidad aeróbica, Z5c Anaeróbico. "Umbral" nunca es el nombre de la Z4 (está por debajo del umbral) ni "Anaeróbico" el de toda la Z5. En pulsaciones: de `ceil(umbral·desde)` a `ceil(umbral·hasta)−1`. Si se cambia en una app, cambiarlo en las cuatro. Mi plan (Datos) muestra la tabla en bpm lista para cargar en el reloj Garmin. Las zonas de potencia (Coggan) y de ritmo son otra cosa y no se tocan.
- Resúmenes que lee Mi plan: `correr_sesiones`, `bici_sesiones`, `kayak_sesiones`, `fuerza_sesiones`, `rumbo_sesiones`. Lo pesado (muestras, tracks) va a IndexedDB, y en localStorage queda un resumen sin muestras (`_resumen:true`) con la misma clave.
- TSS:
  - Correr y Kayak: `100 × horas × (valor/umbral)²`.
  - Bici: potencia normalizada/FTP.
  - Fuerza: sRPE de Foster (`RPE × min / 6`).
  - Rumbo: NGP con pendiente para correr, potencia estimada/FTP para bici.
  - Una salida grabada por Rumbo **y** por la app dedicada cuenta una sola vez, la de la dedicada.
- Rumbo abre las otras apps con `#rumbo=` en el link:
  - Bici, Correr y Kayak: `z` + base64url de JSON comprimido con deflate-raw. Bici y Correr reciben el mismo paquete (gpx con la altura, escenas, horizonte, cerros, suelo y `land`: qué hay a cada costado cada 25 m: uso del suelo, casa más cercana con pisos y distancia, tipo de camino); Kayak recibe `app:'kayak'`, puntos, orillas y perfil, horizonte y cerros.
  - Mi plan: base64 de `{v,s:[sesiones]}`, sin comprimir.
- Hay una app de Backup (`profehugotdf.github.io`) que exporta y restaura localStorage e IndexedDB de todas.
