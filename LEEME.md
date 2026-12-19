# VIBEMODA VE — publicación en GitHub + Netlify

Proyecto estático + Netlify Function (Node.js 20) + Netlify Blobs. Incluye catálogo, carrito, formulario de pedido, factura imprimible/WhatsApp y panel en `/admin`.

## 1. Antes de publicar

1. En Netlify, crea el sitio importando este repositorio de GitHub.
2. En **Site configuration → Environment variables**, crea `ADMIN_PASSWORD` con una contraseña única de al menos **12 caracteres**. No la escribas en archivos del repositorio ni la compartas.
3. Deja la configuración de compilación así: **Build command** vacío (o `npm install`), **Publish directory** `.`. El proyecto declara Node 20 en `netlify.toml`.
4. Despliega el sitio. La primera visita a `/admin` inicializa el acceso con el valor de `ADMIN_PASSWORD`.

## 2. Configurar la tienda

Entra en `https://TU-SITIO.netlify.app/admin` con la contraseña de `ADMIN_PASSWORD`.

Antes de recibir pedidos, revisa y guarda:
- Nombre, eslogan, WhatsApp internacional (Venezuela: 58 + número, sin `+`).
- Tasa BCV manual o automática.
- **Datos reales** de Pago Móvil, Zelle y/o transferencia. Los métodos sin datos quedan ocultos al cliente.
- Catálogo: nombres, precios reales, tallas, colores, disponibilidad y fotos.
- Empresas de envío, SEO y dominio propio si corresponde.

El catálogo inicial contiene productos de ejemplo y precios calculados a partir de costos mayoristas estimados. No asumas que esos precios o descripciones corresponden a tu inventario: revísalos antes de publicar.

## 3. Uso diario

- Edita productos y pulsa **Guardar y publicar**.
- Revisa los pedidos en `/admin` → **Pedidos**: busca por número, nombre, cédula, teléfono o referencia; cambia el estado; anota el número de guía y notas internas; escribe al cliente por WhatsApp con un mensaje según el estado; imprime la factura; exporta a CSV o borra pedidos de prueba.
- Verifica manualmente el pago antes de cambiar el estado a verificado/enviado. El sitio registra el pedido, pero no procesa pagos ni confirma transferencias automáticamente.
- Las facturas se generan en el navegador y el cliente las envía por WhatsApp.

## 4. Almacenamiento y despliegue

Los productos, ajustes, imágenes y pedidos se guardan en Netlify Blobs; no se guardan en el repositorio. Mantén el sitio desplegado en Netlify para que la API funcione. Cada cambio de código se publica desde GitHub mediante un nuevo deploy; los cambios hechos desde el panel se guardan directamente en Blobs.

## 5. Comprobaciones tras publicar

Abre y comprueba:
- `/` — catálogo.
- `/admin` — acceso protegido.
- `/robots.txt` y `/sitemap.xml` — SEO.
- Haz un pedido de prueba con datos y método de pago de prueba, y luego cancélalo desde el panel.

No publiques credenciales, claves API ni datos bancarios de prueba. Usa siempre HTTPS y guarda de forma segura la contraseña de administrador.
