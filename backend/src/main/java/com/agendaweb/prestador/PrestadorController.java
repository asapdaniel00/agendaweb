package com.agendaweb.prestador;

import com.agendaweb.prestador.PrestadorDtos.PrestadorRequest;
import com.agendaweb.prestador.PrestadorDtos.PrestadorResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PrestadorController {

    private final PrestadorService servicio;

    public PrestadorController(PrestadorService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/api/prestadores")
    public List<PrestadorResponse> listarActivos() {
        return servicio.listarActivos();
    }

    @GetMapping("/api/admin/prestadores")
    public List<PrestadorResponse> listarTodos() {
        return servicio.listarTodos();
    }

    @PostMapping("/api/admin/prestadores")
    @ResponseStatus(HttpStatus.CREATED)
    public PrestadorResponse crear(@Valid @RequestBody PrestadorRequest solicitud) {
        return servicio.crear(solicitud);
    }

    @PutMapping("/api/admin/prestadores/{id}")
    public PrestadorResponse actualizar(@PathVariable Long id, @Valid @RequestBody PrestadorRequest solicitud) {
        return servicio.actualizar(id, solicitud);
    }
}
