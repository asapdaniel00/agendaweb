package com.agendaweb.servicio;

import com.agendaweb.servicio.ServicioDtos.ServicioRequest;
import com.agendaweb.servicio.ServicioDtos.ServicioResponse;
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
public class ServicioController {

    private final ServicioService servicio;

    public ServicioController(ServicioService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/api/servicios")
    public List<ServicioResponse> listarActivos() {
        return servicio.listarActivos();
    }

    @GetMapping("/api/admin/servicios")
    public List<ServicioResponse> listarTodos() {
        return servicio.listarTodos();
    }

    @PostMapping("/api/admin/servicios")
    @ResponseStatus(HttpStatus.CREATED)
    public ServicioResponse crear(@Valid @RequestBody ServicioRequest solicitud) {
        return servicio.crear(solicitud);
    }

    @PutMapping("/api/admin/servicios/{id}")
    public ServicioResponse actualizar(@PathVariable Long id, @Valid @RequestBody ServicioRequest solicitud) {
        return servicio.actualizar(id, solicitud);
    }
}
