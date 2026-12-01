package com.agendaweb.compartido.seguridad;

import com.agendaweb.compartido.config.AgendaWebProperties;
import com.agendaweb.usuario.Usuario;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class ServicioToken {

    private final JwtEncoder codificador;
    private final AgendaWebProperties propiedades;
    private final Clock reloj;

    public ServicioToken(JwtEncoder codificador, AgendaWebProperties propiedades, Clock reloj) {
        this.codificador = codificador;
        this.propiedades = propiedades;
        this.reloj = reloj;
    }

    public String generar(Usuario usuario) {
        Instant ahora = reloj.instant();
        JwtClaimsSet reclamaciones = JwtClaimsSet.builder()
                .issuer("agendaweb")
                .issuedAt(ahora)
                .expiresAt(ahora.plus(propiedades.jwt().minutosExpiracion(), ChronoUnit.MINUTES))
                .subject(String.valueOf(usuario.getId()))
                .claim("correo", usuario.getCorreo())
                .claim("nombre", usuario.getNombre())
                .claim("rol", usuario.getRol().name())
                .build();
        JwsHeader encabezado = JwsHeader.with(MacAlgorithm.HS256).build();
        return codificador.encode(JwtEncoderParameters.from(encabezado, reclamaciones)).getTokenValue();
    }
}
