
//Todo el cçodigo está embuelto sobre este eventLissener para no cometer el error
//de manipular botones y textos que el navegador aun no ha pintado en la pantalla.
//Este evento garantiza que el script espera a que el árbol DOM del HTML actual esté 
//construido al 100% en la memoria antes de intentar leerlo o modificarlo.
//Literalmente DOMContentLoaded significa el contenido del DOM ha sido cargado.

// Al cargar la página, consultamos la sesión del servidor; no usamos sessionStorage
// como fuente de autenticación.
document.addEventListener("DOMContentLoaded", async () => {
    
     /*La web tiene amnesia por defecto. Cuando saltas de inicio_sesion.html a menu_inicio.html, 
    el navegador olvida todo lo que pasó en la página anterior. El sessionStorage es como un bolsillo 
    temporal que sobrevive a esos saltos, pero se vacía al cerrar la pestaña. */
    
    let usuarioActivo = null;

    try {
        const respuesta = await fetch("/api/auth/session", { cache: "no-store" });
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
        ({ usuario: usuarioActivo } = await respuesta.json());
    } catch (error) {
        console.error("No se pudo consultar la sesión:", error);
    }


    // Esta comprobación mejora la navegación. La protección real también está en las rutas Express.
    const rutaActual = window.location.pathname;
    const paginasPrivadas = [
        "/mis_matriculas.html",
        "/perfil.html",
        "/consultar_perfil.html",
        "/cerrar_sesion.html",
        "/administracion.html",
        "/menu_inicio_admin.html",
        "/menu_inicio_alumno.html"
    ];
    const intentaAccesoPrivado = paginasPrivadas.includes(rutaActual);

    if (!usuarioActivo && intentaAccesoPrivado) {
        window.location.replace("/inicio_sesion.html");
        return;
    }

    if (usuarioActivo && usuarioActivo.rol !== "admin" &&
        ["/administracion.html", "/menu_inicio_admin.html"].includes(rutaActual)) {
        window.location.replace("/menu_inicio.html");
        return;
    }

    if (usuarioActivo && usuarioActivo.rol !== "alumno" &&
        rutaActual === "/menu_inicio_alumno.html") {
        window.location.replace("/menu_inicio.html");
        return;
    }

    const header = document.querySelector("header");
    if (header) {
        let mensajeHeader = header.querySelector("p");

        if (usuarioActivo) {
            if (!mensajeHeader) {
                mensajeHeader = document.createElement("p");
                header.appendChild(mensajeHeader);
            }
            mensajeHeader.textContent =
                `Has iniciado sesión como ${usuarioActivo.rol} (${usuarioActivo.nombre}).`;
        } else if (mensajeHeader) {
            mensajeHeader.remove();
        }
    }

    // Los enlaces se ocultan por comodidad; no sustituyen a los permisos del servidor.
    document.querySelectorAll("nav a, header a").forEach(enlace => {
        const href = enlace.getAttribute("href");
        if (!href) return;

        const ocultarElemento = () => {
            const elemento = enlace.parentElement?.tagName.toLowerCase() === "li"
                ? enlace.parentElement
                : enlace;
            elemento.style.display = "none";
        };

        if (usuarioActivo) {
            if (href.includes("/registro.html") || href.includes("/inicio_sesion.html")) {
                ocultarElemento();
            }
            if (usuarioActivo.rol !== "admin" && href.includes("/administracion.html")) {
                ocultarElemento();
            }
        } else if (
            href.includes("/perfil.html") ||
            href.includes("/mis_matriculas.html") ||
            href.includes("/administracion.html")
        ) {
            ocultarElemento();
        }
    });
});

// El logout invalida la sesión en Express; quitar datos del navegador no sería suficiente.
async function cerrarSesion() {
    try {
        const respuesta = await fetch("/api/auth/logout", { method: "POST" });
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
        window.location.href = "/menu_inicio.html";
    } catch (error) {
        console.error("No se pudo cerrar la sesión:", error);
        alert("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
}
