package com.agendaweb.cita;

import java.util.List;

public enum EstadoCita {
    PENDIENTE,
    CONFIRMADA,
    COMPLETADA,
    CANCELADA;

    public static final List<EstadoCita> ACTIVOS = List.of(PENDIENTE, CONFIRMADA);

    public boolean esActivo() {
        return ACTIVOS.contains(this);
    }

    public boolean puedeCambiarA(EstadoCita nuevo) {
        return switch (this) {
            case PENDIENTE -> nuevo == CONFIRMADA || nuevo == CANCELADA;
            case CONFIRMADA -> nuevo == COMPLETADA || nuevo == CANCELADA;
            case COMPLETADA, CANCELADA -> false;
        };
    }
}
