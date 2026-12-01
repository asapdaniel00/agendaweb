package com.agendaweb.cita;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CitaRepository extends JpaRepository<Cita, Long>, JpaSpecificationExecutor<Cita> {

    @Query("""
            select c from Cita c
            where c.prestador.id = :idPrestador and c.fecha = :fecha and c.estado in :estados
            """)
    List<Cita> findDelDia(@Param("idPrestador") Long idPrestador, @Param("fecha") LocalDate fecha,
            @Param("estados") Collection<EstadoCita> estados);

    @EntityGraph(attributePaths = {"servicio", "prestador", "usuario"})
    List<Cita> findByUsuarioIdOrderByFechaDescHoraInicioDesc(Long idUsuario);

    @Override
    @EntityGraph(attributePaths = {"servicio", "prestador", "usuario"})
    List<Cita> findAll(Specification<Cita> especificacion, Sort orden);
}
