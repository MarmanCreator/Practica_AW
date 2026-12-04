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

// Referencia al formulario de alta de matrícula en la vista de administración
const formularioAnyadirMatricula = document.getElementById("anyadir_matricula");

// Carga desde la API los alumnos activos y los cursos activos con plazas libres para rellenar los <select>
async function cargarReferenciasAnyadirMatricula() {
    // Buscamos ambos desplegables en el DOM
    const selectUsu = document.getElementById("id_usuario");
    const selectCur = document.getElementById("id_curso");
    // Si alguno no existe en la página actual, salimos devolviendo false
    if (!selectUsu || !selectCur) return false;

    try {
        // Pedimos las referencias al backend evitando caché del navegador
        const respuesta = await fetch("/api/matriculas/admin/referencias", { cache: "no-store" });
        // Parseamos el JSON de respuesta (si falla, devolvemos objeto vacío)
        const datos = await respuesta.json().catch(() => ({}));
        // Si el estado HTTP no es 2xx, lanzamos error con el mensaje del servidor
        if (!respuesta.ok) {
            throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
        }

        // Guardamos la primera <option> ("Selecciona un usuario...") para no perder el placeholder
        const opcionInicialUsu = selectUsu.options[0];
        // Limpiamos el <select> de usuarios y reinsertamos solo la opción inicial
        selectUsu.replaceChildren();
        if (opcionInicialUsu) selectUsu.appendChild(opcionInicialUsu);

        // Creamos de forma segura una <option> por cada alumno activo devuelto por MariaDB
        for (const alumno of datos.alumnos || []) {
            const opcion = document.createElement("option");
            opcion.value = alumno.id_usuario;
            opcion.textContent = alumno.nombre;
            selectUsu.appendChild(opcion);
        }

        // Hacemos lo mismo con el <select> de cursos, conservando su opción inicial
        const opcionInicialCur = selectCur.options[0];
        selectCur.replaceChildren();
        if (opcionInicialCur) selectCur.appendChild(opcionInicialCur);

        // Añadimos únicamente los cursos activos con plazas libres e indicamos cuántas quedan
        for (const curso of datos.cursos || []) {
            const opcion = document.createElement("option");
            opcion.value = curso.id_curso;
            opcion.textContent = `${curso.nombre} (${curso.plazas_libres} plazas libres)`;
            selectCur.appendChild(opcion);
        }

        return true;
    } catch (error) {
        console.error("Error al cargar referencias para añadir matrícula:", error);
        alert(error.message || "No se pudieron cargar los estudiantes y cursos desde la base de datos.");
        return false;
    }
}

// Solo enganchamos el evento si estamos en una página que tiene el formulario y ambos desplegables
if (formularioAnyadirMatricula &&
    document.getElementById("id_usuario") &&
    document.getElementById("id_curso")) {
    // Disparamos la carga de <select> nada más cargar el script y guardamos su promesa
    const cargaReferenciasMatricula = cargarReferenciasAnyadirMatricula();

    // Escuchamos el envío del formulario
    formularioAnyadirMatricula.addEventListener("submit", async event => {
        // Evitamos que el navegador recargue la página enviando un formulario tradicional
        event.preventDefault();
        // Esperamos a que las referencias estén cargadas; si fallaron, no continuamos
        if (!await cargaReferenciasMatricula) return;

        // Leemos los valores seleccionados en los desplegables y los convertimos a número
        const id_usuario = Number(document.getElementById("id_usuario").value);
        const id_curso = Number(document.getElementById("id_curso").value);

        // Validación en cliente para comprobar que se eligió un estudiante
        if (!Number.isInteger(id_usuario) || id_usuario <= 0) {
            alert("Debes seleccionar un estudiante.");
            return;
        }
        // Validación en cliente para comprobar que se eligió un curso
        if (!Number.isInteger(id_curso) || id_curso <= 0) {
            alert("Debes seleccionar un curso con plazas disponibles.");
            return;
        }

        try {
            // Enviamos el alta al backend mediante POST en formato JSON
            const respuesta = await fetch("/api/matriculas/admin", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id_usuario, id_curso })
            });
            const resultado = await respuesta.json().catch(() => ({}));

            // Si el backend devuelve error (por ejemplo, 409 porque el alumno ya está matriculado), mostramos alerta
            if (!respuesta.ok) {
                alert(resultado.error || "No se pudo añadir la matrícula.");
                return;
            }

            // Confirmamos al administrador si se creó o se reactivó y redirigimos al listado de gestión
            alert(
                resultado.reactivada
                    ? "Matrícula reactivada correctamente."
                    : "Matrícula añadida correctamente."
            );
            window.location.href = "/gestiones_administrador/gestion_matriculas";
        } catch (error) {
            console.error("Error al añadir matrícula:", error);
            alert("Error de conexión al registrar la matrícula.");
        }

    });
}

// const formularioAnyadirMatricula = document.getElementById("anyadir_matricula");
// if (formularioAnyadirMatricula &&
//     document.getElementById("id_usuario") &&
//     document.getElementById("id_curso")) {
//     formularioAnyadirMatricula.addEventListener("submit", event => {
//         event.preventDefault();
//         const id_usuario = Number(document.getElementById("id_usuario").value);
//         const id_curso = Number(document.getElementById("id_curso").value);
//         const usuario = usuarios.find(usuarioActual =>
//             usuarioActual.id_usuario === id_usuario && usuarioActual.activo === 1
//         );
//         const curso = cursos.find(cursoActual =>
//             cursoActual.id_curso === id_curso &&
//             cursoActual.estado === "activo"
//         );

//         if (!Number.isInteger(id_usuario) || !usuario) {
//             alert("No existe ningún usuario activo con ese ID.");
//             return;
//         }
//         if (!Number.isInteger(id_curso) || !curso) {
//             alert("No existe ningún curso activo con ese ID.");
//             return;
//         }
//         if (matriculas.some(matricula =>
//             matricula.id_usuario === id_usuario &&
//             matricula.id_curso === id_curso &&
//             matricula.estado === "activa"
//         )) {
//             alert("Ese usuario ya está matriculado en ese curso.");
//             return;
//         }
//         if (usuario.rol !== "alumno") {
//             alert("No se puede matricular a un administrador en un curso.");
//             return;
//         }

//         matriculas.push({
//             id_matricula: matriculas.reduce((mayorId, matricula) => Math.max(mayorId, matricula.id_matricula), 0) + 1,
//             id_usuario: id_usuario,
//             id_curso: id_curso,
//             fecha_matricula: fechaHoraActual(),
//             estado: "activa"
//         });
//         localStorage.setItem("matriculas", JSON.stringify(matriculas));
//         window.location.href = "/gestiones_administrador/gestion_matriculas";
//     });
// }
// Referencia al formulario de eliminar/cancelar matrícula en la vista de administración
const formularioEliminarMatricula = document.getElementById("eliminar_matricula");

// Rellena el <select> #id_matricula con todas las matrículas activas desde la base de datos
async function cargarMatriculasActivasParaEliminar() {
    // Buscamos el desplegable de matrículas en el DOM
    const selectMat = document.getElementById("id_matricula");
    if (!selectMat) return false;

    try {
        // Pedimos al backend las matrículas activas evitando caché
        const respuesta = await fetch("/api/matriculas/admin/activas", { cache: "no-store" });
        const listaActivas = await respuesta.json().catch(() => ([]));

        // Si la respuesta HTTP no es correcta, lanzamos error con el mensaje del servidor
        if (!respuesta.ok) {
            throw new Error(listaActivas.error || `Error HTTP ${respuesta.status}`);
        }

        // Conservamos la primera <option> ("Selecciona una matrícula") y limpiamos el resto
        const opcionInicial = selectMat.options[0];
        selectMat.replaceChildren();
        if (opcionInicial) selectMat.appendChild(opcionInicial);

        // Creamos una <option> por cada matrícula activa con ID, alumno y curso
        for (const mat of listaActivas) {
            const opcion = document.createElement("option");
            opcion.value = mat.id_matricula;
            opcion.textContent = `#${mat.id_matricula} - ${mat.usuario_nombre} (${mat.curso_nombre})`;
            selectMat.appendChild(opcion);
        }

        return true;
    } catch (error) {
        console.error("Error al cargar matrículas activas:", error);
        alert(error.message || "No se pudieron cargar las matrículas activas desde la base de datos.");
        return false;
    }
}

if (formularioEliminarMatricula) {
    // Cargamos las matrículas activas al abrir la pantalla
    const cargaActivas = cargarMatriculasActivasParaEliminar();

    // Escuchamos el envío del formulario para cancelar/desactivar la matrícula elegida
    formularioEliminarMatricula.addEventListener("submit", async event => {
        // Evitamos el envío por defecto del navegador
        event.preventDefault();

        // Esperamos a que se haya completado la carga inicial de matrículas activas
        if (!await cargaActivas) return;

        // Leemos y validamos el ID de la matrícula seleccionada en el desplegable
        const id = Number(document.getElementById("id_matricula").value);
        if (!Number.isInteger(id) || id <= 0) {
            alert("Debes seleccionar una matrícula activa.");
            return;
        }

        try {
            // Enviamos la petición PATCH para pasar la matrícula a estado 'cancelada' en MariaDB
            const respuesta = await fetch(`/api/matriculas/admin/${encodeURIComponent(id)}/cancelar`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" }
            });

            const resultado = await respuesta.json().catch(() => ({}));

            // Si hubo algún error (por ejemplo, matrícula ya cancelada o inexistente), lo mostramos
            if (!respuesta.ok) {
                alert(resultado.error || "No se pudo cancelar la matrícula.");
                return;
            }

            // Informamos al administrador y volvemos a la vista principal de gestión de matrículas
            alert("Matrícula cancelada correctamente.");
            window.location.href = "/gestiones_administrador/gestion_matriculas";
        } catch (error) {
            console.error("Error al cancelar matrícula:", error);
            alert("Error de conexión al intentar cancelar la matrícula.");
        }

    });
}
// Referencia al formulario de modificación de matrícula en la vista de administración
const formularioModificarMatricula = document.getElementById("modificar_matricula");

// Rellena los tres <select> (matrícula, usuario y curso) desde la base de datos
async function cargarDatosModificarMatricula() {
    // Obtenemos las referencias a los tres desplegables del formulario
    const selectMat = document.getElementById("id_matricula");
    const selectUsu = document.getElementById("id_usuario");
    const selectCur = document.getElementById("id_curso");

    // Si falta alguno de los <select>, salimos devolviendo false
    if (!selectMat || !selectUsu || !selectCur) return false;

    try {
        // Pedimos al backend las matrículas, alumnos activos y cursos activos sin caché
        const respuesta = await fetch("/api/matriculas/admin/modificar-datos", { cache: "no-store" });
        const datos = await respuesta.json().catch(() => ({}));

        // Si el servidor responde con error (por ejemplo 401/403/500), lanzamos excepción
        if (!respuesta.ok) {
            throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
        }

        // 1. Rellenamos el desplegable de matrículas conservando su primera opción ("Selecciona una matrícula")
        const opcionInicialMat = selectMat.options[0];
        selectMat.replaceChildren();
        if (opcionInicialMat) selectMat.appendChild(opcionInicialMat);

        for (const mat of datos.matriculas || []) {
            const opcion = document.createElement("option");
            opcion.value = mat.id_matricula;
            // Mostramos ID, alumno, curso y estado para que el administrador identifique cada matrícula fácilmente
            opcion.textContent = `#${mat.id_matricula} - ${mat.usuario_nombre} (${mat.curso_nombre}) [${mat.estado}]`;
            selectMat.appendChild(opcion);
        }

        // 2. Rellenamos el desplegable de usuarios activos conservando su primera opción
        const opcionInicialUsu = selectUsu.options[0];
        selectUsu.replaceChildren();
        if (opcionInicialUsu) selectUsu.appendChild(opcionInicialUsu);

        for (const alumno of datos.alumnos || []) {
            const opcion = document.createElement("option");
            opcion.value = alumno.id_usuario;
            opcion.textContent = alumno.nombre;
            selectUsu.appendChild(opcion);
        }

        // 3. Rellenamos el desplegable de cursos activos conservando su primera opción
        const opcionInicialCur = selectCur.options[0];
        selectCur.replaceChildren();
        if (opcionInicialCur) selectCur.appendChild(opcionInicialCur);

        for (const curso of datos.cursos || []) {
            const opcion = document.createElement("option");
            opcion.value = curso.id_curso;
            opcion.textContent = curso.nombre;
            selectCur.appendChild(opcion);
        }

        // Si la URL traía ?id=..., seleccionamos automáticamente esa matrícula si existe en el <select>
        const paramsUrl = new URLSearchParams(window.location.search);
        const idParametro = paramsUrl.get("id");
        if (idParametro) {
            const existeOpcion = [...selectMat.options].some(opt => String(opt.value) === String(idParametro));
            if (existeOpcion) {
                selectMat.value = idParametro;
            }
        }

        return true;
    } catch (error) {
        console.error("Error al cargar datos para modificar matrícula:", error);
        alert(error.message || "No se pudieron cargar las matrículas, usuarios y cursos desde la base de datos.");
        return false;
    }
}

if (formularioModificarMatricula) {
    // Cargamos los tres desplegables nada más cargar el formulario
    const cargaDatosMod = cargarDatosModificarMatricula();

    // Escuchamos el envío del formulario de modificación
    formularioModificarMatricula.addEventListener("submit", async event => {
        // Evitamos el envío por defecto del navegador
        event.preventDefault();

        // Esperamos a que se hayan cargado los datos de los <select>
        if (!await cargaDatosMod) return;

        // Leemos el ID de la matrícula seleccionada y comprobamos que sea válido
        const id = Number(document.getElementById("id_matricula").value);
        if (!Number.isInteger(id) || id <= 0) {
            alert("Debes seleccionar una matrícula.");
            return;
        }

        // Leemos los desplegables de usuario nuevo y curso nuevo (si están vacíos, el backend conserva los actuales)
        const idUsuarioIntroducido = document.getElementById("id_usuario")?.value.trim() ?? "";
        const idCursoIntroducido = document.getElementById("id_curso")?.value.trim() ?? "";

        // Construimos el objeto payload solo con los campos que el administrador haya elegido cambiar
        const payload = {};
        if (idUsuarioIntroducido !== "") {
            const usuNum = Number(idUsuarioIntroducido);
            if (!Number.isInteger(usuNum) || usuNum <= 0) {
                alert("Selecciona un usuario válido.");
                return;
            }
            payload.id_usuario = usuNum;
        }

        if (idCursoIntroducido !== "") {
            const curNum = Number(idCursoIntroducido);
            if (!Number.isInteger(curNum) || curNum <= 0) {
                alert("Selecciona un curso válido.");
                return;
            }
            payload.id_curso = curNum;
        }

        // Si no ha seleccionado ni usuario nuevo ni curso nuevo, avisamos al administrador
        if (!payload.id_usuario && !payload.id_curso) {
            alert("Selecciona al menos un usuario nuevo o un curso nuevo para modificar.");
            return;
        }

        try {
            // Enviamos la modificación mediante PUT a la API protegida de administración
            const respuesta = await fetch(`/api/matriculas/admin/${encodeURIComponent(id)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            // Leemos la respuesta JSON del servidor
            const resultado = await respuesta.json().catch(() => ({}));

            // Si hubo algún error (duplicado, sin plazas, curso inactivo, etc.), mostramos el mensaje
            if (!respuesta.ok) {
                alert(resultado.error || "No se pudo modificar la matrícula.");
                return;
            }

            // Confirmamos el cambio y volvemos a la pantalla principal de gestión de matrículas
            alert("Matrícula modificada correctamente.");
            window.location.href = "/gestiones_administrador/gestion_matriculas";
        } catch (error) {
            console.error("Error al modificar matrícula:", error);
            alert("Error de conexión al intentar modificar la matrícula.");
        }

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
