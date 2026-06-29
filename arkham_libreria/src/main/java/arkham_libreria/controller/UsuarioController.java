package arkham_libreria.controller;

import arkham_libreria.model.Rol;
import arkham_libreria.model.Usuario;
import arkham_libreria.repository.RolRepository;
import arkham_libreria.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/usuarios")
@CrossOrigin(origins = "*") // Permite que tu HTML se conecte
public class UsuarioController {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private RolRepository rolRepository;

    // ==========================================
    // 1. ENDPOINT DE REGISTRO
    // ==========================================
    @PostMapping("/registro")
    public ResponseEntity<Map<String, Object>> registrarUsuario(@RequestBody Usuario nuevoUsuario) {
        Map<String, Object> respuesta = new HashMap<>();

        // Verificamos si el correo ya está registrado
        if (usuarioRepository.existsByEmail(nuevoUsuario.getEmail())) {
            respuesta.put("exito", false);
            respuesta.put("mensaje", "Error: El correo ya está registrado.");
            return ResponseEntity.badRequest().body(respuesta);
        }

        // Le asignamos automáticamente el rol de "Cliente"
        Optional<Rol> rolCliente = rolRepository.findByNombre("CLIENTE");
        if (rolCliente.isPresent()) {
            nuevoUsuario.setRol(rolCliente.get());
        }

        // Guardamos el usuario en PostgreSQL
        usuarioRepository.save(nuevoUsuario);

        respuesta.put("exito", true);
        respuesta.put("mensaje", "Usuario registrado correctamente.");
        return ResponseEntity.ok(respuesta);
    }

    // ==========================================
    // 2. ENDPOINT DE LOGIN
    // ==========================================
    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> iniciarSesion(@RequestBody Map<String, String> credenciales) {
        Map<String, Object> respuesta = new HashMap<>();
        String email = credenciales.get("email");
        String password = credenciales.get("password");

        // Buscamos al usuario por su correo
        Optional<Usuario> usuario = usuarioRepository.findByEmail(email);

        // Validamos si existe y si la contraseña es correcta
        if (usuario.isPresent() && usuario.get().getPassword().equals(password)) {
            respuesta.put("exito", true);
            respuesta.put("mensaje", "Login exitoso.");
            respuesta.put("usuario_id", usuario.get().getId());
            respuesta.put("usuario_nombre", usuario.get().getNombre());
            respuesta.put("rol", usuario.get().getRol().getNombre());
            return ResponseEntity.ok(respuesta);
        } else {
            respuesta.put("exito", false);
            respuesta.put("mensaje", "Correo o contraseña incorrectos.");
            return ResponseEntity.badRequest().body(respuesta);
        }
    }
}
