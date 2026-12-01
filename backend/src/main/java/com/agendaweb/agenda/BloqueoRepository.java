package com.agendaweb.agenda;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BloqueoRepository extends JpaRepository<Bloqueo, Long> {

    List<Bloqueo> findByPrestadorIdAndFecha(Long idPrestador, LocalDate fecha);

    List<Bloqueo> findByPrestadorIdAndFechaGreaterThanEqualOrderByFechaAscHoraInicioAsc(Long idPrestador,
            LocalDate desde);
}
