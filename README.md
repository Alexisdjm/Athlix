# ATHLIX

ATHLIX es un storefront headless de calzado deportivo. Shopify es el backend de comercio y el CMS. Next.js renderiza el frontend y ejecuta las lecturas de servidor contra la Storefront API.

Esta fase deja lista la conexión con Shopify. El catálogo, el carrito, el checkout y las cuentas de cliente se implementan después.

## Stack

- Next.js 16.5.1 con App Router, Cache Components y Partial Prefetching
- React 19 y TypeScript
- Tailwind CSS 4 con Turbopack
- Hydrogen 2026.10.4 como SDK de Storefront API, sin Remix, React Router ni Oxygen
- ESLint 9.39.5
- npm

El despliegue previsto es Vercel. Esta fase no despliega la aplicación.

## Arquitectura

```text
app/                         App Router existente
  dev/shopify/page.tsx       Diagnóstico solo en desarrollo
components/dev/              Vista del diagnóstico, sin acceso a tokens
lib/shopify/
  config.ts                  Validación de variables de entorno
  client.ts                  Cliente privado de Storefront API
  errors.ts                  Errores HTTP, GraphQL y de configuración
  constants.ts               Versión de API alineada con Hydrogen
  i18n.ts                    Mercado único EN/US de esta fase
  cache.ts                   Tags para invalidación futura
  fragments/                 Fragmentos GraphQL
  queries/                   Operaciones GraphQL
  services/                  Lecturas de catálogo
  types/                     Datos que puede ver la interfaz
scripts/check-graphql.mjs    Validación GraphQL en Windows
```

El alias `@/*` apunta a la raíz del repositorio. La aplicación ya usaba `app/` en la raíz, así que la integración no mueve el App Router a `src/`.

Los componentes visuales reciben datos ya consultados. No importan el cliente ni leen `process.env`. Los módulos que hablan con Shopify importan `server-only`, que Next.js resuelve desde su runtime de servidor.

## Requisitos

Versiones usadas en este entorno:

- Node.js 22.16.0
- npm 10.9.2

No hace falta actualizar Node ni npm. Instala las dependencias con el lockfile existente:

```bash
npm install
```

## Variables de entorno

Copia los nombres desde [`.env.example`](.env.example) a `.env.local`. Ese archivo local ya existe como plantilla comentada y está ignorado por git.

| Variable | Uso en esta fase |
| --- | --- |
| `PUBLIC_STORE_DOMAIN` | Dominio `*.myshopify.com`. Obligatorio. El valor `your-store.myshopify.com` se trata como configuración pendiente. |
| `PRIVATE_STOREFRONT_API_TOKEN` | Token privado. Obligatorio para las lecturas de servidor. Nunca uses el prefijo `NEXT_PUBLIC_`. |
| `PUBLIC_STOREFRONT_API_TOKEN` | No es necesario mientras las llamadas salgan del servidor. |
| `PUBLIC_STOREFRONT_ID` | Opcional. Identificador del storefront para fases posteriores. |

La versión de Storefront API es `2026-10`, la que incluye Hydrogen 2026.10.4. No hay una variable aparte: una versión distinta dejaría de coincidir con los tipos de `gql()`.

Customer Account API no se configura en esta fase. `SHOP_ID`, `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID` y `CUSTOMER_ACCOUNT_SESSION_SECRET` quedan documentados en `.env.example` y no se validan.

Si falta una variable obligatoria, la aplicación no inventa una conexión. `/dev/shopify` muestra los nombres que faltan, nunca sus valores.

## Shopify Admin

1. Abre el canal de ventas **Headless** y el storefront **Athlix Headless**.
2. Copia el dominio `*.myshopify.com` de la tienda. En Admin suele estar en **Settings → Domains**.
3. En el storefront Headless, abre el acceso a **Storefront API** y copia el **private access token**.
4. Guarda el dominio y el token en `.env.local`.
5. Reinicia `npm run dev` después de cambiar variables.

### Permisos de Storefront API

La consulta de esta fase necesita el scope `unauthenticated_read_product_listings`. Con ese permiso se leen el nombre de la tienda, los productos publicados, la imagen destacada, el precio mínimo y `availableForSale`.

`unauthenticated_read_product_inventory` no es necesario todavía. Reservalo para cuando se muestre la cantidad de inventario. Los scopes de contenidos, metafields, metaobjects y clientes tampoco se usan en esta fase.

### Publicar productos

Un producto solo aparece en la Storefront API si está activo y publicado en el canal **Headless** / **Athlix Headless**. Desde el producto, abre la publicación de canales de venta e incluye ese canal. Si la consulta conecta y la lista llega vacía, la tienda respondió y no hay productos publicados en el canal.

## Ejecutar

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). La comprobación de Shopify está en [http://localhost:3000/dev/shopify](http://localhost:3000/dev/shopify).

`npm run dev` ejecuta primero `hydrogen skills check --mode=warn`. Si las skills empaquetadas no están sincronizadas, el aviso indica `npx @shopify/hydrogen skills sync` y el servidor sigue arrancando. En este directorio de OneDrive ese sync puede fallar con `EPERM` al renombrar la carpeta temporal. Las skills de esta versión siguen disponibles en `node_modules/@shopify/hydrogen/skills`.

## Validar la conexión

1. Completa `.env.local` con el dominio real y el token privado.
2. Reinicia el servidor de desarrollo.
3. Abre `/dev/shopify`.

Estados posibles:

- **Configuration pending:** faltan variables. No se llama a Shopify.
- **Connected** con el nombre de la tienda y hasta cinco productos: la Storefront API respondió.
- **Connected** sin productos: la API respondió y el canal Headless no tiene productos publicados.
- **Connection failed:** Shopify rechazó la petición o no se pudo alcanzar. El mensaje no incluye el token ni el cuerpo de la respuesta. El request ID, si existe, sirve para soporte.

En producción esa ruta responde como no disponible (`notFound()`). No enlaza secretos ni forma parte del catálogo público.

Comprobaciones del proyecto:

```bash
npm run typecheck
npm run check:graphql
npm run lint
npm run build
```

`npm run check:graphql` usa el validador `gql.tada` que invoca Hydrogen, con las rutas del esquema en relativo. En Windows, `hydrogen gql check` pasa rutas absolutas `C:\...` y `gql.tada` las interpreta como URLs, así que el comando oficial falla antes de leer el esquema local. El script del repositorio evita ese fallo sin cambiar el esquema ni los documentos.

## Override de `cross-spawn`

`@shopify/hydrogen@2026.10.4` declara `cross-spawn@7.0.6`. Esa versión tiene un aviso de seguridad. `package.json` fuerza `cross-spawn@7.1.2` para todo el árbol:

```json
"overrides": {
  "cross-spawn": "7.1.2"
}
```

No quites el override ni ejecutes `npm audit fix --force`. Cuando Hydrogen publique una dependencia segura, se puede retirar con una revisión aparte.

## Decisiones

- El cliente de catálogo es `private_no_buyer_context`. Usa el token privado, no envía IP del comprador y puede compartirse entre visitantes. El cliente `private`, con IP de confianza desde `x-forwarded-for` en Vercel, queda para carrito y datos personales. No se crea en esta fase porque todavía no hay una petición por comprador.
- Hydrogen también ofrece un cliente público y acceso sin token contra `mock.shop`. Esta tienda ya existe, así que las lecturas de servidor usan el token privado y no simulan una tienda de prueba.
- La caché de catálogo es la de Next.js Cache Components (`use cache`, perfil `hours`, tags `shopify:catalog` y `shopify:products`). No se activa la caché de subpeticiones de Hydrogen porque depende de un almacén tipo Oxygen que esta aplicación no tiene. Una segunda caché no aportaría invalidación distinta.
- Precios y disponibilidad viajan en la misma entrada de catálogo. Un webhook posterior puede invalidarla con `revalidateTag("shopify:products")`. Carrito, sesión y datos de cliente no deben usar esa entrada.
- El diagnóstico de `/dev/shopify` no usa esa caché: cada recarga consulta la API. `getStoreCatalog()` es la lectura cacheada para las páginas futuras.
- El mercado inicial es `EN` / `US`, declarado con `defineShopifyI18n`. Shopify Markets lo ampliará más adelante. La consulta pide `@inContext` y Hydrogen inyecta país e idioma desde esa definición.
- No se instaló GraphQL Codegen. Hydrogen 2026.10 tipa `gql()` con el esquema empaquetado y `StorefrontApi.ResultOf`. El plugin `@shopify/hydrogen/ts-plugin` está en `tsconfig.json` para el editor. El servidor de TypeScript del editor tiene que usar la versión del workspace para cargar plugins.
- `npx @shopify/hydrogen setup` no se volvió a ejecutar. Ese comando hace `spawn("npm")` sin shell. En Windows, `npm` es `npm.cmd` y Node devuelve `spawn npm ENOENT`. Hydrogen ya está instalado con npm.
- Cache Components, Partial Prefetching y `experimental.agentFeedback` siguen activos. Esta fase no encontró un conflicto que obligue a desactivarlos.
- `proxy.ts`, carrito, Customer Account y redirecciones de Shopify no se conectan todavía. Esos handlers pertenecen a fases que esta entrega no implementa y exigirían credenciales de Customer Account.

## Pendiente

- Homepage, header, footer y el diseño de Figma
- PLP, PDP, colecciones, búsqueda predictiva y filtros
- Carrito, Checkout y Customer Accounts
- Metafields, metaobjects y webhooks de invalidación
- Shopify Markets
- Analytics y despliegue en Vercel

## Documentación usada

- [Hydrogen en GitHub](https://github.com/Shopify/hydrogen), incluida la guía de Next.js empaquetada en `@shopify/hydrogen@2026.10.4`
- [Storefront API 2026-10](https://shopify.dev/docs/api/storefront/2026-10)
- [Headless con Storefront API](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/getting-started)
- [Next.js App Router](https://nextjs.org/docs/app)
- [Cache Components](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents)
- [`use cache`](https://nextjs.org/docs/app/api-reference/directives/use-cache)
- [`cacheTag`](https://nextjs.org/docs/app/api-reference/functions/cacheTag)
