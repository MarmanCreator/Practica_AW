// Los formularios de alta/modificación y sus selectores aún usan localStorage.
const matriculasGuardadas = localStorage.getItem("matriculas");

const matriculas = matriculasGuardadas
    ? JSON.parse(matriculasGuardadas)
    : [];
localStorage.setItem("matriculas", JSON.stringify(matriculas));

const usuariosGuardados = localStorage.getItem("usuarios");

const usuarios = usuariosGuardados ? JSON.parse(usuariosGuardados) : [];

const cursosGuardados = localStorage.getItem("cursos");

const cursos = cursosGuardados ? JSON.parse(cursosGuardados) : [ ];


// Rellena los selectores con matrículas activas y entidades relacionadas disponibles.
const selectMatricula = document.getElementById("id_matricula");

if (selectMatricula) {
    for (let i = 0; i < matriculas.length; i++) {
        const matric = matriculas[i];

        if (matric.estado === "activa") {
            const opcion = document.createElement("option");
            opcion.value = matric.id_matricula;
            opcion.textContent = `${matric.id_matricula}`.trim();
            selectMatricula.appendChild(opcion);
        }
    }
}
// Rellena el selector con usuarios activos de tipo alumno.
const selectUsuario = document.getElementById("id_usuario");

if (selectUsuario) {
    for (let i = 0; i < usuarios.length; i++) {
        const user = usuarios[i];

        if (user.activo === 1 && user.rol === "alumno") {
            const opcion = document.createElement("option");
            opcion.value = obtenerIdUsuario(user);
            opcion.textContent = user.nombre;
            selectUsuario.appendChild(opcion);
        }
    }
}
//y esto para rellenar el select de cursos en el formulario de añadir matrícula, mostrando solo los cursos activos.
const selectCurso = document.getElementById("id_curso");
if (selectCurso) {
    for (let i = 0; i < cursos.length; i++) {
        const curso = cursos[i];

        if (curso.estado === "activo") {
            const opcion = document.createElement("option");
            opcion.value = curso.id_curso;
            opcion.textContent = `${curso.nombre}`.trim();
            selectCurso.appendChild(opcion);
        }
    }
}


const formularioAnyadirMatricula = document.getElementById("anyadir_matricula");
if (formularioAnyadirMatricula &&
    document.getElementById("id_usuario") &&
    document.getElementById("id_curso")) {
    formularioAnyadirMatricula.addEventListener("submit", event => {
        event.preventDefault();
        const id_usuario = Number(document.getElementById("id_usuario").value);
        const id_curso = Number(document.getElementById("id_curso").value);
        const usuario = usuarios.find(usuarioActual =>
            usuarioActual.id_usuario === id_usuario && usuarioActual.activo === 1
        );
        const curso = cursos.find(cursoActual =>
            cursoActual.id_curso === id_curso &&
            cursoActual.estado === "activo"
        );

        if (!Number.isInteger(id_usuario) || !usuario) {
            alert("No existe ningún usuario activo con ese ID.");
            return;
        }
        if (!Number.isInteger(id_curso) || !curso) {
            alert("No existe ningún curso activo con ese ID.");
            return;
        }
        if (matriculas.some(matricula =>
            matricula.id_usuario === id_usuario &&
            matricula.id_curso === id_curso &&
            matricula.estado === "activa"
        )) {
            alert("Ese usuario ya está matriculado en ese curso.");
            return;
        }
        if (usuario.rol !== "alumno") {
            alert("No se puede matricular a un administrador en un curso.");
            return;
        }

        matriculas.push({
            id_matricula: matriculas.reduce((mayorId, matricula) => Math.max(mayorId, matricula.id_matricula), 0) + 1,
            id_usuario: id_usuario,
            id_curso: id_curso,
            fecha_matricula: fechaHoraActual(),
            estado: "activa"
        });
        localStorage.setItem("matriculas", JSON.stringify(matriculas));
        alert("La matrícula se ha añadido correctamente.");
        window.location.href = "/gestiones_administrador/gestion_matriculas";
    });
}

const formularioEliminarMatricula = document.getElementById("eliminar_matricula");
if (formularioEliminarMatricula) {
    formularioEliminarMatricula.addEventListener("submit", event => {
        event.preventDefault();
        const id = Number(document.getElementById("id_matricula").value);
        const matricula = matriculas.find(matriculaActual =>
            matriculaActual.id_matricula === id && matriculaActual.estado === "activa"
        );

        if (!Number.isInteger(id) || !matricula) {
            alert("No existe ninguna matrícula activa con ese ID.");
            return;
        }

        matricula.estado = "cancelada";
        localStorage.setItem("matriculas", JSON.stringify(matriculas));
        alert("La matrícula se ha cancelado correctamente.");
        window.location.href = "/gestiones_administrador/gestion_matriculas";
    });
}

const formularioModificarMatricula = document.getElementById("modificar_matricula");
if (formularioModificarMatricula) {
    formularioModificarMatricula.addEventListener("submit", event => {
        event.preventDefault();
        const id = Number(document.getElementById("id_matricula").value);
        const matricula = matriculas.find(matriculaActual =>
            matriculaActual.id_matricula === id && matriculaActual.estado === "activa"
        );

        if (!Number.isInteger(id) || !matricula) {
            alert("No existe ninguna matrícula activa con ese ID.");
            return;
        }

        const idUsuarioIntroducido = document.getElementById("id_usuario").value;
        const idCursoIntroducido = document.getElementById("id_curso").value;
        const id_usuario = idUsuarioIntroducido === ""
            ? matricula.id_usuario
            : Number(idUsuarioIntroducido);
        const id_curso = idCursoIntroducido === ""
            ? matricula.id_curso
            : Number(idCursoIntroducido);
        const usuario = usuarios.find(usuarioActual =>
            usuarioActual.id_usuario === id_usuario && usuarioActual.activo === 1
        );
        const curso = cursos.find(cursoActual =>
            cursoActual.id_curso === id_curso &&
            cursoActual.estado === "activo"
        );

        if (idUsuarioIntroducido !== "" && (!Number.isInteger(id_usuario) || !usuario)) {
            alert("No existe ningún usuario activo con ese ID.");
            return;
        }
        if (idCursoIntroducido !== "" && (!Number.isInteger(id_curso) || !curso)) {
            alert("No existe ningún curso activo con ese ID.");
            return;
        }
        if (matriculas.some(matriculaActual =>
            matriculaActual.id_matricula !== id &&
            matriculaActual.id_usuario === id_usuario &&
            matriculaActual.id_curso === id_curso &&
            matriculaActual.estado === "activa"
        )) {
            alert("Ese usuario ya está matriculado en ese curso.");
            return;
        }

        matricula.id_usuario = id_usuario;
        matricula.id_curso = id_curso;
        localStorage.setItem("matriculas", JSON.stringify(matriculas));
        alert("La matrícula se ha modificado correctamente.");
        window.location.href = "/gestiones_administrador/gestion_matriculas";
    });
}

const contenedorTarjetas = document.querySelector(".tarjetas");
const es_mis_matriculas = document.getElementById("tarjetas-mis-matriculas");

if (es_mis_matriculas) {
    // Pedimos directamente las matrículas del alumno autenticado;
    // el servidor lee el id_usuario de req.session y devuelve 401/403 si no aplica.
    fetch("/api/matriculas", { cache: "no-store" })
        .then(async respuesta => {
            const datos = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
            }
            return datos;
        })
        .then(listaMatriculas => {
            mostrarMisMatriculas(listaMatriculas);
        })
        .catch(error => {
            console.error("No se pudieron cargar las matrículas del usuario:", error);
            contenedorTarjetas.textContent = error.message || "No se pudieron cargar tus matrículas.";
        });
} else if (contenedorTarjetas) {
    fetch("/api/matriculas/admin", { cache: "no-store" })
        .then(async respuesta => {
            const datos = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
            }
            if (!Array.isArray(datos)) {
                throw new Error("La respuesta de matrículas no tiene un formato válido.");
            }
            return datos;
        })
        .then(mostrarMatriculasAdmin)
        .catch(error => {
            console.error("No se pudieron cargar las matrículas:", error);
            mostrarErrorMatriculas("No se pudo cargar la información de las matrículas.");
        });
}

function mostrarMatriculasAdmin(listaMatriculas) {
    const fragmento = document.createDocumentFragment();
    const titulo = document.createElement("h3");
    titulo.textContent = "Matrículas activas";

    const total = document.createElement("p");
    total.className = "total-cursos";
    total.id = "total-matriculas";
    total.textContent = `Matrículas activas: ${listaMatriculas.length}`;

    if (listaMatriculas.length === 0) {
        const vacio = document.createElement("p");
        vacio.textContent = "No hay matrículas activas.";
        fragmento.appendChild(vacio);
    }

    for (const matricula of listaMatriculas) {
        const tarjeta = document.createElement("article");
        tarjeta.className = "tarjeta";
        tarjeta.dataset.busqueda = [
            matricula.usuario_nombre,
            matricula.curso_nombre
        ].filter(Boolean).join(" ");

        const cabecera = document.createElement("h4");
        cabecera.textContent = `Matrícula ${matricula.id_matricula}`;
        tarjeta.append(
            cabecera,
            crearParrafoMatricula("Alumno", matricula.usuario_nombre),
            crearParrafoMatricula("ID del alumno", matricula.id_usuario),
            crearParrafoMatricula("Curso", matricula.curso_nombre),
            crearParrafoMatricula("ID del curso", matricula.id_curso),
            crearParrafoMatricula("Fecha de matrícula", formatearFechaCorta(matricula.fecha_matricula))
        );

        const botonDetalle = document.createElement("button");
        botonDetalle.type = "button";
        botonDetalle.textContent = "Ver en detalle";
        botonDetalle.addEventListener("click", () => {
            window.location.href = `/detalle_matricula?id=${encodeURIComponent(matricula.id_matricula)}`;
        });
        tarjeta.appendChild(botonDetalle);
        fragmento.appendChild(tarjeta);
    }

    contenedorTarjetas.replaceChildren(fragmento);
    contenedorTarjetas.prepend(titulo, total);
}

function mostrarErrorMatriculas(mensaje) {
    const error = document.createElement("p");
    error.className = "error-catalogo";
    error.textContent = mensaje;
    contenedorTarjetas.replaceChildren(error);
}

function mostrarMisMatriculas(listaMatriculas) {
    const fragmento = document.createDocumentFragment();

    const titulo = document.createElement("h3");
    titulo.textContent = "Mis matrículas";

    const total = document.createElement("p");
    total.className = "total-cursos";
    total.id = "total-matriculas";
    total.textContent = "Matrículas registradas: " + listaMatriculas.length;

    if (listaMatriculas.length === 0) {
        const vacio = document.createElement("p");
        vacio.textContent = "Todavía no tienes matrículas registradas.";
        contenedorTarjetas.replaceChildren(vacio);
        contenedorTarjetas.prepend(titulo, total);
        return;
    }

    for (let i = 0; i < listaMatriculas.length; i++) {
        const matriculaActual = listaMatriculas[i];
        const esCancelada = matriculaActual.estado === "cancelada";

        const card = document.createElement("article");
        card.className = `tarjeta ${esCancelada ? "tarjeta-cancelada" : "tarjeta-activa"}`;
        card.dataset.busqueda = matriculaActual.curso_nombre || "";

        // 1º Título: Matrícula "Nombre del curso"
        const cabecera = document.createElement("h4");
        cabecera.textContent = `Matrícula ${matriculaActual.curso_nombre || "Curso"}`;
        card.appendChild(cabecera);

        const fechasCurso = `${formatearFechaCorta(matriculaActual.fecha_inicio)} - ${formatearFechaCorta(matriculaActual.fecha_fin)}`;

        card.appendChild(crearParrafoMatricula("Estado", matriculaActual.estado));
        card.appendChild(crearParrafoMatricula("Id del curso", matriculaActual.id_curso));
        card.appendChild(crearParrafoMatricula("Horario", matriculaActual.horario || "No especificado"));
        card.appendChild(crearParrafoMatricula("Fechas del curso", fechasCurso));
        card.appendChild(crearParrafoMatricula("Fecha de matrícula", formatearFechaCorta(matriculaActual.fecha_matricula)));

        const botonDetalle = document.createElement("button");
        botonDetalle.type = "button";
        botonDetalle.textContent = "Ver en detalle";
        botonDetalle.addEventListener("click", () => {
            window.location.href = `/detalle_matricula?id=${encodeURIComponent(matriculaActual.id_matricula)}`;
        });
        card.appendChild(botonDetalle);

        // 3º Botón de cancelar/reactivar debajo de todos los datos
        const botonEstado = document.createElement("button");
        botonEstado.type = "button";
        botonEstado.className = "boton-estado-matricula";

        if (matriculaActual.estado === "activa") {
            botonEstado.textContent = "Cancelar matrícula";
            botonEstado.addEventListener("click", () =>
                actualizarEstadoMatricula(matriculaActual.id_matricula, "cancelada", botonEstado)
            );
        } else {
            botonEstado.textContent = "Reactivar matrícula";
            botonEstado.addEventListener("click", () =>
                actualizarEstadoMatricula(matriculaActual.id_matricula, "activa", botonEstado)
            );
        }

        card.appendChild(botonEstado);
        fragmento.appendChild(card);
    }

    contenedorTarjetas.replaceChildren(fragmento);
    contenedorTarjetas.prepend(titulo, total);
}


function crearParrafoMatricula(etiqueta, valor) {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = etiqueta + ": ";
    p.appendChild(strong);
    p.appendChild(document.createTextNode(String(valor)));
    return p;
}

function formatearFechaCorta(fecha) {
    if (!fecha) return "No especificada";
    return String(fecha).slice(0, 10);
}





function fechaHoraActual() {
    const ahora = new Date();
    const formato = numero => String(numero).padStart(2, "0");
    return `${ahora.getFullYear()}-${formato(ahora.getMonth() + 1)}-${formato(ahora.getDate())} ` +
        `${formato(ahora.getHours())}:${formato(ahora.getMinutes())}:${formato(ahora.getSeconds())}`;
}

async function actualizarEstadoMatricula(idMatricula, nuevoEstado, boton) {
    if (boton) boton.disabled = true;

    try {
        const respuesta = await fetch(`/api/matriculas/${encodeURIComponent(idMatricula)}/estado`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ estado: nuevoEstado })
        });

        const datos = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            alert(datos.error || "No se pudo actualizar el estado de la matrícula.");
            return;
        }

        // Recargamos la lista desde la BD para ver el estado y las fechas actualizadas
        const recarga = await fetch("/api/matriculas", { cache: "no-store" });
        if (recarga.ok) {
            const listaActualizada = await recarga.json();
            mostrarMisMatriculas(listaActualizada);
        }
    } catch (error) {
        console.error("Error al cambiar el estado de la matrícula:", error);
        alert("Error de conexión al actualizar la matrícula.");
    } finally {
        if (boton) boton.disabled = false;
    }
}
