package com.agendaweb.compartido.seguridad;

import com.agendaweb.usuario.Rol;
import org.springframework.security.oauth2.jwt.Jwt;

public record UsuarioAutenticado(Long id, Rol rol) {

    public static UsuarioAutenticado desde(Jwt jwt) {
        return new UsuarioAutenticado(Long.valueOf(jwt.getSubject()), Rol.valueOf(jwt.getClaimAsString("rol")));
    }

    public boolean esAdministrador() {
        return rol == Rol.ADMINISTRADOR;
    }
}
