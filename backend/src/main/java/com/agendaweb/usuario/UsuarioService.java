package com.agendaweb.usuario;

import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.usuario.UsuarioDtos.ActualizarPerfilRequest;
import com.agendaweb.usuario.UsuarioDtos.UsuarioResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificador;

    public UsuarioService(UsuarioRepository usuarios, PasswordEncoder codificador) {
        this.usuarios = usuarios;
        this.codificador = codificador;
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obtenerPerfil(Long idUsuario) {
        return UsuarioResponse.de(buscar(idUsuario));
    }

    @Transactional
    public UsuarioResponse actualizarPerfil(Long idUsuario, ActualizarPerfilRequest solicitud) {
        Usuario usuario = buscar(idUsuario);
        String correo = solicitud.correo().trim().toLowerCase();
        if (usuarios.existsByCorreoIgnoreCaseAndIdNot(correo, idUsuario)) {
            throw new Excepciones.Conflicto("El correo ya está registrado por otro usuario");
        }
        usuario.setNombre(solicitud.nombre().trim());
        usuario.setCorreo(correo);

        if (solicitud.contrasenaNueva() != null && !solicitud.contrasenaNueva().isBlank()) {
            if (solicitud.contrasenaActual() == null
                    || !codificador.matches(solicitud.contrasenaActual(), usuario.getContrasena())) {
                throw new Excepciones.ReglaNegocio("La contraseña actual no es correcta");
            }
            usuario.setContrasena(codificador.encode(solicitud.contrasenaNueva()));
        }
        return UsuarioResponse.de(usuario);
    }

    @Transactional(readOnly = true)
    public Usuario buscar(Long idUsuario) {
        return usuarios.findById(idUsuario)
                .orElseThrow(() -> new Excepciones.RecursoNoEncontrado("Usuario no encontrado"));
    }
}
