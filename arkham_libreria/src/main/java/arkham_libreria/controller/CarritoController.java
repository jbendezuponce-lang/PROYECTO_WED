package arkham_libreria.controller;

import arkham_libreria.model.Stock;
import arkham_libreria.repository.StockRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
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
    private JdbcTemplate jdbcTemplate;

    // 1. AGREGAR LIBRO AL CARRITO (Con protección Try-Catch)
    @PostMapping("/agregar")
    public ResponseEntity<Map<String, Object>> agregarAlCarrito(@RequestBody Map<String, Object> payload) {
        Map<String, Object> respuesta = new HashMap<>();

        try {
            // 1. Validamos que los datos no lleguen nulos antes de convertirlos
            if (payload.get("usuario_id") == null || payload.get("libro_id") == null || payload.get("cantidad") == null) {
                respuesta.put("exito", false);
                respuesta.put("mensaje", "Datos incompletos: verifica que envías usuario_id, libro_id y cantidad.");
                return ResponseEntity.badRequest().body(respuesta);
            }

            Long usuarioId = Long.valueOf(payload.get("usuario_id").toString());
            Long libroId = Long.valueOf(payload.get("libro_id").toString());
            Integer cantidad = Integer.valueOf(payload.get("cantidad").toString());

            // 2. VALIDACIÓN DE STOCK
            Stock stock = stockRepository.findById(libroId).orElse(null);
            if (stock == null) {
                respuesta.put("exito", false);
                respuesta.put("mensaje", "El libro no existe en el sistema.");
                return ResponseEntity.badRequest().body(respuesta);
            }

            if (stock.getCantidadDisponible() < cantidad) {
                respuesta.put("exito", false);
                respuesta.put("mensaje", "No hay suficiente stock disponible.");
                return ResponseEntity.badRequest().body(respuesta);
            }

            // 3. Base de datos
            jdbcTemplate.execute("INSERT INTO carrito (usuario_id) VALUES (" + usuarioId + ") ON CONFLICT (usuario_id) DO NOTHING");

            Long carritoId = jdbcTemplate.queryForObject("SELECT id FROM carrito WHERE usuario_id = ?", Long.class, usuarioId);

            String sqlDetalle = "INSERT INTO detalle_carrito (carrito_id, libro_id, cantidad) VALUES (?, ?, ?) " +
                    "ON CONFLICT (carrito_id, libro_id) DO UPDATE SET cantidad = detalle_carrito.cantidad + ?";
            jdbcTemplate.update(sqlDetalle, carritoId, libroId, cantidad, cantidad);

            respuesta.put("exito", true);
            respuesta.put("mensaje", "Libro añadido al carrito.");
            return ResponseEntity.ok(respuesta);

        } catch (Exception e) {
            // Esto captura CUALQUIER error de base de datos o lógica y lo muestra en el log
            System.err.println("ERROR EN AGREGAR CARRITO: " + e.getMessage());
            respuesta.put("exito", false);
            respuesta.put("mensaje", "Error interno: " + e.getMessage());
            return ResponseEntity.internalServerError().body(respuesta);
        }
    }

    // 2. VER EL CARRITO DE UN USUARIO (Estructurado para tu JS)
    @GetMapping("/{usuarioId}")
    public ResponseEntity<List<Map<String, Object>>> obtenerCarrito(@PathVariable Long usuarioId) {
        String sql = "SELECT l.id, l.titulo, l.precio, l.portada, dc.cantidad " +
                "FROM detalle_carrito dc " +
                "INNER JOIN carrito c ON dc.carrito_id = c.id " +
                "INNER JOIN libros l ON dc.libro_id = l.id " +
                "WHERE c.usuario_id = ?";

        List<Map<String, Object>> itemsPlano = jdbcTemplate.queryForList(sql, usuarioId);
        List<Map<String, Object>> itemsFormateados = new ArrayList<>();

        // Formateamos los datos para que el JS encuentre "item.libro.precio" sin problemas
        for (Map<String, Object> fila : itemsPlano) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", fila.get("id")); // ID del libro para poder eliminarlo luego
            item.put("cantidad", fila.get("cantidad"));

            Map<String, Object> libro = new HashMap<>();
            libro.put("id", fila.get("id"));
            libro.put("titulo", fila.get("titulo"));
            libro.put("precio", fila.get("precio"));
            libro.put("portada", fila.get("portada"));

            item.put("libro", libro);
            itemsFormateados.add(item);
        }

        return ResponseEntity.ok(itemsFormateados);
    }

    // ==========================================
    // CONFIRMAR COMPRA Y REDUCIR STOCK
    // ==========================================
    // El carrito viaja en el payload (armado con arrays paralelos en el frontend).
    // Recién en este punto la información se persiste en la base de datos.
    @PostMapping("/confirmar")
    @Transactional
    @SuppressWarnings("unchecked")
    public ResponseEntity<Map<String, Object>> confirmarCompra(@RequestBody Map<String, Object> payload) {
        Map<String, Object> respuesta = new HashMap<>();

        try {
            if (payload.get("usuario_id") == null || payload.get("items") == null) {
                respuesta.put("exito", false);
                respuesta.put("mensaje", "Datos incompletos para confirmar la compra.");
                return ResponseEntity.badRequest().body(respuesta);
            }

            Long usuarioId = Long.valueOf(payload.get("usuario_id").toString());
            List<Map<String, Object>> items = (List<Map<String, Object>>) payload.get("items");

            if (items.isEmpty()) {
                respuesta.put("exito", false);
                respuesta.put("mensaje", "El carrito está vacío.");
                return ResponseEntity.badRequest().body(respuesta);
            }

            // 1. Validamos stock y calculamos el total usando los precios de la BD
            //    (nunca confiamos en el precio que envía el navegador).
            double total = 0;
            for (Map<String, Object> item : items) {
                Long libroId = Long.valueOf(item.get("libro_id").toString());
                int cantidad = Integer.parseInt(item.get("cantidad").toString());

                Stock stock = stockRepository.findById(libroId).orElse(null);
                if (stock == null) {
                    respuesta.put("exito", false);
                    respuesta.put("mensaje", "Uno de los libros del carrito ya no existe.");
                    return ResponseEntity.badRequest().body(respuesta);
                }
                if (stock.getCantidadDisponible() < cantidad) {
                    respuesta.put("exito", false);
                    respuesta.put("mensaje", "Stock insuficiente para completar la compra.");
                    return ResponseEntity.badRequest().body(respuesta);
                }

                Double precio = jdbcTemplate.queryForObject("SELECT precio FROM libros WHERE id = ?", Double.class, libroId);
                total += precio * cantidad;
            }

            // 2. Creamos el pedido
            String sqlPedido = "INSERT INTO pedidos (usuario_id, estado, total) VALUES (?, 'Pagado', ?) RETURNING id";
            Long pedidoId = jdbcTemplate.queryForObject(sqlPedido, Long.class, usuarioId, total);

            // 3. Registramos el detalle, descontamos stock y dejamos el movimiento
            for (Map<String, Object> item : items) {
                Long libroId = Long.valueOf(item.get("libro_id").toString());
                int cantidad = Integer.parseInt(item.get("cantidad").toString());
                Double precio = jdbcTemplate.queryForObject("SELECT precio FROM libros WHERE id = ?", Double.class, libroId);

                jdbcTemplate.update("INSERT INTO detalle_pedido (pedido_id, libro_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)",
                        pedidoId, libroId, cantidad, precio);

                jdbcTemplate.update("UPDATE stock SET cantidad_disponible = cantidad_disponible - ? WHERE libro_id = ?",
                        cantidad, libroId);

                jdbcTemplate.update("INSERT INTO movimientos_stock (libro_id, tipo_movimiento, cantidad) VALUES (?, 'VENTA', ?)",
                        libroId, cantidad);
            }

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
    // 3. ELIMINAR LIBRO DEL CARRITO
    // ==========================================
    @DeleteMapping("/eliminar/{usuarioId}/{libroId}")
    public ResponseEntity<Map<String, Object>> eliminarDelCarrito(@PathVariable Long usuarioId, @PathVariable Long libroId) {
        Map<String, Object> respuesta = new HashMap<>();
        try {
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