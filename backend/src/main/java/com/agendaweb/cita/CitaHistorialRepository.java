package com.agendaweb.cita;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CitaHistorialRepository extends JpaRepository<CitaHistorial, Long> {

    @EntityGraph(attributePaths = "usuario")
    List<CitaHistorial> findByCitaIdOrderByFechaAscIdAsc(Long idCita);
}
