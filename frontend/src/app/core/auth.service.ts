import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, Usuario } from './modelos';

const CLAVE_SESION = 'agendaweb.sesion';

interface Sesion {
  token: string;
  usuario: Usuario;
}

function tokenVigente(token: string): boolean {
  try {
    const carga = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof carga.exp === 'number' && carga.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function leerSesion(): Sesion | null {
  const guardada = localStorage.getItem(CLAVE_SESION);
  if (!guardada) {
    return null;
  }
  try {
    const sesion = JSON.parse(guardada) as Sesion;
    if (tokenVigente(sesion.token)) {
      return sesion;
    }
  } catch {
    /* sesión corrupta: se descarta */
  }
  localStorage.removeItem(CLAVE_SESION);
  return null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly sesion = signal<Sesion | null>(leerSesion());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly autenticado = computed(() => this.sesion() !== null);
  readonly esAdministrador = computed(() => this.usuario()?.rol === 'ADMINISTRADOR');
  readonly esCliente = computed(() => this.usuario()?.rol === 'CLIENTE');

  token(): string | null {
    return this.sesion()?.token ?? null;
  }

  iniciarSesion(correo: string, contrasena: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/login', { correo, contrasena })
      .pipe(tap((respuesta) => this.guardar(respuesta)));
  }

  registrar(nombre: string, correo: string, contrasena: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/registro', { nombre, correo, contrasena })
      .pipe(tap((respuesta) => this.guardar(respuesta)));
  }

  actualizarUsuario(usuario: Usuario): void {
    const actual = this.sesion();
    if (actual) {
      this.guardar({ token: actual.token, usuario });
    }
  }

  cerrarSesion(expirada = false): void {
    localStorage.removeItem(CLAVE_SESION);
    this.sesion.set(null);
    this.router.navigate(['/login'], expirada ? { queryParams: { expirada: 1 } } : {});
  }

  rutaInicio(): string {
    return this.esAdministrador() ? '/admin/citas' : '/servicios';
  }

  private guardar(sesion: Sesion): void {
    localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    this.sesion.set(sesion);
  }
}
