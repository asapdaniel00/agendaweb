package com.agendaweb.prestador;

import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.prestador.PrestadorDtos.PrestadorRequest;
import com.agendaweb.prestador.PrestadorDtos.PrestadorResponse;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PrestadorService {

    private static final Logger log = LoggerFactory.getLogger(PrestadorService.class);

    private final PrestadorRepository prestadores;

    public PrestadorService(PrestadorRepository prestadores) {
        this.prestadores = prestadores;
    }

    @Transactional(readOnly = true)
    public List<PrestadorResponse> listarActivos() {
        return prestadores.findByActivoTrueOrderByNombreAsc().stream().map(PrestadorResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public List<PrestadorResponse> listarTodos() {
        return prestadores.findAllByOrderByNombreAsc().stream().map(PrestadorResponse::de).toList();
    }

    @Transactional
    public PrestadorResponse crear(PrestadorRequest solicitud) {
        Prestador prestador = prestadores.save(
                new Prestador(solicitud.nombre().trim(), limpiar(solicitud.especialidad()), solicitud.activo()));
        log.info("Prestador creado id={}", prestador.getId());
        return PrestadorResponse.de(prestador);
    }

    @Transactional
    public PrestadorResponse actualizar(Long id, PrestadorRequest solicitud) {
        Prestador prestador = buscar(id);
        prestador.actualizar(solicitud.nombre().trim(), limpiar(solicitud.especialidad()), solicitud.activo());
        log.info("Prestador actualizado id={} activo={}", id, solicitud.activo());
        return PrestadorResponse.de(prestador);
    }

    @Transactional(readOnly = true)
    public Prestador buscar(Long id) {
        return prestadores.findById(id)
                .orElseThrow(() -> new Excepciones.RecursoNoEncontrado("Prestador no encontrado"));
    }

    @Transactional
    public Prestador bloquearActivoParaReserva(Long id) {
        Prestador prestador = prestadores.bloquearParaReserva(id)
                .orElseThrow(() -> new Excepciones.RecursoNoEncontrado("Prestador no encontrado"));
        if (!prestador.isActivo()) {
            throw new Excepciones.ReglaNegocio("El prestador seleccionado no está disponible");
        }
        return prestador;
    }

    private String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
