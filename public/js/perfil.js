const formularioPerfil = document.getElementById("form-perfil");
const camposPerfil = document.getElementById("campos-perfil");
const mensajePerfil = document.getElementById("mensaje-perfil");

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
        mostrarMensajePerfil(error.message || "No se pudo cargar tu perfil.", true);
    }
}

async function guardarCambiosPerfil(event) {
    event.preventDefault();
    const botonGuardar = formularioPerfil.querySelector('button[type="submit"]');
    const passwordNueva = document.getElementById("password_nueva").value;
    const confirmarPassword = document.getElementById("confirmar_password").value;

    if (passwordNueva !== confirmarPassword) {
        mostrarMensajePerfil("La nueva contraseña y su confirmación no coinciden.", true);
        return;
    }
    if (passwordNueva.length > 128) {
        mostrarMensajePerfil("La nueva contraseña no puede superar los 128 caracteres.", true);
        return;
    }
    if (passwordNueva) {
        const requisitosPendientes = requisitosContrasenaPendientes(passwordNueva);
        if (requisitosPendientes.length > 0) {
            mostrarMensajePerfil(
                `La nueva contraseña debe incluir: ${requisitosPendientes.join(", ")}.`,
                true
            );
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
    mostrarMensajePerfil("");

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
        mostrarMensajePerfil("Tus datos se han actualizado correctamente.");

        const saludo = document.querySelector(".header-inicio > p");
        if (saludo) {
            saludo.textContent = `Has iniciado sesión como ${resultado.usuario.rol} (${resultado.usuario.nombre}).`;
        }
    } catch (error) {
        console.error("No se pudo actualizar el perfil:", error);
        mostrarMensajePerfil(error.message || "No se pudieron guardar los cambios.", true);
    } finally {
        botonGuardar.disabled = false;
    }
}

async function leerRespuestaPerfil(respuesta) {
    const resultado = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
        throw new Error(resultado.error || `Error HTTP ${respuesta.status}`);
    }
    return resultado;
}

function mostrarPerfil(usuario) {
    const contenedorImagen = document.getElementById("perfil-imagen-contenedor");
    contenedorImagen.replaceChildren();
    if (usuario.imagen) {
        const imagen = document.createElement("img");
        imagen.className = "perfil-imagen";
        imagen.src = usuario.imagen.startsWith("/")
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

function mostrarMensajePerfil(mensaje, esError = false) {
    mensajePerfil.textContent = mensaje;
    mensajePerfil.classList.toggle("error-catalogo", esError);
}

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
