package com.agendaweb.cita;

import com.agendaweb.cita.CitaDtos.CitaResponse;
import com.agendaweb.cita.CitaDtos.CrearCitaRequest;
import com.agendaweb.cita.CitaDtos.HistorialResponse;
import com.agendaweb.cita.CitaDtos.ReprogramarCitaRequest;
import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.compartido.seguridad.UsuarioAutenticado;
import com.agendaweb.disponibilidad.DisponibilidadService;
import com.agendaweb.prestador.Prestador;
import com.agendaweb.prestador.PrestadorService;
import com.agendaweb.servicio.Servicio;
import com.agendaweb.servicio.ServicioService;
import com.agendaweb.usuario.Usuario;
import com.agendaweb.usuario.UsuarioService;
import jakarta.persistence.criteria.Predicate;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CitaService {

    private static final Logger log = LoggerFactory.getLogger(CitaService.class);

    private final CitaRepository citas;
    private final CitaHistorialRepository historial;
    private final ServicioService servicios;
    private final PrestadorService prestadores;
    private final UsuarioService usuarios;
    private final DisponibilidadService disponibilidad;
    private final Clock reloj;

    public CitaService(CitaRepository citas, CitaHistorialRepository historial, ServicioService servicios,
            PrestadorService prestadores, UsuarioService usuarios, DisponibilidadService disponibilidad,
            Clock reloj) {
        this.citas = citas;
        this.historial = historial;
        this.servicios = servicios;
        this.prestadores = prestadores;
        this.usuarios = usuarios;
        this.disponibilidad = disponibilidad;
        this.reloj = reloj;
    }

    @Transactional
    public CitaResponse crear(UsuarioAutenticado actor, CrearCitaRequest solicitud) {
        Usuario cliente = usuarios.buscar(actor.id());
        Servicio servicio = servicios.buscarActivo(solicitud.idServicio());
        Prestador prestador = prestadores.bloquearActivoParaReserva(solicitud.idPrestador());

        disponibilidad.exigirDisponible(prestador.getId(), solicitud.fecha(), solicitud.horaInicio(),
                servicio.getDuracionMinutos(), null);

        LocalTime horaFin = solicitud.horaInicio().plusMinutes(servicio.getDuracionMinutos());
        Cita cita = citas.saveAndFlush(new Cita(cliente, servicio, prestador, solicitud.fecha(),
                solicitud.horaInicio(), horaFin, ahora()));
        registrarHistorial(cita, cliente, null, EstadoCita.PENDIENTE, "Reserva creada");
        log.info("Cita creada id={} cliente={} prestador={} fecha={} {}", cita.getId(), cliente.getId(),
                prestador.getId(), cita.getFecha(), cita.getHoraInicio());
        return CitaResponse.de(cita, ahora());
    }

    @Transactional(readOnly = true)
    public List<CitaResponse> misCitas(UsuarioAutenticado actor) {
        LocalDateTime ahora = ahora();
        return citas.findByUsuarioIdOrderByFechaDescHoraInicioDesc(actor.id()).stream()
                .map(cita -> CitaResponse.de(cita, ahora))
                .toList();
    }

    @Transactional
    public CitaResponse reprogramar(UsuarioAutenticado actor, Long idCita, ReprogramarCitaRequest solicitud) {
        Cita cita = buscarAutorizada(actor, idCita);
        if (!cita.getEstado().esActivo()) {
            throw new Excepciones.ReglaNegocio("Las citas completadas o canceladas no se pueden reprogramar");
        }
        if (!actor.esAdministrador() && !cita.inicio().isAfter(ahora())) {
            throw new Excepciones.ReglaNegocio("Solo se pueden reprogramar citas futuras");
        }
        Long idPrestador = solicitud.idPrestador() != null ? solicitud.idPrestador() : cita.getPrestador().getId();
        Prestador prestador = prestadores.bloquearActivoParaReserva(idPrestador);
        int duracion = cita.getServicio().getDuracionMinutos();

        disponibilidad.exigirDisponible(prestador.getId(), solicitud.fecha(), solicitud.horaInicio(), duracion,
                cita.getId());

        EstadoCita estadoAnterior = cita.getEstado();
        String detalle = "Reprogramada de %s %s a %s %s".formatted(cita.getFecha(), cita.getHoraInicio(),
                solicitud.fecha(), solicitud.horaInicio());
        cita.reprogramar(prestador, solicitud.fecha(), solicitud.horaInicio(),
                solicitud.horaInicio().plusMinutes(duracion));
        citas.flush();
        registrarHistorial(cita, usuarios.buscar(actor.id()), estadoAnterior, cita.getEstado(), detalle);
        log.info("Cita reprogramada id={} por usuario={}: {}", idCita, actor.id(), detalle);
        return CitaResponse.de(cita, ahora());
    }

    @Transactional
    public CitaResponse cancelar(UsuarioAutenticado actor, Long idCita) {
        Cita cita = buscarAutorizada(actor, idCita);
        if (!actor.esAdministrador() && !cita.inicio().isAfter(ahora())) {
            throw new Excepciones.ReglaNegocio("Solo se pueden cancelar citas futuras");
        }
        return cambiarEstado(actor, cita, EstadoCita.CANCELADA, "Cita cancelada");
    }

    @Transactional
    public CitaResponse actualizarEstado(UsuarioAutenticado actor, Long idCita, EstadoCita nuevoEstado) {
        Cita cita = buscar(idCita);
        return cambiarEstado(actor, cita, nuevoEstado, "Estado actualizado por administración");
    }

    @Transactional(readOnly = true)
    public List<CitaResponse> buscarParaAdministracion(LocalDate desde, LocalDate hasta, EstadoCita estado,
            Long idPrestador) {
        if (desde != null && hasta != null && hasta.isBefore(desde)) {
            throw new Excepciones.ReglaNegocio("La fecha final no puede ser anterior a la fecha inicial");
        }
        Specification<Cita> filtro = (raiz, consulta, criterio) -> {
            List<Predicate> condiciones = new ArrayList<>();
            if (desde != null) {
                condiciones.add(criterio.greaterThanOrEqualTo(raiz.get("fecha"), desde));
            }
            if (hasta != null) {
                condiciones.add(criterio.lessThanOrEqualTo(raiz.get("fecha"), hasta));
            }
            if (estado != null) {
                condiciones.add(criterio.equal(raiz.get("estado"), estado));
            }
            if (idPrestador != null) {
                condiciones.add(criterio.equal(raiz.get("prestador").get("id"), idPrestador));
            }
            return criterio.and(condiciones.toArray(Predicate[]::new));
        };
        LocalDateTime ahora = ahora();
        return citas.findAll(filtro, Sort.by("fecha", "horaInicio")).stream()
                .map(cita -> CitaResponse.de(cita, ahora))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HistorialResponse> historial(UsuarioAutenticado actor, Long idCita) {
        buscarAutorizada(actor, idCita);
        return historial.findByCitaIdOrderByFechaAscIdAsc(idCita).stream().map(HistorialResponse::de).toList();
    }

    private CitaResponse cambiarEstado(UsuarioAutenticado actor, Cita cita, EstadoCita nuevoEstado,
            String detalle) {
        EstadoCita anterior = cita.getEstado();
        cita.cambiarEstado(nuevoEstado);
        registrarHistorial(cita, usuarios.buscar(actor.id()), anterior, nuevoEstado, detalle);
        log.info("Cita id={} cambió de {} a {} por usuario={}", cita.getId(), anterior, nuevoEstado, actor.id());
        return CitaResponse.de(cita, ahora());
    }

    private Cita buscarAutorizada(UsuarioAutenticado actor, Long idCita) {
        Cita cita = buscar(idCita);
        if (!actor.esAdministrador() && !cita.perteneceA(actor.id())) {
            throw new Excepciones.AccesoDenegado("Solo puede gestionar sus propias citas");
        }
        return cita;
    }

    private Cita buscar(Long idCita) {
        return citas.findById(idCita)
                .orElseThrow(() -> new Excepciones.RecursoNoEncontrado("Cita no encontrada"));
    }

    private void registrarHistorial(Cita cita, Usuario actor, EstadoCita anterior, EstadoCita nuevo,
            String detalle) {
        historial.save(new CitaHistorial(cita, actor, anterior, nuevo, detalle, ahora()));
    }

    private LocalDateTime ahora() {
        return LocalDateTime.now(reloj);
    }
}
