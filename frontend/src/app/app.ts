import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { AvisosComponent } from './shared/avisos';
import { ConfirmacionComponent } from './shared/confirmacion';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AvisosComponent, ConfirmacionComponent],
  template: `
    <a class="saltar-contenido" href="#contenido">Saltar al contenido</a>

    <header class="barra">
      <div class="barra-interior">
        <a class="marca" [routerLink]="auth.autenticado() ? auth.rutaInicio() : '/servicios'">
          <svg class="marca-icono" viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" fill="#e4002b" />
            <circle cx="14" cy="14" r="9" fill="none" stroke="#fff" stroke-width="2.5" />
            <path d="M14 8.5V14l4 2.5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="square" />
          </svg>
          AgendaWeb
        </a>

        <nav aria-label="Navegación principal">
          <ul class="menu">
            @if (auth.esAdministrador()) {
              <li><a routerLink="/admin/citas" routerLinkActive="activo" ariaCurrentWhenActive="page">Agenda</a></li>
              <li><a routerLink="/admin/servicios" routerLinkActive="activo" ariaCurrentWhenActive="page">Servicios</a></li>
              <li><a routerLink="/admin/prestadores" routerLinkActive="activo" ariaCurrentWhenActive="page">Prestadores</a></li>
              <li><a routerLink="/admin/horarios" routerLinkActive="activo" ariaCurrentWhenActive="page">Horarios</a></li>
            } @else {
              <li><a routerLink="/servicios" routerLinkActive="activo" ariaCurrentWhenActive="page">Servicios</a></li>
              @if (auth.autenticado()) {
                <li><a routerLink="/mis-citas" routerLinkActive="activo" ariaCurrentWhenActive="page">Mis citas</a></li>
              }
            }
          </ul>
        </nav>

        <div class="sesion">
          @if (auth.usuario(); as usuario) {
            <a routerLink="/perfil" class="usuario" routerLinkActive="activo" ariaCurrentWhenActive="page">
              {{ usuario.nombre }}
            </a>
            <button type="button" class="boton boton-secundario boton-pequeno" (click)="auth.cerrarSesion()">
              Cerrar sesión
            </button>
          } @else {
            <a routerLink="/login" class="boton boton-secundario boton-pequeno">Iniciar sesión</a>
            <a routerLink="/registro" class="boton boton-pequeno">Registrarse</a>
          }
        </div>
      </div>
    </header>

    <main id="contenido" class="contenido" tabindex="-1">
      <router-outlet />
    </main>

    <footer class="pie">
      <div class="pie-interior">
        <span>AgendaWeb</span>
        <span>Proyecto académico de Ingeniería de Software I</span>
      </div>
    </footer>

    <app-avisos />
    <app-confirmacion />
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
}
