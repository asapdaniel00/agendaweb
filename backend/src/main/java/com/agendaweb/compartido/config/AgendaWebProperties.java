package com.agendaweb.compartido.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "agendaweb")
public record AgendaWebProperties(
        Jwt jwt,
        Cors cors,
        String zonaHoraria,
        int intervaloMinutos,
        boolean datosIniciales) {

    public record Jwt(String secreto, long minutosExpiracion) {
    }

    public record Cors(List<String> origenes) {
    }
}
