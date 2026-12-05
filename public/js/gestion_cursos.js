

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
            .map(dia => dia.value); 
        const hora_inicio = document.getElementById("hora_inicio").value;
        const hora_final = document.getElementById("hora_final").value;
        const fecha_inicio = document.getElementById("fecha_inicio").value;
        const fecha_fin = document.getElementById("fecha_fin").value;

        const regexLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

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

    
const contenedorTarjetas = document.querySelector('.tarjetas');

let usuarioActual = null;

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

window.matricularEnCurso = async function (curso, usuario, boton = null) {
    if (!usuario || !usuario.activo || usuario.rol !== "alumno") {
        alert("Debes iniciar sesión como alumno para matricularte.");
        return;
    }

    if (boton) boton.disabled = true; 

    try {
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



function formatearFecha(fecha) {
    if (!fecha) return "No especificada";
    return String(fecha).slice(0, 10);
}

function crearParrafoDato(etiqueta, valor) {
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = etiqueta + ": ";
    p.appendChild(strong);
    p.appendChild(document.createTextNode(String(valor)));
    return p;
}

function mostrarErrorCatalogo(mensaje) {
    const p = document.createElement('p');
    p.className = 'error-catalogo';
    p.textContent = mensaje;
    contenedorTarjetas.replaceChildren(p);
}


function mostrarCursos(listaCursos, matriculasActivas = []) {
    const fragmento = document.createDocumentFragment();

    const tituloCursos = document.createElement('h3');
    tituloCursos.textContent = 'Cursos disponibles';

    const totalCursos = document.createElement('p');
    totalCursos.className = 'total-cursos';
    totalCursos.textContent = 'Cursos disponibles: ' + listaCursos.length;

    for (let i = 0; i < listaCursos.length; i++) {
        const cursoActual = listaCursos[i];
        const card = document.createElement('article');
        card.className = 'tarjeta';
        card.dataset.busqueda = cursoActual.nombre || "";

        if (cursoActual.imagen) {
            const img = document.createElement('img');
            img.src = /^https?:\/\//i.test(cursoActual.imagen) || cursoActual.imagen.startsWith('/')
                ? cursoActual.imagen
                : '/' + cursoActual.imagen;
            img.alt = 'Imagen del curso ' + cursoActual.nombre;
            card.appendChild(img);
        }

        const titulo = document.createElement('h4');
        titulo.textContent = cursoActual.nombre;
        card.appendChild(titulo);

        const horario = cursoActual.horario || "No especificado";
        const fechas = `${formatearFecha(cursoActual.fecha_inicio)} - ${formatearFecha(cursoActual.fecha_fin)}`;
        const nombreAula = cursoActual.aula_nombre || "No especificada";
        const nombreDocente = cursoActual.docente_nombre || "No especificado";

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

        fragmento.appendChild(card);
    }

    contenedorTarjetas.replaceChildren(fragmento);
    contenedorTarjetas.prepend(tituloCursos, totalCursos);
}


if (contenedorTarjetas) {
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



function sanitizarEntrada(texto) {
    return String(texto)
        .replace(/&(?!(amp|lt|gt|quot|#039);)/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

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
