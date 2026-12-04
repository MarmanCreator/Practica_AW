const formularioLogin = document.getElementById("inicio_sesion");

// Envía las credenciales al servidor y redirige solo cuando inicia la sesión correctamente.
if (formularioLogin) {
    formularioLogin.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        try {
            // El servidor valida las credenciales y, si son correctas, crea la sesión.
            const respuesta = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const resultado = await respuesta.json().catch(() => ({}));

            if (!respuesta.ok) {
                throw new Error(resultado.error || "No se pudo iniciar sesión.");
            }

            // La identidad no se guarda en sessionStorage: el navegador conserva la cookie HttpOnly.
            alert(`Inicio de sesión exitoso. ¡Bienvenido, ${resultado.usuario.nombre}!`);
            window.location.href = "/menu_inicio";
        } catch (error) {
            console.error("Error al iniciar sesión:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}
