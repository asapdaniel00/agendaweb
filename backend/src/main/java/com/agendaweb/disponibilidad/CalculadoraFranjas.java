package com.agendaweb.disponibilidad;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public final class CalculadoraFranjas {

    private CalculadoraFranjas() {
    }

    public static List<Rango> franjasLibres(List<Rango> atencion, List<Rango> ocupados, int duracionMinutos,
            int intervaloMinutos, int minutoMinimoInicio) {
        if (duracionMinutos <= 0 || intervaloMinutos <= 0) {
            throw new IllegalArgumentException("La duración y el intervalo deben ser positivos");
        }
        List<Rango> libres = new ArrayList<>();
        for (Rango franjaAtencion : atencion) {
            for (int inicio = franjaAtencion.inicio();
                    inicio + duracionMinutos <= franjaAtencion.fin();
                    inicio += intervaloMinutos) {
                if (inicio < minutoMinimoInicio) {
                    continue;
                }
                Rango candidata = new Rango(inicio, inicio + duracionMinutos);
                if (ocupados.stream().noneMatch(candidata::seSolapaCon)) {
                    libres.add(candidata);
                }
            }
        }
        return libres.stream().distinct().sorted(Comparator.comparingInt(Rango::inicio)).toList();
    }

    public static boolean cabe(List<Rango> atencion, List<Rango> ocupados, Rango solicitado) {
        return atencion.stream().anyMatch(franja -> franja.contiene(solicitado))
                && ocupados.stream().noneMatch(solicitado::seSolapaCon);
    }
}
