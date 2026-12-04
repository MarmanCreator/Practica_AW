// Busca el contenedor que contiene las tarjetas del listado de la página actual.
// Añade un buscador reutilizable a los listados cuyas tarjetas se cargan dinámicamente.
const contenedorListado = document.querySelector(".tarjetas");

// Si la página no tiene un listado, no hace falta crear ni ejecutar el buscador.
if (contenedorListado) {
    // Construye la barra de búsqueda mediante el DOM para reutilizarla en distintos listados.
    const barraBusqueda = document.createElement("div");
    barraBusqueda.className = "barra-busqueda";
    // Identifica la barra como búsqueda y le da un nombre accesible a lectores de pantalla.
    barraBusqueda.setAttribute("role", "search");
    barraBusqueda.setAttribute("aria-label", "Buscar en el listado");

    // La etiqueta describe el campo y queda asociada a él mediante su id.
    const etiquetaBusqueda = document.createElement("label");
    etiquetaBusqueda.htmlFor = "buscar-listado";
    etiquetaBusqueda.textContent = "Buscar por nombre";

    // El campo recibe cada cambio de texto para filtrar sin enviar un formulario.
    const campoBusqueda = document.createElement("input");
    campoBusqueda.type = "search";
    campoBusqueda.id = "buscar-listado";
    campoBusqueda.name = "buscar";
    campoBusqueda.placeholder = "Escribe un nombre...";
    campoBusqueda.autocomplete = "off";
    // Asocia el mensaje de resultados al campo para que también lo anuncien tecnologías de apoyo.
    campoBusqueda.setAttribute("aria-describedby", "estado-busqueda");

    // El botón solo se muestra cuando hay texto que borrar.
    const botonLimpiar = document.createElement("button");
    botonLimpiar.type = "button";
    botonLimpiar.textContent = "Limpiar";
    botonLimpiar.hidden = true;

    // Este texto informa del número de resultados y se actualiza de forma accesible.
    const estadoBusqueda = document.createElement("p");
    estadoBusqueda.className = "estado-busqueda";
    estadoBusqueda.id = "estado-busqueda";
    estadoBusqueda.setAttribute("aria-live", "polite");
    estadoBusqueda.setAttribute("aria-atomic", "true");

    // Ordena los elementos de la barra y la coloca justo antes del listado.
    barraBusqueda.append(
        etiquetaBusqueda,
        campoBusqueda,
        botonLimpiar,
        estadoBusqueda
    );
    contenedorListado.before(barraBusqueda);

    // Convierte el texto a minúsculas, quita tildes y espacios sobrantes para facilitar la búsqueda.
    function normalizarTexto(texto) {
        return String(texto ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("es")
            .trim();
    }

    // Muestra solo las tarjetas cuyo nombre contiene el texto introducido.
    function filtrarListado() {
        // El contenedor también puede incluir títulos y contadores; seleccionamos solo las tarjetas.
        const tarjetas = Array.from(contenedorListado.children).filter(elemento =>
            elemento.classList.contains("tarjeta")
        );
        const busqueda = normalizarTexto(campoBusqueda.value);
        let coincidencias = 0;

        for (const tarjeta of tarjetas) {
            // Usa el nombre indicado por la página; si no existe, toma el texto de su título.
            const textoTarjeta = tarjeta.dataset.busqueda ??
                tarjeta.querySelector("h4")?.textContent ??
                "";
            // La comparación parcial permite buscar una palabra o solo parte del nombre.
            const coincide = normalizarTexto(textoTarjeta).includes(busqueda);
            tarjeta.hidden = !coincide; // Oculta la tarjeta si no coincide con la búsqueda
            if (coincide) coincidencias++; // Contamos las coincidencias para mostrar el estado de la búsqueda
        }

        // Oculta el botón de limpiar cuando el campo está vacío.
        botonLimpiar.hidden = campoBusqueda.value.length === 0;

        // Informa si no hubo resultados o cuántos elementos coinciden.
        if (busqueda && coincidencias === 0) {
            estadoBusqueda.textContent = "No se encontraron elementos con ese nombre.";
        } else {
            estadoBusqueda.textContent = busqueda
                ? `Resultados: ${coincidencias} de ${tarjetas.length}.`
                : `Elementos: ${tarjetas.length}.`;
        }
    }

    // Filtra en tiempo real cuando se escribe en el campo.
    campoBusqueda.addEventListener("input", filtrarListado);

    // Vacía el campo, restaura todas las tarjetas y devuelve el foco al buscador.
    botonLimpiar.addEventListener("click", () => {
        campoBusqueda.value = "";
        filtrarListado();
        campoBusqueda.focus();
    });

    // Los listados se cargan de forma dinámica; vuelve a filtrar cuando se añaden o reemplazan tarjetas.
    new MutationObserver(filtrarListado).observe(contenedorListado, {
        childList: true,
        subtree: true
    });

    // Ejecuta el filtro al iniciar para mostrar el contador aunque todavía no se haya escrito.
    filtrarListado();
}