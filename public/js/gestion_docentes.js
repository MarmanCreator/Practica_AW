const regexLetrasDocente = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
const regexEmailDocente = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const regexTelefonoDocente = /^[\d\s]+$/;
let docentesDisponibles = [];
let imagenesDocentesCargadas = false;

// CARGAR DOCENTES PARA LOS SELECTORES
// Completa el selector con los docentes disponibles para los formularios.
async function cargarDocentesEnSelector() {
    const selector = document.getElementById("id_docente");
    if (!selector) return;

    try {
        const respuesta = await fetch("/api/docentes");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        docentesDisponibles = await respuesta.json();
        if (!Array.isArray(docentesDisponibles)) {
            throw new Error("La respuesta de docentes no tiene el formato esperado.");
        }

        for (const docente of docentesDisponibles) {
            const opcion = document.createElement("option");
            opcion.value = docente.id_docente;
            opcion.textContent = docente.nombre;
            selector.appendChild(opcion);
        }
        if (document.getElementById("modificar_docente")) {
            selector.addEventListener("change", actualizarFotoDocenteSeleccionado);
            actualizarFotoDocenteSeleccionado();
        }
        return true;
    } catch (error) {
        console.error("Error al cargar docentes para los selectores:", error);
        alert("No se pudieron cargar los docentes desde la base de datos.");
        return false;
    }
}

async function cargarFotosDocentes() {
    const selector = document.getElementById("foto");
    if (!selector) return true;

    try {
        const respuesta = await fetch("/api/docentes/imagenes");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const fotos = await respuesta.json();
        if (!Array.isArray(fotos)) {
            throw new Error("La respuesta de fotos de docentes no tiene el formato esperado.");
        }

        const opcionInicial = selector.options[0];
        selector.replaceChildren(opcionInicial);
        for (const foto of fotos) {
            const opcion = document.createElement("option");
            opcion.value = foto;
            opcion.textContent = foto.split("/").pop();
            selector.appendChild(opcion);
        }
        imagenesDocentesCargadas = true;
        actualizarFotoDocenteSeleccionado();
        return true;
    } catch (error) {
        console.error("Error al cargar fotos de docentes:", error);
        alert("No se pudieron cargar las fotos de docentes desde el servidor.");
        return false;
    }
}

function actualizarFotoDocenteSeleccionado() {
    if (!imagenesDocentesCargadas) return;

    const selectorDocente = document.getElementById("id_docente");
    const selectorFoto = document.getElementById("foto");
    if (!selectorDocente || !selectorFoto) return;

    const docente = docentesDisponibles.find(
        docenteActual => Number(docenteActual.id_docente) === Number(selectorDocente.value)
    );
    selectorFoto.value = (docente?.foto || "").replace(/^\/+/, "");
}

// Valida los nombres y especialidades antes de enviarlos a la API.
function validarNombreDocente(valor, etiqueta) {
    if (!valor || valor.length > 100 || !regexLetrasDocente.test(valor)) {
        alert(`${etiqueta} es obligatorio, solo puede contener letras y espacios y no superar los 100 caracteres.`);
        return false;
    }
    return true;
}

// AÑADIR DOCENTE
// Valida y registra un docente con los datos del formulario.
const formularioAnyadirDocente = document.getElementById("añadir_docente");
if (formularioAnyadirDocente) {
    formularioAnyadirDocente.addEventListener("submit", async event => {
        event.preventDefault();
        if (!await cargaFotosDocentes) return;

        const nombre = document.getElementById("nombre").value.trim();
        const especialidad = document.getElementById("especialidad").value.trim();
        const email = document.getElementById("email").value.trim();
        const telefono = document.getElementById("telefono").value.trim();
        const foto = document.getElementById("foto").value;

        if (!validarNombreDocente(nombre, "El nombre") ||
            !validarNombreDocente(especialidad, "La especialidad")) return;
        if (email.length > 150 || !regexEmailDocente.test(email)) {
            alert("Introduce un correo electrónico válido de hasta 150 caracteres.");
            return;
        }
        if (!telefono || telefono.length > 20 || !regexTelefonoDocente.test(telefono)) {
            alert("El teléfono es obligatorio, solo puede contener números y espacios y no superar los 20 caracteres.");
            return;
        }
        try {
            const respuesta = await fetch("/api/docentes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre,
                    email,
                    especialidad,
                    telefono,
                    foto
                })
            });

            const resultado = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo añadir el docente.");
            }

            alert("El docente se ha añadido correctamente.");
            window.location.href = "/gestiones_administrador/gestion_docentes";
        } catch (error) {
            console.error("Error al añadir el docente:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

// MODIFICAR DOCENTE
// Construye y envía solo los campos modificados del docente seleccionado.
const formularioModificarDocente = document.getElementById("modificar_docente");
if (formularioModificarDocente) {
    formularioModificarDocente.addEventListener("submit", async event => {
        event.preventDefault();
        if (!await cargaDocentesSelector || !await cargaFotosDocentes) return;

        const idDocente = Number(document.getElementById("id_docente").value);
        if (!Number.isInteger(idDocente) || idDocente <= 0) {
            alert("Selecciona un docente válido.");
            return;
        }

        const cambios = {};
        const nombre = document.getElementById("nombre").value.trim();
        const especialidad = document.getElementById("especialidad").value.trim();
        const email = document.getElementById("email").value.trim();
        const telefono = document.getElementById("telefono").value.trim();
        const foto = document.getElementById("foto").value;

        if (nombre) {
            if (!validarNombreDocente(nombre, "El nombre")) return;
            cambios.nombre = nombre;
        }
        if (especialidad) {
            if (!validarNombreDocente(especialidad, "La especialidad")) return;
            cambios.especialidad = especialidad;
        }
        if (email) {
            if (email.length > 150 || !regexEmailDocente.test(email)) {
                alert("Introduce un correo electrónico válido de hasta 150 caracteres.");
                return;
            }
            cambios.email = email;
        }
        if (telefono) {
            if (telefono.length > 20 || !regexTelefonoDocente.test(telefono)) {
                alert("El teléfono solo puede contener números y espacios y no superar los 20 caracteres.");
                return;
            }
            cambios.telefono = telefono;
        }
        const docenteActual = docentesDisponibles.find(
            docente => Number(docente.id_docente) === idDocente
        );
        const fotoActual = (docenteActual?.foto || "").replace(/^\/+/, "");
        if (foto !== fotoActual) cambios.foto = foto;

        if (Object.keys(cambios).length === 0) {
            alert("Introduce al menos un cambio antes de modificar el docente.");
            return;
        }

        try {
            const respuesta = await fetch(`/api/docentes/${idDocente}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(cambios)
            });

            const resultado = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo modificar el docente.");
            }

            alert("El docente se ha modificado correctamente.");
            window.location.href = "/gestiones_administrador/gestion_docentes";
        } catch (error) {
            console.error("Error al modificar el docente:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

// ELIMINAR DOCENTE
// Desactiva el docente seleccionado y actualiza el listado tras el éxito.
const formularioEliminarDocente = document.getElementById("eliminar_docente");
if (formularioEliminarDocente) {
    formularioEliminarDocente.addEventListener("submit", async event => {
        event.preventDefault();
        const idDocente = Number(document.getElementById("id_docente").value);
        if (!Number.isInteger(idDocente) || idDocente <= 0) {
            alert("Selecciona un docente válido.");
            return;
        }

        try {
            const respuesta = await fetch(`/api/docentes/${idDocente}`, { method: "DELETE" });
            const resultado = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo desactivar el docente.");
            }

            alert("El docente se ha desactivado correctamente.");
            window.location.href = "/gestiones_administrador/gestion_docentes";
        } catch (error) {
            console.error("Error al desactivar el docente:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

const contenedorTarjetas = document.querySelector(".tarjetas");

// 1. Crea un párrafo <p><strong>Etiqueta: </strong>Valor</p> sin usar innerHTML (evita XSS)
function crearParrafoDato(etiqueta, valor) {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = etiqueta + ": ";
    p.appendChild(strong);
    p.appendChild(document.createTextNode(String(valor)));
    return p;
}

// 2. Muestra un mensaje controlado si falla la API o MariaDB está apagada
function mostrarErrorDocentes(mensaje) {
    const p = document.createElement("p");
    p.className = "error-catalogo";
    p.textContent = mensaje;
    contenedorTarjetas.replaceChildren(p);
}

// 3. Pinta las tarjetas a partir del array JSON recibido desde Express
function mostrarDocentes(listaDocentes) {
    const fragmento = document.createDocumentFragment();

    const titulo = document.createElement("h3");
    titulo.textContent = "Docentes disponibles";

    const total = document.createElement("p");
    total.className = "total-cursos";
    total.id = "total-docentes";
    total.textContent = "Docentes disponibles: " + listaDocentes.length;

    for (let i = 0; i < listaDocentes.length; i++) {
        const docenteActual = listaDocentes[i];
        const card = document.createElement("article");
        card.className = "tarjeta";
        card.dataset.busqueda = docenteActual.nombre || "";

        // Si el docente tiene foto en la BD, aseguramos que la ruta empiece por "/"
        if (docenteActual.foto) {
            const img = document.createElement("img");
            img.src = /^https?:\/\//i.test(docenteActual.foto) || docenteActual.foto.startsWith("/")
                ? docenteActual.foto
                : "/" + docenteActual.foto;
            img.alt = "Foto de " + docenteActual.nombre;
            card.appendChild(img);
        }

        const nombre = document.createElement("h4");
        nombre.textContent = docenteActual.nombre;
        card.appendChild(nombre);

        // El teléfono puede ser NULL en MariaDB, así que ponemos un texto por defecto
        const telefono = docenteActual.telefono || "No especificado";

        card.appendChild(crearParrafoDato("Id", docenteActual.id_docente));
        card.appendChild(crearParrafoDato("Especialidad", docenteActual.especialidad));
        card.appendChild(crearParrafoDato("Email", docenteActual.email));
        card.appendChild(crearParrafoDato("Teléfono", telefono));

        const botonDetalle = document.createElement("button");
        botonDetalle.type = "button";
        botonDetalle.textContent = "Ver en detalle";
        botonDetalle.addEventListener("click", () => {
            window.location.href = `/detalle_docente?id=${encodeURIComponent(docenteActual.id_docente)}`;
        });
        card.appendChild(botonDetalle);

        fragmento.appendChild(card);
    }

    contenedorTarjetas.replaceChildren(fragmento);
    contenedorTarjetas.prepend(titulo, total);
}

// 4. Petición GET a nuestra API REST solo si estamos en la página que tiene .tarjetas
if (contenedorTarjetas) {
    fetch("/api/docentes")
        .then(r => {
            if (!r.ok) throw new Error("Error HTTP " + r.status);
            return r.json();
        })
        .then(docentesBD => mostrarDocentes(docentesBD))
        .catch(() => mostrarErrorDocentes("No se pudo cargar el listado de docentes."));
}

const cargaDocentesSelector = cargarDocentesEnSelector();
const cargaFotosDocentes = cargarFotosDocentes();
