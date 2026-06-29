package arkham_libreria.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "multimedia") // Se agregó el esquema
@Getter
@Setter
public class Multimedia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "libro_id")
    private Long libroId;

    @Column(name = "tipo_media")
    private String tipoMedia;

    @Column(name = "url_archivo")
    private String urlArchivo;
}
