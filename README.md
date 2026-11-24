# KINETIK — ropa deportiva personalizada

Plataforma de e-commerce completa para vender ropa deportiva personalizada: catálogo, editor visual de diseños, precios dinámicos, carrito y checkout, pagos con Stripe, fabricación bajo demanda con Printful, panel de administración, facturas y analítica de ventas.

La aplicación **funciona de extremo a extremo sin claves externas**: usa SQLite, almacenamiento local, emails registrados en base de datos y modos de prueba claramente identificados para pago y fabricación. Al añadir las claves reales (Stripe, Printful, S3, SMTP) se activan las integraciones de producción sin cambiar código.

---

## 1. Puesta en marcha

Requisitos: **Node.js 20+** (probado con Node 24) y npm.

```bash
cd kinetik
npm install
cp .env.example .env        # en Windows: copy .env.example .env
# edita .env y define AUTH_SECRET
npx prisma db push
npm run db:seed
npm run dev
```

Abre <http://localhost:3000>.

Genera un `AUTH_SECRET` real con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en `http://localhost:3000`. |
| `npm run build` | `prisma generate` + build de producción de Next.js. |
| `npm start` | Servidor de producción (requiere `npm run build`). |
| `npm test` | Tests unitarios con Vitest (pricing, diseño, validación, prendas). |
| `npm run lint` | Linter de Next.js. |
| `npm run db:push` | Sincroniza el esquema Prisma con la base de datos. |
| `npm run db:seed` | Carga catálogo demo, usuarios demo y pedidos demo. |
| `npm run db:reset` | Borra, recrea y vuelve a sembrar la base de datos. |

### Cuentas demo

| Rol | Email | Contraseña |
| --- | --- | --- |
| Administrador | `admin@kinetik.com` | `Admin123!` |
| Cliente | `demo@kinetik.com` | `Demo1234!` |

> Cambia estas credenciales antes de publicar. Se configuran con `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` al sembrar.

Los pedidos demo (`KNT-DEMO-0001..0003`) están marcados como pago/fabricación de prueba e ilustran los estados `IN_PRODUCTION`, `SHIPPED` y `DELIVERED`.

---

## 2. Funcionalidades

### Tienda

- Home con categorías, productos destacados y propuesta de marca.
- Catálogo `/shop` con filtros por categoría y ordenación.
- Ficha de producto `/product/[slug]`: color, talla, modelo, cantidad, personalización y previsualización.
- Editor visual `/design/[productId]` (o `/customize` para elegir prenda):
  - Capas de **texto** e **imagen** (PNG, JPG, WEBP, SVG).
  - Mover, rotar, escalar, opacidad, color, tipografía, alineación y tamaño.
  - Vistas **frente, espalda y mangas** según la categoría, con áreas de impresión reales.
  - Cambio de color de prenda con render SVG dinámico.
  - Previsualización en tiempo real y deshacer/rehacer.
  - Guardado del diseño y exportación de **archivos de producción a 3000 px**.
- Carrito persistente en `localStorage`, descuentos por volumen y envío gratis por umbral.
- Checkout de invitado o autenticado, dirección de envío, notas y aceptación de términos.
- Pago con Stripe o modo de prueba interno (si no hay Stripe configurado).
- Página de éxito, seguimiento del pedido e historial en `/account`.
- Reanudación de pagos pendientes sin duplicar el pedido (si se cancela la pasarela o caduca la sesión).
- Páginas legales (`/legal/terminos`, `/legal/privacidad`, `/legal/envios-devoluciones`) enlazadas desde el footer y el checkout.
- Registro, login y sesiones JWT en cookie `HttpOnly`.

### Panel de administración (`/admin`, solo rol `ADMIN`)

- Dashboard con ingresos, costes, margen, pedidos y evolución de ventas.
- Productos: crear, editar, destacar, archivar y definir coste/precio, colores, tallas, modelos, variantes Printful.
- Pedidos: detalle, línea de tiempo, cambio de estado, seguimiento, pago manual y factura imprimible.
- Clientes, diseños guardados y archivos de producción.
- Ventas con métricas y exportación CSV.
- Ajustes de precios: moneda, margen, coste de personalización, recargo de talla, envío, IVA y descuentos por volumen.
- Integraciones: estado de Stripe, Printful, S3 y SMTP, con instrucciones de activación.
- Registro de emails transaccionales (se envía por SMTP si está configurado; si no, queda íntegro en el log).

---

## 3. Stack

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 15.5 (App Router) + React 19.2 |
| Lenguaje | TypeScript |
| Estilos | Tailwind CSS 3.4 |
| Base de datos | Prisma 6.19 · SQLite en local · PostgreSQL en producción |
| Autenticación | JWT firmado con `jose` + `bcryptjs`, cookie `HttpOnly` |
| Validación | Zod |
| Editor | Konva / react-konva |
| Pagos | Stripe Checkout / Payment Intents |
| Fabricación | Printful API + webhooks |
| Archivos | S3-compatible (AWS SDK) o disco local |
| Email | Nodemailer + log en base de datos |
| Gráficas | Recharts |
| Tests | Vitest |

> **Nota sobre React:** `react`/`react-dom` están fijados a `19.2.9` y `react-konva` a `19.2.7`. Next 15.5 incluye internamente React 19.2 canary; esta combinación mantiene alineado el runtime del cliente con la comprobación de versión de react-konva. No actualices react-konva a 19.3 sin actualizar también el resto.

---

## 4. Estructura

```
kinetik/
├─ prisma/
│  ├─ schema.prisma          # Modelo de datos
│  ├─ seed.ts                # Catálogo, usuarios y pedidos demo
│  └─ dev.db                 # SQLite local (no versionado)
├─ src/
│  ├─ app/
│  │  ├─ (tienda)            # home, shop, product, design, cart, checkout…
│  │  ├─ admin/              # Panel completo
│  │  └─ api/                # Rutas API (ver abajo)
│  ├─ components/            # UI, editor, carrito, admin
│  └─ lib/                   # Dominio: pricing, orders, auth, storage…
├─ storage/uploads/          # Archivos locales (originales y producción)
├─ public/
└─ .env.example
```

### Rutas API principales

| Ruta | Uso |
| --- | --- |
| `POST /api/auth/register` · `/login` · `/logout` · `GET /me` | Autenticación. |
| `GET /api/garment` | SVG de prenda por categoría, color y vista. |
| `POST /api/uploads` | Subida validada de imágenes (máx. 20 MB). |
| `POST /api/designs` | Guardar/actualizar diseño y archivos de producción. |
| `GET /api/pricing` | Configuración de precios vigente. |
| `POST /api/orders` | Crear pedido con precios recalculados en servidor. |
| `GET /api/orders/[orderNumber]` | Consulta de pedido por token de acceso. |
| `POST /api/orders/[orderNumber]/pay` | Reanudar el pago de un pedido pendiente (Stripe o modo prueba). |
| `POST /api/orders/[orderNumber]/pay-test` | Pago simulado (solo en modo prueba). |
| `GET /api/health` | Estado de la app y de la base de datos para monitorización. |
| `POST /api/webhooks/stripe` | Webhook firmado de Stripe. |
| `POST /api/webhooks/printful` | Webhook de Printful con idempotencia. |
| `GET/POST/PUT/DELETE /api/admin/products` | CRUD de productos (ADMIN). |
| `POST /api/admin/orders/[id]/actions` | Estado, seguimiento y pago manual. |
| `GET/PUT /api/admin/settings` | Precios y ajustes de fabricación. |
| `GET /api/files/[...key]` | Servido seguro de archivos locales. |

---

## 5. Precios dinámicos

Toda la lógica vive en `src/lib/pricing.ts` y es editable desde **Admin → Ajustes** (se guarda en la tabla `Setting`, clave `pricing`).

- **Modo catálogo:** precio base por producto + recargo de talla (`2XL`, `3XL`) + personalización.
- **Modo coste + margen:** precio sugerido = coste × (1 + margen).
- **Descuentos por volumen:** se aplica **solo el mejor tramo** según unidades totales del carrito (por defecto 5 % desde 5 uds., 10 % desde 10, 15 % desde 25).
- **Envío:** tarifa plana y gratis a partir del umbral configurado.
- **IVA:** porcentaje configurable sobre la base imponible.
- **Coste y margen:** cada línea guarda coste; el panel calcula ingresos, coste, beneficio y margen bruto.

El servidor **siempre recalcula** los importes al crear el pedido (`src/lib/orders.ts`); nunca confía en los precios enviados por el navegador. Los pedidos guardan una instantánea de precios, diseño y archivos.

---

## 6. Pagos

### Modo de prueba (por defecto)

Sin `STRIPE_SECRET_KEY` y con `ALLOW_TEST_PAYMENTS="true"`, el checkout muestra un aviso de **modo prueba** y permite pagar con `POST /api/orders/[orderNumber]/pay-test`. El pedido queda `PAID` con `paymentProvider = "test"` y se dispara el flujo de fabricación (también en modo prueba). No se procesa ningún dato de tarjeta ni se contacta con Stripe.

### Stripe real

1. Define en `.env`:
   ```env
   STRIPE_SECRET_KEY="sk_live_..."        # o sk_test_...
   STRIPE_WEBHOOK_SECRET="whsec_..."
   APP_URL="https://tu-dominio.com"
   ALLOW_TEST_PAYMENTS="false"
   ```
2. En el dashboard de Stripe crea un webhook a:
   `https://tu-dominio.com/api/webhooks/stripe`
   con los eventos:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `checkout.session.async_payment_failed`
   - `payment_intent.payment_failed`
   - `checkout.session.expired`
3. El webhook **verifica la firma**; los eventos se registran en `WebhookEvent` para idempotencia.

Nunca se almacenan números de tarjeta, CVC ni datos sensibles: solo identificadores de sesión/pago de Stripe.

### Reanudar un pago pendiente

Si el cliente cancela la pasarela, cierra la ventana o la sesión de Stripe caduca, el pedido queda pendiente sin crear
duplicados. Desde la página del pedido (`/orders/[orderNumber]`) o desde `/checkout/success` aparece **Completar pago /
Reanudar pago**, que llama a `POST /api/orders/[orderNumber]/pay`. Ese endpoint reutiliza el mismo pedido, valida el
token de acceso o la sesión y abre una nueva sesión de Stripe (o el pago de prueba si no hay Stripe configurado).

Los webhooks solo se consideran duplicados ante una violación de unicidad real (`P2002`). Si el procesamiento falla, el
evento registrado se elimina para que el reintento del proveedor vuelva a procesarse en lugar de descartarse.

---

## 7. Printful (print-on-demand)

### Modo de prueba (por defecto)

Sin `PRINTFUL_API_KEY`, cada pedido pagado crea un `Fulfillment` con `mode = "test"` y un identificador `test_...`. La UI lo etiqueta como **fabricación en modo prueba**. Los estados se pueden avanzar desde el panel (`IN_PRODUCTION` → `SHIPPED` → `DELIVERED`) para probar el flujo completo.

### Activación real

1. Define:
   ```env
   PRINTFUL_API_KEY="..."
   PRINTFUL_STORE_ID="..."
   PRINTFUL_WEBHOOK_SECRET="..."     # recomendado
   PRINTFUL_TEST_MODE="false"
   ```
2. Asocia cada producto con su variante Printful en **Admin → Productos → Variantes del proveedor** (`{ "M|Negro": "sync_variant_id" }`). Sin mapeo, el pedido se bloquea con un aviso claro en vez de enviarse mal.
3. Al pagar, el pedido se envía a `https://api.printful.com/orders?confirm=true&update_existing=true`: la orden **entra directamente en producción**, sin quedarse en borrador.
4. Configura el webhook en Printful hacia:
   `https://tu-dominio.com/api/webhooks/printful?secret=TU_SECRETO`
   Eventos: `package_shipped`, `order_failed`, `order_canceled`, `order_delivered` (y los que uses).
5. Si defines `PRINTFUL_WEBHOOK_SECRET`, se exige el secreto de la URL (`?secret=...`) o una firma HMAC-SHA256 válida. La API v1 de Printful no firma el cuerpo, por eso se admite el secreto compartido. Los eventos se deduplican por `eventId` en `WebhookEvent`.
6. Los envíos actualizan automáticamente `Fulfillment` y el estado del pedido a `SHIPPED`, guardando número de seguimiento, transportista y URL.
7. Si Printful rechaza una orden (variante sin mapear, dirección, archivo…), aparece como `FAILED` en el detalle del pedido con el motivo. Corrige el problema y pulsa **Reintentar producción**. **Sincronizar con Printful** refresca estado y seguimiento desde la API.

> Los archivos de producción se generan en el navegador a 3000 px y se suben al almacenamiento; el pedido guarda sus URLs para enviarlas al proveedor.

---

## 8. Almacenamiento de archivos

Por defecto: disco local en `storage/uploads/`, servido por `GET /api/files/[...key]` con comprobación de ruta.

Para S3 o compatible (AWS S3, Cloudflare R2, MinIO, Backblaze…):

```env
S3_ENDPOINT="https://s3.eu-west-1.amazonaws.com"
S3_REGION="eu-west-1"
S3_BUCKET="kinetik-uploads"
S3_ACCESS_KEY_ID="..."
S3_SECRET_ACCESS_KEY="..."
S3_PUBLIC_URL="https://cdn.example.com"
# S3_FORCE_PATH_STYLE="true"   # MinIO / algunos proveedores
```

Validaciones aplicadas: tamaño máximo 20 MB, tipo real detectado por firma de archivo (PNG/JPEG/WEBP/SVG), rechazo de SVG con scripts/eventos, nombres aleatorios y separación entre `originals`, `production` y `misc`.

---

## 9. Email

Sin SMTP, cada email se guarda en `EmailLog` y puede revisarse en **Admin → Emails** (nada se pierde).

Para envío real:

```env
SMTP_HOST="smtp.tu-proveedor.com"
SMTP_PORT="587"
SMTP_USER="..."
SMTP_PASS="..."
SMTP_FROM="KINETIK <pedidos@tu-dominio.com>"
```

Se envían confirmaciones de pedido y avisos de envío; el estado y los errores quedan registrados.

---

## 10. Migración a PostgreSQL

1. Cambia el datasource en `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Define `DATABASE_URL="postgresql://usuario:clave@host:5432/kinetik?schema=public"`.
3. Ejecuta:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init     # desarrollo
   # o, en producción:
   npx prisma migrate deploy
   npm run db:seed                        # opcional: datos demo
   ```

El esquema usa únicamente tipos portables (strings JSON para listas/objetos), por lo que no requiere cambios adicionales.

---

## 11. Seguridad

- Contraseñas con `bcrypt` (coste 12); nunca se devuelve el hash.
- Sesión JWT firmada (HS256), caducidad 7 días, cookie `HttpOnly`, `SameSite=Lax`, `Secure` en producción/HTTPS (`AUTH_COOKIE_SECURE`).
- Autorización por rol en páginas y APIs de administración (`requireAdmin`).
- Validación Zod de todas las entradas; límites de tamaño y tipo en subidas.
- Subidas identificadas por firma real del archivo (nunca por el MIME declarado); SVG saneado con decodificación de entidades para bloquear scripts, eventos, `foreignObject`, `javascript:` y SVG/HTML embebidos.
- Precios, costes y totales recalculados siempre en servidor.
- Webhooks con verificación (firma de Stripe; secreto de URL o HMAC en Printful) e idempotencia por `eventId`; los fallos de procesamiento se reintentan en lugar de marcarse como duplicados.
- Rate limiting en login/registro y endpoints sensibles.
- Sin almacenamiento de datos de tarjeta.
- Archivos servidos con validación de clave y sin listado de directorios.
- Sesiones y APIs de pedidos validadas contra la base de datos (`getSessionWithUser`), no solo contra el JWT.
- Cabeceras `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` y HSTS automático cuando `APP_URL` usa HTTPS.
- CSRF mitigado por cookies `SameSite=Lax` y APIs que exigen sesión; para producción añade tu capa habitual de proxy/WAF.

Checklist antes de publicar:

- [ ] `AUTH_SECRET` largo y aleatorio.
- [ ] Credenciales demo cambiadas o eliminadas.
- [ ] `APP_URL` con HTTPS y `ALLOW_TEST_PAYMENTS="false"`.
- [ ] Webhooks de Stripe y Printful protegidos (firma/secreto).
- [ ] Backups de base de datos y de archivos.
- [ ] HTTPS obligatorio y cabeceras de seguridad en el proxy.
- [ ] Revisar política de privacidad, términos y cookies según jurisdicción.

---

## 12. Tests

```bash
npm test
```

Cobertura actual (38 tests):

- **Pricing:** recargos de talla, personalización, envío, IVA, umbral de envío gratis, tramos de volumen, coherencia carrito/quote, modo coste + margen y casos límite.
- **Diseño:** normalización y saneado de capas, límites de texto/capas, vistas vacías y detección de diseños.
- **Validación:** registro/login, checkout, direcciones, productos de admin, tracking y utilidades.
- **Prendas:** normalización de color anti-inyección, aclarado/oscurecido, URLs, áreas de impresión y SVG seguro.
- **Printful:** resolución de variantes por modelo/talla/color y verificación de webhooks (secreto de URL y HMAC hex/base64).
- **Subidas:** detección por firma real, SVG malicioso (scripts, eventos, `foreignObject`, `javascript:`, HTML/SVG embebido) y evasiones con entidades numéricas/hexadecimales.

---

## 13. Despliegue

### Vercel (recomendado para Next.js)

1. Sube el repositorio e importa `kinetik/` como proyecto.
2. Configura todas las variables de `.env.example` en *Environment Variables*.
3. Usa una base PostgreSQL gestionada (Neon, Supabase, RDS…).
4. Define el build: `npm run build`; ejecuta `npx prisma migrate deploy` en el pipeline o manualmente.
5. Configura los webhooks con el dominio final.

> En Vercel el sistema de archivos es efímero: usa **S3/R2** para uploads en producción.

### Servidor Node / VPS

```bash
npm ci
npm run build
npx prisma migrate deploy
npm start            # o pm2/systemd detrás de Nginx/Caddy con HTTPS
```

Sirve `storage/uploads` desde el mismo proceso (`/api/files`) o migra a S3. Programa backups de base de datos y archivos.

Comprobación de salud para el balanceador o monitor:

```bash
curl -fsS https://tu-dominio.com/api/health
# {"ok":true,"db":"up","latencyMs":2,...}
```

El endpoint devuelve `503` si la base de datos no responde. No expone configuración ni secretos.

### SEO, páginas legales y errores

- `GET /robots.txt` y `GET /sitemap.xml` se generan automáticamente; el sitemap incluye los productos activos.
- Páginas legales en `/legal/terminos`, `/legal/privacidad` y `/legal/envios-devoluciones`, enlazadas desde el footer y el checkout.
- 404 personalizada (`not-found.tsx`) con accesos a la tienda y al editor.
- Datos fiscales de empresa configurables con `COMPANY_NAME`, `COMPANY_TAX_ID`, `COMPANY_ADDRESS` y `COMPANY_EMAIL`.

### Docker (referencia)

No se incluye Dockerfile para no imponer una imagen; el proyecto funciona con `node:20-alpine`, `npm ci && npm run build`, `DATABASE_URL` externa y un volumen para `storage/uploads` si no usas S3.

---

## 14. Notas sobre los modos de prueba

La UI etiqueta explícitamente:

- **Pago test** cuando se usa el pago interno simulado.
- **Fabricación en modo prueba** cuando Printful no está configurado o `PRINTFUL_TEST_MODE="true"`.

No se simula una integración real: si falta una clave, la app lo indica y usa el modo local. Al definir las claves, los flujos reales se activan sin cambios de código. Activa `ALLOW_TEST_PAYMENTS="false"` en producción para impedir pagos simulados.

---

## 15. Problemas frecuentes

| Síntoma | Solución |
| --- | --- |
| `AUTH_SECRET` ausente o inválido | Define un secreto largo en `.env` y reinicia. |
| Error de Prisma «table does not exist» | `npx prisma db push` (o `migrate deploy`). |
| El editor no carga | Comprueba las versiones fijadas de React/react-konva (`19.2.9` / `19.2.7`). |
| Los uploads desaparecen en producción | Configura S3; el disco de Vercel es efímero. |
| No llegan emails | Configura SMTP; mientras tanto revisa **Admin → Emails**. |
| Stripe redirige pero el pedido no se marca pagado | Revisa el webhook y `STRIPE_WEBHOOK_SECRET`. |
| Printful no actualiza estados | Revisa la URL/firma del webhook y el `eventId`. |

---

## 16. Licencia y créditos

Proyecto privado de demostración/producto. Tipografías: Inter y Space Grotesk (Fontsource, SIL OFL). Iconos: Lucide (ISC).
