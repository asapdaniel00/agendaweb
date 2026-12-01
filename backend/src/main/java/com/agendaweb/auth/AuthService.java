package com.agendaweb.auth;

import com.agendaweb.auth.AuthDtos.AuthResponse;
import com.agendaweb.auth.AuthDtos.LoginRequest;
import com.agendaweb.auth.AuthDtos.RegistroRequest;
import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.compartido.seguridad.ServicioToken;
import com.agendaweb.usuario.Rol;
import com.agendaweb.usuario.Usuario;
import com.agendaweb.usuario.UsuarioDtos.UsuarioResponse;
import com.agendaweb.usuario.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;
    private final ServicioToken servicioToken;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder codificador, ServicioToken servicioToken) {
        this.usuarios = usuarios;
        this.codificador = codificador;
        this.servicioToken = servicioToken;
    }

    @Transactional
    public AuthResponse registrar(RegistroRequest solicitud) {
        String correo = solicitud.correo().trim().toLowerCase();
        if (usuarios.existsByCorreoIgnoreCase(correo)) {
            throw new Excepciones.Conflicto("El correo ya está registrado");
        }
        Usuario usuario = usuarios.save(new Usuario(
                solicitud.nombre().trim(), correo, codificador.encode(solicitud.contrasena()), Rol.CLIENTE));
        log.info("Cliente registrado id={}", usuario.getId());
        return respuesta(usuario);
    }

    @Transactional(readOnly = true)
    public AuthResponse iniciarSesion(LoginRequest solicitud) {
        Usuario usuario = usuarios.findByCorreoIgnoreCase(solicitud.correo().trim())
                .filter(encontrado -> codificador.matches(solicitud.contrasena(), encontrado.getContrasena()))
                .orElseThrow(Excepciones.CredencialesInvalidas::new);
        return respuesta(usuario);
    }

    private AuthResponse respuesta(Usuario usuario) {
        return new AuthResponse(servicioToken.generar(usuario), UsuarioResponse.de(usuario));
    }
}
