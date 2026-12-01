package com.agendaweb.servicio;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ServicioDtos {

    private ServicioDtos() {
    }

    public record ServicioRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 100, message = "El nombre no puede superar 100 caracteres")
            String nombre,

            @Size(max = 500, message = "La descripción no puede superar 500 caracteres")
            String descripcion,

            @NotNull(message = "La duración es obligatoria")
            @Min(value = 5, message = "La duración mínima es de 5 minutos")
            @Max(value = 480, message = "La duración máxima es de 480 minutos")
            Integer duracionMinutos,

            @NotNull(message = "El estado es obligatorio")
            Boolean activo) {
    }

    public record ServicioResponse(Long id, String nombre, String descripcion, int duracionMinutos, boolean activo) {
        public static ServicioResponse de(Servicio servicio) {
            return new ServicioResponse(servicio.getId(), servicio.getNombre(), servicio.getDescripcion(),
                    servicio.getDuracionMinutos(), servicio.isActivo());
        }
    }
}
