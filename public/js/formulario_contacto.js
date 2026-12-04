const formularioContacto = document.getElementById("formulario_contacto");
const estadoFormularioContacto = document.getElementById("estado-formulario-contacto");

if (formularioContacto && estadoFormularioContacto) {
    formularioContacto.addEventListener("submit", enviarConsultaContacto);
}

async function enviarConsultaContacto(event) {
    event.preventDefault();

    const botonEnviar = formularioContacto.querySelector('button[type="submit"]');
    const textoOriginal = botonEnviar.textContent;
    botonEnviar.disabled = true;
    botonEnviar.textContent = "Enviando...";
    estadoFormularioContacto.textContent = "";

    try {
        const datos = Object.fromEntries(new FormData(formularioContacto).entries());
        const respuesta = await fetch("/api/contacto", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(datos)
        });
        const resultado = await respuesta.json().catch(() => ({}));

        if (!respuesta.ok) {
            estadoFormularioContacto.textContent =
                resultado.error || "No se pudo enviar la consulta.";
            return;
        }

        formularioContacto.reset();
        estadoFormularioContacto.textContent =
            "Tu consulta se ha enviado correctamente.";
    } catch (error) {
        console.error("Error al enviar la consulta de contacto:", error);
        estadoFormularioContacto.textContent =
            "No se pudo conectar con el servidor. Inténtalo de nuevo.";
    } finally {
        botonEnviar.disabled = false;
        botonEnviar.textContent = textoOriginal;
    }
}
