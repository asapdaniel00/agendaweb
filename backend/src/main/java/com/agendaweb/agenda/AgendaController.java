package com.agendaweb.agenda;

import com.agendaweb.agenda.AgendaDtos.BloqueoRequest;
import com.agendaweb.agenda.AgendaDtos.BloqueoResponse;
import com.agendaweb.agenda.AgendaDtos.HorarioRequest;
import com.agendaweb.agenda.AgendaDtos.HorarioResponse;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AgendaController {

    private final AgendaService servicio;

    public AgendaController(AgendaService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/horarios")
    public List<HorarioResponse> listarHorarios(@RequestParam Long idPrestador) {
        return servicio.listarHorarios(idPrestador);
    }

    @PostMapping("/horarios")
    @ResponseStatus(HttpStatus.CREATED)
    public HorarioResponse crearHorario(@Valid @RequestBody HorarioRequest solicitud) {
        return servicio.crearHorario(solicitud);
    }

    @PutMapping("/horarios/{id}")
    public HorarioResponse actualizarHorario(@PathVariable Long id, @Valid @RequestBody HorarioRequest solicitud) {
        return servicio.actualizarHorario(id, solicitud);
    }

    @DeleteMapping("/horarios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarHorario(@PathVariable Long id) {
        servicio.eliminarHorario(id);
    }

    @GetMapping("/bloqueos")
    public List<BloqueoResponse> listarBloqueos(@RequestParam Long idPrestador,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde) {
        return servicio.listarBloqueos(idPrestador, desde);
    }

    @PostMapping("/bloqueos")
    @ResponseStatus(HttpStatus.CREATED)
    public BloqueoResponse crearBloqueo(@Valid @RequestBody BloqueoRequest solicitud) {
        return servicio.crearBloqueo(solicitud);
    }

    @DeleteMapping("/bloqueos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarBloqueo(@PathVariable Long id) {
        servicio.eliminarBloqueo(id);
    }
}
