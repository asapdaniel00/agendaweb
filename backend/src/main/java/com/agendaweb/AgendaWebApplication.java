package com.agendaweb;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AgendaWebApplication {

    public static void main(String[] args) {
        SpringApplication.run(AgendaWebApplication.class, args);
    }
}
