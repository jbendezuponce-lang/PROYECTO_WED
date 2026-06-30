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

// Lee la cantidad del input y la envía junto con el id del libro al endpoint del carrito.
async function agregarVariosAlCarrito(idLibro) {
    const usuarioId = localStorage.getItem('usuario_id');
    if (!usuarioId) {
        alert("Debes iniciar sesión como CLIENTE para usar el carrito.");
        window.location.href = '../login/index.html';
        return;
    }

    const cantidad = document.getElementById('input-cantidad').value;

    try {
        const respuesta = await fetch('http://localhost:8080/api/carrito/agregar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario_id: usuarioId, libro_id: idLibro, cantidad: cantidad })
        });

        const data = await respuesta.json();
        alert(data.mensaje);
    } catch (error) {
        console.error("Error:", error);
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
