const aulasGuardadas = localStorage.getItem("aulas");

const aulas = aulasGuardadas
    ? JSON.parse(aulasGuardadas)
    : [
        {
            id_aula: 1,
            nombre: "Aula Informática",
            edificio: "1",
            planta: "1",
            capacidad: 40,
            equipamiento: "",
            estado: "activa"
        },
        {
            id_aula: 2,
            nombre: "Aula Estudio",
            edificio: "1",
            planta: "3",
            capacidad: 80,
            equipamiento: "",
            estado: "activa"
        },
        {
            id_aula: 3,
            nombre: "Aula Trabajos en Grupo",
            edificio: "2",
            planta: "3",
            capacidad: 40,
            equipamiento: "",
            estado: "activa"
        }
    ];
localStorage.setItem("aulas", JSON.stringify(aulas));


const selectAula = document.getElementById("id_aula");

if (selectAula) {
    for (let i = 0; i < aulas.length; i++) {
        const aula = aulas[i];
        if (aula.estado !== "activa") continue;
        const opcion = document.createElement("option");
        opcion.value = aula.id_aula;
        opcion.textContent = `${aula.nombre}`.trim();
        selectAula.appendChild(opcion);
    }
}


const formulario_anyadir_aula = document.getElementById("anyadir_aula");
if (formulario_anyadir_aula) {
    formulario_anyadir_aula.addEventListener("submit", event => {
        event.preventDefault();

        // 1. LECTURA Y SANITIZACIÓN
        const nombre = sanitizarEntrada(document.getElementById("nombre").value.trim());
        const edificio = sanitizarEntrada(document.getElementById("edificio").value.trim());
        const planta = sanitizarEntrada(document.getElementById("planta").value.trim());
        const capacidadInput = document.getElementById("capacidad").value.trim();
        const equipamiento = sanitizarEntrada(document.getElementById("equipamiento").value.trim());

        // 2. VALIDACIONES DE SEGURIDAD (REGEX)
        // Letras, números y espacios (ej: "Aula 101", "Edificio B")
        const regexAlfanumerico = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s]+$/; 
        // Solo números enteros positivos
        const regexCapacidad = /^\d+$/; 

        if (!regexAlfanumerico.test(nombre) || !regexAlfanumerico.test(edificio)) {
            alert("Error: El nombre y el edificio solo pueden contener letras, números y espacios.");
            return;
        }

        if (!planta) {
            alert("Debes indicar la planta del aula.");
            return;
        }

        if (!regexCapacidad.test(capacidadInput) || Number(capacidadInput) <= 0) {
            alert("Error: La capacidad debe ser un número entero positivo mayor que cero.");
            return;
        }

        // 3. EJECUCIÓN (Solo si supera las validaciones)
        aulas.push({
            id_aula: aulas.reduce((mayorId, aula) => Math.max(mayorId, aula.id_aula), 0) + 1,
            nombre: nombre,
            edificio: edificio,
            planta: planta,
            capacidad: Number(capacidadInput),
            equipamiento: equipamiento,
            estado: "activa"
        });

        localStorage.setItem("aulas", JSON.stringify(aulas));
        window.location.href = "/gestiones_administrador/gestion_aulas";
    });
}

const formulario_eliminar_aula = document.getElementById("eliminar_aula");
if (formulario_eliminar_aula) {
    formulario_eliminar_aula.addEventListener("submit", event => {
        event.preventDefault();
        const id = Number(document.getElementById("id_aula").value);
        const aula = aulas.find(aulaActual => aulaActual.id_aula === id);

        if (!Number.isInteger(id) || !aula || aula.estado !== "activa") {
            alert("No existe ningún aula con ese ID.");
            return;
        }

        aula.estado = "inactiva";
        localStorage.setItem("aulas", JSON.stringify(aulas));
        window.location.href = "/gestiones_administrador/gestion_aulas";
    });
}

const formulario_modificar_aula = document.getElementById("modificar_aula");
if (formulario_modificar_aula) {
    formulario_modificar_aula.addEventListener("submit", event => {
        event.preventDefault();
        const id = Number(document.getElementById("id_aula").value);
        const aula = aulas.find(aulaActual => aulaActual.id_aula === id && aulaActual.estado === "activa");

        if (!Number.isInteger(id) || !aula) {
            alert("No existe ningún aula con ese ID.");
            return;
        }

        // 1. LECTURA Y SANITIZACIÓN
        const nombreIntroducido = sanitizarEntrada(document.getElementById("nombre").value.trim());
        const edificioIntroducido = sanitizarEntrada(document.getElementById("edificio").value.trim());
        const plantaIntroducida = sanitizarEntrada(document.getElementById("planta").value.trim());
        const capacidadIntroducida = document.getElementById("capacidad").value.trim();
        const equipamientoIntroducido = sanitizarEntrada(document.getElementById("equipamiento").value.trim());
        const limpiarEquipamiento = document.getElementById("limpiar_equipamiento").checked;

        // 2. VALIDACIONES DE SEGURIDAD (REGEX)
        const regexNumeros = /^\d+$/; 
        const regexAlfanumerico = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s]+$/; 

        // Comprobación de campos de texto (Solo si han escrito algo nuevo)
        if ((nombreIntroducido !== "" && !regexAlfanumerico.test(nombreIntroducido)) || 
            (edificioIntroducido !== "" && !regexAlfanumerico.test(edificioIntroducido))) {
            alert("Error: El nombre y el edificio solo pueden contener letras, números y espacios.");
            return; 
        }

        if (capacidadIntroducida !== "") {
            if (!regexNumeros.test(capacidadIntroducida) || Number(capacidadIntroducida) <= 0) {
                alert("Error: La capacidad debe ser un número entero positivo mayor que cero.");
                return;
            }
        }
        
        if (nombreIntroducido !== "") aula.nombre = nombreIntroducido;
        if (edificioIntroducido !== "") aula.edificio = edificioIntroducido;
        if (plantaIntroducida !== "") aula.planta = plantaIntroducida;
        if (capacidadIntroducida !== "") aula.capacidad = Number(capacidadIntroducida); 
        if (equipamientoIntroducido !== "") aula.equipamiento = equipamientoIntroducido;
        else if (limpiarEquipamiento) aula.equipamiento = "";

        localStorage.setItem("aulas", JSON.stringify(aulas));
        window.location.href = "/gestiones_administrador/gestion_aulas";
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
            imagen.src = aula.imagen.startsWith('/') ? aula.imagen : `/${aula.imagen}`;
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

function sanitizarEntrada(texto) {
    return String(texto)
        .replace(/&(?!(amp|lt|gt|quot|#039);)/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

