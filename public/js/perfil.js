const formularioPerfil = document.getElementById("form-perfil");
const camposPerfil = document.getElementById("campos-perfil");

// Carga el perfil al abrir la página y conecta el envío del formulario de edición.
if (formularioPerfil) {
    cargarPerfil();
    formularioPerfil.addEventListener("submit", guardarCambiosPerfil);
}

async function cargarPerfil() {
    try {
        const respuesta = await fetch("/api/auth/profile", { cache: "no-store" });
        const resultado = await leerRespuestaPerfil(respuesta);
        mostrarPerfil(resultado.usuario);
        camposPerfil.disabled = false;
    } catch (error) {
        console.error("No se pudo cargar el perfil:", error);
        alert(error.message || "No se pudo cargar tu perfil.");
    }
}

// Valida y envía cambios de perfil; limpia los campos de contraseña tras guardarlos.
async function guardarCambiosPerfil(event) {
    event.preventDefault();
    const botonGuardar = formularioPerfil.querySelector('button[type="submit"]');
    const passwordNueva = document.getElementById("password_nueva").value;
    const confirmarPassword = document.getElementById("confirmar_password").value;

    if (passwordNueva !== confirmarPassword) {
        alert("La nueva contraseña y su confirmación no coinciden.");
        return;
    }
    if (passwordNueva.length > 128) {
        alert("La nueva contraseña no puede superar los 128 caracteres.");
        return;
    }
    if (passwordNueva) {
        const requisitosPendientes = requisitosContrasenaPendientes(passwordNueva);
        if (requisitosPendientes.length > 0) {
            alert(`La nueva contraseña debe incluir: ${requisitosPendientes.join(", ")}.`);
            return;
        }
    }

    const datos = {
        nombre: document.getElementById("nombre").value.trim(),
        email: document.getElementById("email").value.trim(),
        password_actual: document.getElementById("password_actual").value,
        password_nueva: passwordNueva,
        confirmar_password: confirmarPassword
    };

    botonGuardar.disabled = true;

    try {
        const respuesta = await fetch("/api/auth/profile", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(datos)
        });
        const resultado = await leerRespuestaPerfil(respuesta);

        mostrarPerfil(resultado.usuario);
        document.getElementById("password_actual").value = "";
        document.getElementById("password_nueva").value = "";
        document.getElementById("confirmar_password").value = "";
        alert("Tus datos se han actualizado correctamente.");

        const saludo = document.querySelector(".header-inicio > p");
        if (saludo) {
            saludo.textContent = `Has iniciado sesión como ${resultado.usuario.rol} (${resultado.usuario.nombre}).`;
        }
    } catch (error) {
        console.error("No se pudo actualizar el perfil:", error);
        alert(error.message || "No se pudieron guardar los cambios.");
    } finally {
        botonGuardar.disabled = false;
    }
}

// Convierte errores HTTP o de respuesta en excepciones con un mensaje uniforme.
async function leerRespuestaPerfil(respuesta) {
    const resultado = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
        throw new Error(resultado.error || `Error HTTP ${respuesta.status}`);
    }
    return resultado;
}

// Actualiza la ficha y los campos editables con los datos vigentes del usuario.
function mostrarPerfil(usuario) {
    const contenedorImagen = document.getElementById("perfil-imagen-contenedor");
    contenedorImagen.replaceChildren();
    if (usuario.imagen) {
        const imagen = document.createElement("img");
        imagen.className = "perfil-imagen";
        imagen.src = /^https?:\/\//i.test(usuario.imagen) || usuario.imagen.startsWith("/")
            ? usuario.imagen
            : `/${usuario.imagen}`;
        imagen.alt = `Imagen de perfil de ${usuario.nombre}`;
        contenedorImagen.appendChild(imagen);
    }

    document.getElementById("perfil-id").textContent = String(usuario.id_usuario);
    document.getElementById("perfil-nombre").textContent = usuario.nombre;
    document.getElementById("perfil-rol").textContent = usuario.rol;
    document.getElementById("perfil-fecha").textContent = formatearFechaPerfil(usuario.fecha_registro);
    document.getElementById("perfil-estado").textContent =
        Number(usuario.activo) === 1 ? "Activa" : "Inactiva";
    document.getElementById("nombre").value = usuario.nombre;
    document.getElementById("email").value = usuario.email;
}

function formatearFechaPerfil(fecha) {
    return fecha ? String(fecha).replace("T", " ").slice(0, 19) : "No disponible";
}

// Devuelve los requisitos de contraseña que aún no se cumplen.
function requisitosContrasenaPendientes(contrasena) {
    const faltantes = [];
    if (contrasena.length < 8) faltantes.push("al menos 8 caracteres");
    if (!/\p{Lu}/u.test(contrasena)) faltantes.push("una mayúscula");
    if (!/[0-9]/.test(contrasena)) faltantes.push("un número");
    if (!/[^\p{L}\p{N}\s]/u.test(contrasena)) {
        faltantes.push("un carácter especial");
    }
    return faltantes;
}
