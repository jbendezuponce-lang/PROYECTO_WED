// ── Notificación tipo "toast" (mismo estilo que el resto del sitio) ────────────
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

// ── Carrito temporal (arrays paralelos, sin tocar la base de datos) ────────────
// Se replica aquí para que los favoritos también puedan enviarse al carrito.
function obtenerCarrito() {
    return {
        ids: JSON.parse(localStorage.getItem('carrito_ids') || '[]'),
        titulos: JSON.parse(localStorage.getItem('carrito_titulos') || '[]'),
        precios: JSON.parse(localStorage.getItem('carrito_precios') || '[]'),
        portadas: JSON.parse(localStorage.getItem('carrito_portadas') || '[]'),
        cantidades: JSON.parse(localStorage.getItem('carrito_cantidades') || '[]')
    };
}

function cantidadEnCarrito(id) {
    const c = obtenerCarrito();
    const i = c.ids.indexOf(id);
    return i === -1 ? 0 : c.cantidades[i];
}

function agregarProducto(id, titulo, precio, portada, cantidad) {
    const c = obtenerCarrito();
    const i = c.ids.indexOf(id);
    if (i !== -1) {
        c.cantidades[i] += cantidad;
    } else {
        c.ids.push(id);
        c.titulos.push(titulo);
        c.precios.push(precio);
        c.portadas.push(portada);
        c.cantidades.push(cantidad);
    }
    localStorage.setItem('carrito_ids', JSON.stringify(c.ids));
    localStorage.setItem('carrito_titulos', JSON.stringify(c.titulos));
    localStorage.setItem('carrito_precios', JSON.stringify(c.precios));
    localStorage.setItem('carrito_portadas', JSON.stringify(c.portadas));
    localStorage.setItem('carrito_cantidades', JSON.stringify(c.cantidades));
}

async function agregarAlCarrito(idLibro) {
    try {
        const respuesta = await fetch(`http://localhost:8080/api/libros/${idLibro}`);
        if (!respuesta.ok) throw new Error('Libro no encontrado');
        const libro = await respuesta.json();

        const stockDisponible = libro.stockInfo ? libro.stockInfo.cantidadDisponible : 0;
        if (cantidadEnCarrito(libro.id) + 1 > stockDisponible) {
            mostrarNotificacion("No hay más stock disponible de este libro.", "error");
            return;
        }

        agregarProducto(libro.id, libro.titulo, libro.precio, libro.portada, 1);
        mostrarNotificacion("Libro añadido al carrito.", "exito");
    } catch (error) {
        console.error("Error:", error);
        mostrarNotificacion("No se pudo agregar el libro al carrito.", "error");
    }
}

// ── Favoritos ──────────────────────────────────────────────────────────────────
// La lista de favoritos guarda solo los ids; aquí consultamos cada libro al backend.
function obtenerFavoritos() {
    return JSON.parse(localStorage.getItem('favoritos_ids') || '[]');
}

function quitarFavorito(id) {
    const favoritos = obtenerFavoritos().filter(x => x !== id);
    localStorage.setItem('favoritos_ids', JSON.stringify(favoritos));
}

// Quita el libro de favoritos, avisa y vuelve a dibujar la lista.
function quitarDeFavoritos(id) {
    quitarFavorito(id);
    cargarFavoritos();
    mostrarNotificacion("Quitado de favoritos.", "info");
}

// Consulta cada libro guardado y arma las tarjetas del listado.
async function cargarFavoritos() {
    const contenedor = document.getElementById('contenedor-favoritos');
    if (!contenedor) return;

    const ids = obtenerFavoritos();

    if (ids.length === 0) {
        contenedor.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 50px;">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:15px;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                <h3 style="color: #334155;">Aún no tienes libros en favoritos</h3>
                <p style="color: #64748b;">Entra a la ficha de un libro y pulsa "Agregar a favoritos".</p>
                <button onclick="window.location.href='../index.html'" class="btn-comprar" style="width: auto; padding: 10px 20px; display: inline-block; margin-top:15px;">Ir a la tienda</button>
            </div>`;
        return;
    }

    try {
        const respuestas = await Promise.all(
            ids.map(id => fetch(`http://localhost:8080/api/libros/${id}`).then(r => r.ok ? r.json() : null))
        );
        const libros = respuestas.filter(l => l);

        contenedor.innerHTML = '';

        if (libros.length === 0) {
            contenedor.innerHTML = '<p style="grid-column: 1 / -1; text-align: center;">No se pudieron cargar tus favoritos.</p>';
            return;
        }

        libros.forEach(libro => {
            const tarjeta = document.createElement('div');
            tarjeta.classList.add('tarjeta-libro');

            let etiquetaHtml = '';
            let precioMostrar = libro.precio.toFixed(2);
            let precioTachadoHtml = '';

            if (libro.promocion) {
                if (libro.promocion.tipoDescuento === 'Porcentaje') {
                    const montoDescuento = libro.precio * (libro.promocion.valor / 100);
                    precioMostrar = (libro.precio - montoDescuento).toFixed(2);
                    precioTachadoHtml = `<div class="precioreg">S/ ${libro.precio.toFixed(2)}</div>`;
                    etiquetaHtml = `<span class="etiqueta" style="background-color: #eab308;">-${libro.promocion.valor}% DCTO</span>`;
                } else if (libro.promocion.tipoDescuento === '2x1') {
                    precioTachadoHtml = `<div class="precioreg" style="text-decoration: none; color: #8b5cf6; font-weight: bold;">Promoción Especial</div>`;
                    etiquetaHtml = `<span class="etiqueta" style="background-color: #8b5cf6;">¡2x1!</span>`;
                }
            }

            const cantidadStock = libro.stockInfo ? libro.stockInfo.cantidadDisponible : 0;
            const textoStock = cantidadStock > 0
                ? `<span style="color: green; font-size: 13px;">Stock: ${cantidadStock} disponibles</span>`
                : `<span style="color: red; font-size: 13px;">Agotado</span>`;

            tarjeta.innerHTML = `
                ${etiquetaHtml}
                <a href="../detalle/index.html?id=${libro.id}" style="text-decoration: none; color: inherit;">
                    <img src="../${libro.portada}" class="portada-libro" alt="${libro.titulo}" style="cursor:pointer;">
                    <div class="titulo-libro">${libro.titulo}</div>
                </a>
                ${textoStock}
                <div class="precio">S/ ${precioMostrar}</div>
                ${precioTachadoHtml}
                <button onclick="agregarAlCarrito(${libro.id})" class="btn-comprar" ${cantidadStock === 0 ? 'disabled style="background-color: gray;"' : ''}>
                    ${cantidadStock === 0 ? 'Sin Stock' : 'Agregar al Carrito'}
                </button>
                <button onclick="quitarDeFavoritos(${libro.id})" class="btn-quitar-favorito">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    Quitar de favoritos
                </button>
            `;

            contenedor.appendChild(tarjeta);
        });
    } catch (error) {
        console.error("Error al cargar favoritos:", error);
        contenedor.innerHTML = '<p style="grid-column: 1 / -1; text-align: center;">Error al cargar tus favoritos.</p>';
    }
}

// ── Búsqueda predictiva (debounce 300ms) ──────────────────────────────────────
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

            libros.slice(0, 6).forEach(libro => {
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

// ── Sesión de usuario ─────────────────────────────────────────────────────────
function cerrarSesion() {
    localStorage.clear();
    window.location.reload();
}

function toggleDropdownPerfil(event) {
    event.stopPropagation();
    const dropdown = document.getElementById('dropdown-menu-perfil');
    if (dropdown) {
        dropdown.classList.toggle('mostrar');
    }
}

document.addEventListener('click', (event) => {
    const dropdown = document.getElementById('dropdown-menu-perfil');
    if (dropdown && dropdown.classList.contains('mostrar') && !event.target.closest('.perfil-usuario-container')) {
        dropdown.classList.remove('mostrar');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    cargarFavoritos();

    const usuarioNombre = localStorage.getItem('usuario_nombre');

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
                <div class="perfil-usuario-container">
                    <a href="#" onclick="toggleDropdownPerfil(event)" class="perfil-usuario">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                        <span class="texto-icono">Hola, ${primerNombre}</span>
                    </a>

                    <div class="dropdown-perfil" id="dropdown-menu-perfil">
                        <a href="#" onclick="cerrarSesion()" class="btn-salir-dropdown">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                            Cerrar Sesión
                        </a>
                    </div>
                </div>
            `;
            accionesDiv.appendChild(menuUsuario);
        }
    }
});
