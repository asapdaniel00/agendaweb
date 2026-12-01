package com.agendaweb.prestador;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PrestadorRepository extends JpaRepository<Prestador, Long> {

    List<Prestador> findByActivoTrueOrderByNombreAsc();

    List<Prestador> findAllByOrderByNombreAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Prestador p where p.id = :id")
    Optional<Prestador> bloquearParaReserva(@Param("id") Long id);
}
