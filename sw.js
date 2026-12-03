// ==========================
// SERVICE WORKER: el portfolio funciona sin conexión
// ==========================
//
// Un service worker es un script que el navegador deja corriendo "en el medio" entre la
// página y la red. Acá lo usamos para:
//   1. Guardar en la caché todos los archivos del portfolio la primera vez que se visita.
//   2. Si no hay internet, responder con esa copia guardada.
//
// Cómo responde (estrategia elegida):
//   - La página (index.html): RED PRIMERO. Si hay internet se ve siempre la última versión
//     publicada; si no hay, sale de la caché.
//   - Todo lo demás (estilos, script, imágenes, fuentes, CV): sale AL INSTANTE de la caché
//     y por detrás se pide de nuevo a la red para dejar la copia al día ("stale-while-revalidate").
//
// IMPORTANTE al publicar: si agregás, sacás o renombrás un archivo, actualizá la lista
// RECURSOS de abajo y cambiá VERSION. Así se arma una caché nueva y se borra la vieja.
// (Si solo cambiás el contenido de un archivo, no hace falta: se actualiza solo.)

const VERSION = "2026-12-03a";
const CACHE = `portfolio-${VERSION}`;

// Archivos propios, con la misma ruta (y el mismo ?v=) con que los pide index.html
const RECURSOS = [
    "./",
    "index.html",
    "style.css?v=2026-11-25k",
    "JS/script.js?v=2026-12-03a",
    "manifest.json",
    "cv/CV-Miguel-Alesandro-Villalba.pdf?v=2026-11",
    "img/favicon.svg",
    "img/icono-192.png",
    "img/icono-512.png",
    "img/icono-maskable-512.png",
    "img/perfil.jpg",
    "img/marca-icono.svg",
    "img/marca-icono-sobre-oscuro.svg",
    "img/pwa-svgrepo-com.svg",
    "img/mantenimiento-panel.jpg",
    "img/mantenimiento-ordenes.jpg",
    "img/mantenimiento-orden.jpg",
    "img/mantenimiento-repuestos.jpg",
    "img/corralon-ventas.png",
    "img/corralon-productos.png",
    "img/corralon-cuentas.png",
    "img/corralon-aumentos.png",
    "img/docentes-inicio.jpg",
    "img/docentes-ficha.jpg",
    "img/docentes-horarios.jpg",
    "img/docentes-avisos.jpg",
    "img/mailcrm-mails.png",
    "img/mailcrm-postulaciones.png",
    "img/mailcrm-seguimientos.png",
    "img/mailcrm-estadisticas.png",
];

// Hojas de estilo de afuera (tipografías e íconos). Sus archivos de fuente se buscan
// adentro de cada hoja y también se guardan; si no, sin internet los íconos se verían
// como cuadraditos.
const HOJAS_EXTERNAS = [
    "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600&display=swap",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css",
    "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/devicon.min.css",
];

// Devuelve las fuentes que usa una hoja de estilo: de cada "src:" toma el PRIMER archivo,
// que es el que descarga el navegador (los demás son de repuesto para navegadores viejos).
function fuentesDeLaHoja(css, urlHoja) {
    const fuentes = new Set();
    for (const declaracion of css.match(/src:[^;}]+/g) || []) {
        const primera = declaracion.match(/url\(\s*["']?([^"')]+)["']?\s*\)/);
        if (primera) fuentes.add(new URL(primera[1], urlHoja).href);
    }
    return [...fuentes];
}

// INSTALAR: se ejecuta una vez, la primera vez que se visita (o cuando cambia este archivo)
self.addEventListener("install", (evento) => {
    evento.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        // Todo o nada: si falta un archivo propio, la instalación falla y no queda a medias
        await cache.addAll(RECURSOS);

        // Las externas: si alguna falla (ej. el CDN caído) igual se instala; la página
        // funciona offline, solo que esa tipografía o esos íconos podrían faltar
        for (const urlHoja of HOJAS_EXTERNAS) {
            try {
                const respuesta = await fetch(urlHoja);
                if (!respuesta.ok) continue;
                await cache.put(urlHoja, respuesta.clone());
                const css = await respuesta.text();
                await Promise.all(fuentesDeLaHoja(css, urlHoja).map(async (urlFuente) => {
                    const fuente = await fetch(urlFuente);
                    if (fuente.ok) await cache.put(urlFuente, fuente);
                }));
            } catch (error) {
                console.warn("No se pudo guardar", urlHoja, error);
            }
        }
        // La versión nueva toma el control sin esperar a que se cierren las pestañas
        await self.skipWaiting();
    })());
});

// ACTIVAR: borra las cachés de versiones anteriores para no ocupar espacio de más
self.addEventListener("activate", (evento) => {
    evento.waitUntil((async () => {
        for (const nombre of await caches.keys()) {
            if (nombre.startsWith("portfolio-") && nombre !== CACHE) await caches.delete(nombre);
        }
        // Empieza a atender también la pestaña que ya está abierta
        await self.clients.claim();
    })());
});

// Guarda una respuesta en la caché solo si salió bien (no guardamos errores 404 ni 500)
async function guardar(peticion, respuesta) {
    if (respuesta && respuesta.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(peticion, respuesta.clone());
    }
    return respuesta;
}

// Busca en la caché: primero la URL exacta y, si no está, la misma sin el "?v=..."
// (ej. si index.html pide script.js?v=nuevo y sin internet solo tenemos la versión anterior)
async function buscarEnCache(peticion) {
    return (await caches.match(peticion)) || (await caches.match(peticion, { ignoreSearch: true }));
}

// RESPONDER: cada vez que la página pide algo pasa por acá
self.addEventListener("fetch", (evento) => {
    const peticion = evento.request;
    // Solo lecturas (GET) de http/https; el resto sigue de largo
    if (peticion.method !== "GET" || !peticion.url.startsWith("http")) return;

    if (peticion.mode === "navigate") {
        // La página: red primero, caché de respaldo
        evento.respondWith((async () => {
            try {
                return await guardar(peticion, await fetch(peticion));
            } catch (sinConexion) {
                return (await buscarEnCache(peticion)) ||
                       (await caches.match(new URL("index.html", self.registration.scope).href)) ||
                       Response.error();
            }
        })());
        return;
    }

    // El resto: caché al instante y se renueva por detrás
    evento.respondWith((async () => {
        const enCache = await buscarEnCache(peticion);
        const desdeLaRed = fetch(peticion)
            .then((respuesta) => guardar(peticion, respuesta))
            .catch(() => null);   // sin internet: nos quedamos con la copia guardada
        if (enCache) {
            evento.waitUntil(desdeLaRed);   // que la renovación termine aunque ya respondimos
            return enCache;
        }
        return (await desdeLaRed) || Response.error();
    })());
});
