const contenedorDetalleAula = document.getElementById("detalle-aula");
const idAulaSolicitada = Number(new URLSearchParams(window.location.search).get("id"));
const botonVolverAulas = document.getElementById("volver-aulas");

// Devuelve al listado y carga el detalle únicamente en la página correspondiente.
if (botonVolverAulas) {
    botonVolverAulas.addEventListener("click", () => {
        window.location.href = "/aulas";
    });
}

if (contenedorDetalleAula) {
    cargarDetalleAula();
}

async function cargarDetalleAula() {
    if (!Number.isInteger(idAulaSolicitada) || idAulaSolicitada <= 0) {
        mostrarErrorDetalleAula("El aula solicitada no es válida.");
        return;
    }

    try {
        const respuesta = await fetch("/api/aulas");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const aulas = await respuesta.json();
        if (!Array.isArray(aulas)) {
            throw new Error("La respuesta de aulas no tiene un formato válido.");
        }

        const aula = aulas.find(item => Number(item.id_aula) === idAulaSolicitada);
        if (!aula) {
            mostrarErrorDetalleAula("No se encontró un aula activa con ese ID.");
            return;
        }

        mostrarDetalleAula(aula);
    } catch (error) {
        console.error("No se pudo cargar el detalle del aula:", error);
        mostrarErrorDetalleAula("No se pudo cargar la información del aula.");
    }
}

// Construye el detalle con nodos de texto y muestra un estado alternativo si falta la imagen.
function mostrarDetalleAula(aula) {
    const titulo = document.createElement("h2");
    titulo.textContent = aula.nombre;

    const contenido = document.createElement("div");
    contenido.className = "ver-detalle-contenido ver-detalle-con-imagen";

    const informacion = document.createElement("div");
    informacion.className = "ver-detalle-informacion";
    informacion.append(
        crearDatoAula("ID", aula.id_aula),
        crearDatoAula("Edificio", aula.edificio || "No especificado"),
        crearDatoAula("Planta", aula.planta || "No especificada"),
        crearDatoAula("Capacidad", aula.capacidad),
        crearDatoAula("Equipamiento", aula.equipamiento || "Sin equipamiento especificado")
    );

    if (aula.imagen) {
        const imagen = document.createElement("img");
        imagen.className = "ver-detalle-imagen";
        imagen.src = /^https?:\/\//i.test(aula.imagen) || aula.imagen.startsWith("/")
            ? aula.imagen
            : `/${aula.imagen}`;
        imagen.alt = `Imagen del aula ${aula.nombre}`;
        contenido.appendChild(imagen);
    } else {
        const sinImagen = document.createElement("p");
        sinImagen.className = "ver-detalle-sin-imagen";
        sinImagen.textContent = "Este aula no tiene una imagen disponible.";
        contenido.appendChild(sinImagen);
    }

    contenido.appendChild(informacion);
    contenedorDetalleAula.replaceChildren(titulo, contenido);
}

function crearDatoAula(etiqueta, valor) {
    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");
    fuerte.textContent = `${etiqueta}: `;
    parrafo.append(fuerte, document.createTextNode(String(valor)));
    return parrafo;
}

// Reemplaza el contenido del detalle por un mensaje de error legible.
function mostrarErrorDetalleAula(mensaje) {
    const error = document.createElement("p");
    error.className = "error-catalogo";
    error.textContent = mensaje;
    contenedorDetalleAula.replaceChildren(error);
}
