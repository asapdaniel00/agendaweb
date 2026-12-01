package com.agendaweb.compartido.error;

public final class Excepciones {

    private Excepciones() {
    }

    public static class RecursoNoEncontrado extends RuntimeException {
        public RecursoNoEncontrado(String mensaje) {
            super(mensaje);
        }
    }

    public static class ReglaNegocio extends RuntimeException {
        public ReglaNegocio(String mensaje) {
            super(mensaje);
        }
    }

    public static class Conflicto extends RuntimeException {
        public Conflicto(String mensaje) {
            super(mensaje);
        }
    }

    public static class AccesoDenegado extends RuntimeException {
        public AccesoDenegado(String mensaje) {
            super(mensaje);
        }
    }

    public static class CredencialesInvalidas extends RuntimeException {
        public CredencialesInvalidas() {
            super("Correo o contraseña incorrectos");
        }
    }
}
