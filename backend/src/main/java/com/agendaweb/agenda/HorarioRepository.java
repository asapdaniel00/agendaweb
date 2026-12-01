package com.agendaweb.agenda;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HorarioRepository extends JpaRepository<Horario, Long> {

    List<Horario> findByPrestadorId(Long idPrestador);

    List<Horario> findByPrestadorIdAndDia(Long idPrestador, DiaSemana dia);

    List<Horario> findByPrestadorIdAndDiaAndActivoTrue(Long idPrestador, DiaSemana dia);
}
