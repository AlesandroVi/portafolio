// ==========================
// MENÚ DESPLEGABLE (celulares y tablets)
// ==========================

const botonMenu = document.querySelector(".menu-toggle");
const menu = document.getElementById("menu-principal");
const MEDIDA_MOVIL = 860;

function cerrarMenu() {
    if (!menu || !botonMenu) return;
    menu.classList.remove("activo");
    botonMenu.setAttribute("aria-expanded", "false");
    botonMenu.setAttribute("aria-label", "Abrir menú");
    botonMenu.querySelector("i").className = "fa-solid fa-bars";
}

function abrirMenu() {
    menu.classList.add("activo");
    botonMenu.setAttribute("aria-expanded", "true");
    botonMenu.setAttribute("aria-label", "Cerrar menú");
    botonMenu.querySelector("i").className = "fa-solid fa-xmark";
}

if (botonMenu && menu) {
    botonMenu.addEventListener("click", () => {
        menu.classList.contains("activo") ? cerrarMenu() : abrirMenu();
    });

    // Cierra al elegir una sección
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", cerrarMenu));

    // Cierra al tocar fuera del menú o con Escape
    document.addEventListener("click", (e) => {
        if (menu.classList.contains("activo") && !menu.contains(e.target) && !botonMenu.contains(e.target)) {
            cerrarMenu();
        }
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.classList.contains("activo")) {
            cerrarMenu();
            botonMenu.focus();
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > MEDIDA_MOVIL) cerrarMenu();
    });
}

// ==========================
// SECCIÓN ACTUAL EN EL MENÚ
// ==========================

const enlacesMenu = document.querySelectorAll(".menu a");
const secciones = [...enlacesMenu]
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

if ("IntersectionObserver" in window && secciones.length) {
    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (!entrada.isIntersecting) return;
            enlacesMenu.forEach((a) => {
                const actual = a.getAttribute("href") === "#" + entrada.target.id;
                if (actual) a.setAttribute("aria-current", "true");
                else a.removeAttribute("aria-current");
            });
        });
    }, { rootMargin: "-40% 0px -55% 0px" });

    secciones.forEach((s) => observador.observe(s));
}

// ==========================
// VISOR DE CAPTURAS (con anterior / siguiente dentro de cada proyecto)
// ==========================

const visor = document.getElementById("visor");

if (visor) {
    const imagenVisor = visor.querySelector("img");
    const textoVisor = visor.querySelector("figcaption");
    const botonCerrar = visor.querySelector(".visor-cerrar");
    const botonAnterior = visor.querySelector(".visor-anterior");
    const botonSiguiente = visor.querySelector(".visor-siguiente");

    let grupo = [];
    let indice = 0;
    let ultimoFoco = null;

    function mostrar(i) {
        indice = (i + grupo.length) % grupo.length;
        const img = grupo[indice];
        imagenVisor.src = img.src;
        imagenVisor.alt = img.alt;
        textoVisor.textContent = img.alt + (grupo.length > 1 ? `  (${indice + 1} de ${grupo.length})` : "");
        const varias = grupo.length > 1;
        botonAnterior.hidden = !varias;
        botonSiguiente.hidden = !varias;
    }

    function abrirVisor(img) {
        const contenedor = img.closest(".proyecto, .hero-captura");
        grupo = contenedor ? [...contenedor.querySelectorAll("img.captura, .ventana img")] : [img];
        ultimoFoco = img;
        mostrar(grupo.indexOf(img));
        visor.hidden = false;
        document.body.style.overflow = "hidden";
        botonCerrar.focus();
    }

    function cerrarVisor() {
        visor.hidden = true;
        imagenVisor.src = "";
        document.body.style.overflow = "";
        if (ultimoFoco) ultimoFoco.focus();
    }

    document.querySelectorAll("img.captura, .ventana img").forEach((img) => {
        img.tabIndex = 0;
        img.setAttribute("role", "button");
        img.setAttribute("aria-label", "Ampliar: " + img.alt);
        img.style.cursor = "zoom-in";
        img.addEventListener("click", () => abrirVisor(img));
        img.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                abrirVisor(img);
            }
        });
    });

    botonCerrar.addEventListener("click", cerrarVisor);
    botonAnterior.addEventListener("click", () => mostrar(indice - 1));
    botonSiguiente.addEventListener("click", () => mostrar(indice + 1));

    visor.addEventListener("click", (e) => {
        if (e.target === visor || e.target.tagName === "FIGURE") cerrarVisor();
    });

    document.addEventListener("keydown", (e) => {
        if (visor.hidden) return;
        if (e.key === "Escape") cerrarVisor();
        if (e.key === "ArrowLeft" && grupo.length > 1) mostrar(indice - 1);
        if (e.key === "ArrowRight" && grupo.length > 1) mostrar(indice + 1);
        // Mantiene el foco dentro del visor
        if (e.key === "Tab") {
            const botones = [...visor.querySelectorAll("button:not([hidden])")];
            const primero = botones[0];
            const ultimo = botones[botones.length - 1];
            if (e.shiftKey && document.activeElement === primero) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primero.focus();
            }
        }
    });

    // Deslizar con el dedo en el celular
    let inicioX = null;
    visor.addEventListener("touchstart", (e) => { inicioX = e.touches[0].clientX; }, { passive: true });
    visor.addEventListener("touchend", (e) => {
        if (inicioX === null || grupo.length < 2) return;
        const distancia = e.changedTouches[0].clientX - inicioX;
        if (Math.abs(distancia) > 50) mostrar(indice + (distancia < 0 ? 1 : -1));
        inicioX = null;
    });
}

// ==========================
// PROYECTOS QUE ENTRAN AL SCROLLEAR
// ==========================

const aRevelar = document.querySelectorAll(".proyecto, .proyecto-mini");
const conMovimiento = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if ("IntersectionObserver" in window && conMovimiento) {
    const lista = [...aRevelar];
    const revelador = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (!entrada.isIntersecting) return;
            // Muestra este proyecto y los de arriba (por si se saltaron con el índice)
            lista.slice(0, lista.indexOf(entrada.target) + 1).forEach((el) => {
                el.classList.add("visible");
                revelador.unobserve(el);
            });
        });
    }, { rootMargin: "0px 0px -12% 0px" });

    aRevelar.forEach((el) => {
        // Lo que ya está en pantalla al cargar no se esconde
        if (el.getBoundingClientRect().top < window.innerHeight) return;
        el.classList.add("revelar");
        revelador.observe(el);
    });
}

// ==========================
// FUNCIONES PLEGABLES (en pantallas chicas se ven las 3 primeras)
// ==========================

document.querySelectorAll(".proyecto .funciones").forEach((lista, i) => {
    const total = lista.children.length;
    if (total <= 3) return;

    if (!lista.id) lista.id = "funciones-" + (i + 1);
    lista.classList.add("plegada");

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "ver-funciones";
    boton.setAttribute("aria-controls", lista.id);
    boton.setAttribute("aria-expanded", "false");

    function actualizar() {
        const abierta = !lista.classList.contains("plegada");
        boton.setAttribute("aria-expanded", String(abierta));
        boton.innerHTML = (abierta ? "Ver menos" : `Ver las ${total} funciones`) +
            ' <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
    }

    boton.addEventListener("click", () => {
        lista.classList.toggle("plegada");
        actualizar();
    });

    actualizar();
    lista.after(boton);
});

// ==========================
// AÑO DEL PIE
// ==========================

const anio = document.getElementById("anio");
if (anio) anio.textContent = new Date().getFullYear();

// ==========================
// MODO CLARO / OSCURO
// ==========================

const botonTema = document.querySelector(".boton-tema");
const metaTema = document.querySelector('meta[name="theme-color"]');

function aplicarTema(tema) {
    const claro = tema === "light";
    if (claro) document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");

    if (botonTema) {
        botonTema.setAttribute("aria-label", claro ? "Cambiar a modo oscuro" : "Cambiar a modo claro");
    }
    if (metaTema) metaTema.setAttribute("content", claro ? "#f2f2f0" : "#17181a");
}

if (botonTema) {
    aplicarTema(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");

    botonTema.addEventListener("click", () => {
        const nuevo = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
        try {
            localStorage.setItem("tema", nuevo);
        } catch (e) {}

        const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!document.startViewTransition || sinMovimiento) {
            aplicarTema(nuevo);
            return;
        }

        // El tema nuevo se expande en círculo desde el interruptor
        const r = botonTema.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

        document.documentElement.classList.add("cambiando-tema");
        const transicion = document.startViewTransition(() => aplicarTema(nuevo));
        transicion.finished.finally(() => document.documentElement.classList.remove("cambiando-tema"));
        transicion.ready.then(() => {
            document.documentElement.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] },
                { duration: 550, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" }
            );
        });
    });
}

// ==========================
// MODO SIN CONEXIÓN (service worker)
// ==========================

// Verificamos si el navegador admite Service Workers
if ("serviceWorker" in navigator) {

    // Esperamos a que la página termine de cargar
    window.addEventListener("load", () => {

        // Registramos el Service Worker
        navigator.serviceWorker.register("./sw.js")

            // Si se registra correctamente
            .then((registro) => {
                console.log("Service Worker registrado correctamente");
                console.log(registro);
            })

            // Si ocurre algún error
            .catch((error) => {
                console.error("Error al registrar el Service Worker:", error);
            });
    });
}
