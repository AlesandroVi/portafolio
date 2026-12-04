// Service worker del portfolio, basado en el modelo de la cátedra.
// Las líneas marcadas con "CAMBIO:" son adaptaciones a este sitio; el resto es el modelo tal cual.
// Si agregás, sacás o renombrás un archivo, actualizá ARCHIVOS_CACHE y subí el número de CACHE_NAME.

// 1. Nombre y versión de la caché
const CACHE_NAME = "mi-portfolio-v1";

// 2. Archivos principales que queremos guardar
// CAMBIO: rutas reales de este sitio (style.css y JS/script.js con mayúscula, como los pide
// index.html, con su "?v=") y TODOS los recursos: si uno solo falla, la instalación no se hace.
const ARCHIVOS_CACHE = [
    "./",
    "./index.html",
    "./manifest.json",
    "./style.css?v=2026-11-25k",
    "./JS/script.js?v=2026-12-03c",
    "./img/icons/icon-192.png",
    "./img/icons/icon-512.png",
    "./cv/CV-Miguel-Alesandro-Villalba.pdf?v=2026-11",
    "./img/favicon.svg",
    "./img/perfil.jpg",
    "./img/marca-icono.svg",
    "./img/marca-icono-sobre-oscuro.svg",
    "./img/pwa-svgrepo-com.svg",
    "./img/mantenimiento-panel.jpg",
    "./img/mantenimiento-ordenes.jpg",
    "./img/mantenimiento-orden.jpg",
    "./img/mantenimiento-repuestos.jpg",
    "./img/corralon-ventas.png",
    "./img/corralon-productos.png",
    "./img/corralon-cuentas.png",
    "./img/corralon-aumentos.png",
    "./img/docentes-inicio.jpg",
    "./img/docentes-ficha.jpg",
    "./img/docentes-horarios.jpg",
    "./img/docentes-avisos.jpg",
    "./img/mailcrm-mails.png",
    "./img/mailcrm-postulaciones.png",
    "./img/mailcrm-seguimientos.png",
    "./img/mailcrm-estadisticas.png",

    // CAMBIO: tipografías e íconos que vienen de internet. Sin esto, sin conexión
    // los íconos (correo, GitHub, tecnologías) no se verían.
    "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600&display=swap",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/webfonts/fa-solid-900.woff2",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/webfonts/fa-regular-400.woff2",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/webfonts/fa-brands-400.woff2",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/webfonts/fa-v4compatibility.woff2",
    "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/devicon.min.css",
    "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/fonts/devicon.ttf?iehcku"
    // Los archivos de letra de Google Fonts cambian según el navegador, así que no se
    // pueden listar acá: se guardan solos la primera vez que se usan (ver el evento FETCH).
];

// 3. Evento INSTALL: instalación del Service Worker
self.addEventListener("install", (event) => {

    // Abrimos la caché y guardamos los archivos
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                return cache.addAll(ARCHIVOS_CACHE);
            })
    );

    // Activamos el nuevo Service Worker sin esperar
    self.skipWaiting();
});

// 4. Evento ACTIVATE: activación del Service Worker
self.addEventListener("activate", (event) => {

    // Eliminamos las cachés de versiones anteriores
    event.waitUntil(
        caches.keys().then((nombresCache) => {
            return Promise.all(
                nombresCache.map((nombre) => {
                    if (
                        nombre.startsWith("mi-portfolio-") &&
                        nombre !== CACHE_NAME
                    ) {
                        return caches.delete(nombre);
                    }
                })
            );
        })
    );

    // El Service Worker comienza a controlar las páginas abiertas
    self.clients.claim();
});

// 5. Evento FETCH: interceptamos las solicitudes
self.addEventListener("fetch", (event) => {

    // Solo trabajamos con solicitudes GET
    // CAMBIO: también las de otros sitios (tipografías e íconos), no solo las del mismo origen
    if (
        event.request.method !== "GET" ||
        !event.request.url.startsWith("http")
    ) {
        return;
    }

    // Para las páginas HTML, intentamos primero acceder a Internet
    if (event.request.mode === "navigate") {

        event.respondWith(
            fetch(event.request)
                .then((respuesta) => {

                    // Guardamos la respuesta si fue correcta
                    if (respuesta.ok) {
                        const copia = respuesta.clone();

                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, copia);
                        });
                    }

                    return respuesta;
                })
                .catch(async () => {

                    // Si no hay Internet, buscamos el portfolio en caché
                    return (
                        await caches.match(event.request) ||
                        await caches.match("./index.html") ||
                        await caches.match("./")
                    );
                })
        );

        return;
    }

    // Para CSS, JavaScript, imágenes y otros recursos:
    // primero buscamos en la caché
    event.respondWith(
        caches.match(event.request).then((respuestaCache) => {

            // Si existe en caché, la devolvemos
            if (respuestaCache) {
                return respuestaCache;
            }

            // Si no existe, intentamos descargarla
            return fetch(event.request).then((respuesta) => {

                // Guardamos una copia de la respuesta correcta
                if (respuesta.ok) {
                    const copia = respuesta.clone();

                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, copia);
                    });
                }

                return respuesta;
            });
        })
    );
});
