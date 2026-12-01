package com.agendaweb.auth;

import com.agendaweb.usuario.UsuarioDtos;
import com.agendaweb.usuario.UsuarioDtos.UsuarioResponse;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegistroRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 100, message = "El nombre no puede superar 100 caracteres")
            String nombre,

            @NotBlank(message = "El correo es obligatorio")
            @Email(message = "El correo no tiene un formato válido")
            @Size(max = 150, message = "El correo no puede superar 150 caracteres")
            String correo,

            @NotBlank(message = "La contraseña es obligatoria")
            @Pattern(regexp = UsuarioDtos.PATRON_CONTRASENA, message = UsuarioDtos.MENSAJE_CONTRASENA)
            String contrasena) {
    }

    public record LoginRequest(
            @NotBlank(message = "El correo es obligatorio")
            String correo,

            @NotBlank(message = "La contraseña es obligatoria")
            String contrasena) {
    }

    public record AuthResponse(String token, UsuarioResponse usuario) {
    }
}
