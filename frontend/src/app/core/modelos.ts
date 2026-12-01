export type Rol = 'CLIENTE' | 'ADMINISTRADOR';

export type EstadoCita = 'PENDIENTE' | 'CONFIRMADA' | 'COMPLETADA' | 'CANCELADA';

export type DiaSemana = 'LUNES' | 'MARTES' | 'MIERCOLES' | 'JUEVES' | 'VIERNES' | 'SABADO' | 'DOMINGO';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface Servicio {
  id: number;
  nombre: string;
  descripcion: string | null;
  duracionMinutos: number;
  activo: boolean;
}

export interface Prestador {
  id: number;
  nombre: string;
  especialidad: string | null;
  activo: boolean;
}

export interface Franja {
  idPrestador: number;
  nombrePrestador: string;
  horaInicio: string;
  horaFin: string;
}

export interface Cita {
  id: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado: EstadoCita;
  idServicio: number;
  nombreServicio: string;
  duracionMinutos: number;
  idPrestador: number;
  nombrePrestador: string;
  idCliente: number;
  nombreCliente: string;
  correoCliente: string;
  fechaCreacion: string;
  modificable: boolean;
}

export interface RegistroHistorial {
  id: number;
  estadoAnterior: EstadoCita | null;
  estadoNuevo: EstadoCita;
  detalle: string | null;
  nombreUsuario: string;
  fecha: string;
}

export interface Horario {
  id: number;
  idPrestador: number;
  nombrePrestador: string;
  dia: DiaSemana;
  horaInicio: string;
  horaFin: string;
  activo: boolean;
}

export interface Bloqueo {
  id: number;
  idPrestador: number;
  nombrePrestador: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  motivo: string | null;
}

export interface ApiError {
  estado: number;
  mensaje: string;
  errores: Record<string, string>;
}
