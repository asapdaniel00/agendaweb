package com.agendaweb.disponibilidad;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class CalculadoraFranjasTest {

    private static Rango rango(String inicio, String fin) {
        return Rango.de(LocalTime.parse(inicio), LocalTime.parse(fin));
    }

    @Test
    void generaFranjasDentroDelHorarioSegunDuracionDelServicio() {
        List<Rango> libres = CalculadoraFranjas.franjasLibres(
                List.of(rango("08:00", "10:00")), List.of(), 60, 30, 0);

        assertThat(libres).containsExactly(
                rango("08:00", "09:00"), rango("08:30", "09:30"), rango("09:00", "10:00"));
    }

    @Test
    void excluyeFranjasQueSeSolapanConCitasOBloqueos() {
        List<Rango> libres = CalculadoraFranjas.franjasLibres(
                List.of(rango("08:00", "10:00")), List.of(rango("08:30", "09:00")), 30, 30, 0);

        assertThat(libres).containsExactly(
                rango("08:00", "08:30"), rango("09:00", "09:30"), rango("09:30", "10:00"));
    }

    @Test
    void noOfreceHorasPasadas() {
        int ahora = Rango.minutos(LocalTime.of(9, 10));

        List<Rango> libres = CalculadoraFranjas.franjasLibres(
                List.of(rango("08:00", "11:00")), List.of(), 30, 30, ahora + 1);

        assertThat(libres).extracting(Rango::horaInicio)
                .containsExactly(LocalTime.of(9, 30), LocalTime.of(10, 0), LocalTime.of(10, 30));
    }

    @Test
    void unaFranjaQueTerminaJustoCuandoEmpiezaOtraNoSeSolapa() {
        assertThat(rango("08:00", "08:30").seSolapaCon(rango("08:30", "09:00"))).isFalse();
        assertThat(rango("08:00", "08:31").seSolapaCon(rango("08:30", "09:00"))).isTrue();
    }

    @Test
    void cabeSoloSiEstaDentroDeLaAtencionYLibre() {
        List<Rango> atencion = List.of(rango("08:00", "12:00"));
        List<Rango> ocupados = List.of(rango("09:00", "09:30"));

        assertThat(CalculadoraFranjas.cabe(atencion, ocupados, rango("08:00", "09:00"))).isTrue();
        assertThat(CalculadoraFranjas.cabe(atencion, ocupados, rango("08:45", "09:15"))).isFalse();
        assertThat(CalculadoraFranjas.cabe(atencion, ocupados, rango("11:30", "12:30"))).isFalse();
    }

    @Test
    void rechazaRangosInvalidos() {
        assertThatThrownBy(() -> rango("10:00", "09:00")).isInstanceOf(IllegalArgumentException.class);
    }
}
