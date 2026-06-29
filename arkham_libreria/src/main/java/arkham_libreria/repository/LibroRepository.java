package arkham_libreria.repository;

import arkham_libreria.model.Libro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LibroRepository extends JpaRepository<Libro, Long> {

    List<Libro> findByDestacadoTrue();
    List<Libro> findByNuevoTrue();

    // Quitamos 'catalogo.' del FROM
    @Query(value = "SELECT * FROM libros WHERE unaccent(titulo) ILIKE unaccent(concat('%', :q, '%'))", nativeQuery = true)
    List<Libro> buscarLibrosSinTildes(@Param("q") String q);

    // Quitamos 'catalogo.' de los INNER JOIN
    @Query(value = "SELECT l.* FROM libros l " +
            "INNER JOIN libro_categoria lc ON l.id = lc.libro_id " +
            "INNER JOIN categorias c ON lc.categoria_id = c.id " +
            "WHERE c.nombre = :nombre", nativeQuery = true)
    List<Libro> buscarPorCategoria(@Param("nombre") String nombre);
}
