import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApi } from '../../core/api';
import { erroresDeCampos, mensajeDeError } from '../../core/errores';
import { Servicio } from '../../core/modelos';
import { AvisosService } from '../../shared/avisos';

type Campo = 'nombre' | 'descripcion' | 'duracionMinutos';

@Component({
  selector: 'app-servicios-admin',
  imports: [ReactiveFormsModule],
  template: `
    <header class="encabezado-pagina">
      <h1>Gestión de servicios</h1>
      <p class="texto-suave">Cree, edite o desactive los servicios del catálogo.</p>
    </header>

    <div class="disposicion-admin">
      <section class="tarjeta" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">Catálogo</h2>
        @if (servicios().length === 0) {
          <p class="vacio">Aún no hay servicios.</p>
        } @else {
          <div class="tabla-contenedor">
            <table class="tabla tabla-apilable">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Duración</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (servicio of servicios(); track servicio.id) {
                  <tr [class.fila-inactiva]="!servicio.activo">
                    <td data-etiqueta="Nombre">{{ servicio.nombre }}</td>
                    <td data-etiqueta="Duración">{{ servicio.duracionMinutos }} min</td>
                    <td data-etiqueta="Estado">
                      <span class="insignia" [class.estado-CONFIRMADA]="servicio.activo" [class.estado-CANCELADA]="!servicio.activo">
                        {{ servicio.activo ? 'Activo' : 'Inactivo' }}
                      </span>
                    </td>
                    <td data-etiqueta="Acciones">
                      <div class="acciones-fila">
                        <button type="button" class="boton boton-secundario boton-pequeno" (click)="editar(servicio)">Editar</button>
                        <button type="button" class="boton boton-pequeno" [class.boton-peligro]="servicio.activo"
                                (click)="alternarEstado(servicio)">
                          {{ servicio.activo ? 'Desactivar' : 'Activar' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <section class="tarjeta" aria-labelledby="titulo-formulario">
        <h2 id="titulo-formulario">{{ enEdicion() ? 'Editar servicio' : 'Nuevo servicio' }}</h2>
        <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
          <div class="campo">
            <label for="nombre">Nombre</label>
            <input id="nombre" formControlName="nombre" maxlength="100"
                   [attr.aria-invalid]="!!error('nombre')" aria-describedby="error-nombre" />
            @if (error('nombre'); as mensaje) {
              <small id="error-nombre" class="error-campo">{{ mensaje }}</small>
            }
          </div>
          <div class="campo">
            <label for="descripcion">Descripción</label>
            <textarea id="descripcion" formControlName="descripcion" rows="3" maxlength="500"></textarea>
          </div>
          <div class="campo">
            <label for="duracion">Duración (minutos)</label>
            <input id="duracion" type="number" min="5" max="480" step="5" formControlName="duracionMinutos"
                   [attr.aria-invalid]="!!error('duracionMinutos')" aria-describedby="error-duracion" />
            @if (error('duracionMinutos'); as mensaje) {
              <small id="error-duracion" class="error-campo">{{ mensaje }}</small>
            }
          </div>
          <label class="casilla">
            <input type="checkbox" formControlName="activo" /> Servicio activo (visible para clientes)
          </label>
          <div class="acciones">
            <button type="submit" class="boton" [disabled]="enviando()">{{ enEdicion() ? 'Guardar cambios' : 'Crear servicio' }}</button>
            @if (enEdicion()) {
              <button type="button" class="boton boton-secundario" (click)="nuevo()">Cancelar edición</button>
            }
          </div>
        </form>
      </section>
    </div>
  `,
})
export class ServiciosAdminPage {
  private readonly api = inject(AdminApi);
  private readonly avisos = inject(AvisosService);

  protected readonly servicios = signal<Servicio[]>([]);
  protected readonly enEdicion = signal<Servicio | null>(null);
  protected readonly enviando = signal(false);
  protected readonly intentoEnvio = signal(false);
  protected readonly erroresServidor = signal<Record<string, string>>({});

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    descripcion: ['', Validators.maxLength(500)],
    duracionMinutos: [30, [Validators.required, Validators.min(5), Validators.max(480)]],
    activo: [true],
  });

  constructor() {
    this.cargar();
  }

  protected error(campo: Campo): string | null {
    const servidor = this.erroresServidor()[campo];
    if (servidor) {
      return servidor;
    }
    const control = this.formulario.controls[campo];
    if (!(control.touched || this.intentoEnvio()) || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }
    if (control.hasError('min') || control.hasError('max')) {
      return 'La duración debe estar entre 5 y 480 minutos.';
    }
    return 'Valor inválido.';
  }

  protected editar(servicio: Servicio): void {
    this.enEdicion.set(servicio);
    this.formulario.setValue({
      nombre: servicio.nombre,
      descripcion: servicio.descripcion ?? '',
      duracionMinutos: servicio.duracionMinutos,
      activo: servicio.activo,
    });
    document.getElementById('nombre')?.focus();
  }

  protected nuevo(): void {
    this.enEdicion.set(null);
    this.intentoEnvio.set(false);
    this.erroresServidor.set({});
    this.formulario.reset();
  }

  protected guardar(): void {
    this.intentoEnvio.set(true);
    this.erroresServidor.set({});
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valores = this.formulario.getRawValue();
    const datos = { ...valores, descripcion: valores.descripcion || null };
    const actual = this.enEdicion();
    const solicitud = actual ? this.api.actualizarServicio(actual.id, datos) : this.api.crearServicio(datos);
    this.enviando.set(true);
    solicitud.subscribe({
      next: () => {
        this.avisos.exito(actual ? 'Servicio actualizado.' : 'Servicio creado.');
        this.enviando.set(false);
        this.nuevo();
        this.cargar();
      },
      error: (e) => {
        this.erroresServidor.set(erroresDeCampos(e));
        this.avisos.error(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }

  protected alternarEstado(servicio: Servicio): void {
    this.api
      .actualizarServicio(servicio.id, {
        nombre: servicio.nombre,
        descripcion: servicio.descripcion,
        duracionMinutos: servicio.duracionMinutos,
        activo: !servicio.activo,
      })
      .subscribe({
        next: (actualizado) => {
          this.servicios.update((lista) => lista.map((s) => (s.id === actualizado.id ? actualizado : s)));
          this.avisos.exito(actualizado.activo ? 'Servicio activado.' : 'Servicio desactivado.');
        },
        error: (e) => this.avisos.error(mensajeDeError(e)),
      });
  }

  private cargar(): void {
    this.api.servicios().subscribe({
      next: (lista) => this.servicios.set(lista),
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }
}
