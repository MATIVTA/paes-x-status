# PAES X · estado (panel de observabilidad)

Panel público `mativta.github.io/paes-x-status` con datos reales. La página es estática y
solo lee un JSON. Los tokens viven en un Worker de Cloudflare, nunca en el navegador.

## Cómo está armado

```
panel (GitHub Pages)  --GET-->  estado-api (Worker)  --API-->  GitHub
   index.html                     /resumen.json                 repos, issues, milestones,
   app.js + ECharts               KV + cron cada 10 min          commits, Actions, bóveda
   styles.css                     secret GITHUB_TOKEN
```

- `worker/src/index.mjs`: sirve `/resumen.json` (y `/salud`). Responde con CORS solo a
  los orígenes de `ORIGENES`. El cron refresca y guarda en KV; si nada cambió no escribe
  (el plan free tiene 1.000 escrituras al día y el cron son 144 corridas).
- `worker/src/github.mjs`: lectura de GitHub con el token del Worker.
- `worker/src/grafo.mjs`: grafo de la bóveda de Obsidian (cerebro-paesx). Mismas reglas
  que `scripts/grafo-notas.mjs` del repo, así los números coinciden con `grafo/notas.json`.
- `worker/src/normalizar.mjs`: convierte las respuestas de GitHub en el resumen. Sin red y
  sin estado, por eso el mismo código corre en el Worker y en el generador local.
- `worker/src/config.mjs`: qué repos mira y de dónde sale el KPI de comandos.

## Local

```bash
node scripts/build-resumen.mjs   # arma resumen.json desde fixtures/raw (capturas reales)
node scripts/dev.mjs             # sirve el panel en http://localhost:8788
node scripts/probar-worker.mjs   # prueba el Worker real con fetch simulado y KV en memoria
```

Capturas: `capturas/` (390x900, 1280x950 y las versiones largas).

## Qué muestra y de dónde sale

| Bloque | Fuente | Estado |
|---|---|---|
| Avance por área (dona) | milestones de paes-x-arcade | real |
| Visitas 24 h del Arcade | Cloudflare Analytics | pendiente, falta el token |
| Estado del PC y disco E | heartbeat del Puente | pendiente |
| Último sync de Obsidian | último commit de cerebro-paesx | real |
| Comandos de Discord | corridas del bot de comandos en QX2 Actions | real (corridas, no comandos uno por uno) |
| Commits por proyecto | API de GitHub, 30 días | real |
| Evolución (commits y tareas cerradas) | API de GitHub, 30 días | real; la línea de visitas espera Analytics |
| Escrituras KV / día | API GraphQL de Cloudflare | pendiente, falta el token |
| Minutos de Actions | duración de los runs del mes | estimado (la API de facturación no acepta tokens fine-grained) |
| Bóveda de notas | .md de cerebro-paesx por la API | real |
| Esperando tu OK | 00-Inicio.md de la bóveda | real |

Ningún número está inventado: lo que no tiene fuente aparece como pendiente con la fuente
que falta.

## Qué texto sale y qué no

La página es pública. De paes-x-arcade, PAES-X y cerebro-paesx el JSON lleva **solo
números, estados y fechas**: nada de títulos de issues, mensajes de commit, nombres de
workflows ni nombres de notas. Eso se controla con `detalle: false` en `worker/src/config.mjs`
y `detalleBoveda`; el recorte ocurre en el Worker, así el texto tampoco viaja en el JSON.
QX2 es público y conserva el nombre de sus workflows (de ahí sale el KPI de comandos).
Sí quedan visibles: porcentajes, conteos por milestone, nombres de las áreas, los agregados
de 30 días y la lista de decisiones esperando el OK.

## Qué falta para desplegar

1. **Sumar cerebro-paesx al token.** El token actual cubre paes-x-arcade, PAES-X y QX2.
   Sin cerebro-paesx el Worker no lee el grafo, las decisiones ni el sync de Obsidian, y
   esas tres secciones salen en pendiente. Hace falta Contents y Metadata en Read.
2. **Crear el namespace KV** `ESTADO` y pegar su id en `worker/wrangler.toml`.
3. **Desplegar el Worker** (`npx wrangler deploy`, o desde el panel de Cloudflare) y cargar
   `GITHUB_TOKEN` como secret. El valor está en la bóveda como
   "GitHub token estado-panel (solo lectura)": se puede escribir en el campo del secret con
   `tools vault fill` sobre el panel de Cloudflare, que pide la aprobación de Matías para
   usar ese item en ese sitio, así nadie lee el token.
4. **Poner la URL del Worker** en `config.js` (`window.ESTADO_API`) y subir `index.html`,
   `styles.css`, `app.js` y `config.js` al repo paes-x-status. Pages publica solo.
5. Opcional, para las dos tarjetas pendientes: un token de solo lectura de Cloudflare con
   Analytics, para las visitas del Arcade y las escrituras de KV.

El link de Discord es el invite permanente del servidor (`discord.gg/HxyD5uhPDC`, canal
general, sin expiración), verificado contra la API de invitaciones de Discord y guardado en
LINKS.md del repo del Arcade.

## Costo

Todo dentro del plan free: un Worker con cron de 10 minutos, un namespace KV, GitHub Pages y
la API de GitHub con un token de 90 días (vence el 26 de marzo de 2027).

## Convención de la cola de trabajo

La cola del panel es 100 % automática: no hay diccionario ni archivo que alguien edite a mano.
Sale de lo que el issue tenga en GitHub.

**Columna por etiqueta**

| Etiqueta del issue | Columna del panel |
| --- | --- |
| sin `en-curso` ni `esperando-ok` | Siguiente |
| `en-curso` | En curso |
| `esperando-ok` | Esperando tu OK |
| cerrado con fecha de hoy | Cerradas hoy |

Las etiquetas `en-curso` (#FF5500) y `esperando-ok` (#00E1CD) existen en los cuatro repos
(paes-x-arcade, QX2, PAES-X, cerebro-paesx). Si un issue no lleva ninguna, cae en Siguiente.

**Título público**

El panel nunca publica el título crudo de un repo privado. Para cada issue, en este orden:

1. Si el cuerpo tiene una línea que empieza con `Publico:`, se muestra lo que venga después.
2. Si no la tiene y el repo es público, se muestra el título limpio.
3. Si no la tiene y el repo es privado, se muestra `#NN · área` (el milestone).

La línea va al principio del cuerpo del issue, sola, sin nada más en esa línea:

```
Publico: Ancho de la Ronda en producción

(resto de la descripción, sin cambios)
```

Así cualquier issue nuevo aparece solo en la columna correcta y con un nombre visible sin
tocar código. El nombre público es corto y sin detalle interno: es lo único de un repo privado
que llega a la página pública.
