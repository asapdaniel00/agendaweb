package com.agendaweb.servicio;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "servicio")
public class Servicio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_servicio")
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(length = 500)
    private String descripcion;

    @Column(name = "duracion", nullable = false)
    private int duracionMinutos;

    @Column(name = "estado", nullable = false)
    private boolean activo = true;

    protected Servicio() {
    }

    public Servicio(String nombre, String descripcion, int duracionMinutos, boolean activo) {
        actualizar(nombre, descripcion, duracionMinutos, activo);
    }

    public void actualizar(String nombre, String descripcion, int duracionMinutos, boolean activo) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.duracionMinutos = duracionMinutos;
        this.activo = activo;
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public int getDuracionMinutos() {
        return duracionMinutos;
    }

    public boolean isActivo() {
        return activo;
    }
}
