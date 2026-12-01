package com.agendaweb.agenda;

import java.time.DayOfWeek;
import java.time.LocalDate;

public enum DiaSemana {
    LUNES,
    MARTES,
    MIERCOLES,
    JUEVES,
    VIERNES,
    SABADO,
    DOMINGO;

    public static DiaSemana de(DayOfWeek dia) {
        return values()[dia.ordinal()];
    }

    public static DiaSemana de(LocalDate fecha) {
        return de(fecha.getDayOfWeek());
    }
}
