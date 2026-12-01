package com.agendaweb.agenda;

import com.agendaweb.agenda.AgendaDtos.BloqueoRequest;
import com.agendaweb.agenda.AgendaDtos.BloqueoResponse;
import com.agendaweb.agenda.AgendaDtos.HorarioRequest;
import com.agendaweb.agenda.AgendaDtos.HorarioResponse;
import com.agendaweb.cita.CitaRepository;
import com.agendaweb.cita.EstadoCita;
import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.disponibilidad.Rango;
import com.agendaweb.prestador.Prestador;
import com.agendaweb.prestador.PrestadorService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AgendaService {

    private static final Logger log = LoggerFactory.getLogger(AgendaService.class);

    private final HorarioRepository horarios;
    private final BloqueoRepository bloqueos;
    private final CitaRepository citas;
    private final PrestadorService prestadores;
    private final Clock reloj;

    public AgendaService(HorarioRepository horarios, BloqueoRepository bloqueos, CitaRepository citas,
            PrestadorService prestadores, Clock reloj) {
        this.horarios = horarios;
        this.bloqueos = bloqueos;
        this.citas = citas;
        this.prestadores = prestadores;
        this.reloj = reloj;
    }

    @Transactional(readOnly = true)
    public List<HorarioResponse> listarHorarios(Long idPrestador) {
        return horarios.findByPrestadorId(idPrestador).stream()
                .sorted(Comparator.comparing(Horario::getDia).thenComparing(Horario::getHoraInicio))
                .map(HorarioResponse::de)
                .toList();
    }

    @Transactional
    public HorarioResponse crearHorario(HorarioRequest solicitud) {
        Prestador prestador = prestadores.buscar(solicitud.idPrestador());
        validarSinCruceDeHorarios(solicitud, null);
        Horario horario = horarios.save(new Horario(prestador, solicitud.dia(), solicitud.horaInicio(),
                solicitud.horaFin(), solicitud.activo()));
        log.info("Horario creado id={} prestador={} {} {}-{}", horario.getId(), prestador.getId(),
                horario.getDia(), horario.getHoraInicio(), horario.getHoraFin());
        return HorarioResponse.de(horario);
    }

    @Transactional
    public HorarioResponse actualizarHorario(Long id, HorarioRequest solicitud) {
        Horario horario = buscarHorario(id);
        Prestador prestador = prestadores.buscar(solicitud.idPrestador());
        validarSinCruceDeHorarios(solicitud, id);
        horario.actualizar(prestador, solicitud.dia(), solicitud.horaInicio(), solicitud.horaFin(),
                solicitud.activo());
        log.info("Horario actualizado id={}", id);
        return HorarioResponse.de(horario);
    }

    @Transactional
    public void eliminarHorario(Long id) {
        horarios.delete(buscarHorario(id));
        log.info("Horario eliminado id={}", id);
    }

    @Transactional(readOnly = true)
    public List<BloqueoResponse> listarBloqueos(Long idPrestador, LocalDate desde) {
        LocalDate inicio = desde != null ? desde : LocalDate.now(reloj);
        return bloqueos.findByPrestadorIdAndFechaGreaterThanEqualOrderByFechaAscHoraInicioAsc(idPrestador, inicio)
                .stream().map(BloqueoResponse::de).toList();
    }

    @Transactional
    public BloqueoResponse crearBloqueo(BloqueoRequest solicitud) {
        if (solicitud.fecha().isBefore(LocalDate.now(reloj))) {
            throw new Excepciones.ReglaNegocio("No se pueden bloquear fechas pasadas");
        }
        Prestador prestador = prestadores.buscar(solicitud.idPrestador());
        Rango bloqueado = Rango.de(solicitud.horaInicio(), solicitud.horaFin());
        boolean afectaCitas = citas.findDelDia(prestador.getId(), solicitud.fecha(), EstadoCita.ACTIVOS).stream()
                .anyMatch(cita -> Rango.de(cita.getHoraInicio(), cita.getHoraFin()).seSolapaCon(bloqueado));
        if (afectaCitas) {
            throw new Excepciones.Conflicto(
                    "Hay citas activas en esa franja. Cancélelas o reprográmelas antes de bloquearla");
        }
        String motivo = solicitud.motivo() == null || solicitud.motivo().isBlank() ? null : solicitud.motivo().trim();
        Bloqueo bloqueo = bloqueos.save(new Bloqueo(prestador, solicitud.fecha(), solicitud.horaInicio(),
                solicitud.horaFin(), motivo));
        log.info("Bloqueo creado id={} prestador={} {} {}-{}", bloqueo.getId(), prestador.getId(),
                bloqueo.getFecha(), bloqueo.getHoraInicio(), bloqueo.getHoraFin());
        return BloqueoResponse.de(bloqueo);
    }

    @Transactional
    public void eliminarBloqueo(Long id) {
        Bloqueo bloqueo = bloqueos.findById(id)
                .orElseThrow(() -> new Excepciones.RecursoNoEncontrado("Bloqueo no encontrado"));
        bloqueos.delete(bloqueo);
        log.info("Bloqueo eliminado id={}", id);
    }

    private void validarSinCruceDeHorarios(HorarioRequest solicitud, Long idExcluido) {
        Rango nuevo = Rango.de(solicitud.horaInicio(), solicitud.horaFin());
        boolean cruza = horarios.findByPrestadorIdAndDia(solicitud.idPrestador(), solicitud.dia()).stream()
                .filter(existente -> !Objects.equals(existente.getId(), idExcluido))
                .anyMatch(existente -> Rango.de(existente.getHoraInicio(), existente.getHoraFin()).seSolapaCon(nuevo));
        if (cruza) {
            throw new Excepciones.Conflicto("La franja se cruza con otro horario del prestador ese día");
        }
    }

    private Horario buscarHorario(Long id) {
        return horarios.findById(id)
                .orElseThrow(() -> new Excepciones.RecursoNoEncontrado("Horario no encontrado"));
    }
}
