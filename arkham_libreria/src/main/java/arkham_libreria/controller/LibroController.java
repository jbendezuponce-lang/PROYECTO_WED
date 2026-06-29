package arkham_libreria.controller;

import arkham_libreria.model.Libro;
import arkham_libreria.repository.LibroRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/libros")
@CrossOrigin(origins = "*") // Para que tu frontend HTML pueda acceder
public class LibroController {

    @Autowired
    private LibroRepository libroRepository;

    // Obtener TODO el catálogo
    // URL: http://localhost:8080/api/libros
    @GetMapping
    public List<Libro> obtenerTodos() {
        return libroRepository.findAll();
    }

    // Obtener solo los destacados (Módulo 2)
    // URL: http://localhost:8080/api/libros/destacados
    @GetMapping("/destacados")
    public List<Libro> obtenerDestacados() {
        return libroRepository.findByDestacadoTrue();
    }

    // Obtener solo las novedades (Módulo 2)
    // URL: http://localhost:8080/api/libros/novedades
    @GetMapping("/novedades")
    public List<Libro> obtenerNovedades() {
        return libroRepository.findByNuevoTrue();
    }

    // ... tus métodos anteriores ...

    // Obtener libros por categoría (Ej: /api/libros/categoria/Infantil)
    @GetMapping("/categoria/{nombre}")
    public List<Libro> obtenerPorCategoria(@PathVariable String nombre) {
        return libroRepository.buscarPorCategoria(nombre);
    }

    // Buscar un solo libro por su ID para la página de detalles
    @GetMapping("/{id}")
    public ResponseEntity<Libro> obtenerLibroPorId(@PathVariable Long id) {
        return libroRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ==========================================
    // BUSCADOR DE LIBROS (Sin Tildes)
    // ==========================================
    @GetMapping("/buscar")
    public ResponseEntity<List<Libro>> buscarLibros(@RequestParam("q") String q) {
        // Ahora usamos la función que ignora las tildes
        List<Libro> resultados = libroRepository.buscarLibrosSinTildes(q);
        return ResponseEntity.ok(resultados);
    }
}