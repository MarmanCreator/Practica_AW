const contenedorTarjetas = document.querySelector(".tarjetas");
const formularioActivarUsuario = document.getElementById("activar_usuario");
const formularioDesactivarUsuario = document.getElementById("desactivar_usuario");
const formularioModificarUsuario = document.getElementById("modificar_usuario");
const selectUsuarioInactivo = document.getElementById("id_usuario_eliminado");
const selectUsuarioActivo = document.getElementById("id_usuario_activo");

if (selectUsuarioInactivo) selectUsuarioInactivo.disabled = true;
if (selectUsuarioActivo) selectUsuarioActivo.disabled = true;

// CARGAR USUARIOS PARA EL LISTADO Y LOS SELECTORES
// Carga usuarios una sola vez para el catálogo y los selectores de estado.
if (contenedorTarjetas || selectUsuarioInactivo || selectUsuarioActivo) {
    cargarUsuarios().catch(error => {
        console.error("No se pudieron cargar los usuarios:", error);
        if (contenedorTarjetas) {
            mostrarErrorUsuarios("No se pudo cargar la información de los usuarios.");
        }
        if (selectUsuarioInactivo || selectUsuarioActivo) {
            alert("No se pudo cargar la información de los usuarios.");
        }
    });
}

// ACTIVAR USUARIO
if (formularioActivarUsuario) {
    formularioActivarUsuario.addEventListener("submit", event => {
        event.preventDefault();
        actualizarEstadoUsuario(selectUsuarioInactivo, 1);
    });
}

// DESACTIVAR USUARIO
if (formularioDesactivarUsuario) {
    formularioDesactivarUsuario.addEventListener("submit", event => {
        event.preventDefault();
        actualizarEstadoUsuario(selectUsuarioActivo, 0);
    });
}

// MODIFICAR USUARIO
if (formularioModificarUsuario) {
    formularioModificarUsuario.addEventListener("submit", event => {
        event.preventDefault();
        modificarDatosUsuario();
    });
}

async function cargarUsuarios() {
    const [respuestaUsuarios, respuestaSesion] = await Promise.all([
        fetch("/api/usuarios", { cache: "no-store" }),
        formularioDesactivarUsuario
            ? fetch("/api/auth/session", { cache: "no-store" })
            : Promise.resolve(null)
    ]);

    if (!respuestaUsuarios.ok) {
        throw new Error(`Error HTTP ${respuestaUsuarios.status}`);
    }

    const usuarios = await respuestaUsuarios.json();
    if (!Array.isArray(usuarios)) {
        throw new Error("La respuesta de usuarios no tiene un formato válido.");
    }

    let sesion = null;
    if (respuestaSesion) {
        if (!respuestaSesion.ok) {
            throw new Error(`Error HTTP ${respuestaSesion.status}`);
        }
        sesion = await respuestaSesion.json();
    }

    if (contenedorTarjetas) mostrarUsuarios(usuarios);
    if (selectUsuarioInactivo) {
        rellenarSelector(
            selectUsuarioInactivo,
            usuarios.filter(usuario => Number(usuario.activo) === 0)
        );
    }
    // Excluye la cuenta de la sesión actual del selector de desactivación.
    if (selectUsuarioActivo) {
        if (formularioDesactivarUsuario && !sesion?.usuario) {
            throw new Error("No se pudo identificar la sesión actual.");
        }
        rellenarSelector(
            selectUsuarioActivo,
            usuarios.filter(usuario =>
                Number(usuario.activo) === 1 &&
                (!formularioDesactivarUsuario ||
                    Number(usuario.id_usuario) !== Number(sesion.usuario.id_usuario))
            )
        );
    }
}

function mostrarUsuarios(listaUsuarios) {
    const fragmento = document.createDocumentFragment();
    const usuariosActivos = listaUsuarios.filter(
        usuario => Number(usuario.activo) === 1
    );

    const tituloUsuarios = document.createElement("h3");
    tituloUsuarios.textContent = "Usuarios activos";

    const totalUsuarios = document.createElement("p");
    totalUsuarios.className = "total-cursos";
    totalUsuarios.textContent = `Usuarios activos: ${usuariosActivos.length}`;

    for (const usuario of usuariosActivos) {
        const tarjeta = document.createElement("article");
        tarjeta.className = "tarjeta";
        tarjeta.dataset.busqueda = usuario.nombre || "";

        if (usuario.imagen) {
            const imagen = document.createElement("img");
            imagen.src = /^https?:\/\//i.test(usuario.imagen) || usuario.imagen.startsWith("/")
                ? usuario.imagen
                : `/${usuario.imagen}`;
            imagen.alt = `Imagen de ${usuario.nombre}`;
            tarjeta.appendChild(imagen);
        }

        const titulo = document.createElement("h4");
        titulo.textContent = usuario.nombre;
        tarjeta.appendChild(titulo);
        tarjeta.append(
            crearParrafoDato("ID usuario", usuario.id_usuario),
            crearParrafoDato("Email", usuario.email),
            crearParrafoDato("Rol", usuario.rol),
            crearParrafoDato("Fecha de registro", usuario.fecha_registro)
        );

        const botonDetalle = document.createElement("button");
        botonDetalle.type = "button";
        botonDetalle.textContent = "Ver en detalle";
        botonDetalle.addEventListener("click", () => {
            window.location.href = `/detalle_usuario?id=${encodeURIComponent(usuario.id_usuario)}`;
        });
        tarjeta.appendChild(botonDetalle);
        fragmento.appendChild(tarjeta);
    }

    contenedorTarjetas.replaceChildren(fragmento);
    contenedorTarjetas.prepend(tituloUsuarios, totalUsuarios);
}

// MÉTODOS AUXILIARES DEL LISTADO Y LOS SELECTORES
function rellenarSelector(selector, listaUsuarios) {
    while (selector.options.length > 1) {
        selector.remove(1);
    }

    for (const usuario of listaUsuarios) {
        const opcion = document.createElement("option");
        opcion.value = usuario.id_usuario;
        opcion.textContent = `${usuario.nombre} (${usuario.id_usuario})`;
        selector.appendChild(opcion);
    }

    selector.disabled = false;
}

function crearParrafoDato(etiqueta, valor) {
    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");
    fuerte.textContent = `${etiqueta}: `;
    parrafo.append(fuerte, document.createTextNode(String(valor ?? "No especificada")));
    return parrafo;
}

function mostrarErrorUsuarios(mensaje) {
    const error = document.createElement("p");
    error.className = "error-catalogo";
    error.textContent = mensaje;
    contenedorTarjetas.replaceChildren(error);
}

async function actualizarEstadoUsuario(selector, activo) {
    const idUsuario = Number(selector.value);
    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        alert("Selecciona un usuario válido.");
        return;
    }

    try {
        const respuesta = await fetch(`/api/usuarios/${idUsuario}/estado`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ activo })
        });

        const resultado = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            throw new Error(resultado.error || "No se pudo cambiar el estado del usuario.");
        }

        alert(activo === 1
            ? "El usuario se ha activado correctamente."
            : "El usuario se ha desactivado correctamente.");
        window.location.href = "/gestiones_administrador/gestion_usuarios";
    } catch (error) {
        console.error("No se pudo cambiar el estado del usuario:", error);
        alert(error.message || "No se pudo cambiar el estado del usuario.");
    }
}

// Envía los cambios del usuario activo seleccionado.
async function modificarDatosUsuario() {
    const idUsuario = Number(selectUsuarioActivo.value);
    const nombre = document.getElementById("nombre").value.trim();
    const email = document.getElementById("email").value.trim();
    const imagen = document.getElementById("imagen").value.trim();
    const limpiarImagen = document.getElementById("limpiar_imagen").checked;

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        alert("Selecciona un usuario válido.");
        return;
    }
    const cambios = {};
    if (nombre) cambios.nombre = nombre;
    if (email) cambios.email = email;
    if (imagen) cambios.imagen = imagen;
    else if (limpiarImagen) cambios.imagen = null;

    if (Object.keys(cambios).length === 0) {
        alert("Introduce al menos un cambio o marca la opción para dejar la imagen vacía.");
        return;
    }

    try {
        const respuesta = await fetch(`/api/usuarios/${idUsuario}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(cambios)
        });

        const resultado = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            throw new Error(resultado.error || "No se pudo modificar el usuario.");
        }

        alert("Los datos del usuario se han modificado correctamente.");
        window.location.href = "/gestiones_administrador/gestion_usuarios";
    } catch (error) {
        console.error("No se pudo modificar el usuario:", error);
        alert(error.message || "No se pudo modificar el usuario.");
    }
}
