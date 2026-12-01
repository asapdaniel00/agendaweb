package com.agendaweb.usuario;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class UsuarioDtos {

    public static final String PATRON_CONTRASENA = "^(?=.*[A-Za-z])(?=.*\\d).{8,64}$";
    public static final String MENSAJE_CONTRASENA =
            "La contraseña debe tener entre 8 y 64 caracteres, con al menos una letra y un número";

    private UsuarioDtos() {
    }

    public record UsuarioResponse(Long id, String nombre, String correo, Rol rol) {
        public static UsuarioResponse de(Usuario usuario) {
            return new UsuarioResponse(usuario.getId(), usuario.getNombre(), usuario.getCorreo(), usuario.getRol());
        }
    }

    public record ActualizarPerfilRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 100, message = "El nombre no puede superar 100 caracteres")
            String nombre,

            @NotBlank(message = "El correo es obligatorio")
            @Email(message = "El correo no tiene un formato válido")
            @Size(max = 150, message = "El correo no puede superar 150 caracteres")
            String correo,

            String contrasenaActual,

            @Pattern(regexp = PATRON_CONTRASENA, message = MENSAJE_CONTRASENA)
            String contrasenaNueva) {
    }
}
