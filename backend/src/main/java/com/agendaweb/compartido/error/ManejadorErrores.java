package com.agendaweb.compartido.error;

import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class ManejadorErrores {

    private static final Logger log = LoggerFactory.getLogger(ManejadorErrores.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> validacion(MethodArgumentNotValidException excepcion) {
        Map<String, String> errores = new LinkedHashMap<>();
        excepcion.getBindingResult().getFieldErrors()
                .forEach(error -> errores.putIfAbsent(error.getField(), error.getDefaultMessage()));
        excepcion.getBindingResult().getGlobalErrors()
                .forEach(error -> errores.putIfAbsent(error.getObjectName(), error.getDefaultMessage()));
        return responder(ApiError.conErrores(HttpStatus.BAD_REQUEST, "Hay datos inválidos en la solicitud", errores));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    public ResponseEntity<ApiError> solicitudMalFormada(Exception excepcion) {
        return responder(ApiError.de(HttpStatus.BAD_REQUEST, "La solicitud tiene un formato inválido"));
    }

    @ExceptionHandler(Excepciones.ReglaNegocio.class)
    public ResponseEntity<ApiError> reglaNegocio(Excepciones.ReglaNegocio excepcion) {
        return responder(ApiError.de(HttpStatus.BAD_REQUEST, excepcion.getMessage()));
    }

    @ExceptionHandler(Excepciones.RecursoNoEncontrado.class)
    public ResponseEntity<ApiError> noEncontrado(Excepciones.RecursoNoEncontrado excepcion) {
        return responder(ApiError.de(HttpStatus.NOT_FOUND, excepcion.getMessage()));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiError> rutaNoEncontrada(NoResourceFoundException excepcion) {
        return responder(ApiError.de(HttpStatus.NOT_FOUND, "Recurso no encontrado"));
    }

    @ExceptionHandler(Excepciones.Conflicto.class)
    public ResponseEntity<ApiError> conflicto(Excepciones.Conflicto excepcion) {
        return responder(ApiError.de(HttpStatus.CONFLICT, excepcion.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> integridad(DataIntegrityViolationException excepcion) {
        log.warn("Violación de integridad de datos: {}", excepcion.getMostSpecificCause().getMessage());
        return responder(ApiError.de(HttpStatus.CONFLICT,
                "La operación entra en conflicto con datos existentes. Verifique el horario e intente de nuevo"));
    }

    @ExceptionHandler({Excepciones.AccesoDenegado.class, AccessDeniedException.class})
    public ResponseEntity<ApiError> accesoDenegado(RuntimeException excepcion) {
        String mensaje = excepcion instanceof Excepciones.AccesoDenegado
                ? excepcion.getMessage()
                : "No tiene permisos para realizar esta operación";
        return responder(ApiError.de(HttpStatus.FORBIDDEN, mensaje));
    }

    @ExceptionHandler(Excepciones.CredencialesInvalidas.class)
    public ResponseEntity<ApiError> credenciales(Excepciones.CredencialesInvalidas excepcion) {
        return responder(ApiError.de(HttpStatus.UNAUTHORIZED, excepcion.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> inesperado(Exception excepcion) {
        log.error("Error inesperado", excepcion);
        return responder(ApiError.de(HttpStatus.INTERNAL_SERVER_ERROR,
                "Ocurrió un error inesperado. Intente nuevamente"));
    }

    private ResponseEntity<ApiError> responder(ApiError error) {
        return ResponseEntity.status(error.estado()).body(error);
    }
}
