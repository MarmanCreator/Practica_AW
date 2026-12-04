const contenedorDetalleDocente = document.getElementById("detalle-docente");
const idDocenteSolicitado = Number(new URLSearchParams(window.location.search).get("id"));
const botonVolverDocentes = document.getElementById("volver-docentes");

// Gestiona la navegación de vuelta y activa la carga en la página de detalle.
if (botonVolverDocentes) {
    botonVolverDocentes.addEventListener("click", () => {
        window.location.href = "/docentes";
    });
}

if (contenedorDetalleDocente) {
    cargarDetalleDocente();
}

async function cargarDetalleDocente() {
    if (!Number.isInteger(idDocenteSolicitado) || idDocenteSolicitado <= 0) {
        mostrarErrorDetalleDocente("El docente solicitado no es válido.");
        return;
    }

    try {
        const respuesta = await fetch("/api/docentes");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const docentes = await respuesta.json();
        if (!Array.isArray(docentes)) {
            throw new Error("La respuesta de docentes no tiene un formato válido.");
        }

        const docente = docentes.find(item =>
            Number(item.id_docente) === idDocenteSolicitado
        );
        if (!docente) {
            mostrarErrorDetalleDocente("No se encontró un docente activo con ese ID.");
            return;
        }

        mostrarDetalleDocente(docente);
    } catch (error) {
        console.error("No se pudo cargar el detalle del docente:", error);
        mostrarErrorDetalleDocente("No se pudo cargar la información del docente.");
    }
}

function mostrarDetalleDocente(docente) {
    const titulo = document.createElement("h2");
    titulo.textContent = docente.nombre;

    const contenido = document.createElement("div");
    contenido.className = "ver-detalle-contenido ver-detalle-con-imagen";

    if (docente.foto) {
        const imagen = document.createElement("img");
        imagen.className = "ver-detalle-imagen";
        imagen.src = /^https?:\/\//i.test(docente.foto) || docente.foto.startsWith("/")
            ? docente.foto
            : `/${docente.foto}`;
        imagen.alt = `Foto de ${docente.nombre}`;
        contenido.appendChild(imagen);
    } else {
        const sinImagen = document.createElement("p");
        sinImagen.className = "ver-detalle-sin-imagen";
        sinImagen.textContent = "Este docente no tiene una foto disponible.";
        contenido.appendChild(sinImagen);
    }

    const informacion = document.createElement("div");
    informacion.className = "ver-detalle-informacion";
    informacion.append(
        crearDatoDocente("ID", docente.id_docente),
        crearDatoDocente("Especialidad", docente.especialidad || "No especificada"),
        crearDatoDocente("Correo electrónico", docente.email || "No especificado"),
        crearDatoDocente("Teléfono", docente.telefono || "No especificado")
    );

    contenido.appendChild(informacion);
    contenedorDetalleDocente.replaceChildren(titulo, contenido);
}

// Crea una fila de información con texto, sin interpretar los datos como HTML.
function crearDatoDocente(etiqueta, valor) {
    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");
    fuerte.textContent = `${etiqueta}: `;
    parrafo.append(fuerte, document.createTextNode(String(valor)));
    return parrafo;
}

// Presenta un mensaje alternativo si no es posible mostrar el docente solicitado.
function mostrarErrorDetalleDocente(mensaje) {
    const error = document.createElement("p");
    error.className = "error-catalogo";
    error.textContent = mensaje;
    contenedorDetalleDocente.replaceChildren(error);
}
