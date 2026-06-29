package arkham_libreria.repository;

import arkham_libreria.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    // Busca si un usuario ya existe con ese correo
    Optional<Usuario> findByEmail(String email);
    boolean existsByEmail(String email);
}
