import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogoApi } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { mensajeDeError } from '../../core/errores';
import { Servicio } from '../../core/modelos';

@Component({
  selector: 'app-servicios',
  imports: [RouterLink],
  template: `
    <header class="encabezado-pagina encabezado-con-accion">
      <div>
        <h1>Servicios</h1>
        <p class="texto-suave">Elija un servicio para ver los horarios libres y reservar su cita.</p>
      </div>
      @if (!auth.autenticado()) {
        <p class="texto-suave">Para reservar necesita <a routerLink="/login">iniciar sesión</a>.</p>
      }
    </header>

    @if (cargando()) {
      <p class="texto-suave" role="status">Cargando servicios…</p>
    } @else if (error()) {
      <p class="mensaje-error" role="alert">{{ error() }}</p>
    } @else if (servicios().length === 0) {
      <p class="vacio">Por ahora no hay servicios disponibles.</p>
    } @else {
      <ul class="horario" role="list">
        @for (servicio of servicios(); track servicio.id) {
          <li class="horario-fila">
            <p class="horario-duracion" [attr.aria-label]="servicio.duracionMinutos + ' minutos'">
              <span class="numeral" aria-hidden="true">{{ servicio.duracionMinutos }}</span>
              <span class="periodo" aria-hidden="true">min</span>
            </p>
            <div class="horario-texto">
              <h2>{{ servicio.nombre }}</h2>
              <p>{{ servicio.descripcion || 'Sin descripción.' }}</p>
            </div>
            @if (auth.esAdministrador()) {
              <a class="boton boton-secundario" routerLink="/admin/servicios">Editar</a>
            } @else {
              <a class="boton" [routerLink]="['/reservar', servicio.id]"
                 [attr.aria-label]="'Reservar ' + servicio.nombre">Reservar</a>
            }
          </li>
        }
      </ul>
    }
  `,
})
export class ServiciosPage {
  protected readonly auth = inject(AuthService);
  protected readonly servicios = signal<Servicio[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(CatalogoApi).serviciosActivos().subscribe({
      next: (lista) => {
        this.servicios.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.cargando.set(false);
      },
    });
  }
}
