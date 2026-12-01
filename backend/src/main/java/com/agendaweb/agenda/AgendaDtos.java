package com.agendaweb.agenda;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

public final class AgendaDtos {

    private AgendaDtos() {
    }

    public record HorarioRequest(
            @NotNull(message = "El prestador es obligatorio")
            Long idPrestador,

            @NotNull(message = "El día es obligatorio")
            DiaSemana dia,

            @NotNull(message = "La hora de inicio es obligatoria")
            LocalTime horaInicio,

            @NotNull(message = "La hora de fin es obligatoria")
            LocalTime horaFin,

            @NotNull(message = "El estado es obligatorio")
            Boolean activo) {

        @AssertTrue(message = "La hora de fin debe ser posterior a la hora de inicio")
        public boolean isRangoValido() {
            return horaInicio == null || horaFin == null || horaFin.isAfter(horaInicio);
        }
    }

    public record HorarioResponse(Long id, Long idPrestador, String nombrePrestador, DiaSemana dia,
            LocalTime horaInicio, LocalTime horaFin, boolean activo) {
        public static HorarioResponse de(Horario horario) {
            return new HorarioResponse(horario.getId(), horario.getPrestador().getId(),
                    horario.getPrestador().getNombre(), horario.getDia(), horario.getHoraInicio(),
                    horario.getHoraFin(), horario.isActivo());
        }
    }

    public record BloqueoRequest(
            @NotNull(message = "El prestador es obligatorio")
            Long idPrestador,

            @NotNull(message = "La fecha es obligatoria")
            LocalDate fecha,

            @NotNull(message = "La hora de inicio es obligatoria")
            LocalTime horaInicio,

            @NotNull(message = "La hora de fin es obligatoria")
            LocalTime horaFin,

            @Size(max = 200, message = "El motivo no puede superar 200 caracteres")
            String motivo) {

        @AssertTrue(message = "La hora de fin debe ser posterior a la hora de inicio")
        public boolean isRangoValido() {
            return horaInicio == null || horaFin == null || horaFin.isAfter(horaInicio);
        }
    }

    public record BloqueoResponse(Long id, Long idPrestador, String nombrePrestador, LocalDate fecha,
            LocalTime horaInicio, LocalTime horaFin, String motivo) {
        public static BloqueoResponse de(Bloqueo bloqueo) {
            return new BloqueoResponse(bloqueo.getId(), bloqueo.getPrestador().getId(),
                    bloqueo.getPrestador().getNombre(), bloqueo.getFecha(), bloqueo.getHoraInicio(),
                    bloqueo.getHoraFin(), bloqueo.getMotivo());
        }
    }
}
