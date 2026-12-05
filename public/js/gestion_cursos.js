
// AÑADIR CURSO
// Valida los datos del formulario y crea el curso cuando sus referencias están cargadas.

const formulario_anyadir_curso = document.getElementById("añadir_curso");
const cargaReferenciasCurso = formulario_anyadir_curso
    ? cargarReferenciasCurso()
    : Promise.resolve(true);

if (formulario_anyadir_curso) {
    formulario_anyadir_curso.addEventListener("submit", async function (event) {
        event.preventDefault();
        const nombre = sanitizarEntrada(document.getElementById("nombre").value.trim());
        const descripcion = sanitizarEntrada(document.getElementById("descripcion").value.trim());
        const imagen = document.getElementById("imagen").value;
        const plazasIntroducidas = document.getElementById("plazas").value.trim();
        const plazas = Number(plazasIntroducidas);
        const id_aula = Number(document.getElementById("id_aula").value);
        const id_docente = Number(document.getElementById("id_docente").value);
        const dias = [...document.querySelectorAll('input[name="dias"]:checked')]
            .map(dia => dia.value); // los 3 puntos son para que se convierta en un array y luego se mapea para obtener los valores de los días seleccionados
        const hora_inicio = document.getElementById("hora_inicio").value;
        const hora_final = document.getElementById("hora_final").value;
        const fecha_inicio = document.getElementById("fecha_inicio").value;
        const fecha_fin = document.getElementById("fecha_fin").value;

        //Esta linea establece lo que se puede usar en los campos.
        const regexLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

        //Lo mismo para números.
        const regexNumeros = /^\d+$/;
        if (!regexLetras.test(nombre.trim())) {
            alert("El nombre del curso solo puede contener letras y espacios.");
            return;
        }
        if (!regexNumeros.test(plazasIntroducidas) || Number(plazasIntroducidas) <= 0) {
            alert("Las plazas deben ser un número entero mayor que cero.");
            return;
        }

        if (!Number.isInteger(plazas) || plazas <= 0) {
            alert("El número de plazas debe ser un número entero mayor que cero.");
            return;
        }
        if (dias.length === 0) {
            alert("Debes seleccionar al menos un día.");
            return;
        }
        if (hora_inicio >= hora_final) {
            alert("La hora de inicio debe ser anterior a la hora final.");
            return;
        }
        if (fecha_inicio >= fecha_fin) {
            alert("La fecha de inicio debe ser anterior a la fecha de finalización.");
            return;
        }

        if (!await cargaReferenciasCurso) {
            return;
        }

        const horario = crearHorario(dias, hora_inicio, hora_final);
        try {
            const respuesta = await fetch("/api/cursos", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre,
                    descripcion,
                    imagen,
                    fecha_inicio,
                    fecha_fin,
                    horario,
                    plazas,
                    id_aula,
                    id_docente
                })
            });
            const resultado = await respuesta.json().catch(() => ({}));

            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo añadir el curso.");
            }

            alert("Curso añadido correctamente.");
            window.location.href = "/gestiones_administrador/gestion_cursos";
        } catch (error) {
            console.error("Error al añadir el curso:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

// PARA CARGAR AULAS Y DOCENTES EN LOS SELECTS DE AÑADIR Y MODIFICAR CURSO
// Rellena los selectores de aula y docente compartidos por los formularios de curso.

async function cargarReferenciasCurso() {
    try {
        const respuesta = await fetch("/api/cursos/referencias");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const referencias = await respuesta.json();
        if (!Array.isArray(referencias.aulas) || !Array.isArray(referencias.docentes) ||
            !Array.isArray(referencias.imagenes)) {
            throw new Error("La respuesta de aulas, docentes e imágenes no tiene el formato esperado.");
        }

        const selectAulaCurso = document.getElementById("id_aula");
        const selectDocenteCurso = document.getElementById("id_docente");
        const selectImagenCurso = document.getElementById("imagen");
        const opcionInicialAula = selectAulaCurso.options[0];
        const opcionInicialDocente = selectDocenteCurso.options[0];
        const opcionInicialImagen = selectImagenCurso.options[0];
        selectAulaCurso.replaceChildren(opcionInicialAula);
        selectDocenteCurso.replaceChildren(opcionInicialDocente);
        selectImagenCurso.replaceChildren(opcionInicialImagen);

        for (const aula of referencias.aulas) {
            const opcion = document.createElement("option");
            opcion.value = aula.id_aula;
            opcion.textContent = aula.nombre;
            selectAulaCurso.appendChild(opcion);
        }
        for (const docente of referencias.docentes) {
            const opcion = document.createElement("option");
            opcion.value = docente.id_docente;
            opcion.textContent = docente.nombre;
            selectDocenteCurso.appendChild(opcion);
        }
        for (const imagen of referencias.imagenes) {
            const opcion = document.createElement("option");
            opcion.value = imagen;
            opcion.textContent = imagen.split("/").pop();
            selectImagenCurso.appendChild(opcion);
        }
        const selectCursoModificar = document.getElementById("id_curso");
        if (selectCursoModificar?.value) {
            const cursoSeleccionado = cursosParaModificar.find(
                curso => Number(curso.id_curso) === Number(selectCursoModificar.value)
            );
            selectImagenCurso.value = (cursoSeleccionado?.imagen || "").replace(/^\/+/, "");
        }

        return true;
    } catch (error) {
        console.error("Error al cargar aulas, docentes e imágenes:", error);
        alert("No se pudieron cargar las aulas, los docentes y las imágenes desde la base de datos.");
        return false;
    }
}

// ELIMINAR CURSO
// Carga los cursos disponibles y gestiona su eliminación desde el formulario.

const formulario_eliminar_curso = document.getElementById("eliminar_curso");
if (formulario_eliminar_curso) {
    const cargaCursosEliminar = cargarCursosParaEliminar();

    formulario_eliminar_curso.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!await cargaCursosEliminar) {
            return;
        }

        const idCursoIntroducido = document.getElementById("id_curso").value;
        const id = Number(idCursoIntroducido);
        if (!Number.isInteger(id) || id <= 0) {
            alert("Selecciona un curso válido.");
            return;
        }

        try {
            const respuesta = await fetch(`/api/cursos/${id}`, { method: "DELETE" });
            const resultado = await respuesta.json().catch(() => ({}));

            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo eliminar el curso.");
            }

            alert("Curso eliminado correctamente.");
            window.location.href = "/gestiones_administrador/gestion_cursos";
        } catch (error) {
            console.error("Error al eliminar el curso:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

// esta funcion carga los cursos que se muestran en el select del formulario de eliminar curso, mostrando solo los cursos activos.
// Carga los cursos activos en el selector del formulario de eliminación.
async function cargarCursosParaEliminar() {
    try {
        const respuesta = await fetch("/api/cursos");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const cursosActivos = await respuesta.json();
        if (!Array.isArray(cursosActivos)) {
            throw new Error("La respuesta de cursos no tiene el formato esperado.");
        }

        const select = document.getElementById("id_curso");
        const opcionInicial = select.options[0];
        select.replaceChildren(opcionInicial);

        for (const curso of cursosActivos) {
            const opcion = document.createElement("option");
            opcion.value = curso.id_curso;
            opcion.textContent = `${curso.nombre} (${curso.id_curso})`;
            select.appendChild(opcion);
        }

        return true;
    } catch (error) {
        console.error("Error al cargar cursos para eliminar:", error);
        alert("No se pudieron cargar los cursos desde la base de datos.");
        return false;
    }
}

// MODIFICAR CURSO
// Prepara los valores actuales, valida los cambios y actualiza el curso seleccionado.

const formulario_modificar_curso = document.getElementById("modificar_curso");
let cursosParaModificar = [];

if (formulario_modificar_curso) {
    const cargaCursosModificar = cargarCursosParaModificar();
    const cargaReferenciasModificar = cargarReferenciasCurso();
    const selectCursoModificar = document.getElementById("id_curso");
    const selectImagenModificar = document.getElementById("imagen");

    selectCursoModificar.addEventListener("change", function () {
        const curso = cursosParaModificar.find(
            cursoActual => Number(cursoActual.id_curso) === Number(selectCursoModificar.value)
        );
        const imagenActual = curso?.imagen || "";
        selectImagenModificar.value = imagenActual.replace(/^\/+/, "");
    });

    formulario_modificar_curso.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!await cargaCursosModificar || !await cargaReferenciasModificar) return;

        const id = Number(sanitizarEntrada(document.getElementById("id_curso").value));
        const curso = cursosParaModificar.find(cursoActual => cursoActual.id_curso === id);
        if (!Number.isInteger(id) || !curso) {
            alert("No existe ningún curso con ese ID.");
            return;
        }

        const nombreIntroducido = sanitizarEntrada(document.getElementById("nombre").value.trim());
        const regexLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
        if (nombreIntroducido !== "" && !regexLetras.test(nombreIntroducido)) {
            alert("El nombre del curso solo puede contener letras y espacios.");
            return;
        }
        if (nombreIntroducido.length > 100) {
            alert("El nombre del curso no puede superar los 100 caracteres.");
            return;
        }

        const nombre = nombreIntroducido || curso.nombre;

        const descripcionIntroducida = sanitizarEntrada(document.getElementById("descripcion").value.trim());
        const descripcion = descripcionIntroducida || curso.descripcion || "";
        const imagen = document.getElementById("imagen").value;

        let plazas = curso.plazas;
        const plazasIntroducidas = document.getElementById("plazas").value.trim();
        if (plazasIntroducidas !== "") {
            plazas = Number(plazasIntroducidas);
            if (!Number.isInteger(plazas) || plazas <= 0) {
                alert("El número de plazas debe ser un número entero mayor que cero.");
                return;
            }
        }

        let id_aula = curso.id_aula;
        const idAulaIntroducido = document.getElementById("id_aula").value.trim();
        if (idAulaIntroducido !== "") {
            id_aula = Number(idAulaIntroducido);
            if (!Number.isInteger(id_aula) || id_aula <= 0) {
                alert("El ID del aula debe ser un número entero.");
                return;
            }
        }

        let id_docente = curso.id_docente;
        const idDocenteIntroducido = document.getElementById("id_docente").value.trim();

        if (idDocenteIntroducido !== "") {
            id_docente = Number(idDocenteIntroducido);
            if (!Number.isInteger(id_docente) || id_docente <= 0) {
                alert("El ID del docente debe ser un número entero.");
                return;
            }
        }

        const horarioActual = analizarHorario(curso.horario);
        let dias = horarioActual ? horarioActual.dias : [];
        let hora_inicio = horarioActual ? horarioActual.hora_inicio : "";
        let hora_final = horarioActual ? horarioActual.hora_final : "";
        const diasIntroducidos = [...document.querySelectorAll('input[name="dias"]:checked')]
            .map(dia => dia.value);
        const horaInicioIntroducida = document.getElementById("hora_inicio").value;
        const horaFinalIntroducida = document.getElementById("hora_final").value;
        const horarioIntroducido = diasIntroducidos.length > 0 ||
            horaInicioIntroducida !== "" ||
            horaFinalIntroducida !== "";
        if (horarioIntroducido) {
            if ((horaInicioIntroducida === "") !== (horaFinalIntroducida === "")) {
                alert("Debes introducir la hora de inicio y la hora final.");
                return;
            }
            if (diasIntroducidos.length > 0) dias = diasIntroducidos;
            if (horaInicioIntroducida !== "") hora_inicio = horaInicioIntroducida;
            if (horaFinalIntroducida !== "") hora_final = horaFinalIntroducida;
            if (dias.length === 0 || !hora_inicio || !hora_final || hora_inicio >= hora_final) {
                alert("La hora de inicio debe ser anterior a la hora final.");
                return;
            }
        }

        const horario = horarioIntroducido
            ? crearHorario(dias, hora_inicio, hora_final)
            : curso.horario;

        let fecha_inicio = String(curso.fecha_inicio).slice(0, 10);
        let fecha_fin = String(curso.fecha_fin).slice(0, 10);
        const fechaInicioIntroducida = document.getElementById("fecha_inicio").value;
        const fechaFinIntroducida = document.getElementById("fecha_fin").value;
        if (fechaInicioIntroducida !== "" || fechaFinIntroducida !== "") {
            if (fechaInicioIntroducida === "" || fechaFinIntroducida === "") {
                alert("Debes introducir la fecha de inicio y la fecha de finalización.");
                return;
            }
            if (fechaInicioIntroducida >= fechaFinIntroducida) {
                alert("La fecha de inicio debe ser anterior a la fecha de finalización.");
                return;
            }
            fecha_inicio = fechaInicioIntroducida;
            fecha_fin = fechaFinIntroducida;
        }

        const regexNumeros = /^\d+$/;
        if ((idAulaIntroducido !== "" && !regexNumeros.test(idAulaIntroducido)) ||
            (plazasIntroducidas !== "" && !regexNumeros.test(plazasIntroducidas)) ||
            (idDocenteIntroducido !== "" && !regexNumeros.test(idDocenteIntroducido))) {
            alert("Error: En estos campos solo están permitidos números positivos.");
            return;
        }

        try {
            const respuesta = await fetch(`/api/cursos/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre,
                    descripcion,
                    imagen,
                    fecha_inicio,
                    fecha_fin,
                    horario,
                    plazas,
                    id_aula,
                    id_docente
                })
            });
            const resultado = await respuesta.json().catch(() => ({}));

            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo modificar el curso.");
            }

            alert("Curso modificado correctamente.");
            window.location.href = "/gestiones_administrador/gestion_cursos";
        } catch (error) {
            console.error("Error al modificar el curso:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

async function cargarCursosParaModificar() {
    try {
        const respuesta = await fetch("/api/cursos");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        cursosParaModificar = await respuesta.json();
        if (!Array.isArray(cursosParaModificar)) {
            throw new Error("La respuesta de cursos no tiene el formato esperado.");
        }

        const select = document.getElementById("id_curso");
        const opcionInicial = select.options[0];
        select.replaceChildren(opcionInicial);

        for (const curso of cursosParaModificar) {
            const opcion = document.createElement("option");
            opcion.value = curso.id_curso;
            opcion.textContent = `${curso.nombre} (${curso.id_curso})`;
            select.appendChild(opcion);
        }

        return true;
    } catch (error) {
        console.error("Error al cargar cursos para modificar:", error);
        alert("No se pudieron cargar los cursos desde la base de datos.");
        return false;
    }
}

////////////////////////////AVANCE PARA CONECTAR CON LA BD///////////////////////////////////////////////
    
// 1. REFERENCIAS INICIALES Y SESIÓN
// Buscamos la sección del HTML (<section class="tarjetas">) donde pintaremos los cursos.
// Si estamos en otra página (como añadir curso), esto valdrá null y no se ejecutará la carga del catálogo.
const contenedorTarjetas = document.querySelector('.tarjetas');

// Consultaremos la sesión del servidor para decidir si mostramos el botón de matrícula.
let usuarioActual = null;

// Obtiene las matrículas activas del alumno autenticado desde el servidor.
window.obtenerMatriculasActivasUsuario = async function () {
    const respuesta = await fetch("/api/matriculas", { cache: "no-store" });
    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
        throw new Error(datos.error || `Error HTTP ${respuesta.status}`);
    }
    if (!Array.isArray(datos)) {
        throw new Error("La respuesta de matrículas no tiene un formato válido.");
    }
    return datos.filter(matricula => matricula.estado === "activa");
};

// Crea el botón que abre el detalle de una matrícula concreta.
window.crearBotonDetalleMatricula = function (idMatricula) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = "Ver detalle de la matrícula";
    boton.addEventListener("click", () => {
        window.location.href = `/detalle_matricula?id=${encodeURIComponent(idMatricula)}`;
    });
    return boton;
};

window.crearAvisoSinPlazas = function () {
    const aviso = document.createElement("p");
    aviso.className = "sin-plazas-disponibles";
    aviso.textContent = "No hay plazas disponibles.";
    return aviso;
};

window.actualizarPlazasDisponiblesCurso = function (curso) {
    const plazasDisponibles = Number(curso.plazas_disponibles);
    if (!Number.isFinite(plazasDisponibles)) return;

    curso.plazas_disponibles = Math.max(0, plazasDisponibles - 1);
    document.querySelectorAll(`[data-curso-plazas="${curso.id_curso}"]`)
        .forEach(elemento => {
            elemento.lastChild.textContent = String(curso.plazas_disponibles);
        });
};

// La matrícula se gestiona aquí y se reutiliza desde el catálogo y el detalle del curso.
window.matricularEnCurso = async function (curso, usuario, boton = null) {
    if (!usuario || !usuario.activo || usuario.rol !== "alumno") {
        alert("Debes iniciar sesión como alumno para matricularte.");
        return;
    }

    if (boton) boton.disabled = true; // Evita dobles clics mientras responde el servidor

    try {
        // Solo enviamos id_curso; el id_usuario lo saca Express de req.session
        const respuesta = await fetch("/api/matriculas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id_curso: curso.id_curso })
        });

        const datos = await respuesta.json().catch(() => ({}));

        if (!respuesta.ok) {
            alert(datos.error || "No se pudo completar la matrícula.");
            return;
        }

        if (datos.reactivada) {
            alert(`Has reactivado tu matrícula en el curso ${curso.nombre}.`);
        } else {
            alert(`Te has matriculado en el curso ${curso.nombre}.`);
        }
        window.actualizarPlazasDisponiblesCurso(curso);
        if (boton && datos.id_matricula) {
            boton.replaceWith(window.crearBotonDetalleMatricula(datos.id_matricula));
        }
    } catch (error) {
        console.error("Error al matricularse:", error);
        alert("Error de conexión al intentar matricularse.");
    } finally {
        if (boton) boton.disabled = false;
    }
};


// 2. FUNCIONES AUXILIARES DE FORMATO Y DOM SEGURO

// MariaDB devuelve las fechas en formato ISO completo (ej: "2027-01-10T23:00:00.000Z").
// Con .slice(0, 10) nos quedamos solo con los primeros 10 caracteres ("2027-01-10").
function formatearFecha(fecha) {
    if (!fecha) return "No especificada";
    return String(fecha).slice(0, 10);
}

// Crea un párrafo del tipo <p><strong>Etiqueta: </strong>Valor</p> usando el DOM puro.
// Al usar textContent y createTextNode en lugar de innerHTML, evitamos cualquier ataque XSS
// porque el navegador trata todo como texto plano y nunca ejecuta etiquetas HTML ni scripts.
function crearParrafoDato(etiqueta, valor) {
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = etiqueta + ": ";
    p.appendChild(strong);
    p.appendChild(document.createTextNode(String(valor)));
    return p;
}

// Si la petición fetch falla (por ejemplo, si MariaDB está apagada o hay un error 500),
// limpiamos el contenedor y mostramos un mensaje amigable sin revelar detalles técnicos.
function mostrarErrorCatalogo(mensaje) {
    const p = document.createElement('p');
    p.className = 'error-catalogo';
    p.textContent = mensaje;
    contenedorTarjetas.replaceChildren(p);
}


// 3. RENDERIZADO DE LAS TARJETAS DE CURSOS
function mostrarCursos(listaCursos, matriculasActivas = []) {
    // DocumentFragment es un contenedor temporal en memoria.
    // Metemos todas las tarjetas aquí y al final lo insertamos todo de golpe en el HTML (mejor rendimiento).
    const fragmento = document.createDocumentFragment();

    // Cabecera de la sección con el número total de cursos recibidos desde la BD
    const tituloCursos = document.createElement('h3');
    tituloCursos.textContent = 'Cursos disponibles';

    const totalCursos = document.createElement('p');
    totalCursos.className = 'total-cursos';
    totalCursos.textContent = 'Cursos disponibles: ' + listaCursos.length;

    // Recorremos cada curso del array JSON que nos ha devuelto Express
    for (let i = 0; i < listaCursos.length; i++) {
        const cursoActual = listaCursos[i];
        const card = document.createElement('article');
        card.className = 'tarjeta';
        card.dataset.busqueda = cursoActual.nombre || "";

        // Si el curso tiene ruta de imagen en la BD, creamos la etiqueta <img>
        if (cursoActual.imagen) {
            const img = document.createElement('img');
            // Nos aseguramos de que la ruta empiece por "/" para que Express la busque desde la carpeta public/
            img.src = /^https?:\/\//i.test(cursoActual.imagen) || cursoActual.imagen.startsWith('/')
                ? cursoActual.imagen
                : '/' + cursoActual.imagen;
            img.alt = 'Imagen del curso ' + cursoActual.nombre;
            card.appendChild(img);
        }

        // Título del curso
        const titulo = document.createElement('h4');
        titulo.textContent = cursoActual.nombre;
        card.appendChild(titulo);

        // Preparamos los textos con valores por defecto por si algún campo viene vacío (NULL en la BD).
        // aula_nombre y docente_nombre vienen directamente del JOIN que hicimos en cursos.service.js.
        const horario = cursoActual.horario || "No especificado";
        const fechas = `${formatearFecha(cursoActual.fecha_inicio)} - ${formatearFecha(cursoActual.fecha_fin)}`;
        const nombreAula = cursoActual.aula_nombre || "No especificada";
        const nombreDocente = cursoActual.docente_nombre || "No especificado";

        // Añadimos los datos a la tarjeta de forma segura
        card.appendChild(crearParrafoDato("Id", cursoActual.id_curso));
        card.appendChild(crearParrafoDato("Horario", horario));
        card.appendChild(crearParrafoDato("Fechas", fechas));

        const desc = document.createElement('p');
        desc.textContent = cursoActual.descripcion || "";
        card.appendChild(desc);

        const datoPlazas = crearParrafoDato("Plazas disponibles", cursoActual.plazas_disponibles);
        datoPlazas.dataset.cursoPlazas = cursoActual.id_curso;
        card.appendChild(datoPlazas);
        card.appendChild(crearParrafoDato("Aula", nombreAula));
        card.appendChild(crearParrafoDato("Docente", nombreDocente));

        // Si hay un alumno activo logueado, le añadimos el botón de matricularse.
        if (usuarioActual && usuarioActual.activo === 1 && usuarioActual.rol === "alumno") {
            const matriculaActiva = matriculasActivas.find(matricula =>
                Number(matricula.id_curso) === Number(cursoActual.id_curso)
            );
            if (matriculaActiva) {
                card.appendChild(window.crearBotonDetalleMatricula(matriculaActiva.id_matricula));
            } else if (Number(cursoActual.plazas_disponibles) > 0) {
                const botonMatricula = document.createElement("button");
                botonMatricula.type = "button";
                botonMatricula.textContent = "Matricularse";
                botonMatricula.addEventListener("click", () => {
                    window.matricularEnCurso(cursoActual, usuarioActual, botonMatricula);
                });
                card.appendChild(botonMatricula);
            } else {
                card.appendChild(window.crearAvisoSinPlazas());
            }
        }

        const botonDetalle = document.createElement("button");
        botonDetalle.type = "button";
        botonDetalle.textContent = "Ver en detalle";
        botonDetalle.addEventListener("click", () => {
            window.location.href = `/detalle_curso?id=${encodeURIComponent(cursoActual.id_curso)}`;
        });
        card.appendChild(botonDetalle);

        // Añadimos la tarjeta terminada al fragmento en memoria
        fragmento.appendChild(card);
    }

    // Reemplazamos el contenido de <section class="tarjetas"> con todas las tarjetas nuevas
    contenedorTarjetas.replaceChildren(fragmento);
    // Colocamos el título y el contador justo encima de las tarjetas
    contenedorTarjetas.prepend(tituloCursos, totalCursos);
}


// 4. PETICIÓN A LA API REST (CONEXIÓN CON EXPRESS Y MARIADB)
// Solo hacemos la petición si estamos en una página que tiene el contenedor de tarjetas.
if (contenedorTarjetas) {
    // Se cargan a la vez el catálogo público y la identidad de la sesión actual.
    Promise.all([
        fetch('/api/cursos').then(respuesta => {
            if (!respuesta.ok) throw new Error('Error HTTP ' + respuesta.status);
            return respuesta.json();
        }),
        fetch('/api/auth/session', { cache: 'no-store' })
            .then(respuesta => {
                if (!respuesta.ok) throw new Error('Error HTTP ' + respuesta.status);
                return respuesta.json();
            })
            .then(({ usuario }) => usuario)
            .catch(error => {
                console.error('No se pudo consultar la sesión:', error);
                return null;
            })
    ])
        .then(async ([cursosBD, usuario]) => {
            usuarioActual = usuario;
            const matriculasActivas = usuario &&
                usuario.activo === 1 &&
                usuario.rol === "alumno"
                ? await window.obtenerMatriculasActivasUsuario()
                : [];
            mostrarCursos(cursosBD, matriculasActivas);
        })
        .catch(error => {
            console.error('No se pudo cargar el catálogo de cursos:', error);
            mostrarErrorCatalogo('No se pudo cargar el catálogo de cursos.');
        });
}
/*Si en la defensa te preguntan por el recorrido completo de los datos, puedes resumirlo en una frase:
 gestion_cursos.js lanza fetch('/api/cursos') → app.js lo redirige a routes/cursos.routes.js → llama a services/cursos.service.js → 
 ejecuta el SELECT con JOIN en db/mariadb.js → vuelve como JSON con código 200 y mostrarCursos() lo pinta con textConten
*/

////////////////////////////AVANCE PARA CONECTAR CON LA BD///////////////////////////////////////////////


// Función para neutralizar etiquetas HTML y evitar inyecciones XSS
function sanitizarEntrada(texto) {
    return String(texto)
        .replace(/&(?!(amp|lt|gt|quot|#039);)/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Normaliza los días seleccionados y crea el texto de horario que se almacena para el curso.
function crearHorario(dias, horaInicio, horaFinal) {
    const nombresDias = {
        lunes: "lunes",
        martes: "martes",
        miercoles: "miércoles",
        jueves: "jueves",
        viernes: "viernes"
    };
    const ordenDias = ["lunes", "martes", "miercoles", "jueves", "viernes"];
    const diasOrdenados = ordenDias
        .filter(dia => dias.includes(dia))
        .map(dia => nombresDias[dia]);
    if (diasOrdenados.length === 0) return "";

    diasOrdenados[0] = `${diasOrdenados[0][0].toUpperCase()}${diasOrdenados[0].slice(1)}`;
    const diasTexto = diasOrdenados.length === 1
        ? diasOrdenados[0]
        : `${diasOrdenados.slice(0, -1).join(", ")} y ${diasOrdenados[diasOrdenados.length - 1]}`;
    return `${diasTexto} ${horaInicio}-${horaFinal}`;
}

// Descompone el horario guardado para poder editar por separado sus días y horas.
function analizarHorario(horario) {
    if (typeof horario !== "string") return null;
    const coincidencia = horario.trim().match(/^(.*?)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
    if (!coincidencia) return null;

    const valoresDias = {
        lunes: "lunes",
        martes: "martes",
        miercoles: "miercoles",
        jueves: "jueves",
        viernes: "viernes"
    };
    const dias = coincidencia[1]
        .split(/\s*,\s*|\s+y\s+/i)
        .map(dia => dia.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
        .map(dia => valoresDias[dia])
        .filter(Boolean);
    if (dias.length === 0) return null;

    return {
        dias,
        hora_inicio: coincidencia[2],
        hora_final: coincidencia[3]
    };
}
