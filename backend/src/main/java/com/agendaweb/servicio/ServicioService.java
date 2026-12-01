package com.agendaweb.servicio;

import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.servicio.ServicioDtos.ServicioRequest;
import com.agendaweb.servicio.ServicioDtos.ServicioResponse;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServicioService {

    private static final Logger log = LoggerFactory.getLogger(ServicioService.class);

    private final ServicioRepository servicios;

    public ServicioService(ServicioRepository servicios) {
        this.servicios = servicios;
    }

    @Transactional(readOnly = true)
    public List<ServicioResponse> listarActivos() {
        return servicios.findByActivoTrueOrderByNombreAsc().stream().map(ServicioResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public List<ServicioResponse> listarTodos() {
        return servicios.findAllByOrderByNombreAsc().stream().map(ServicioResponse::de).toList();
    }

    @Transactional
    public ServicioResponse crear(ServicioRequest solicitud) {
        Servicio servicio = servicios.save(new Servicio(solicitud.nombre().trim(), limpiar(solicitud.descripcion()),
                solicitud.duracionMinutos(), solicitud.activo()));
        log.info("Servicio creado id={}", servicio.getId());
        return ServicioResponse.de(servicio);
    }

    @Transactional
    public ServicioResponse actualizar(Long id, ServicioRequest solicitud) {
        Servicio servicio = buscar(id);
        servicio.actualizar(solicitud.nombre().trim(), limpiar(solicitud.descripcion()),
                solicitud.duracionMinutos(), solicitud.activo());
        log.info("Servicio actualizado id={} activo={}", id, solicitud.activo());
        return ServicioResponse.de(servicio);
    }

    @Transactional(readOnly = true)
    public Servicio buscar(Long id) {
        return servicios.findById(id)
                .orElseThrow(() -> new Excepciones.RecursoNoEncontrado("Servicio no encontrado"));
    }

    @Transactional(readOnly = true)
    public Servicio buscarActivo(Long id) {
        Servicio servicio = buscar(id);
        if (!servicio.isActivo()) {
            throw new Excepciones.ReglaNegocio("El servicio seleccionado no está disponible");
        }
        return servicio;
    }

    private String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
