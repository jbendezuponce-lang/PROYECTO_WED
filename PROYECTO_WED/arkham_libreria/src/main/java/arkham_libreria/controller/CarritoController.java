package arkham_libreria.controller;

import arkham_libreria.model.Stock;
import arkham_libreria.repository.StockRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/carrito")
@CrossOrigin(origins = "*")
public class CarritoController {

    @Autowired
    private StockRepository stockRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate; // Usamos esto para interactuar rápidamente con las tablas intermedias

    // 1. AGREGAR LIBRO AL CARRITO (Validando el Stock)
    @PostMapping("/agregar")
    public ResponseEntity<Map<String, Object>> agregarAlCarrito(@RequestBody Map<String, Object> payload) {
        Map<String, Object> respuesta = new HashMap<>();
        Long usuarioId = Long.valueOf(payload.get("usuario_id").toString());
        Long libroId = Long.valueOf(payload.get("libro_id").toString());
        Integer cantidad = Integer.valueOf(payload.get("cantidad").toString());

        // VALIDACIÓN DE STOCK (Módulo 8)
        Stock stock = stockRepository.findById(libroId).orElse(null);
        if (stock == null || stock.getCantidadDisponible() < cantidad) {
            respuesta.put("exito", false);
            respuesta.put("mensaje", "No hay suficiente stock disponible de este libro.");
            return ResponseEntity.badRequest().body(respuesta);
        }

        // Asegurar que exista un registro en la tabla 'carrito' para este usuario
        jdbcTemplate.execute("INSERT INTO carrito (usuario_id) VALUES (" + usuarioId + ") ON CONFLICT (usuario_id) DO NOTHING");

        // Obtener el id del carrito del usuario
        Long carritoId = jdbcTemplate.queryForObject("SELECT id FROM carrito WHERE usuario_id = ?", Long.class, usuarioId);

        // Insertar o actualizar el detalle del carrito
        String sqlDetalle = "INSERT INTO detalle_carrito (carrito_id, libro_id, cantidad) VALUES (?, ?, ?) " +
                "ON CONFLICT (carrito_id, libro_id) DO UPDATE SET cantidad = detalle_carrito.cantidad + ?";
        jdbcTemplate.update(sqlDetalle, carritoId, libroId, cantidad, cantidad);

        respuesta.put("exito", true);
        respuesta.put("mensaje", "Libro añadido al carrito.");
        return ResponseEntity.ok(respuesta);
    }

    // 2. VER EL CARRITO DE UN USUARIO (Módulo 4)
    @GetMapping("/{usuarioId}")
    public ResponseEntity<List<Map<String, Object>>> obtenerCarrito(@PathVariable Long usuarioId) {
        String sql = "SELECT l.id, l.titulo, l.precio, l.portada, dc.cantidad " +
                "FROM detalle_carrito dc " +
                "INNER JOIN carrito c ON dc.carrito_id = c.id " +
                "INNER JOIN libros l ON dc.libro_id = l.id " +
                "WHERE c.usuario_id = ?";

        List<Map<String, Object>> items = jdbcTemplate.queryForList(sql, usuarioId);
        return ResponseEntity.ok(items);
    }

    // ==========================================
    // CONFIRMAR COMPRA Y REDUCIR STOCK
    // ==========================================
    @PostMapping("/confirmar")
    @Transactional // ¡CRÍTICO PARA TOLERANCIA A FALLOS! Si algo falla, deshace todo.
    public ResponseEntity<Map<String, Object>> confirmarCompra(@RequestBody Map<String, Long> payload) {
        Long usuarioId = payload.get("usuario_id");
        Map<String, Object> respuesta = new HashMap<>();

        try {
            // 1. Obtener los items del carrito y calcular el total
            String sqlCarrito = "SELECT dc.libro_id, dc.cantidad, l.precio FROM detalle_carrito dc " +
                    "INNER JOIN carrito c ON dc.carrito_id = c.id " +
                    "INNER JOIN libros l ON dc.libro_id = l.id WHERE c.usuario_id = ?";
            List<Map<String, Object>> items = jdbcTemplate.queryForList(sqlCarrito, usuarioId);

            if (items.isEmpty()) {
                respuesta.put("exito", false);
                respuesta.put("mensaje", "El carrito está vacío.");
                return ResponseEntity.badRequest().body(respuesta);
            }

            double total = 0;
            for (Map<String, Object> item : items) {
                total += Double.parseDouble(item.get("precio").toString()) * Integer.parseInt(item.get("cantidad").toString());
            }

            // 2. Crear el Pedido (Módulo 5)
            String sqlPedido = "INSERT INTO pedidos (usuario_id, estado, total) VALUES (?, 'Pagado', ?) RETURNING id";
            Long pedidoId = jdbcTemplate.queryForObject(sqlPedido, Long.class, usuarioId, total);

            // 3. Recorrer los items para mover el stock y registrar el detalle
            for (Map<String, Object> item : items) {
                Long libroId = Long.parseLong(item.get("libro_id").toString());
                int cantidad = Integer.parseInt(item.get("cantidad").toString());
                double precio = Double.parseDouble(item.get("precio").toString());

                // Guardar en detalle_pedido
                jdbcTemplate.update("INSERT INTO detalle_pedido (pedido_id, libro_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)",
                        pedidoId, libroId, cantidad, precio);

                // Reducir stock (Módulo 8)
                jdbcTemplate.update("UPDATE stock SET cantidad_disponible = cantidad_disponible - ? WHERE libro_id = ?",
                        cantidad, libroId);

                // Registrar movimiento de almacén
                jdbcTemplate.update("INSERT INTO movimientos_stock (libro_id, tipo_movimiento, cantidad) VALUES (?, 'VENTA', ?)",
                        libroId, cantidad);
            }

            // 4. Vaciar el carrito
            jdbcTemplate.update("DELETE FROM detalle_carrito WHERE carrito_id = (SELECT id FROM carrito WHERE usuario_id = ?)", usuarioId);

            respuesta.put("exito", true);
            respuesta.put("mensaje", "¡Compra realizada con éxito! Revisa el nuevo stock.");
            return ResponseEntity.ok(respuesta);

        } catch (Exception e) {
            respuesta.put("exito", false);
            respuesta.put("mensaje", "Error al procesar la compra: " + e.getMessage());
            return ResponseEntity.internalServerError().body(respuesta);
        }


    }

    // ==========================================
    // 3. ELIMINAR LIBRO DEL CARRITO (Módulo 4)
    // ==========================================
    @DeleteMapping("/eliminar/{usuarioId}/{libroId}")
    public ResponseEntity<Map<String, Object>> eliminarDelCarrito(@PathVariable Long usuarioId, @PathVariable Long libroId) {
        Map<String, Object> respuesta = new HashMap<>();
        try {
            // Buscamos el carrito del usuario y borramos solo el libro seleccionado
            String sql = "DELETE FROM detalle_carrito WHERE libro_id = ? AND carrito_id = (SELECT id FROM carrito WHERE usuario_id = ?)";
            jdbcTemplate.update(sql, libroId, usuarioId);

            respuesta.put("exito", true);
            respuesta.put("mensaje", "Libro eliminado del carrito.");
            return ResponseEntity.ok(respuesta);
        } catch (Exception e) {
            respuesta.put("exito", false);
            respuesta.put("mensaje", "Error al eliminar el libro: " + e.getMessage());
            return ResponseEntity.internalServerError().body(respuesta);
        }
    }
}
