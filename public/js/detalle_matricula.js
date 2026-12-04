const contenedorDetalleMatricula = document.getElementById("detalle-matricula");
const idMatriculaSolicitada = Number(new URLSearchParams(window.location.search).get("id"));
const botonVolverMatriculas = document.getElementById("volver-matriculas");

// Usa el destino indicado por la página de origen para volver al listado adecuado.
if (botonVolverMatriculas) {
    botonVolverMatriculas.addEventListener("click", () => {
        window.location.href = botonVolverMatriculas.dataset.destino;
    });
}

if (contenedorDetalleMatricula) cargarDetalleMatricula();

async function cargarDetalleMatricula() {
    if (!Number.isInteger(idMatriculaSolicitada) || idMatriculaSolicitada <= 0) {
        mostrarErrorDetalleMatricula("La matrícula solicitada no es válida.");
        return;
    }

    try {
        const respuesta = await fetch(`/api/matriculas/${idMatriculaSolicitada}`, {
            cache: "no-store"
        });
        const resultado = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            throw new Error(resultado.error || `Error HTTP ${respuesta.status}`);
        }

        mostrarDetalleMatricula(resultado);
    } catch (error) {
        console.error("No se pudo cargar el detalle de la matrícula:", error);
        mostrarErrorDetalleMatricula("No se pudo cargar la información de la matrícula.");
    }
}

// Renderiza los datos principales de la matrícula y su curso asociado.
function mostrarDetalleMatricula(matricula) {
    const titulo = document.createElement("h2");
    titulo.textContent = `Matrícula ${matricula.id_matricula}`;

    const contenido = document.createElement("div");
    contenido.className = "ver-detalle-contenido";

    const informacion = document.createElement("div");
    informacion.className = "ver-detalle-informacion";
    informacion.append(
        crearDatoMatricula("Estado", matricula.estado),
        crearDatoMatricula("Alumno", matricula.usuario_nombre),
        crearDatoMatricula("ID del alumno", matricula.id_usuario),
        crearDatoMatricula("Curso", matricula.curso_nombre),
        crearDatoMatricula("ID del curso", matricula.id_curso),
        crearDatoMatricula("Descripción del curso", matricula.descripcion || "Sin descripción."),
        crearDatoMatricula("Horario", matricula.horario || "No especificado"),
        crearDatoMatricula(
            "Fechas del curso",
            `${formatearFechaMatricula(matricula.fecha_inicio)} - ${formatearFechaMatricula(matricula.fecha_fin)}`
        ),
        crearDatoMatricula("Fecha de matrícula", formatearFechaMatricula(matricula.fecha_matricula)),
        crearDatoMatricula("Estado del curso", matricula.curso_estado)
    );

    contenido.appendChild(informacion);
    contenedorDetalleMatricula.replaceChildren(titulo, contenido);
}

function crearDatoMatricula(etiqueta, valor) {
    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");
    fuerte.textContent = `${etiqueta}: `;
    parrafo.append(fuerte, document.createTextNode(String(valor ?? "No especificado")));
    return parrafo;
}

function formatearFechaMatricula(fecha) {
    return fecha ? String(fecha).slice(0, 10) : "No especificada";
}

// Muestra un error en el contenedor del detalle sin alterar el resto de la página.
function mostrarErrorDetalleMatricula(mensaje) {
    const error = document.createElement("p");
    error.className = "error-catalogo";
    error.textContent = mensaje;
    contenedorDetalleMatricula.replaceChildren(error);
}
