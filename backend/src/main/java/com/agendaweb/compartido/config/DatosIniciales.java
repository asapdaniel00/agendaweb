package com.agendaweb.compartido.config;

import com.agendaweb.agenda.DiaSemana;
import com.agendaweb.agenda.Horario;
import com.agendaweb.agenda.HorarioRepository;
import com.agendaweb.prestador.Prestador;
import com.agendaweb.prestador.PrestadorRepository;
import com.agendaweb.servicio.Servicio;
import com.agendaweb.servicio.ServicioRepository;
import com.agendaweb.usuario.Rol;
import com.agendaweb.usuario.Usuario;
import com.agendaweb.usuario.UsuarioRepository;
import java.time.LocalTime;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DatosIniciales implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatosIniciales.class);

    private final AgendaWebProperties propiedades;
    private final UsuarioRepository usuarios;
    private final ServicioRepository servicios;
    private final PrestadorRepository prestadores;
    private final HorarioRepository horarios;
    private final PasswordEncoder codificador;

    public DatosIniciales(AgendaWebProperties propiedades, UsuarioRepository usuarios, ServicioRepository servicios,
            PrestadorRepository prestadores, HorarioRepository horarios, PasswordEncoder codificador) {
        this.propiedades = propiedades;
        this.usuarios = usuarios;
        this.servicios = servicios;
        this.prestadores = prestadores;
        this.horarios = horarios;
        this.codificador = codificador;
    }

    @Override
    @Transactional
    public void run(String... argumentos) {
        if (!propiedades.datosIniciales() || usuarios.count() > 0) {
            return;
        }
        usuarios.save(new Usuario("Administrador AgendaWeb", "admin@agendaweb.com",
                codificador.encode("Admin1234"), Rol.ADMINISTRADOR));
        usuarios.save(new Usuario("Cliente Demo", "cliente@agendaweb.com",
                codificador.encode("Cliente1234"), Rol.CLIENTE));

        servicios.saveAll(List.of(
                new Servicio("Corte de cabello", "Corte clásico o moderno con lavado incluido.", 30, true),
                new Servicio("Asesoría académica", "Sesión personalizada de orientación y resolución de dudas.",
                        60, true),
                new Servicio("Manicure", "Limpieza, limado y esmaltado de uñas.", 45, true),
                new Servicio("Arreglo de barba", "Perfilado y arreglo de barba con toalla caliente.", 20, false)));

        Prestador laura = prestadores.save(new Prestador("Laura Gómez", "Estilista", true));
        Prestador carlos = prestadores.save(new Prestador("Carlos Pérez", "Asesor académico", true));

        for (Prestador prestador : List.of(laura, carlos)) {
            for (DiaSemana dia : List.of(DiaSemana.LUNES, DiaSemana.MARTES, DiaSemana.MIERCOLES,
                    DiaSemana.JUEVES, DiaSemana.VIERNES)) {
                horarios.save(new Horario(prestador, dia, LocalTime.of(8, 0), LocalTime.of(12, 0), true));
                horarios.save(new Horario(prestador, dia, LocalTime.of(14, 0), LocalTime.of(18, 0), true));
            }
        }
        horarios.save(new Horario(laura, DiaSemana.SABADO, LocalTime.of(9, 0), LocalTime.of(13, 0), true));
        log.info("Datos iniciales cargados: admin@agendaweb.com / Admin1234 y cliente@agendaweb.com / Cliente1234");
    }
}
