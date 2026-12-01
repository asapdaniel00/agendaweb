package com.agendaweb.cita;

import com.agendaweb.cita.CitaDtos.CambiarEstadoRequest;
import com.agendaweb.cita.CitaDtos.CitaResponse;
import com.agendaweb.cita.CitaDtos.CrearCitaRequest;
import com.agendaweb.cita.CitaDtos.HistorialResponse;
import com.agendaweb.cita.CitaDtos.ReprogramarCitaRequest;
import com.agendaweb.compartido.seguridad.UsuarioAutenticado;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CitaController {

    private final CitaService servicio;

    public CitaController(CitaService servicio) {
        this.servicio = servicio;
    }

    @PostMapping("/api/citas")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CLIENTE')")
    public CitaResponse crear(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CrearCitaRequest solicitud) {
        return servicio.crear(UsuarioAutenticado.desde(jwt), solicitud);
    }

    @GetMapping("/api/citas/mias")
    public List<CitaResponse> misCitas(@AuthenticationPrincipal Jwt jwt) {
        return servicio.misCitas(UsuarioAutenticado.desde(jwt));
    }

    @PutMapping("/api/citas/{id}/reprogramar")
    public CitaResponse reprogramar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @Valid @RequestBody ReprogramarCitaRequest solicitud) {
        return servicio.reprogramar(UsuarioAutenticado.desde(jwt), id, solicitud);
    }

    @PutMapping("/api/citas/{id}/cancelar")
    public CitaResponse cancelar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return servicio.cancelar(UsuarioAutenticado.desde(jwt), id);
    }

    @GetMapping("/api/citas/{id}/historial")
    public List<HistorialResponse> historial(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return servicio.historial(UsuarioAutenticado.desde(jwt), id);
    }

    @GetMapping("/api/admin/citas")
    public List<CitaResponse> agendaGeneral(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) EstadoCita estado,
            @RequestParam(required = false) Long idPrestador) {
        return servicio.buscarParaAdministracion(desde, hasta, estado, idPrestador);
    }

    @PutMapping("/api/admin/citas/{id}/estado")
    public CitaResponse actualizarEstado(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @Valid @RequestBody CambiarEstadoRequest solicitud) {
        return servicio.actualizarEstado(UsuarioAutenticado.desde(jwt), id, solicitud.estado());
    }
}
