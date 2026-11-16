# Traspaso

Dónde está BOIA.PLANET y qué queda, para quien llegue sin contexto (persona
o sesión nueva de Claude). Se actualizó el 2026-11-16, con el plan 048
cerrado y todo subido. Lo de cada tarea está en `ESTADO.md` (la más nueva
arriba) y en `plans/`; las reglas de trabajo, en [`CLAUDE.md`](../CLAUDE.md).

## En una pantalla

- **Quién lleva el proyecto:** Álvaro (BOIA, GitHub `picodepato`) desde el
  2026-10-12. Hernán aparece en el historial, en planes viejos y en algunas
  skills como quien lo dirigió hasta el plan 026: ahí, léase Álvaro.
- **Dónde corre:** la web pública es Cloudflare Workers (Worker `boia-planet`,
  `boiaplanet.net`); Vercel (https://boia-planet-roan.vercel.app) es una copia
  idéntica del mismo build. Cada push a `main` despliega a los dos. Detalle y
  qué hacer si uno cae: [DESPLIEGUE.md](DESPLIEGUE.md).
- **Git:** `main` local = `origin/main` (último commit `948b760`, plan 048).
  No hay trabajo a medias en ninguna rama que haga falta integrar.
- **Modo cuentas:** activo en los dos hosts desde el 2026-10-14 (Supabase de
  producción, ref `kzxdywtysrcnqqjfhhnc`). **Todas** las migraciones de
  `supabase/migrations/` están aplicadas en producción (la última,
  `20261024100100_media_settings`, el 2026-10-24).
- **Contenido:** ya hay piezas reales aprobadas por Álvaro (datos legales,
  cartel de Halloween, WhatsApp, correo de contacto, Instagram, fotos y vídeo
  de portada). El resto sigue `muestra` hasta que Álvaro lo apruebe.
- **Último plan cerrado: 048.** Los planes 001–048 están terminados, salvo el
  **035 (subir a Next 16), que es un borrador sin aprobar** (ver abajo). Del
  033 en adelante:
  - **033** correo SMTP de prueba cada quince días (la clave de Brevo no caduca).
  - **034** enlace de puerta para compartir y lista de invitados por fiesta.
  - **036** cartel real de Halloween y enlace real de WhatsApp.
  - **037** lista «Entraron» (escaneados en puerta) en el Admin, con CSV.
  - **038** QR «Crear Carnet» en la página del enlace de puerta.
  - **039** datos legales reales (P21) y privacidad corregida.
  - **040** «Instalar app» se ofrece antes (~5 s).
  - **041** la bola de la landing aguanta PCs flojos.
  - **042 / 043 / 046** vídeo de presentación real, 1080p si la pantalla y la
    conexión dan, y que se vea en Chrome de móvil.
  - **044** pack de pegatinas sin la tercera foto.
  - **045** correo de contacto e Instagram reales; TikTok fuera, Spotify oculto.
  - **047** fuera los enlaces «Probar admin» de la web pública.
  - **048** fotos y vídeos reales (fuera la muestra), Admin «Portada y
    galería» (en portada, orden, borrar) y el vídeo ya no se descarga al
    cargar la página.
- **Requisitos** ([spec/estado.md](spec/estado.md); `python3 tools/spec/estado.py`):
  300 REQ: **192 HECHO**, 59 PARCIAL, 14 FALTA, 25 L2, 8 para la versión
  final y 2 retirados.
- **Pruebas** (al cerrar T330): `vitest` con 360 archivos, 3246 pasando y 1
  omitida; `tools/spec/checks.sh`, `pnpm lint`, `pnpm build` (landing 199,7 de
  200 kB) y `pnpm typecheck` con código 0. La e2e completa la corre Álvaro
  (`E2E_PORT=<libre> pnpm e2e --workers=2`, unos 15 min); los agentes sólo
  corren un spec cuando hace falta. En este Windows fallan siempre 3 pruebas
  de `landing-scroll.spec.ts` (accesibilidad :449, teclado :525, escena lenta
  :615), también con el código de `main`: no son de ningún cambio nuevo.
- **Arranque, pruebas y despliegue:** [README.md](../README.md).
- **Comandos** (en Windows: `PYTHONUTF8=1`, y `packages/db` fuera de vitest
  porque pide un Postgres local): `pnpm exec vitest run --exclude
  '**/packages/db/**' --testTimeout=30000`, `sh tools/spec/checks.sh`,
  `pnpm lint`, `pnpm build`, `pnpm typecheck`. Los textos de interfaz van por
  clave en `apps/web/lib/i18n/`; la regla `boia/no-loose-strings` avisa de los
  sueltos en `.tsx`.

## Cómo seguir en una sesión nueva

- **Cambio pequeño** (un texto, un ajuste, un fallo concreto): se puede hacer
  directamente en la sesión, siguiendo `CLAUDE.md` (textos por clave en i18n,
  pruebas, sección en `ESTADO.md`, commit como `picodepato`). Push sólo con el
  sí de Álvaro.
- **Lote de trabajo:** `/orchestrator` (skill en `.claude/skills/orchestrator/`)
  crea el plan siguiente, `plans/049-<slug>.md`, con tareas desde **T331**
  (la última usada es T330). Al empezar un plan nuevo se ofrece
  [plans/seguridad-pendiente.md](../plans/seguridad-pendiente.md).
- `.claude/worktrees/` y las ramas `worktree-agent-*` y `codex/*` son restos de
  agentes de planes ya cerrados (cada tarea se integró en `main` al cerrarla).
  No hay que leerlas ni integrarlas; se pueden borrar cuando Álvaro quiera.

## Qué depende de Álvaro

### Lo más importante

- **Plan 035, subir a Next 16** ([plans/035-next-16.md](../plans/035-next-16.md),
  borrador). Desde el 2026-10-21 Cloudflare sólo construye gracias al flag
  `--dangerouslyUseUnsupportedNextVersion` en `cf:build` (nota «Ojo» de
  [DESPLIEGUE.md](DESPLIEGUE.md)). Funciona, pero es un parche: el arreglo es
  aprobar y correr el 035.

### Probar a mano (no se ha podido automatizar)

- Admin → «Portada y galería» en producción, con cuentas y TOTP (T329: sólo
  probado contra dev).
- El vídeo de presentación en un móvil real: que llegue a tiempo al abrir la
  ventana (T330) y que en escritorio grande salga el de 1080p (T323).
- Si el contacto o el pie ya estaban guardados en Supabase o en un borrador,
  pueden seguir saliendo los enlaces viejos (TikTok/Spotify de prueba): volver
  a guardar desde Admin → «Enlaces» (T325).
- Si no se hizo: Actions → `smtp-ping` → «Run workflow» una vez (T306).
- La lista de invitados con cuentas y un Carnet sólo local (T312).
- El mar vivo y bloquear/cambiar de app en un móvil real (plan 032); una
  prueba de restauración con una copia nocturna real (T302).

### Textos y decisiones

- El consejo del minimapa «mantenlo pulsado para moverlo»
  (`es-mundo.ts`, `es-zonas.ts`) no es cierto: mantener pulsado abre el mapa.
  Propuesta: «tócalo para ampliar; para moverlo, Ajustes → Mover el minimapa».
- `docs/presentacion/` aún nombra TikTok y el botón «Probar admin».
- `tools/landing/presentacion.mjs` sigue generando el vídeo de muestra, que
  ya no se usa: retirarlo o dejarlo.
- Premios del after (150 puntos y 500 monedas): siguen `muestra`.
- Legal: plazos de conservación y bases legales con texto prudente, sin
  revisar por un abogado; en DECISIONES, P21 sigue sin marcar como recibida.
- **D-04** de DECISIONES dice que la analítica va con PostHog; desde el plan
  032 son contadores propios en Supabase (la spec ya lo recoge). Corregir D-04
  y borrar las variables `NEXT_PUBLIC_POSTHOG_*` sin uso en Vercel y
  Cloudflare lo decide Álvaro.

Preguntas abiertas en [DECISIONES.md](DECISIONES.md), «Preguntas abiertas»
(este documento no las cierra): **P2** ticketera real; **P16** códigos de
descuento reales; **P3** fecha del próximo All Day; **P14** visto bueno a
`/mar`; **P15, P17, P18** enlaces, fotos de artistas y música con licencia;
**P22** lectura de textos; **P23–P27** (borrador de D-27). P7, P19 y P21 ya
están resueltas en la práctica aunque la tabla no lo diga; P20 no tiene objeto.

- **Seguridad:** [plans/seguridad-pendiente.md](../plans/seguridad-pendiente.md)
  tiene puntos sin marcar (verificación en dos pasos, paneles, SPF). Se ofrece
  en cada plan nuevo hasta que estén todos.
- **Publicar y desplegar** (push, dominio, cuentas, claves) lo decide Álvaro.
  Cada push a `main` despliega a Cloudflare y a Vercel a la vez.

## Qué queda

- **Spec:** los PARCIAL son sobre todo medición en móvil físico, revisión de
  diseño o decisiones de Álvaro, no código que falte. Cada uno lleva su nota en
  [spec/estado.md](spec/estado.md).
- **Ticketera real y webhook** (REQ-COM-017, REQ-COM-018): hasta P2 hay sandbox.
  REQ-ARQ-019 (embudo) sigue PARCIAL porque `purchase_confirmed` llega con ella.
- **Versión final (D-20):** editor visual del Admin y los REQ marcados «final».
- **Acuarela** sigue en el código y oculta. REQ-ENT-028 está retirado por D-26.
- **Lista de publicación:** [entrega.md](entrega.md) (REQ-PRO-020), la firma Álvaro.

## Cosas que conviene saber

- **Producción es de Álvaro.** Los agentes no tocan producción nunca. Las
  migraciones nuevas van sólo a `boia-planet-dev`; el orquestador las aplica en
  producción justo antes del push y sólo con el sí de Álvaro (queda en el
  «Log» del plan).
- Sin variables de Supabase la web corre en modo local; las de desarrollo están
  en `apps/web/.env.local`, fuera de git.
- `pnpm db:clean-test-users` y `pnpm test:supabase` sólo van contra
  `boia-planet-dev`, nunca contra producción.
- El build falla si la landing pasa de su presupuesto (200 kB gzip; quedan
  ~0,3 kB): el código nuevo de la landing va perezoso (`lazy`).
- Blender 5.2.2 sin interfaz genera los modelos (`tools/blender/`).
- `reunion/`, `output/` y `apps/web/public/atlas/` son archivos locales de
  Álvaro o restos antiguos, fuera de git a propósito.
