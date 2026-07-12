// ── Notificación tipo "toast" (reemplaza a los alert nativos) ──────────────────
// Muestra un recuadro pequeño arriba a la derecha con el estilo de la página.
// tipo: 'exito' (verde), 'error' (rojo) o 'info' (naranja de marca).
function mostrarNotificacion(mensaje, tipo = 'info') {
    if (!document.getElementById('estilos-notificacion')) {
        const style = document.createElement('style');
        style.id = 'estilos-notificacion';
        style.textContent = `
            #contenedor-notificaciones { position: fixed; top: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; }
            .notificacion { display: flex; align-items: center; gap: 10px; min-width: 240px; max-width: 340px; background: #ffffff; color: #334155; font-family: Arial, sans-serif; font-size: 14px; font-weight: bold; padding: 14px 16px; border-radius: 8px; border-left: 5px solid #f97316; box-shadow: 0 8px 20px rgba(15, 23, 42, 0.18); opacity: 0; transform: translateX(120%); transition: opacity .3s ease, transform .3s ease; }
            .notificacion.visible { opacity: 1; transform: translateX(0); }
            .notificacion.exito { border-left-color: #16a34a; }
            .notificacion.exito .icono { color: #16a34a; }
            .notificacion.error { border-left-color: #ef4444; }
            .notificacion.error .icono { color: #ef4444; }
            .notificacion.info .icono { color: #f97316; }
            .notificacion .icono { flex-shrink: 0; display: flex; }
        `;
        document.head.appendChild(style);
    }

    let contenedor = document.getElementById('contenedor-notificaciones');
    if (!contenedor) {
        contenedor = document.createElement('div');
        contenedor.id = 'contenedor-notificaciones';
        document.body.appendChild(contenedor);
    }

    const iconos = {
        exito: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
        error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
    };

    const notif = document.createElement('div');
    notif.className = 'notificacion ' + tipo;
    notif.innerHTML = '<span class="icono">' + (iconos[tipo] || iconos.info) + '</span><span>' + mensaje + '</span>';
    contenedor.appendChild(notif);

    requestAnimationFrame(() => notif.classList.add('visible'));

    setTimeout(() => {
        notif.classList.remove('visible');
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

// ── Autenticación ─────────────────────────────────────────────────────────────
// Envía credenciales al backend; si son correctas guarda el id, nombre y rol en localStorage
// para que el resto de páginas puedan leer la sesión sin hacer otra petición.
const formLogin = document.getElementById('form-login');

if (formLogin) {
    formLogin.addEventListener('submit', async function (e) {
        e.preventDefault(); // Evita que la página se recargue

        const email = document.getElementById('correo').value;
        const password = document.getElementById('password').value;
        const mensajeDiv = document.getElementById('mensaje-login');

        try {
            const respuesta = await fetch('http://localhost:8080/api/usuarios/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email, password: password })
            });

            const data = await respuesta.json();

            if (respuesta.ok) {
                mostrarNotificacion("¡Bienvenido " + data.usuario_nombre + "! Ingresando...", "exito");

                localStorage.setItem('usuario_id', data.usuario_id);
                localStorage.setItem('usuario_nombre', data.usuario_nombre);
                localStorage.setItem('usuario_rol', data.rol);

                setTimeout(() => { window.location.href = '../index.html'; }, 1000);
            } else {
                mostrarNotificacion(data.mensaje, "error");
            }
        } catch (error) {
            console.error("Error:", error);
            mostrarNotificacion("Error al conectar con el servidor.", "error");
        }
    });
}

// ── Búsqueda predictiva (debounce 300ms) ─────────────────────────────────────
let timeoutBusqueda;

async function buscarEnTiempoReal() {
    clearTimeout(timeoutBusqueda);
    const query = document.getElementById('input-busqueda').value.trim();
    const dropdown = document.getElementById('dropdown-resultados');

    if (query.length < 2) {
        dropdown.style.display = 'none';
        return;
    }

    timeoutBusqueda = setTimeout(async () => {
        try {
            const respuesta = await fetch(`http://localhost:8080/api/libros/buscar?q=${encodeURIComponent(query)}`);
            const libros = await respuesta.json();

            dropdown.innerHTML = '';

            if (libros.length === 0) {
                dropdown.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: #64748b; padding: 20px;">No se encontraron libros</div>';
                dropdown.style.display = 'block';
                return;
            }

            const librosMostrar = libros.slice(0, 6);

            librosMostrar.forEach(libro => {
                const link = document.createElement('a');
                link.href = `../detalle/index.html?id=${libro.id}`;
                link.className = 'item-dropdown';
                link.innerHTML = `
                    <img src="../${libro.portada}" class="img-dropdown">
                    <div class="info-dropdown">
                        <span class="titulo-dropdown">${libro.titulo}</span>
                        <span class="precio-dropdown">S/ ${libro.precio.toFixed(2)}</span>
                    </div>
                `;
                dropdown.appendChild(link);
            });

            dropdown.style.display = 'grid';
        } catch (error) {
            console.error("Error en búsqueda predictiva:", error);
        }
    }, 300);
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.buscador')) {
        const dropdown = document.getElementById('dropdown-resultados');
        if (dropdown) dropdown.style.display = 'none';
    }
});

function ejecutarBusqueda() {
    const query = document.getElementById('input-busqueda').value.trim();
    if (query !== '') {
        window.location.href = `../index.html?q=${encodeURIComponent(query)}`;
    }
}

function cerrarSesion() {
    localStorage.clear();
    window.location.reload();
}

document.addEventListener('DOMContentLoaded', () => {
    const usuarioNombre = localStorage.getItem('usuario_nombre');
    const usuarioRol = localStorage.getItem('usuario_rol');

    if (usuarioNombre) {
        const accionesDiv = document.querySelector('.acciones');
        if (accionesDiv) {
            const enlaces = accionesDiv.querySelectorAll('a');
            enlaces.forEach(enlace => {
                if (enlace.textContent.includes('Iniciar Sesión')) {
                    enlace.style.display = 'none';
                }
            });

            const primerNombre = usuarioNombre.split(' ')[0];

            const menuUsuario = document.createElement('div');
            menuUsuario.className = 'menu-usuario-sesion';
            menuUsuario.innerHTML = `
                <div class="perfil-usuario">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    <span class="texto-icono">Hola, ${primerNombre}</span>
                </div>
                <a href="#" onclick="cerrarSesion()" class="btn-salir">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    <span class="texto-icono">Salir</span>
                </a>
            `;
            accionesDiv.appendChild(menuUsuario);
        }
    }
});
