package com.agendaweb.usuario;

import com.agendaweb.usuario.UsuarioDtos.ActualizarPerfilRequest;
import com.agendaweb.usuario.UsuarioDtos.UsuarioResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/usuarios/me")
public class UsuarioController {

    private final UsuarioService servicio;

    public UsuarioController(UsuarioService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public UsuarioResponse perfil(@AuthenticationPrincipal Jwt jwt) {
        return servicio.obtenerPerfil(Long.valueOf(jwt.getSubject()));
    }

    @PutMapping
    public UsuarioResponse actualizar(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ActualizarPerfilRequest solicitud) {
        return servicio.actualizarPerfil(Long.valueOf(jwt.getSubject()), solicitud);
    }
}
