package arkham_libreria.controller;

import arkham_libreria.model.Categoria;
import arkham_libreria.repository.CategoriaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categorias")
@CrossOrigin(origins = "*")
public class CategoriaController {

    @Autowired
    private CategoriaRepository categoriaRepository;

    @GetMapping
    public List<Categoria> obtenerTodas() {
        // Esto le dice a la base de datos: tráeme todas las categorías
        return categoriaRepository.findAll();
    }
}
