const contenedorDetalleCurso = document.getElementById("detalle-curso");
const idCursoSolicitado = Number(new URLSearchParams(window.location.search).get("id"));
const botonVolverCatalogo = document.getElementById("volver-catalogo");

// Configura el regreso al catálogo y consulta los datos solo si existe el contenedor.
if (botonVolverCatalogo) {
    botonVolverCatalogo.addEventListener("click", () => {
        window.location.href = "/catalogo_cursos";
    });
}

if (contenedorDetalleCurso) {
    cargarDetalleCurso();
}

async function cargarDetalleCurso() {
    if (!Number.isInteger(idCursoSolicitado) || idCursoSolicitado <= 0) {
        mostrarErrorDetalle("El curso solicitado no es válido.");
        return;
    }

    try {
        const [respuestaCursos, usuario] = await Promise.all([
            fetch("/api/cursos"),
            obtenerUsuarioActual()
        ]);

        if (!respuestaCursos.ok) {
            throw new Error(`Error HTTP ${respuestaCursos.status}`);
        }

        const cursos = await respuestaCursos.json();
        const curso = cursos.find(item => Number(item.id_curso) === idCursoSolicitado);

        if (!curso) {
            mostrarErrorDetalle("No se encontró un curso activo con ese ID.");
            return;
        }

        const matriculasActivas = usuario &&
            usuario.activo === 1 &&
            usuario.rol === "alumno"
            ? await window.obtenerMatriculasActivasUsuario()
            : [];
        const matriculaActiva = matriculasActivas.find(matricula =>
            Number(matricula.id_curso) === Number(curso.id_curso)
        );

        mostrarDetalle(curso, usuario, matriculaActiva);
    } catch (error) {
        console.error("No se pudo cargar el detalle del curso:", error);
        mostrarErrorDetalle("No se pudo cargar la información del curso.");
    }
}

// Obtiene la identidad de la sesión sin impedir que se muestre el curso a visitantes.
async function obtenerUsuarioActual() {
    try {
        const respuesta = await fetch("/api/auth/session", { cache: "no-store" });
        if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
        const { usuario } = await respuesta.json();
        return usuario;
    } catch (error) {
        console.error("No se pudo consultar la sesión:", error);
        return null;
    }
}

// Presenta la información del curso y ofrece matrícula solo a alumnos activos.
function mostrarDetalle(curso, usuario, matriculaActiva) {
    const titulo = document.createElement("h2");
    titulo.textContent = curso.nombre;

    const contenido = document.createElement("div");
    contenido.className = "ver-detalle-contenido ver-detalle-con-imagen";

    if (curso.imagen) {
        const imagen = document.createElement("img");
        imagen.className = "ver-detalle-imagen";
        imagen.src = /^https?:\/\//i.test(curso.imagen) || curso.imagen.startsWith("/")
            ? curso.imagen
            : `/${curso.imagen}`;
        imagen.alt = `Imagen del curso ${curso.nombre}`;
        contenido.appendChild(imagen);
    } else {
        const sinImagen = document.createElement("p");
        sinImagen.className = "ver-detalle-sin-imagen";
        sinImagen.textContent = "Este curso no tiene una imagen disponible.";
        contenido.appendChild(sinImagen);
    }

    const informacion = document.createElement("div");
    informacion.className = "ver-detalle-informacion";
    const datoPlazas = crearDato("Plazas disponibles", curso.plazas_disponibles);
    datoPlazas.dataset.cursoPlazas = curso.id_curso;
    informacion.append(
        crearDato("ID", curso.id_curso),
        crearDato("Descripción", curso.descripcion || "Sin descripción."),
        crearDato("Fechas", `${formatearFechaDetalle(curso.fecha_inicio)} - ${formatearFechaDetalle(curso.fecha_fin)}`),
        crearDato("Horario", curso.horario || "No especificado"),
        datoPlazas,
        crearDato("Aula", curso.aula_nombre || "No especificada"),
        crearDato("Docente", curso.docente_nombre || "No especificado")
    );

    if (usuario && usuario.activo === 1 && usuario.rol === "alumno") {
        if (matriculaActiva) {
            informacion.appendChild(
                window.crearBotonDetalleMatricula(matriculaActiva.id_matricula)
            );
        } else if (Number(curso.plazas_disponibles) > 0) {
            const botonMatricula = document.createElement("button");
            botonMatricula.type = "button";
            botonMatricula.textContent = "Matricularse";
            botonMatricula.addEventListener("click", () => {
                window.matricularEnCurso(curso, usuario, botonMatricula);
            });
            informacion.appendChild(botonMatricula);
        } else {
            informacion.appendChild(window.crearAvisoSinPlazas());
        }
    }

    contenido.appendChild(informacion);
    contenedorDetalleCurso.replaceChildren(titulo, contenido);
}

function crearDato(etiqueta, valor) {
    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");
    fuerte.textContent = `${etiqueta}: `;
    parrafo.append(fuerte, document.createTextNode(String(valor)));
    return parrafo;
}

function formatearFechaDetalle(fecha) {
    return fecha ? String(fecha).slice(0, 10) : "No especificada";
}

// Sustituye el detalle por un mensaje cuando falla la carga o el ID no es válido.
function mostrarErrorDetalle(mensaje) {
    const error = document.createElement("p");
    error.className = "error-catalogo";
    error.textContent = mensaje;
    contenedorDetalleCurso.replaceChildren(error);
}
