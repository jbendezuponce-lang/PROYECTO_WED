package arkham_libreria.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "stock") // Se agregó el esquema
public class Stock {
    @Id
    @Column(name = "libro_id")
    private Long libroId;

    @Column(name = "cantidad_disponible")
    private Integer cantidadDisponible;
}
