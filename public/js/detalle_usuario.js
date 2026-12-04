const contenedorDetalleUsuario = document.getElementById("detalle-usuario");
const idUsuarioSolicitado = Number(new URLSearchParams(window.location.search).get("id"));
const botonVolverUsuarios = document.getElementById("volver-usuarios");

// Gestiona el regreso al panel y consulta el usuario identificado en la URL.
if (botonVolverUsuarios) {
    botonVolverUsuarios.addEventListener("click", () => {
        window.location.href = "/gestiones_administrador/gestion_usuarios";
    });
}

if (contenedorDetalleUsuario) cargarDetalleUsuario();

async function cargarDetalleUsuario() {
    if (!Number.isInteger(idUsuarioSolicitado) || idUsuarioSolicitado <= 0) {
        mostrarErrorDetalleUsuario("El usuario solicitado no es válido.");
        return;
    }

    try {
        const respuesta = await fetch(`/api/usuarios/${idUsuarioSolicitado}`, {
            cache: "no-store"
        });
        const resultado = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) {
            throw new Error(resultado.error || `Error HTTP ${respuesta.status}`);
        }

        mostrarDetalleUsuario(resultado);
    } catch (error) {
        console.error("No se pudo cargar el detalle del usuario:", error);
        mostrarErrorDetalleUsuario("No se pudo cargar la información del usuario.");
    }
}

function mostrarDetalleUsuario(usuario) {
    const titulo = document.createElement("h2");
    titulo.textContent = usuario.nombre;

    const contenido = document.createElement("div");
    contenido.className = "ver-detalle-contenido ver-detalle-con-imagen";

    if (usuario.imagen) {
        const imagen = document.createElement("img");
        imagen.className = "ver-detalle-imagen";
        imagen.src = /^https?:\/\//i.test(usuario.imagen) || usuario.imagen.startsWith("/")
            ? usuario.imagen
            : `/${usuario.imagen}`;
        imagen.alt = `Imagen de ${usuario.nombre}`;
        contenido.appendChild(imagen);
    } else {
        const sinImagen = document.createElement("p");
        sinImagen.className = "ver-detalle-sin-imagen";
        sinImagen.textContent = "Este usuario no tiene una imagen disponible.";
        contenido.appendChild(sinImagen);
    }

    const informacion = document.createElement("div");
    informacion.className = "ver-detalle-informacion";
    informacion.append(
        crearDatoUsuario("ID", usuario.id_usuario),
        crearDatoUsuario("Correo electrónico", usuario.email),
        crearDatoUsuario("Rol", usuario.rol),
        crearDatoUsuario("Fecha de registro", formatearFechaUsuario(usuario.fecha_registro)),
        crearDatoUsuario("Estado", Number(usuario.activo) === 1 ? "Activo" : "Inactivo")
    );

    contenido.appendChild(informacion);
    contenedorDetalleUsuario.replaceChildren(titulo, contenido);
}

// Genera cada dato del perfil como texto para evitar interpretar contenido como HTML.
function crearDatoUsuario(etiqueta, valor) {
    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");
    fuerte.textContent = `${etiqueta}: `;
    parrafo.append(fuerte, document.createTextNode(String(valor ?? "No especificado")));
    return parrafo;
}

function formatearFechaUsuario(fecha) {
    return fecha ? String(fecha).replace("T", " ").slice(0, 19) : "No especificada";
}

// Muestra un estado de error en el área destinada al detalle.
function mostrarErrorDetalleUsuario(mensaje) {
    const error = document.createElement("p");
    error.className = "error-catalogo";
    error.textContent = mensaje;
    contenedorDetalleUsuario.replaceChildren(error);
}
