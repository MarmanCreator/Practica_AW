
document.addEventListener("DOMContentLoaded", () => {
    const contenidoInicio = document.getElementById("contenido-inicio");
    const informacionInicio = document.getElementById("informacion-inicio");

    if (!contenidoInicio || !informacionInicio) {
        return;
    }

    const paginaInicioPrincipal = document.body.classList.contains("pagina-inicio");

    if (paginaInicioPrincipal) {
        informacionInicio.classList.add("tarjeta", "panel-inicio");
        contenidoInicio.innerHTML = `
            <section class="tarjeta bienvenida-inicio">
                <p class="bienvenida-etiqueta">CFORMA · CENTRO DE FORMACIÓN</p>
                <h2>Aprende hoy, construye tu mañana</h2>
                <p>Encuentra formación para tus objetivos, conoce al equipo docente y organiza tu experiencia en el centro desde un solo lugar.</p>
                <a class="boton-enlace-inicio" href="/catalogo_cursos.html">Descubrir cursos</a>
            </section>
            <section class="tarjetas accesos-inicio" aria-label="Explora el centro">
                <article class="tarjeta tarjeta-inicio">
                    <img src="/img/iconos/icono_cursos.png" alt="" aria-hidden="true">
                    <h3>Encuentra tu curso</h3>
                    <p>Consulta la oferta formativa, los horarios y las plazas disponibles.</p>
                    <a href="/catalogo_cursos.html">Ver cursos</a>
                </article>
                <article class="tarjeta tarjeta-inicio">
                    <img src="/img/iconos/icono_docentes.png" alt="" aria-hidden="true">
                    <h3>Conoce a tus docentes</h3>
                    <p>Descubre al equipo que te acompañará durante tu formación.</p>
                    <a href="/docentes.html">Ver docentes</a>
                </article>
                <article class="tarjeta tarjeta-inicio">
                    <img src="/img/iconos/icono_matriculas.png" alt="" aria-hidden="true">
                    <h3>Organiza tus matrículas</h3>
                    <p>Revisa tus cursos y mantén tu información formativa a mano.</p>
                    <a href="/mis_matriculas.html">Mis matrículas</a>
                </article>
                <article class="tarjeta tarjeta-inicio">
                    <img src="/img/iconos/icono_aulas.png" alt="" aria-hidden="true">
                    <h3>Explora nuestras aulas</h3>
                    <p>Consulta los espacios y recursos disponibles para cada curso.</p>
                    <a href="/aulas.html">Ver aulas</a>
                </article>
            </section>
        `;
    } else {
        contenidoInicio.innerHTML = `
            <h2>Bienvenido a la escuela</h2>
            <p>Desde este menú puedes consultar la oferta formativa, conocer a nuestros docentes y gestionar tus matrículas.</p>
            <section class="tarjetas">
                <article class="tarjeta">
                    <h3>Consulta nuestros cursos</h3>
                    <p>Descubre los cursos disponibles y sus plazas.</p>
                    <a href="/catalogo_cursos.html">Ver cursos</a>
                </article>
                <article class="tarjeta">
                    <h3>Conoce al equipo docente</h3>
                    <p>Consulta la información de los docentes de la escuela.</p>
                    <a href="/docentes.html">Ver docentes</a>
                </article>
                <article class="tarjeta">
                    <h3>Gestiona tus matrículas</h3>
                    <p>Accede a tus matrículas y revisa tu formación.</p>
                    <a href="/mis_matriculas.html">Ver mis matrículas</a>
                </article>
            </section>
        `;
    }

    // La cookie se envía automáticamente en la petición del mismo origen.
    fetch("/api/auth/session", { cache: "no-store" })
        .then(respuesta => {
            if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
            return respuesta.json();
        })
        .then(({ usuario }) => {
            if (usuario) {
                if (paginaInicioPrincipal) {
                    informacionInicio.innerHTML = `
                        <h2>Tu espacio</h2>
                        <p>Continúa donde lo dejaste y accede rápidamente a tu información.</p>
                        <a href="/perfil.html">Mi perfil</a>
                        <a href="/mis_matriculas.html">Mis matrículas</a>
                        <p class="nota-inicio">Cuando termines, cierra sesión para proteger tu cuenta.</p>
                        <button type="button" onclick="cerrarSesion()">Cerrar sesión</button>
                    `;
                } else {
                    informacionInicio.innerHTML = `
                        <h2>Accesos rápidos</h2>
                        <p>Revisa tus datos en el <a href="/perfil.html">perfil</a> o consulta tus <a href="/mis_matriculas.html">matrículas</a>.</p>
                        <p>Si has terminado, recuerda cerrar sesión por seguridad.</p>
                        <button onclick="cerrarSesion()">Cerrar sesión</button>
                    `;
                }
                return;
            }

            if (paginaInicioPrincipal) {
                informacionInicio.innerHTML = `
                    <h2>Empieza aquí</h2>
                    <p>Accede a tu cuenta para gestionar tus cursos y matrículas.</p>
                    <a class="boton-enlace-inicio" href="/inicio_sesion.html">Iniciar sesión</a>
                    <p>¿Todavía no tienes cuenta?</p>
                    <a href="/registro.html">Crear una cuenta</a>
                    <p class="nota-inicio">¿Necesitas ayuda? <a href="/formulario_contacto.html">Contacta con nosotros</a>.</p>
                `;
            } else {
                informacionInicio.innerHTML = `
                    <h2>Accesos rápidos</h2>
                    <p>¿Eres nuevo? Puedes <a href="/registro.html">registrarte</a> o <a href="/inicio_sesion.html">iniciar sesión</a>.</p>
                    <p>Si necesitas ayuda, visita la sección de <a href="/formulario_contacto.html">contacto</a>.</p>
                `;
            }
        })
        .catch(error => {
            console.error("No se pudo consultar la sesión:", error);
            informacionInicio.textContent = "No se pudo comprobar el estado de la sesión.";
        });
});










// document.addEventListener("DOMContentLoaded", () => {
//     const contenidoInicio = document.getElementById("contenido-inicio");
//     const informacionInicio = document.getElementById("informacion-inicio");

//     if (!contenidoInicio || !informacionInicio) {
//         return;
//     }

//     contenidoInicio.innerHTML = `
//         <h2>Bienvenido a la escuela</h2>
//         <p>Desde este menú puedes consultar la oferta formativa, conocer a nuestros docentes y gestionar tus matrículas.</p>
//         <section class="tarjetas">
//             <article class="tarjeta">
//                 <h3>Consulta nuestros cursos</h3>
//                 <p>Descubre los cursos disponibles y sus plazas.</p>
//                 <a href="/catalogo_cursos.html">Ver cursos</a>
//             </article>
//             <article class="tarjeta">
//                 <h3>Conoce al equipo docente</h3>
//                 <p>Consulta la información de los docentes de la escuela.</p>
//                 <a href="/docentes.html">Ver docentes</a>
//             </article>
//             <article class="tarjeta">
//                 <h3>Gestiona tus matrículas</h3>
//                 <p>Accede a tus matrículas y revisa tu formación.</p>
//                 <a href="/mis_matriculas.html">Ver mis matrículas</a>
//             </article>
//         </section>
//     `;

//     informacionInicio.innerHTML = 
//     `
        
//     `;
// });

