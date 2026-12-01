package com.agendaweb.cita;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class CitaDtos {

    private CitaDtos() {
    }

    public record CrearCitaRequest(
            @NotNull(message = "El servicio es obligatorio")
            Long idServicio,

            @NotNull(message = "El prestador es obligatorio")
            Long idPrestador,

            @NotNull(message = "La fecha es obligatoria")
            LocalDate fecha,

            @NotNull(message = "La hora de inicio es obligatoria")
            LocalTime horaInicio) {
    }

    public record ReprogramarCitaRequest(
            Long idPrestador,

            @NotNull(message = "La fecha es obligatoria")
            LocalDate fecha,

            @NotNull(message = "La hora de inicio es obligatoria")
            LocalTime horaInicio) {
    }

    public record CambiarEstadoRequest(
            @NotNull(message = "El estado es obligatorio")
            EstadoCita estado) {
    }

    public record CitaResponse(
            Long id,
            LocalDate fecha,
            LocalTime horaInicio,
            LocalTime horaFin,
            EstadoCita estado,
            Long idServicio,
            String nombreServicio,
            int duracionMinutos,
            Long idPrestador,
            String nombrePrestador,
            Long idCliente,
            String nombreCliente,
            String correoCliente,
            LocalDateTime fechaCreacion,
            boolean modificable) {

        public static CitaResponse de(Cita cita, LocalDateTime ahora) {
            return new CitaResponse(
                    cita.getId(),
                    cita.getFecha(),
                    cita.getHoraInicio(),
                    cita.getHoraFin(),
                    cita.getEstado(),
                    cita.getServicio().getId(),
                    cita.getServicio().getNombre(),
                    cita.getServicio().getDuracionMinutos(),
                    cita.getPrestador().getId(),
                    cita.getPrestador().getNombre(),
                    cita.getUsuario().getId(),
                    cita.getUsuario().getNombre(),
                    cita.getUsuario().getCorreo(),
                    cita.getFechaCreacion(),
                    cita.getEstado().esActivo() && cita.inicio().isAfter(ahora));
        }
    }

    public record HistorialResponse(Long id, EstadoCita estadoAnterior, EstadoCita estadoNuevo, String detalle,
            String nombreUsuario, LocalDateTime fecha) {
        public static HistorialResponse de(CitaHistorial registro) {
            return new HistorialResponse(registro.getId(), registro.getEstadoAnterior(), registro.getEstadoNuevo(),
                    registro.getDetalle(), registro.getUsuario().getNombre(), registro.getFecha());
        }
    }
}
