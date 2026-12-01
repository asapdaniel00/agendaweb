package com.agendaweb.disponibilidad;

import com.agendaweb.disponibilidad.DisponibilidadService.FranjaDisponible;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DisponibilidadController {

    private final DisponibilidadService servicio;

    public DisponibilidadController(DisponibilidadService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/api/disponibilidad")
    public List<FranjaDisponible> consultar(
            @RequestParam Long idServicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long idPrestador,
            @RequestParam(required = false) Long idCitaExcluida) {
        return servicio.consultar(idServicio, fecha, idPrestador, idCitaExcluida);
    }
}
