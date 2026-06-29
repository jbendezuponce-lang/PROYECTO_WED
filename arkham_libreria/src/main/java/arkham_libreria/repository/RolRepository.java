package arkham_libreria.repository;

import arkham_libreria.model.Rol;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RolRepository extends JpaRepository<Rol, Long> {
    // Busca un rol por su nombre (ej. "Cliente")
    Optional<Rol> findByNombre(String nombre);
}
