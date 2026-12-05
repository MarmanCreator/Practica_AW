const regexTextoAula = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s]+$/;
let aulasDisponibles = [];
let imagenesAulasCargadas = false;

// CARGAR AULAS PARA LOS SELECTORES
// Completa el selector de aulas con los registros devueltos por la API.
async function cargarAulasEnSelector() {
    const selector = document.getElementById("id_aula");
    if (!selector) return;

    try {
        const respuesta = await fetch("/api/aulas");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        aulasDisponibles = await respuesta.json();
        if (!Array.isArray(aulasDisponibles)) {
            throw new Error("La respuesta de aulas no tiene el formato esperado.");
        }

        for (const aula of aulasDisponibles) {
            const opcion = document.createElement("option");
            opcion.value = aula.id_aula;
            opcion.textContent = aula.nombre;
            selector.appendChild(opcion);
        }
        if (document.getElementById("modificar_aula")) {
            selector.addEventListener("change", actualizarImagenAulaSeleccionada);
            actualizarImagenAulaSeleccionada();
        }
        return true;
    } catch (error) {
        console.error("Error al cargar aulas para los selectores:", error);
        alert("No se pudieron cargar las aulas desde la base de datos.");
        return false;
    }
}

async function cargarImagenesAula() {
    const selector = document.getElementById("imagen");
    if (!selector) return true;

    try {
        const respuesta = await fetch("/api/aulas/imagenes");
        if (!respuesta.ok) {
            throw new Error(`Error HTTP ${respuesta.status}`);
        }

        const imagenes = await respuesta.json();
        if (!Array.isArray(imagenes)) {
            throw new Error("La respuesta de imágenes de aulas no tiene el formato esperado.");
        }

        const opcionInicial = selector.options[0];
        selector.replaceChildren(opcionInicial);
        for (const imagen of imagenes) {
            const opcion = document.createElement("option");
            opcion.value = imagen;
            opcion.textContent = imagen.split("/").pop();
            selector.appendChild(opcion);
        }
        imagenesAulasCargadas = true;
        actualizarImagenAulaSeleccionada();
        return true;
    } catch (error) {
        console.error("Error al cargar imágenes de aulas:", error);
        alert("No se pudieron cargar las imágenes de aulas desde el servidor.");
        return false;
    }
}

function actualizarImagenAulaSeleccionada() {
    if (!imagenesAulasCargadas) return;

    const selectorAula = document.getElementById("id_aula");
    const selectorImagen = document.getElementById("imagen");
    if (!selectorAula || !selectorImagen) return;

    const aula = aulasDisponibles.find(
        aulaActual => Number(aulaActual.id_aula) === Number(selectorAula.value)
    );
    selectorImagen.value = (aula?.imagen || "").replace(/^\/+/, "");
}

// Comprueba que los campos de texto obligatorios respeten el formato y la longitud.
function validarTextoAula(valor, etiqueta, maximo) {
    if (!valor || valor.length > maximo || !regexTextoAula.test(valor)) {
        alert(`${etiqueta} es obligatorio, debe tener hasta ${maximo} caracteres y solo puede contener letras, números y espacios.`);
        return false;
    }
    return true;
}

// AÑADIR AULA
// Valida y crea un aula nueva a partir del formulario de alta.
const formularioAnyadirAula = document.getElementById("anyadir_aula");
if (formularioAnyadirAula) {
    formularioAnyadirAula.addEventListener("submit", async event => {
        event.preventDefault();
        if (!await cargaImagenesAula) return;

        const nombre = document.getElementById("nombre").value.trim();
        const edificio = document.getElementById("edificio").value.trim();
        const planta = document.getElementById("planta").value.trim();
        const capacidad = document.getElementById("capacidad").value.trim();
        const equipamiento = document.getElementById("equipamiento").value.trim();
        const imagen = document.getElementById("imagen").value;

        if (!validarTextoAula(nombre, "El nombre", 50) ||
            !validarTextoAula(edificio, "El edificio", 50)) return;
        if (!planta || planta.length > 20) {
            alert("La planta es obligatoria y no puede superar los 20 caracteres.");
            return;
        }
        if (!/^\d+$/.test(capacidad) || Number(capacidad) <= 0) {
            alert("La capacidad debe ser un número entero positivo mayor que cero.");
            return;
        }
        try {
            const respuesta = await fetch("/api/aulas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre,
                    edificio,
                    planta,
                    capacidad: Number(capacidad),
                    equipamiento: equipamiento || null,
                    imagen
                })
            });

            const resultado = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo añadir el aula.");
            }

            alert("El aula se ha añadido correctamente.");
            window.location.href = "/gestiones_administrador/gestion_aulas";
        } catch (error) {
            console.error("Error al añadir el aula:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

// MODIFICAR AULA
// Envía únicamente los cambios introducidos para el aula seleccionada.
const formularioModificarAula = document.getElementById("modificar_aula");
if (formularioModificarAula) {
    formularioModificarAula.addEventListener("submit", async event => {
        event.preventDefault();
        if (!await cargaAulasSelector || !await cargaImagenesAula) return;

        const idAula = Number(document.getElementById("id_aula").value);
        if (!Number.isInteger(idAula) || idAula <= 0) {
            alert("Selecciona un aula válida.");
            return;
        }

        const cambios = {};
        const nombre = document.getElementById("nombre").value.trim();
        const edificio = document.getElementById("edificio").value.trim();
        const planta = document.getElementById("planta").value.trim();
        const capacidad = document.getElementById("capacidad").value.trim();
        const equipamiento = document.getElementById("equipamiento").value.trim();
        const imagen = document.getElementById("imagen").value;

        if (nombre) {
            if (!validarTextoAula(nombre, "El nombre", 50)) return;
            cambios.nombre = nombre;
        }
        if (edificio) {
            if (!validarTextoAula(edificio, "El edificio", 50)) return;
            cambios.edificio = edificio;
        }
        if (planta) {
            if (planta.length > 20) {
                alert("La planta no puede superar los 20 caracteres.");
                return;
            }
            cambios.planta = planta;
        }
        if (capacidad) {
            if (!/^\d+$/.test(capacidad) || Number(capacidad) <= 0) {
                alert("La capacidad debe ser un número entero positivo mayor que cero.");
                return;
            }
            cambios.capacidad = Number(capacidad);
        }
        if (equipamiento) cambios.equipamiento = equipamiento;
        else if (document.getElementById("limpiar_equipamiento").checked) cambios.equipamiento = null;
        const aulaActual = aulasDisponibles.find(
            aula => Number(aula.id_aula) === idAula
        );
        const imagenActual = (aulaActual?.imagen || "").replace(/^\/+/, "");
        if (imagen !== imagenActual) cambios.imagen = imagen;

        if (Object.keys(cambios).length === 0) {
            alert("Introduce al menos un cambio antes de modificar el aula.");
            return;
        }

        try {
            const respuesta = await fetch(`/api/aulas/${idAula}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(cambios)
            });

            const resultado = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo modificar el aula.");
            }

            alert("El aula se ha modificado correctamente.");
            window.location.href = "/gestiones_administrador/gestion_aulas";
        } catch (error) {
            console.error("Error al modificar el aula:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

// ELIMINAR AULA
// Elimina el aula seleccionada y vuelve al listado tras confirmar el éxito.
const formularioEliminarAula = document.getElementById("eliminar_aula");
if (formularioEliminarAula) {
    formularioEliminarAula.addEventListener("submit", async event => {
        event.preventDefault();
        const idAula = Number(document.getElementById("id_aula").value);
        if (!Number.isInteger(idAula) || idAula <= 0) {
            alert("Selecciona un aula válida.");
            return;
        }

        try {
            const respuesta = await fetch(`/api/aulas/${idAula}`, { method: "DELETE" });
            const resultado = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo eliminar el aula.");
            }

            alert("El aula se ha eliminado correctamente.");
            window.location.href = "/gestiones_administrador/gestion_aulas";
        } catch (error) {
            console.error("Error al eliminar el aula:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}

////////////////////////////AVANCE PARA CONECTAR CON LA BD///////////////////////////////////////////////
    
// 1. REFERENCIAS INICIALES Y SESIÓN
// Buscamos la sección del HTML (<section class="tarjetas">) donde pintaremos los cursos.
// Si estamos en otra página (como añadir curso), esto valdrá null y no se ejecutará la carga del catálogo.
const contenedorTarjetas = document.querySelector('.tarjetas');


// 2. FUNCIONES AUXILIARES DE FORMATO Y DOM SEGURO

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

function mostrarErrorAulas(mensaje) {
    const p = document.createElement('p');
    p.className = 'error-catalogo';
    p.textContent = mensaje;
    contenedorTarjetas.replaceChildren(p);
}


// 3. RENDERIZADO DE LAS TARJETAS DE AULAS
// Genera el listado de aulas y sus enlaces al detalle.
function mostrarAulas(listaAulas) {
    const fragmento = document.createDocumentFragment();
    const tituloAulas = document.createElement('h3');
    tituloAulas.textContent = 'Aulas disponibles';

    const totalAulas = document.createElement('p');
    totalAulas.className = 'total-cursos';
    totalAulas.textContent = 'Aulas disponibles: ' + listaAulas.length;

    for (const aula of listaAulas) {
        const card = document.createElement('article');
        card.className = 'tarjeta';
        card.dataset.busqueda = aula.nombre || "";

        if (aula.imagen) {
            const imagen = document.createElement('img');
            imagen.src = /^https?:\/\//i.test(aula.imagen) || aula.imagen.startsWith('/')
                ? aula.imagen
                : `/${aula.imagen}`;
            imagen.alt = `Imagen del aula ${aula.nombre}`;
            card.appendChild(imagen);
        }

        const titulo = document.createElement('h4');
        titulo.textContent = aula.nombre;
        card.appendChild(titulo);

        card.appendChild(crearParrafoDato("ID", aula.id_aula));
        card.appendChild(crearParrafoDato("Edificio", aula.edificio || "No especificado"));
        card.appendChild(crearParrafoDato("Planta", aula.planta || "No especificada"));
        card.appendChild(crearParrafoDato("Capacidad", aula.capacidad));
        card.appendChild(crearParrafoDato(
            "Equipamiento",
            aula.equipamiento || "Sin equipamiento especificado"
        ));

        const botonDetalle = document.createElement('button');
        botonDetalle.type = 'button';
        botonDetalle.textContent = 'Ver en detalle';
        botonDetalle.addEventListener('click', () => {
            window.location.href = `/detalle_aula?id=${encodeURIComponent(aula.id_aula)}`;
        });
        card.appendChild(botonDetalle);

        fragmento.appendChild(card);
    }

    contenedorTarjetas.replaceChildren(fragmento);
    contenedorTarjetas.prepend(tituloAulas, totalAulas);
}


// 4. PETICIÓN A LA API REST (CONEXIÓN CON EXPRESS Y MARIADB)
// Solo hacemos la petición si estamos en una página que tiene el contenedor de tarjetas.
if (contenedorTarjetas) {
    fetch('/api/aulas')
        .then(respuesta => {
            if (!respuesta.ok) throw new Error('Error HTTP ' + respuesta.status);
            return respuesta.json();
        })
        .then(aulasBD => {
            if (!Array.isArray(aulasBD)) {
                throw new Error('La respuesta de aulas no tiene un formato válido.');
            }
            mostrarAulas(aulasBD);
        })
        .catch(error => {
            console.error('No se pudieron cargar las aulas:', error);
            mostrarErrorAulas('No se pudo cargar la información de las aulas.');
        });
}

const cargaAulasSelector = cargarAulasEnSelector();
const cargaImagenesAula = cargarImagenesAula();
