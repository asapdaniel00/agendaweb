package com.agendaweb.compartido.error;

import java.time.Instant;
import java.util.Map;
import org.springframework.http.HttpStatus;

public record ApiError(int estado, String mensaje, Map<String, String> errores, Instant fecha) {

    public static ApiError de(HttpStatus estado, String mensaje) {
        return new ApiError(estado.value(), mensaje, Map.of(), Instant.now());
    }

    public static ApiError conErrores(HttpStatus estado, String mensaje, Map<String, String> errores) {
        return new ApiError(estado.value(), mensaje, errores, Instant.now());
    }
}
