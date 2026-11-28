
const formularioRegistro = document.getElementById("registro");

//Escuchamos el evento de envio del formulario. 
//Aquí le estamos diciendo al programma que esté atento al evento submit el cual 
// salta al pulsar el boton de envío del formulario. 
if(formularioRegistro){
    formularioRegistro.addEventListener("submit", async function(event){
        event.preventDefault(); //Así evitamos que la página se recargue y se pierda la infomracion. 
        
        //Vamos leyendo los campos 
        //.trim() limpia la entrada de datos, elimina los espacios en blanco. 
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
        if (password.length < 8 || password.length > 128) {
            alert("La contraseña debe tener entre 8 y 128 caracteres.");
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
            window.location.href = "/inicio_sesion.html";
        } catch (error) {
            console.error("Error al registrar usuario:", error);
            alert(error.message || "No se pudo conectar con el servidor.");
        }
    });
}