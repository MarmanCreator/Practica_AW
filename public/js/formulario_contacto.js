const formularioContacto = document.getElementById("formulario_contacto");

// Envía el formulario por API sin recargar la página.
if (formularioContacto) {
    formularioContacto.addEventListener("submit", enviarConsultaContacto);
}

async function enviarConsultaContacto(event) {
    event.preventDefault();

    const botonEnviar = formularioContacto.querySelector('button[type="submit"]');
    botonEnviar.disabled = true;

    try {
        const datos = Object.fromEntries(new FormData(formularioContacto).entries());
        const respuesta = await fetch("/api/contacto", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(datos)
        });
        const resultado = await respuesta.json().catch(() => ({}));

        if (!respuesta.ok) {
            alert(resultado.error || "No se pudo enviar la consulta.");
            return;
        }

        formularioContacto.reset();
        alert("Tu consulta se ha enviado correctamente.");
    } catch (error) {
        console.error("Error al enviar la consulta de contacto:", error);
        alert("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
        botonEnviar.disabled = false;
    }
}
