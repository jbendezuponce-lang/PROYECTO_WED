// 1. CARGAR LOS ITEMS DEL CARRITO
async function cargarItemsCarrito() {
    const usuarioId = localStorage.getItem('usuario_id');
    const tbody = document.getElementById('lista-carrito');
    const btnComprar = document.getElementById('btn-comprar');

    if (!usuarioId) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: red;">Debes iniciar sesión para ver tu carrito.</td></tr>';
        btnComprar.style.display = 'none';
        return;
    }

    try {
        const respuesta = await fetch(`http://localhost:8080/api/carrito/${usuarioId}`);
        const items = await respuesta.json();

        tbody.innerHTML = '';
        let totalAcumulado = 0;

        if (items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Tu carrito está vacío. ¡Añade algunos libros!</td></tr>';
            btnComprar.style.display = 'none';
            document.getElementById('total-carrito').textContent = `Total a Pagar: S/ 0.00`;
            return;
        }

        items.forEach(item => {
            const subtotal = item.precio * item.cantidad;
            totalAcumulado += subtotal;

            const tr = document.createElement('tr');
            const svgBasurero = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;

            tr.innerHTML = `
                        <td><img src="../${item.portada}" class="img-carrito"></td>
                        <td><strong>${item.titulo}</strong></td>
                        <td>S/ ${item.precio.toFixed(2)}</td>
                        <td>${item.cantidad}</td>
                        <td><strong>S/ ${subtotal.toFixed(2)}</strong></td>
                        <td>
                            <button class="btn-borrar" onclick="eliminarItem(${item.id})">
                                ${svgBasurero} Quitar
                            </button>
                        </td>
                    `;
            tbody.appendChild(tr);
        });

        document.getElementById('total-carrito').textContent = `Total a Pagar: S/ ${totalAcumulado.toFixed(2)}`;
        btnComprar.style.display = 'inline-block';

    } catch (error) {
        console.error("Error:", error);
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Error al cargar el carrito.</td></tr>';
    }
}

// 2. ELIMINAR ITEM
async function eliminarItem(libroId) {
    const usuarioId = localStorage.getItem('usuario_id');
    if (!usuarioId) return;

    if (!confirm('¿Estás seguro de que deseas quitar este libro del carrito?')) return;

    try {
        const respuesta = await fetch(`http://localhost:8080/api/carrito/eliminar/${usuarioId}/${libroId}`, { method: 'DELETE' });
        if (respuesta.ok) {
            cargarItemsCarrito();
        } else {
            const data = await respuesta.json();
            alert("Error: " + data.mensaje);
        }
    } catch (error) {
        console.error("Error al eliminar:", error);
        alert("Error al intentar conectar con el servidor.");
    }
}

// 3. CONFIRMAR COMPRA
async function procesarCompra() {
    const usuarioId = localStorage.getItem('usuario_id');
    if (!usuarioId) return;

    const btn = document.getElementById('btn-comprar');
    btn.textContent = "Procesando pago...";
    btn.disabled = true;

    try {
        const respuesta = await fetch('http://localhost:8080/api/carrito/confirmar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario_id: usuarioId })
        });

        const data = await respuesta.json();

        if (respuesta.ok) {
            alert("¡Éxito! " + data.mensaje);
            window.location.href = '../index.html';
        } else {
            alert("Error: " + data.mensaje);
            btn.textContent = "Confirmar Compra";
            btn.disabled = false;
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Error al procesar la transacción de compra.");
        btn.textContent = "Confirmar Compra";
        btn.disabled = false;
    }
}

// ==========================================
// CONTROL DE SESIÓN EN EL HEADER (Rutas con ../)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    cargarItemsCarrito();

    const usuarioNombre = localStorage.getItem('usuario_nombre');
    const usuarioRol = localStorage.getItem('usuario_rol');

    if (usuarioNombre) {
        const accionesDiv = document.querySelector('.acciones');
        const enlaces = accionesDiv.querySelectorAll('a');

        enlaces.forEach(enlace => {
            if (enlace.textContent.includes('Iniciar Sesión')) enlace.style.display = 'none';
        });

        const primerNombre = usuarioNombre.split(' ')[0];
        let botonAdmin = '';
        if (usuarioRol === 'Administrador') {
            botonAdmin = `
                        <a href="../admin.html" class="btn-admin">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                            <span class="texto-icono">Admin</span>
                        </a>`;
        }

        const menuUsuario = document.createElement('div');
        menuUsuario.className = 'menu-usuario-sesion';
        menuUsuario.innerHTML = `
                    ${botonAdmin}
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
});

function cerrarSesion() {
    localStorage.clear();
    window.location.reload();
}

// ==========================================
// LÓGICA DEL BUSCADOR PREDICTIVO
// ==========================================
let timeoutBusqueda;

async function buscarEnTiempoReal() {
    clearTimeout(timeoutBusqueda); // Reinicia el reloj si sigues escribiendo
    const query = document.getElementById('input-busqueda').value.trim();
    const dropdown = document.getElementById('dropdown-resultados');

    // Si hay menos de 2 letras, oculta la caja y no hace nada
    if (query.length < 2) {
        dropdown.style.display = 'none';
        return;
    }

    // Esperamos 300ms después de la última tecla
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

            // Solo mostramos los primeros 6 para no llenar la pantalla
            const librosMostrar = libros.slice(0, 6);

            // Detectamos si estamos en una subcarpeta (detalle, carrito) para arreglar las rutas
            const esSubcarpeta = window.location.pathname.includes('/detalle/') || window.location.pathname.includes('/carrito/');
            const prefijoRuta = esSubcarpeta ? '../' : '';

            librosMostrar.forEach(libro => {
                const link = document.createElement('a');
                // Si le da clic a uno, va directo al detalle del libro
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

            // Mostrar en modo grilla de 2 columnas
            dropdown.style.display = 'grid';
        } catch (error) {
            console.error("Error en búsqueda predictiva:", error);
        }
    }, 300);
}

// Si el usuario da clic fuera del buscador, escondemos la caja flotante
document.addEventListener('click', (e) => {
    if (!e.target.closest('.buscador')) {
        const dropdown = document.getElementById('dropdown-resultados');
        if (dropdown) dropdown.style.display = 'none';
    }
});

// ==========================================
// BÚSQUEDA COMPLETA (Al presionar Enter o el botón)
// ==========================================
function ejecutarBusqueda() {
    const query = document.getElementById('input-busqueda').value.trim();
    if (query !== '') {
        const esSubcarpeta = window.location.pathname.includes('/detalle/') || window.location.pathname.includes('/carrito/');
        const prefijoRuta = esSubcarpeta ? '../' : '';

        // Te redirige al index principal y le pasa la consulta en la URL
        window.location.href = `${prefijoRuta}index.html?q=${encodeURIComponent(query)}`;
    }
}