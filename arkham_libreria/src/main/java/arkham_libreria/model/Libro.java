package arkham_libreria.model;


import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.List;

@Getter
@Setter
@Entity
@Table(name = "libros")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})// Ahora apunta a la vista unificada

public class Libro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String titulo;
    private Double precio;
    private String portada;
    private String descripcion;

    @Column(name = "autor_id")
    private Long autorId;

    @Column(name = "editorial_id")
    private Long editorialId;

    @Column(name = "destacado")
    private Boolean destacado;

    @Column(name = "nuevo")
    private Boolean nuevo;

    // Relación con Categorías
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "libro_categoria",
            joinColumns = @JoinColumn(name = "libro_id"),
            inverseJoinColumns = @JoinColumn(name = "categoria_id")
    )
    private List<Categoria> categorias; // Ahora sí tu JS podrá leer libro.categorias

    @OneToOne
    @JoinColumn(name = "id", referencedColumnName = "libro_id", insertable = false, updatable = false)
    private Stock stockInfo;

    @OneToOne
    @JoinColumn(name = "id", referencedColumnName = "libro_id", insertable = false, updatable = false)
    private Promocion promocion;

    @OneToMany
    @JoinColumn(name = "libro_id", referencedColumnName = "id", insertable = false, updatable = false)
    private List<Multimedia> multimedia;

}
