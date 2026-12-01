package com.agendaweb.prestador;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class PrestadorDtos {

    private PrestadorDtos() {
    }

    public record PrestadorRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 100, message = "El nombre no puede superar 100 caracteres")
            String nombre,

            @Size(max = 100, message = "La especialidad no puede superar 100 caracteres")
            String especialidad,

            @NotNull(message = "El estado es obligatorio")
            Boolean activo) {
    }

    public record PrestadorResponse(Long id, String nombre, String especialidad, boolean activo) {
        public static PrestadorResponse de(Prestador prestador) {
            return new PrestadorResponse(prestador.getId(), prestador.getNombre(), prestador.getEspecialidad(),
                    prestador.isActivo());
        }
    }
}
