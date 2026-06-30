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
                mensajeDiv.style.color = "green";
                mensajeDiv.textContent = "¡Bienvenido " + data.usuario_nombre + "! Ingresando...";

                localStorage.setItem('usuario_id', data.usuario_id);
                localStorage.setItem('usuario_nombre', data.usuario_nombre);
                localStorage.setItem('usuario_rol', data.rol);

                setTimeout(() => { window.location.href = '../index.html'; }, 1000);
            } else {
                mensajeDiv.style.color = "red";
                mensajeDiv.textContent = data.mensaje;
            }
        } catch (error) {
            console.error("Error:", error);
            mensajeDiv.style.color = "red";
            mensajeDiv.textContent = "Error al conectar con el servidor.";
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
