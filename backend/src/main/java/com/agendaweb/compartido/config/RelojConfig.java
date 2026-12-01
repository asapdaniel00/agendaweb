package com.agendaweb.compartido.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RelojConfig {

    @Bean
    public Clock reloj(AgendaWebProperties propiedades) {
        return Clock.system(ZoneId.of(propiedades.zonaHoraria()));
    }
}
