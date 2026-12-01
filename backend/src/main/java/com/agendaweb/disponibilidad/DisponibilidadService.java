package com.agendaweb.disponibilidad;

import com.agendaweb.agenda.BloqueoRepository;
import com.agendaweb.agenda.DiaSemana;
import com.agendaweb.agenda.HorarioRepository;
import com.agendaweb.cita.CitaRepository;
import com.agendaweb.cita.EstadoCita;
import com.agendaweb.compartido.config.AgendaWebProperties;
import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.prestador.Prestador;
import com.agendaweb.prestador.PrestadorRepository;
import com.agendaweb.prestador.PrestadorService;
import com.agendaweb.servicio.Servicio;
import com.agendaweb.servicio.ServicioService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DisponibilidadService {

    private final ServicioService servicios;
    private final PrestadorService prestadorService;
    private final PrestadorRepository prestadores;
    private final HorarioRepository horarios;
    private final BloqueoRepository bloqueos;
    private final CitaRepository citas;
    private final AgendaWebProperties propiedades;
    private final Clock reloj;

    public DisponibilidadService(ServicioService servicios, PrestadorService prestadorService,
            PrestadorRepository prestadores, HorarioRepository horarios, BloqueoRepository bloqueos,
            CitaRepository citas, AgendaWebProperties propiedades, Clock reloj) {
        this.servicios = servicios;
        this.prestadorService = prestadorService;
        this.prestadores = prestadores;
        this.horarios = horarios;
        this.bloqueos = bloqueos;
        this.citas = citas;
        this.propiedades = propiedades;
        this.reloj = reloj;
    }

    public record FranjaDisponible(Long idPrestador, String nombrePrestador, LocalTime horaInicio,
            LocalTime horaFin) {
    }

    @Transactional(readOnly = true)
    public List<FranjaDisponible> consultar(Long idServicio, LocalDate fecha, Long idPrestador, Long idCitaExcluida) {
        Servicio servicio = servicios.buscarActivo(idServicio);
        LocalDateTime ahora = LocalDateTime.now(reloj);
        if (fecha.isBefore(ahora.toLocalDate())) {
            return List.of();
        }
        int minutoMinimo = fecha.equals(ahora.toLocalDate()) ? Rango.minutos(ahora.toLocalTime()) + 1 : 0;

        List<Prestador> candidatos = idPrestador != null
                ? Stream.of(prestadorService.buscar(idPrestador)).filter(Prestador::isActivo).toList()
                : prestadores.findByActivoTrueOrderByNombreAsc();

        List<FranjaDisponible> resultado = new ArrayList<>();
        for (Prestador prestador : candidatos) {
            List<Rango> libres = CalculadoraFranjas.franjasLibres(
                    franjasAtencion(prestador.getId(), fecha),
                    franjasOcupadas(prestador.getId(), fecha, idCitaExcluida),
                    servicio.getDuracionMinutos(),
                    propiedades.intervaloMinutos(),
                    minutoMinimo);
            libres.forEach(rango -> resultado.add(new FranjaDisponible(
                    prestador.getId(), prestador.getNombre(), rango.horaInicio(), rango.horaFin())));
        }
        resultado.sort(Comparator.comparing(FranjaDisponible::horaInicio)
                .thenComparing(FranjaDisponible::nombrePrestador));
        return resultado;
    }

    @Transactional(readOnly = true)
    public void exigirDisponible(Long idPrestador, LocalDate fecha, LocalTime inicio, int duracionMinutos,
            Long idCitaExcluida) {
        LocalDateTime ahora = LocalDateTime.now(reloj);
        if (!LocalDateTime.of(fecha, inicio).isAfter(ahora)) {
            throw new Excepciones.ReglaNegocio("Solo se pueden reservar fechas y horas futuras");
        }
        int minutoInicio = Rango.minutos(inicio);
        if (minutoInicio + duracionMinutos >= Rango.MINUTOS_DIA) {
            throw new Excepciones.ReglaNegocio("La cita debe terminar el mismo día en que inicia");
        }
        Rango solicitado = new Rango(minutoInicio, minutoInicio + duracionMinutos);
        List<Rango> atencion = franjasAtencion(idPrestador, fecha);
        if (atencion.stream().noneMatch(franja -> franja.contiene(solicitado))) {
            throw new Excepciones.ReglaNegocio("El horario seleccionado está fuera del horario de atención");
        }
        if (!CalculadoraFranjas.cabe(atencion, franjasOcupadas(idPrestador, fecha, idCitaExcluida), solicitado)) {
            throw new Excepciones.Conflicto("El horario seleccionado ya no está disponible. Elija otro horario");
        }
    }

    private List<Rango> franjasAtencion(Long idPrestador, LocalDate fecha) {
        return horarios.findByPrestadorIdAndDiaAndActivoTrue(idPrestador, DiaSemana.de(fecha)).stream()
                .map(horario -> Rango.de(horario.getHoraInicio(), horario.getHoraFin()))
                .toList();
    }

    private List<Rango> franjasOcupadas(Long idPrestador, LocalDate fecha, Long idCitaExcluida) {
        Stream<Rango> porBloqueos = bloqueos.findByPrestadorIdAndFecha(idPrestador, fecha).stream()
                .map(bloqueo -> Rango.de(bloqueo.getHoraInicio(), bloqueo.getHoraFin()));
        Stream<Rango> porCitas = citas.findDelDia(idPrestador, fecha, EstadoCita.ACTIVOS).stream()
                .filter(cita -> !cita.getId().equals(idCitaExcluida))
                .map(cita -> Rango.de(cita.getHoraInicio(), cita.getHoraFin()));
        return Stream.concat(porBloqueos, porCitas).toList();
    }
}
