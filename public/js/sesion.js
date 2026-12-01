
//Todo el cçodigo está embuelto sobre este eventLissener para no cometer el error
//de manipular botones y textos que el navegador aun no ha pintado en la pantalla.
//Este evento garantiza que el script espera a que el árbol DOM del HTML actual esté 
//construido al 100% en la memoria antes de intentar leerlo o modificarlo.
//Literalmente DOMContentLoaded significa el contenido del DOM ha sido cargado.

// Al cargar la página, consultamos la sesión del servidor; no usamos sessionStorage
// como fuente de autenticación.
document.addEventListener("DOMContentLoaded", async () => {
    
     /*La web tiene amnesia por defecto. Cuando saltas de inicio_sesion a menu_inicio, 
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
        "/mis_matriculas",
        "/perfil",
        "/consultar_perfil",
        "/cerrar_sesion",
        "/administracion"
    ];
    const intentaAccesoPrivado = paginasPrivadas.includes(rutaActual);

    if (!usuarioActivo && intentaAccesoPrivado) {
        window.location.replace("/inicio_sesion");
        return;
    }

    if (usuarioActivo && usuarioActivo.rol !== "admin" &&
        rutaActual === "/administracion") {
        window.location.replace("/menu_inicio");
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
            if (href.includes("/registro") || href.includes("/inicio_sesion")) {
                ocultarElemento();
            }
            if (usuarioActivo.rol !== "admin" && href.includes("/administracion")) {
                ocultarElemento();
            }
        } else if (
            href.includes("/perfil") ||
            href.includes("/mis_matriculas") ||
            href.includes("/administracion")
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
        window.location.href = "/menu_inicio";
    } catch (error) {
        console.error("No se pudo cerrar la sesión:", error);
        alert("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
}
