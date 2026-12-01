package com.agendaweb.cita;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class EstadoCitaTest {

    @Test
    void pendientePuedeConfirmarseOCancelarse() {
        assertThat(EstadoCita.PENDIENTE.puedeCambiarA(EstadoCita.CONFIRMADA)).isTrue();
        assertThat(EstadoCita.PENDIENTE.puedeCambiarA(EstadoCita.CANCELADA)).isTrue();
        assertThat(EstadoCita.PENDIENTE.puedeCambiarA(EstadoCita.COMPLETADA)).isFalse();
    }

    @Test
    void confirmadaPuedeCompletarseOCancelarse() {
        assertThat(EstadoCita.CONFIRMADA.puedeCambiarA(EstadoCita.COMPLETADA)).isTrue();
        assertThat(EstadoCita.CONFIRMADA.puedeCambiarA(EstadoCita.CANCELADA)).isTrue();
        assertThat(EstadoCita.CONFIRMADA.puedeCambiarA(EstadoCita.PENDIENTE)).isFalse();
    }

    @Test
    void completadaYCanceladaSonEstadosFinales() {
        for (EstadoCita destino : EstadoCita.values()) {
            assertThat(EstadoCita.COMPLETADA.puedeCambiarA(destino)).isFalse();
            assertThat(EstadoCita.CANCELADA.puedeCambiarA(destino)).isFalse();
        }
    }
}
