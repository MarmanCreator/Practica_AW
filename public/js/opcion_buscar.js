const contenedorListado = document.querySelector(".tarjetas");

if (contenedorListado) {
    const barraBusqueda = document.createElement("div");
    barraBusqueda.className = "barra-busqueda";
    barraBusqueda.setAttribute("role", "search");
    barraBusqueda.setAttribute("aria-label", "Buscar en el listado");

    const etiquetaBusqueda = document.createElement("label");
    etiquetaBusqueda.htmlFor = "buscar-listado";
    etiquetaBusqueda.textContent = "Buscar por nombre";

    const campoBusqueda = document.createElement("input");
    campoBusqueda.type = "search";
    campoBusqueda.id = "buscar-listado";
    campoBusqueda.name = "buscar";
    campoBusqueda.placeholder = "Escribe un nombre...";
    campoBusqueda.autocomplete = "off";
    campoBusqueda.setAttribute("aria-describedby", "estado-busqueda");

    const botonLimpiar = document.createElement("button");
    botonLimpiar.type = "button";
    botonLimpiar.textContent = "Limpiar";
    botonLimpiar.hidden = true;

    const estadoBusqueda = document.createElement("p");
    estadoBusqueda.className = "estado-busqueda";
    estadoBusqueda.id = "estado-busqueda";
    estadoBusqueda.setAttribute("aria-live", "polite");
    estadoBusqueda.setAttribute("aria-atomic", "true");

    barraBusqueda.append(
        etiquetaBusqueda,
        campoBusqueda,
        botonLimpiar,
        estadoBusqueda
    );
    contenedorListado.before(barraBusqueda);

    function normalizarTexto(texto) {
        return String(texto ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("es")
            .trim();
    }

    function filtrarListado() {
        const tarjetas = Array.from(contenedorListado.children).filter(elemento =>
            elemento.classList.contains("tarjeta")
        );
        const busqueda = normalizarTexto(campoBusqueda.value);
        let coincidencias = 0;

        for (const tarjeta of tarjetas) {
            const textoTarjeta = tarjeta.dataset.busqueda ??
                tarjeta.querySelector("h4")?.textContent ??
                "";
            const coincide = normalizarTexto(textoTarjeta).includes(busqueda);
            tarjeta.hidden = !coincide; 
            if (coincide) coincidencias++; 
        }

        botonLimpiar.hidden = campoBusqueda.value.length === 0;

        if (busqueda && coincidencias === 0) {
            estadoBusqueda.textContent = "No se encontraron elementos con ese nombre.";
        } else {
            estadoBusqueda.textContent = busqueda
                ? `Resultados: ${coincidencias} de ${tarjetas.length}.`
                : `Elementos: ${tarjetas.length}.`;
        }
    }

    campoBusqueda.addEventListener("input", filtrarListado);

    botonLimpiar.addEventListener("click", () => {
        campoBusqueda.value = "";
        filtrarListado();
        campoBusqueda.focus();
    });

    new MutationObserver(filtrarListado).observe(contenedorListado, {
        childList: true,
        subtree: true
    });

    filtrarListado();
}