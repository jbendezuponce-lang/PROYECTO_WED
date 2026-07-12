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

// ── Favoritos (guardados en localStorage, sin tocar la base de datos) ─────────
// Se guarda solo la lista de ids; la página de favoritos consulta cada libro al backend.
function obtenerFavoritos() {
    return JSON.parse(localStorage.getItem('favoritos_ids') || '[]');
}

function esFavorito(id) {
    return obtenerFavoritos().includes(id);
}

// Alterna el estado del libro en favoritos. Devuelve true si quedó agregado.
function alternarFavorito(id) {
    const favoritos = obtenerFavoritos();
    const i = favoritos.indexOf(id);
    if (i === -1) {
        favoritos.push(id);
    } else {
        favoritos.splice(i, 1);
    }
    localStorage.setItem('favoritos_ids', JSON.stringify(favoritos));
    return i === -1;
}

// Cambia el estado desde el botón de la ficha del libro y refleja el cambio visual.
function toggleFavorito(id) {
    const ahoraEsFavorito = alternarFavorito(id);
    const btn = document.getElementById('btn-favorito');
    const txt = document.getElementById('txt-favorito');
    if (btn) btn.classList.toggle('activo', ahoraEsFavorito);
    if (txt) txt.textContent = ahoraEsFavorito ? 'En favoritos' : 'Agregar a favoritos';
    mostrarNotificacion(
        ahoraEsFavorito ? 'Añadido a favoritos.' : 'Quitado de favoritos.',
        ahoraEsFavorito ? 'exito' : 'info'
    );
}

// ── Detalle del libro ─────────────────────────────────────────────────────────
// El id del libro se extrae del parámetro ?id= de la URL y se usa en todas las peticiones.
const parametrosURL = new URLSearchParams(window.location.search);
const libroId = parametrosURL.get('id');

async function cargarDetalleLibro() {
    if (!libroId) {
        document.getElementById('contenido-detalle').innerHTML = '<h2 style="text-align:center; color:red;">Libro no encontrado.</h2>';
        return;
    }

    try {
        const respuesta = await fetch(`http://localhost:8080/api/libros/${libroId}`);
        if (!respuesta.ok) throw new Error('Libro no existe');
        const libro = await respuesta.json();

        let precioFinal = libro.precio;
        let textoDescuento = '';
        if (libro.promocion && libro.promocion.tipoDescuento === 'Porcentaje') {
            precioFinal = libro.precio - (libro.precio * (libro.promocion.valor / 100));
            textoDescuento = `<span style="font-size: 20px; color: #94a3b8; text-decoration: line-through; margin-left: 15px;">S/ ${libro.precio.toFixed(2)}</span> <span style="background: #ef4444; color: white; padding: 4px 8px; border-radius: 4px; font-size: 14px; margin-left: 10px;">-${libro.promocion.valor}%</span>`;
        }

        let cantidadStock = libro.stockInfo ? libro.stockInfo.cantidadDisponible : 0;
        let textoStock = cantidadStock > 0
            ? `<div class="info-stock stock-ok">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                        Stock disponible: ${cantidadStock} unidades
                       </div>`
            : `<div class="info-stock stock-bad">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                        Agotado
                       </div>`;

        let htmlMultimedia = '';
        if (libro.multimedia && libro.multimedia.length > 0) {
            libro.multimedia.forEach(media => {
                if (media.tipoMedia === 'VIDEO') {
                    htmlMultimedia += `<div class="media-box"><h4>Booktrailer</h4><video controls><source src="../${media.urlArchivo}" type="video/mp4"></video></div>`;
                } else if (media.tipoMedia === 'AUDIO') {
                    htmlMultimedia += `<div class="media-box"><h4>Audiolibro (Fragmento)</h4><audio controls><source src="../${media.urlArchivo}" type="audio/mpeg"></audio></div>`;
                }
            });
        } else {
            htmlMultimedia = '<p>Este libro no cuenta con material multimedia por el momento.</p>';
        }

        const svgCarrito = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>`;

        document.getElementById('contenido-detalle').innerHTML = `
                    <div class="detalle-container">
                        <div class="col-izq">
                            <img src="../${libro.portada}" alt="${libro.titulo}">
                        </div>
                        <div class="col-der">
                            <h1 class="titulo-detalle">${libro.titulo}</h1>
                            ${textoStock}
                            <div class="precio-detalle">S/ ${precioFinal.toFixed(2)} ${textoDescuento}</div>
                            
                            <div class="caja-compra">
                                <label style="font-weight:bold; color:#475569;">Cantidad:</label>
                                <input type="number" id="input-cantidad" class="input-cantidad" value="1" min="1" max="${cantidadStock}">
                                <button class="btn-comprar-grande" onclick="agregarVariosAlCarrito(${libro.id})" ${cantidadStock === 0 ? 'disabled style="background:gray;"' : ''}>
                                    ${cantidadStock === 0 ? 'Sin Stock' : svgCarrito + ' Añadir al carrito'}
                                </button>
                                <button id="btn-favorito" class="btn-favorito ${esFavorito(libro.id) ? 'activo' : ''}" onclick="toggleFavorito(${libro.id})">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                                    <span id="txt-favorito">${esFavorito(libro.id) ? 'En favoritos' : 'Agregar a favoritos'}</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="detalle-container" style="margin-top: 20px; display: block; padding-top: 10px;">
                        <div class="tabs">
                            <button class="tab-btn activo" onclick="cambiarTab('resena', event)">Reseña</button>
                            <button class="tab-btn" onclick="cambiarTab('multimedia', event)">Detalles Multimedia</button>
                        </div>
                        <div id="tab-resena" class="tab-contenido activo">
                            <h3>Descripción del Libro</h3>
                            <p>${libro.descripcion || 'Sin descripción disponible.'}</p>
                        </div>
                        <div id="tab-multimedia" class="tab-contenido">
                            <h3>Contenido Extra</h3>
                            ${htmlMultimedia}
                        </div>
                    </div>
                `;
    } catch (error) {
        console.error('Error:', error);
        document.getElementById('contenido-detalle').innerHTML = '<h2 style="text-align:center;">Error al cargar el libro.</h2>';
    }
}

// Activa la pestaña seleccionada (Reseña / Multimedia) y desactiva las demás.
function cambiarTab(tabId, e) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('activo'));
    document.querySelectorAll('.tab-contenido').forEach(tab => tab.classList.remove('activo'));

    e.target.classList.add('activo');
    document.getElementById('tab-' + tabId).classList.add('activo');
}

// ── Carrito temporal (arrays paralelos, sin tocar la base de datos) ────────────
// El carrito se guarda en localStorage hasta confirmar la compra. La posición i de
// cada array describe al mismo producto (ids[i], titulos[i], precios[i], ...).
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

// Si el libro ya está en el carrito suma la cantidad; si no, lo agrega al final.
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

// Lee la cantidad del input y agrega el libro al carrito temporal (sin exigir sesión).
async function agregarVariosAlCarrito(idLibro) {
    const cantidad = parseInt(document.getElementById('input-cantidad').value) || 1;

    try {
        const respuesta = await fetch(`http://localhost:8080/api/libros/${idLibro}`);
        if (!respuesta.ok) throw new Error('Libro no encontrado');
        const libro = await respuesta.json();

        const stockDisponible = libro.stockInfo ? libro.stockInfo.cantidadDisponible : 0;
        if (cantidadEnCarrito(libro.id) + cantidad > stockDisponible) {
            mostrarNotificacion("No hay suficiente stock disponible.", "error");
            return;
        }

        agregarProducto(libro.id, libro.titulo, libro.precio, libro.portada, cantidad);
        mostrarNotificacion("Libro añadido al carrito.", "exito");
    } catch (error) {
        console.error("Error:", error);
        mostrarNotificacion("No se pudo agregar el libro al carrito.", "error");
    }
}

document.addEventListener('DOMContentLoaded', () => {
    cargarDetalleLibro();

    const usuarioNombre = localStorage.getItem('usuario_nombre');
    const usuarioRol = localStorage.getItem('usuario_rol');

    if (usuarioNombre) {
        const accionesDiv = document.querySelector('.acciones');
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
});

function cerrarSesion() {
    localStorage.clear();
    window.location.reload();
}

let timeoutBusqueda;

async function buscarEnTiempoReal() {
    clearTimeout(timeoutBusqueda); // Reinicia el reloj si sigues escribiendo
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

            dropdown.innerHTML = ''; // Limpiamos

            if (libros.length === 0) {
                dropdown.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: #64748b; padding: 20px;">No se encontraron libros</div>';
                dropdown.style.display = 'block';
                return;
            }

            const librosMostrar = libros.slice(0, 6);

            const esSubcarpeta = window.location.pathname.includes('/detalle/') || window.location.pathname.includes('/carrito/');
            const prefijoRuta = esSubcarpeta ? '../' : '';

            librosMostrar.forEach(libro => {
                const link = document.createElement('a');
                link.href = `${prefijoRuta}detalle/index.html?id=${libro.id}`;
                link.className = 'item-dropdown';
                link.innerHTML = `
                            <img src="${prefijoRuta}${libro.portada}" class="img-dropdown">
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
        const esSubcarpeta = window.location.pathname.includes('/detalle/') || window.location.pathname.includes('/carrito/');
        const prefijoRuta = esSubcarpeta ? '../' : '';

        window.location.href = `${prefijoRuta}index.html?q=${encodeURIComponent(query)}`;
    }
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
