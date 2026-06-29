package arkham_libreria.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter
@Setter
@Entity
@Table(name = "promociones") // Se agregó el esquema
public class Promocion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "libro_id")
    private Long libroId;

    @Column(name = "tipo_descuento")
    private String tipoDescuento;

    private Double valor;
}
