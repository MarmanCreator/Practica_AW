
const formularioRegistro = document.getElementById("registro");

if(formularioRegistro){
    formularioRegistro.addEventListener("submit", async function(event){
        event.preventDefault(); 
        
        const nombre = document.getElementById("nombre").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        const confirmarPassword = document.getElementById("confirm_password").value;
        const regexLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

        if (!regexLetras.test(nombre)) {
            alert("El nombre solo puede contener letras y espacios.");
            return;
        }
        if (password !== confirmarPassword) {
            alert("Las contraseñas no coinciden.");
            return;
        }
        if (password.length > 128) {
            alert("La contraseña no puede superar los 128 caracteres.");
            return;
        }
        const requisitosPendientes = requisitosContrasenaPendientes(password);
        if (requisitosPendientes.length > 0) {
            alert(`La contraseña debe incluir: ${requisitosPendientes.join(", ")}.`);
            return;
        }

        try {
            const respuesta = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nombre, email, password })
            });
            const resultado = await respuesta.json().catch(() => ({}));

            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo registrar el usuario.");
            }

            alert("Usuario registrado correctamente.");
            window.location.href = "/inicio_sesion";
        } catch (error) {
            console.error("Error al registrar usuario:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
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