package com.agendaweb.cita;

import com.agendaweb.compartido.error.Excepciones;
import com.agendaweb.prestador.Prestador;
import com.agendaweb.servicio.Servicio;
import com.agendaweb.usuario.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "cita")
public class Cita {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_cita")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_servicio", nullable = false)
    private Servicio servicio;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_prestador", nullable = false)
    private Prestador prestador;

    @Column(nullable = false)
    private LocalDate fecha;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    @Column(name = "hora_fin", nullable = false)
    private LocalTime horaFin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private EstadoCita estado;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;

    protected Cita() {
    }

    public Cita(Usuario usuario, Servicio servicio, Prestador prestador, LocalDate fecha, LocalTime horaInicio,
            LocalTime horaFin, LocalDateTime fechaCreacion) {
        this.usuario = usuario;
        this.servicio = servicio;
        this.prestador = prestador;
        this.fecha = fecha;
        this.horaInicio = horaInicio;
        this.horaFin = horaFin;
        this.estado = EstadoCita.PENDIENTE;
        this.fechaCreacion = fechaCreacion;
    }

    public void reprogramar(Prestador nuevoPrestador, LocalDate nuevaFecha, LocalTime nuevoInicio,
            LocalTime nuevoFin) {
        exigirActiva("reprogramar");
        this.prestador = nuevoPrestador;
        this.fecha = nuevaFecha;
        this.horaInicio = nuevoInicio;
        this.horaFin = nuevoFin;
        this.estado = EstadoCita.PENDIENTE;
    }

    public void cambiarEstado(EstadoCita nuevo) {
        if (!estado.puedeCambiarA(nuevo)) {
            throw new Excepciones.ReglaNegocio(
                    "No se puede cambiar una cita de " + estado + " a " + nuevo);
        }
        this.estado = nuevo;
    }

    public boolean perteneceA(Long idUsuario) {
        return usuario.getId().equals(idUsuario);
    }

    public LocalDateTime inicio() {
        return LocalDateTime.of(fecha, horaInicio);
    }

    private void exigirActiva(String accion) {
        if (!estado.esActivo()) {
            throw new Excepciones.ReglaNegocio(
                    "No se puede " + accion + " una cita en estado " + estado);
        }
    }

    public Long getId() {
        return id;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public Servicio getServicio() {
        return servicio;
    }

    public Prestador getPrestador() {
        return prestador;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public LocalTime getHoraInicio() {
        return horaInicio;
    }

    public LocalTime getHoraFin() {
        return horaFin;
    }

    public EstadoCita getEstado() {
        return estado;
    }

    public LocalDateTime getFechaCreacion() {
        return fechaCreacion;
    }
}
