package com.agendaweb.disponibilidad;

import java.time.LocalTime;

public record Rango(int inicio, int fin) {

    public static final int MINUTOS_DIA = 24 * 60;

    public Rango {
        if (inicio < 0 || fin > MINUTOS_DIA || fin <= inicio) {
            throw new IllegalArgumentException("Rango inválido: " + inicio + "-" + fin);
        }
    }

    public static Rango de(LocalTime inicio, LocalTime fin) {
        return new Rango(minutos(inicio), minutos(fin));
    }

    public static int minutos(LocalTime hora) {
        return hora.toSecondOfDay() / 60;
    }

    public boolean contiene(Rango otro) {
        return inicio <= otro.inicio && otro.fin <= fin;
    }

    public boolean seSolapaCon(Rango otro) {
        return inicio < otro.fin && otro.inicio < fin;
    }

    public LocalTime horaInicio() {
        return LocalTime.ofSecondOfDay(inicio * 60L);
    }

    public LocalTime horaFin() {
        return LocalTime.ofSecondOfDay(Math.min(fin, MINUTOS_DIA - 1) * 60L);
    }
}
