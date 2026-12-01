import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  Bloqueo,
  Cita,
  DiaSemana,
  EstadoCita,
  Franja,
  Horario,
  Prestador,
  RegistroHistorial,
  Servicio,
  Usuario,
} from './modelos';

function parametros(valores: Record<string, string | number | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [clave, valor] of Object.entries(valores)) {
    if (valor !== null && valor !== undefined && valor !== '') {
      params = params.set(clave, String(valor));
    }
  }
  return params;
}

export interface ServicioPayload {
  nombre: string;
  descripcion: string | null;
  duracionMinutos: number;
  activo: boolean;
}

export interface PrestadorPayload {
  nombre: string;
  especialidad: string | null;
  activo: boolean;
}

export interface HorarioPayload {
  idPrestador: number;
  dia: DiaSemana;
  horaInicio: string;
  horaFin: string;
  activo: boolean;
}

export interface BloqueoPayload {
  idPrestador: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  motivo: string | null;
}

export interface PerfilPayload {
  nombre: string;
  correo: string;
  contrasenaActual: string | null;
  contrasenaNueva: string | null;
}

@Injectable({ providedIn: 'root' })
export class CatalogoApi {
  private readonly http = inject(HttpClient);

  serviciosActivos() {
    return this.http.get<Servicio[]>('/api/servicios');
  }

  prestadoresActivos() {
    return this.http.get<Prestador[]>('/api/prestadores');
  }

  disponibilidad(idServicio: number, fecha: string, idPrestador?: number | null, idCitaExcluida?: number | null) {
    return this.http.get<Franja[]>('/api/disponibilidad', {
      params: parametros({ idServicio, fecha, idPrestador, idCitaExcluida }),
    });
  }
}

@Injectable({ providedIn: 'root' })
export class CitasApi {
  private readonly http = inject(HttpClient);

  crear(idServicio: number, idPrestador: number, fecha: string, horaInicio: string) {
    return this.http.post<Cita>('/api/citas', { idServicio, idPrestador, fecha, horaInicio });
  }

  misCitas() {
    return this.http.get<Cita[]>('/api/citas/mias');
  }

  reprogramar(idCita: number, idPrestador: number, fecha: string, horaInicio: string) {
    return this.http.put<Cita>(`/api/citas/${idCita}/reprogramar`, { idPrestador, fecha, horaInicio });
  }

  cancelar(idCita: number) {
    return this.http.put<Cita>(`/api/citas/${idCita}/cancelar`, {});
  }

  historial(idCita: number) {
    return this.http.get<RegistroHistorial[]>(`/api/citas/${idCita}/historial`);
  }
}

@Injectable({ providedIn: 'root' })
export class UsuarioApi {
  private readonly http = inject(HttpClient);

  perfil() {
    return this.http.get<Usuario>('/api/usuarios/me');
  }

  actualizarPerfil(datos: PerfilPayload) {
    return this.http.put<Usuario>('/api/usuarios/me', datos);
  }
}

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);

  citas(filtros: { desde?: string; hasta?: string; estado?: EstadoCita | ''; idPrestador?: number | null }) {
    return this.http.get<Cita[]>('/api/admin/citas', { params: parametros(filtros) });
  }

  cambiarEstadoCita(idCita: number, estado: EstadoCita) {
    return this.http.put<Cita>(`/api/admin/citas/${idCita}/estado`, { estado });
  }

  servicios() {
    return this.http.get<Servicio[]>('/api/admin/servicios');
  }

  crearServicio(datos: ServicioPayload) {
    return this.http.post<Servicio>('/api/admin/servicios', datos);
  }

  actualizarServicio(id: number, datos: ServicioPayload) {
    return this.http.put<Servicio>(`/api/admin/servicios/${id}`, datos);
  }

  prestadores() {
    return this.http.get<Prestador[]>('/api/admin/prestadores');
  }

  crearPrestador(datos: PrestadorPayload) {
    return this.http.post<Prestador>('/api/admin/prestadores', datos);
  }

  actualizarPrestador(id: number, datos: PrestadorPayload) {
    return this.http.put<Prestador>(`/api/admin/prestadores/${id}`, datos);
  }

  horarios(idPrestador: number) {
    return this.http.get<Horario[]>('/api/admin/horarios', { params: parametros({ idPrestador }) });
  }

  crearHorario(datos: HorarioPayload) {
    return this.http.post<Horario>('/api/admin/horarios', datos);
  }

  actualizarHorario(id: number, datos: HorarioPayload) {
    return this.http.put<Horario>(`/api/admin/horarios/${id}`, datos);
  }

  eliminarHorario(id: number) {
    return this.http.delete<void>(`/api/admin/horarios/${id}`);
  }

  bloqueos(idPrestador: number) {
    return this.http.get<Bloqueo[]>('/api/admin/bloqueos', { params: parametros({ idPrestador }) });
  }

  crearBloqueo(datos: BloqueoPayload) {
    return this.http.post<Bloqueo>('/api/admin/bloqueos', datos);
  }

  eliminarBloqueo(id: number) {
    return this.http.delete<void>(`/api/admin/bloqueos/${id}`);
  }
}
