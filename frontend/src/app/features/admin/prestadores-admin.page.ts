import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApi } from '../../core/api';
import { erroresDeCampos, mensajeDeError } from '../../core/errores';
import { Prestador } from '../../core/modelos';
import { AvisosService } from '../../shared/avisos';

@Component({
  selector: 'app-prestadores-admin',
  imports: [ReactiveFormsModule],
  template: `
    <header class="encabezado-pagina">
      <h1>Gestión de prestadores</h1>
      <p class="texto-suave">Personas o recursos que atienden las citas.</p>
    </header>

    <div class="disposicion-admin">
      <section class="tarjeta" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">Prestadores</h2>
        @if (prestadores().length === 0) {
          <p class="vacio">Aún no hay prestadores.</p>
        } @else {
          <div class="tabla-contenedor">
            <table class="tabla tabla-apilable">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Especialidad</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (prestador of prestadores(); track prestador.id) {
                  <tr [class.fila-inactiva]="!prestador.activo">
                    <td data-etiqueta="Nombre">{{ prestador.nombre }}</td>
                    <td data-etiqueta="Especialidad">{{ prestador.especialidad || '—' }}</td>
                    <td data-etiqueta="Estado">
                      <span class="insignia" [class.estado-CONFIRMADA]="prestador.activo" [class.estado-CANCELADA]="!prestador.activo">
                        {{ prestador.activo ? 'Activo' : 'Inactivo' }}
                      </span>
                    </td>
                    <td data-etiqueta="Acciones">
                      <div class="acciones-fila">
                        <button type="button" class="boton boton-secundario boton-pequeno" (click)="editar(prestador)">Editar</button>
                        <button type="button" class="boton boton-pequeno" [class.boton-peligro]="prestador.activo"
                                (click)="alternarEstado(prestador)">
                          {{ prestador.activo ? 'Desactivar' : 'Activar' }}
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
        <h2 id="titulo-formulario">{{ enEdicion() ? 'Editar prestador' : 'Nuevo prestador' }}</h2>
        <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
          <div class="campo">
            <label for="nombre">Nombre</label>
            <input id="nombre" formControlName="nombre" maxlength="100"
                   [attr.aria-invalid]="!!errorNombre()" aria-describedby="error-nombre" />
            @if (errorNombre(); as mensaje) {
              <small id="error-nombre" class="error-campo">{{ mensaje }}</small>
            }
          </div>
          <div class="campo">
            <label for="especialidad">Especialidad</label>
            <input id="especialidad" formControlName="especialidad" maxlength="100" />
          </div>
          <label class="casilla">
            <input type="checkbox" formControlName="activo" /> Prestador activo
          </label>
          <div class="acciones">
            <button type="submit" class="boton" [disabled]="enviando()">{{ enEdicion() ? 'Guardar cambios' : 'Crear prestador' }}</button>
            @if (enEdicion()) {
              <button type="button" class="boton boton-secundario" (click)="nuevo()">Cancelar edición</button>
            }
          </div>
        </form>
      </section>
    </div>
  `,
})
export class PrestadoresAdminPage {
  private readonly api = inject(AdminApi);
  private readonly avisos = inject(AvisosService);

  protected readonly prestadores = signal<Prestador[]>([]);
  protected readonly enEdicion = signal<Prestador | null>(null);
  protected readonly enviando = signal(false);
  protected readonly intentoEnvio = signal(false);
  protected readonly erroresServidor = signal<Record<string, string>>({});

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    especialidad: ['', Validators.maxLength(100)],
    activo: [true],
  });

  constructor() {
    this.cargar();
  }

  protected errorNombre(): string | null {
    const control = this.formulario.controls.nombre;
    if (this.erroresServidor()['nombre']) {
      return this.erroresServidor()['nombre'];
    }
    return control.invalid && (control.touched || this.intentoEnvio()) ? 'El nombre es obligatorio.' : null;
  }

  protected editar(prestador: Prestador): void {
    this.enEdicion.set(prestador);
    this.formulario.setValue({
      nombre: prestador.nombre,
      especialidad: prestador.especialidad ?? '',
      activo: prestador.activo,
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
    const datos = { ...valores, especialidad: valores.especialidad || null };
    const actual = this.enEdicion();
    const solicitud = actual ? this.api.actualizarPrestador(actual.id, datos) : this.api.crearPrestador(datos);
    this.enviando.set(true);
    solicitud.subscribe({
      next: () => {
        this.avisos.exito(actual ? 'Prestador actualizado.' : 'Prestador creado.');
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

  protected alternarEstado(prestador: Prestador): void {
    this.api
      .actualizarPrestador(prestador.id, {
        nombre: prestador.nombre,
        especialidad: prestador.especialidad,
        activo: !prestador.activo,
      })
      .subscribe({
        next: (actualizado) => {
          this.prestadores.update((lista) => lista.map((p) => (p.id === actualizado.id ? actualizado : p)));
          this.avisos.exito(actualizado.activo ? 'Prestador activado.' : 'Prestador desactivado.');
        },
        error: (e) => this.avisos.error(mensajeDeError(e)),
      });
  }

  private cargar(): void {
    this.api.prestadores().subscribe({
      next: (lista) => this.prestadores.set(lista),
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }
}
