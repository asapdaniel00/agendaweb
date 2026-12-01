package com.agendaweb;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@Import(AgendaWebApiTest.RelojFijo.class)
class AgendaWebApiTest {

    private static final String LUNES = "2030-01-07";
    private static final ZoneId ZONA = ZoneId.of("America/Bogota");

    @TestConfiguration
    static class RelojFijo {
        @Bean
        @Primary
        Clock relojFijo() {
            return Clock.fixed(LocalDateTime.parse(LUNES + "T07:00").atZone(ZONA).toInstant(), ZONA);
        }
    }

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper json;
    @Autowired
    private UsuarioRepository usuarios;
    @Autowired
    private ServicioRepository servicios;
    @Autowired
    private PrestadorRepository prestadores;
    @Autowired
    private HorarioRepository horarios;
    @Autowired
    private PasswordEncoder codificador;

    private Long idServicio;
    private Long idPrestador;
    private String tokenAdmin;
    private String tokenAna;
    private String tokenBeto;

    @BeforeEach
    void preparar() throws Exception {
        usuarios.save(new Usuario("Admin", "admin@test.com", codificador.encode("Admin1234"), Rol.ADMINISTRADOR));
        usuarios.save(new Usuario("Ana", "ana@test.com", codificador.encode("Clave1234"), Rol.CLIENTE));
        usuarios.save(new Usuario("Beto", "beto@test.com", codificador.encode("Clave1234"), Rol.CLIENTE));
        idServicio = servicios.save(new Servicio("Corte", "Corte de cabello", 30, true)).getId();
        Prestador prestador = prestadores.save(new Prestador("Laura", "Estilista", true));
        idPrestador = prestador.getId();
        horarios.save(new Horario(prestador, DiaSemana.LUNES, LocalTime.of(8, 0), LocalTime.of(10, 0), true));

        tokenAdmin = iniciarSesion("admin@test.com", "Admin1234");
        tokenAna = iniciarSesion("ana@test.com", "Clave1234");
        tokenBeto = iniciarSesion("beto@test.com", "Clave1234");
    }

    @Test
    void registroRechazaCorreoDuplicadoYDatosInvalidos() throws Exception {
        enviar(post("/api/auth/registro"), null,
                "{\"nombre\":\"Ana 2\",\"correo\":\"ANA@test.com\",\"contrasena\":\"Clave1234\"}")
                .andExpect(status().isConflict());

        enviar(post("/api/auth/registro"), null, "{\"nombre\":\"\",\"correo\":\"no-es-correo\",\"contrasena\":\"123\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").exists())
                .andExpect(jsonPath("$.errores.correo").exists())
                .andExpect(jsonPath("$.errores.contrasena").exists());
    }

    @Test
    void loginInvalidoDevuelve401() throws Exception {
        enviar(post("/api/auth/login"), null, "{\"correo\":\"ana@test.com\",\"contrasena\":\"incorrecta1\"}")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensaje").value("Correo o contraseña incorrectos"));
    }

    @Test
    void permisosSeVerificanEnElServidor() throws Exception {
        mvc.perform(get("/api/citas/mias")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/citas").header("Authorization", "Bearer " + tokenAna))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/citas").header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk());
    }

    @Test
    void disponibilidadMuestraFranjasLibresSegunDuracion() throws Exception {
        mvc.perform(get("/api/disponibilidad").param("idServicio", idServicio.toString()).param("fecha", LUNES))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].horaInicio").value("08:00:00"));
    }

    @Test
    void noSePermitenCitasSuperpuestas() throws Exception {
        reservar(tokenAna, "08:00").andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("PENDIENTE"))
                .andExpect(jsonPath("$.horaFin").value("08:30:00"));

        reservar(tokenBeto, "08:00").andExpect(status().isConflict());
        reservar(tokenBeto, "08:15").andExpect(status().isConflict());
        reservar(tokenBeto, "08:30").andExpect(status().isCreated());
    }

    @Test
    void soloSeReservaDentroDelHorarioYEnElFuturo() throws Exception {
        reservar(tokenAna, "11:00").andExpect(status().isBadRequest());
        enviar(post("/api/citas"), tokenAna, cuerpoReserva("2030-01-06", "08:00"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("Solo se pueden reservar fechas y horas futuras"));
    }

    @Test
    void soloElPropietarioPuedeCancelarYAlCancelarSeLiberaLaFranja() throws Exception {
        Long idCita = idDe(reservar(tokenAna, "08:00"));

        enviar(put("/api/citas/" + idCita + "/cancelar"), tokenBeto, null).andExpect(status().isForbidden());
        enviar(put("/api/citas/" + idCita + "/cancelar"), tokenAna, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CANCELADA"));

        reservar(tokenBeto, "08:00").andExpect(status().isCreated());
        enviar(put("/api/citas/" + idCita + "/reprogramar"), tokenAna, "{\"fecha\":\"" + LUNES
                + "\",\"horaInicio\":\"09:00\"}").andExpect(status().isBadRequest());
    }

    @Test
    void reprogramarVerificaElNuevoHorario() throws Exception {
        Long idCita = idDe(reservar(tokenAna, "08:00"));
        reservar(tokenBeto, "09:00").andExpect(status().isCreated());

        enviar(put("/api/citas/" + idCita + "/reprogramar"), tokenAna,
                "{\"fecha\":\"" + LUNES + "\",\"horaInicio\":\"09:00\"}").andExpect(status().isConflict());
        enviar(put("/api/citas/" + idCita + "/reprogramar"), tokenAna,
                "{\"fecha\":\"" + LUNES + "\",\"horaInicio\":\"08:30\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.horaInicio").value("08:30:00"));
    }

    @Test
    void administradorSoloAplicaTransicionesValidasYQuedaHistorial() throws Exception {
        Long idCita = idDe(reservar(tokenAna, "08:00"));
        String ruta = "/api/admin/citas/" + idCita + "/estado";

        enviar(put(ruta), tokenAdmin, "{\"estado\":\"COMPLETADA\"}").andExpect(status().isBadRequest());
        enviar(put(ruta), tokenAdmin, "{\"estado\":\"CONFIRMADA\"}").andExpect(status().isOk());
        enviar(put(ruta), tokenAdmin, "{\"estado\":\"COMPLETADA\"}").andExpect(status().isOk());
        enviar(put(ruta), tokenAna, "{\"estado\":\"CANCELADA\"}").andExpect(status().isForbidden());

        mvc.perform(get("/api/citas/" + idCita + "/historial").header("Authorization", "Bearer " + tokenAna))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[2].estadoNuevo").value("COMPLETADA"));
    }

    @Test
    void bloqueoQuitaFranjasDeLaDisponibilidad() throws Exception {
        enviar(post("/api/admin/bloqueos"), tokenAdmin, "{\"idPrestador\":" + idPrestador + ",\"fecha\":\"" + LUNES
                + "\",\"horaInicio\":\"08:00\",\"horaFin\":\"09:00\",\"motivo\":\"Capacitación\"}")
                .andExpect(status().isCreated());

        mvc.perform(get("/api/disponibilidad").param("idServicio", idServicio.toString()).param("fecha", LUNES))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].horaInicio").value("09:00:00"));
        reservar(tokenAna, "08:00").andExpect(status().isConflict());
    }

    @Test
    void clienteSoloVeSusPropiasCitas() throws Exception {
        reservar(tokenAna, "08:00").andExpect(status().isCreated());
        reservar(tokenBeto, "09:00").andExpect(status().isCreated());

        mvc.perform(get("/api/citas/mias").header("Authorization", "Bearer " + tokenAna))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nombreCliente").value("Ana"));
    }

    private ResultActions reservar(String token, String hora) throws Exception {
        return enviar(post("/api/citas"), token, cuerpoReserva(LUNES, hora));
    }

    private String cuerpoReserva(String fecha, String hora) {
        return "{\"idServicio\":" + idServicio + ",\"idPrestador\":" + idPrestador + ",\"fecha\":\"" + fecha
                + "\",\"horaInicio\":\"" + hora + "\"}";
    }

    private ResultActions enviar(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder solicitud,
            String token, String cuerpo) throws Exception {
        if (token != null) {
            solicitud.header("Authorization", "Bearer " + token);
        }
        if (cuerpo != null) {
            solicitud.contentType(MediaType.APPLICATION_JSON).content(cuerpo);
        }
        return mvc.perform(solicitud);
    }

    private String iniciarSesion(String correo, String contrasena) throws Exception {
        String respuesta = enviar(post("/api/auth/login"), null,
                "{\"correo\":\"" + correo + "\",\"contrasena\":\"" + contrasena + "\"}")
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(respuesta).get("token").asText();
    }

    private Long idDe(ResultActions resultado) throws Exception {
        JsonNode nodo = json.readTree(resultado.andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        return nodo.get("id").asLong();
    }
}
