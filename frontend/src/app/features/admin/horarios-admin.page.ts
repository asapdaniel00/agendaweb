import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AdminApi } from '../../core/api';
import { mensajeDeError } from '../../core/errores';
import { Bloqueo, DiaSemana, Horario, Prestador } from '../../core/modelos';
import { AvisosService } from '../../shared/avisos';
import { ConfirmacionService } from '../../shared/confirmacion';
import { DIAS_SEMANA, DiaPipe, FechaPipe, HoraPipe, horaParaApi, hoyISO } from '../../shared/formato';

function rangoValido(grupo: AbstractControl): ValidationErrors | null {
  const inicio = grupo.get('horaInicio')?.value as string;
  const fin = grupo.get('horaFin')?.value as string;
  return inicio && fin && fin <= inicio ? { rangoInvalido: true } : null;
}

@Component({
  selector: 'app-horarios-admin',
  imports: [FormsModule, ReactiveFormsModule, DiaPipe, FechaPipe, HoraPipe],
  template: `
    <header class="encabezado-pagina">
      <h1>Horarios y bloqueos</h1>
      <p class="texto-suave">Defina cuándo atiende cada prestador y marque las franjas no disponibles.</p>
    </header>

    <div class="tarjeta filtros">
      <div class="campo">
        <label for="prestador">Prestador</label>
        <select id="prestador" [ngModel]="idPrestador()" (ngModelChange)="seleccionarPrestador($event)">
          @for (prestador of prestadores(); track prestador.id) {
            <option [ngValue]="prestador.id">{{ prestador.nombre }}{{ prestador.activo ? '' : ' (inactivo)' }}</option>
          }
        </select>
      </div>
    </div>

    @if (idPrestador()) {
      <div class="disposicion-admin">
        <section class="tarjeta" aria-labelledby="titulo-horarios">
          <h2 id="titulo-horarios">Horario semanal de atención</h2>
          @if (horarios().length === 0) {
            <p class="vacio">Este prestador no tiene horarios configurados.</p>
          } @else {
            <ul class="lista-simple" role="list">
              @for (horario of horarios(); track horario.id) {
                <li [class.fila-inactiva]="!horario.activo">
                  <span>
                    <strong>{{ horario.dia | dia }}</strong> · {{ horario.horaInicio | hora }} – {{ horario.horaFin | hora }}
                    @if (!horario.activo) { <em>(inactivo)</em> }
                  </span>
                  <span class="acciones-fila">
                    <button type="button" class="boton boton-secundario boton-pequeno" (click)="alternarHorario(horario)">
                      {{ horario.activo ? 'Desactivar' : 'Activar' }}
                    </button>
                    <button type="button" class="boton boton-peligro boton-pequeno" (click)="eliminarHorario(horario)"
                            [attr.aria-label]="'Eliminar horario del ' + (horario.dia | dia)">Eliminar</button>
                  </span>
                </li>
              }
            </ul>
          }

          <h3>Agregar franja de atención</h3>
          <form [formGroup]="formHorario" (ngSubmit)="crearHorario()" class="formulario-en-linea" novalidate>
            <div class="campo">
              <label for="dia">Día</label>
              <select id="dia" formControlName="dia">
                @for (dia of dias; track dia.valor) {
                  <option [value]="dia.valor">{{ dia.etiqueta }}</option>
                }
              </select>
            </div>
            <div class="campo">
              <label for="h-inicio">Inicio</label>
              <input id="h-inicio" type="time" formControlName="horaInicio" />
            </div>
            <div class="campo">
              <label for="h-fin">Fin</label>
              <input id="h-fin" type="time" formControlName="horaFin" />
            </div>
            <button type="submit" class="boton">Agregar</button>
          </form>
          @if (formHorario.hasError('rangoInvalido')) {
            <p class="error-campo" role="alert">La hora de fin debe ser posterior a la de inicio.</p>
          }
        </section>

        <section class="tarjeta" aria-labelledby="titulo-bloqueos">
          <h2 id="titulo-bloqueos">Bloqueos próximos</h2>
          @if (bloqueos().length === 0) {
            <p class="vacio">No hay bloqueos programados.</p>
          } @else {
            <ul class="lista-simple" role="list">
              @for (bloqueo of bloqueos(); track bloqueo.id) {
                <li>
                  <span>
                    <strong>{{ bloqueo.fecha | fecha: 'corta' }}</strong> · {{ bloqueo.horaInicio | hora }} – {{ bloqueo.horaFin | hora }}
                    @if (bloqueo.motivo) { <br /><small class="texto-suave">{{ bloqueo.motivo }}</small> }
                  </span>
                  <button type="button" class="boton boton-peligro boton-pequeno" (click)="eliminarBloqueo(bloqueo)">Quitar</button>
                </li>
              }
            </ul>
          }

          <h3>Bloquear franja</h3>
          <form [formGroup]="formBloqueo" (ngSubmit)="crearBloqueo()" novalidate>
            <div class="formulario-en-linea">
              <div class="campo">
                <label for="b-fecha">Fecha</label>
                <input id="b-fecha" type="date" [min]="hoy" formControlName="fecha" />
              </div>
              <div class="campo">
                <label for="b-inicio">Inicio</label>
                <input id="b-inicio" type="time" formControlName="horaInicio" />
              </div>
              <div class="campo">
                <label for="b-fin">Fin</label>
                <input id="b-fin" type="time" formControlName="horaFin" />
              </div>
            </div>
            <div class="campo">
              <label for="b-motivo">Motivo (opcional)</label>
              <input id="b-motivo" formControlName="motivo" maxlength="200" />
            </div>
            <button type="submit" class="boton">Bloquear</button>
          </form>
          @if (formBloqueo.hasError('rangoInvalido')) {
            <p class="error-campo" role="alert">La hora de fin debe ser posterior a la de inicio.</p>
          }
        </section>
      </div>
    } @else {
      <p class="vacio">Cree un prestador para configurar sus horarios.</p>
    }
  `,
})
export class HorariosAdminPage {
  private readonly api = inject(AdminApi);
  private readonly avisos = inject(AvisosService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly dias = DIAS_SEMANA;
  protected readonly hoy = hoyISO();
  protected readonly prestadores = signal<Prestador[]>([]);
  protected readonly idPrestador = signal<number | null>(null);
  protected readonly horarios = signal<Horario[]>([]);
  protected readonly bloqueos = signal<Bloqueo[]>([]);

  protected readonly formHorario = this.fb.group(
    {
      dia: ['LUNES' as DiaSemana, Validators.required],
      horaInicio: ['08:00', Validators.required],
      horaFin: ['12:00', Validators.required],
    },
    { validators: rangoValido },
  );

  protected readonly formBloqueo = this.fb.group(
    {
      fecha: [this.hoy, Validators.required],
      horaInicio: ['08:00', Validators.required],
      horaFin: ['09:00', Validators.required],
      motivo: ['', Validators.maxLength(200)],
    },
    { validators: rangoValido },
  );

  constructor() {
    this.api.prestadores().subscribe({
      next: (lista) => {
        this.prestadores.set(lista);
        if (lista.length > 0) {
          this.seleccionarPrestador(lista[0].id);
        }
      },
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }

  protected seleccionarPrestador(id: number): void {
    this.idPrestador.set(id);
    this.cargarHorarios();
    this.cargarBloqueos();
  }

  protected crearHorario(): void {
    const id = this.idPrestador();
    if (!id || this.formHorario.invalid) {
      this.formHorario.markAllAsTouched();
      return;
    }
    const valores = this.formHorario.getRawValue();
    this.api.crearHorario({ idPrestador: id, ...valores, activo: true }).subscribe({
      next: () => {
        this.avisos.exito('Franja de atención agregada.');
        this.cargarHorarios();
      },
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }

  protected alternarHorario(horario: Horario): void {
    this.api
      .actualizarHorario(horario.id, {
        idPrestador: horario.idPrestador,
        dia: horario.dia,
        horaInicio: horaParaApi(horario.horaInicio),
        horaFin: horaParaApi(horario.horaFin),
        activo: !horario.activo,
      })
      .subscribe({
        next: () => this.cargarHorarios(),
        error: (e) => this.avisos.error(mensajeDeError(e)),
      });
  }

  protected async eliminarHorario(horario: Horario): Promise<void> {
    const aceptada = await this.confirmacion.preguntar({
      titulo: 'Eliminar franja',
      mensaje: 'La franja dejará de ofrecerse para nuevas reservas. Las citas ya agendadas se conservan.',
      textoConfirmar: 'Eliminar',
      peligrosa: true,
    });
    if (!aceptada) {
      return;
    }
    this.api.eliminarHorario(horario.id).subscribe({
      next: () => {
        this.avisos.exito('Franja eliminada.');
        this.cargarHorarios();
      },
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }

  protected crearBloqueo(): void {
    const id = this.idPrestador();
    if (!id || this.formBloqueo.invalid) {
      this.formBloqueo.markAllAsTouched();
      return;
    }
    const valores = this.formBloqueo.getRawValue();
    this.api.crearBloqueo({ idPrestador: id, ...valores, motivo: valores.motivo || null }).subscribe({
      next: () => {
        this.avisos.exito('Franja bloqueada.');
        this.formBloqueo.patchValue({ motivo: '' });
        this.cargarBloqueos();
      },
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }

  protected eliminarBloqueo(bloqueo: Bloqueo): void {
    this.api.eliminarBloqueo(bloqueo.id).subscribe({
      next: () => {
        this.avisos.exito('Bloqueo eliminado.');
        this.cargarBloqueos();
      },
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }

  private cargarHorarios(): void {
    const id = this.idPrestador();
    if (id) {
      this.api.horarios(id).subscribe((lista) => this.horarios.set(lista));
    }
  }

  private cargarBloqueos(): void {
    const id = this.idPrestador();
    if (id) {
      this.api.bloqueos(id).subscribe((lista) => this.bloqueos.set(lista));
    }
  }
}
