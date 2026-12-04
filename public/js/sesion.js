// Cierra la sesión en el servidor y vuelve al menú al completarse la petición.
async function cerrarSesion() {
    try {
        const respuesta = await fetch("/api/auth/logout", { method: "POST" });
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
        alert("Has cerrado sesión correctamente.");
        window.location.href = "/menu_inicio";
    } catch (error) {
        console.error("No se pudo cerrar la sesión:", error);
        alert("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
}
