import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CatalogoApi } from '../core/api';
import { mensajeDeError } from '../core/errores';
import { Franja, Prestador } from '../core/modelos';
import { FechaPipe, HoraPipe, hoyISO, sumarDias } from './formato';

export interface SeleccionFranja {
  fecha: string;
  franja: Franja;
}

@Component({
  selector: 'app-buscador-franjas',
  imports: [FormsModule, HoraPipe, FechaPipe],
  template: `
    <div class="fila-campos">
      <div class="campo">
        <label for="fecha-cita">Fecha</label>
        <input
          id="fecha-cita"
          type="date"
          [min]="hoy"
          [max]="maximo"
          [ngModel]="fecha()"
          (ngModelChange)="fecha.set($event)"
        />
      </div>
      <div class="campo">
        <label for="prestador-cita">Prestador</label>
        <select id="prestador-cita" [ngModel]="idPrestador()" (ngModelChange)="idPrestador.set($event)">
          <option [ngValue]="null">Cualquier prestador disponible</option>
          @for (prestador of prestadores(); track prestador.id) {
            <option [ngValue]="prestador.id">
              {{ prestador.nombre }}{{ prestador.especialidad ? ' · ' + prestador.especialidad : '' }}
            </option>
          }
        </select>
      </div>
    </div>

    <section aria-labelledby="titulo-franjas" class="bloque-franjas">
      <h3 id="titulo-franjas">Horarios libres <span>{{ fecha() | fecha }}</span></h3>
      @if (cargando()) {
        <p class="texto-suave" role="status">Consultando disponibilidad…</p>
      } @else if (error()) {
        <p class="mensaje-error" role="alert">{{ error() }}</p>
      } @else if (franjas().length === 0) {
        <p class="vacio">No hay horarios libres para esta fecha. Pruebe con otro día u otro prestador.</p>
      } @else {
        <div class="franjas" role="group" aria-label="Horarios disponibles">
          @for (franja of franjas(); track franja.idPrestador + franja.horaInicio) {
            <button
              type="button"
              class="franja"
              [class.franja-activa]="esSeleccionada(franja)"
              [attr.aria-pressed]="esSeleccionada(franja)"
              (click)="elegir(franja)"
            >
              <span class="franja-hora" [attr.aria-label]="franja.horaInicio | hora">
                <strong class="numeral" aria-hidden="true">{{ franja.horaInicio | hora: 'numero' }}</strong>
                <span class="periodo" aria-hidden="true">{{ franja.horaInicio | hora: 'periodo' }}</span>
              </span>
              @if (mostrarPrestador()) {
                <span class="franja-prestador">{{ franja.nombrePrestador }}</span>
              }
            </button>
          }
        </div>
      }
    </section>
  `,
})
export class BuscadorFranjasComponent {
  private readonly api = inject(CatalogoApi);

  readonly idServicio = input.required<number>();
  readonly idCitaExcluida = input<number | null>(null);
  readonly idPrestadorInicial = input<number | null>(null);
  readonly recargar = input(0);
  readonly seleccion = output<SeleccionFranja | null>();

  protected readonly hoy = hoyISO();
  protected readonly maximo = sumarDias(this.hoy, 90);
  protected readonly fecha = signal(this.hoy);
  protected readonly idPrestador = signal<number | null>(null);
  protected readonly prestadores = signal<Prestador[]>([]);
  protected readonly franjas = signal<Franja[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly seleccionada = signal<Franja | null>(null);
  protected readonly mostrarPrestador = computed(() => this.idPrestador() === null);

  constructor() {
    this.api.prestadoresActivos().subscribe({
      next: (lista) => this.prestadores.set(lista),
      error: (e) => this.error.set(mensajeDeError(e)),
    });

    effect(() => {
      const inicial = this.idPrestadorInicial();
      untracked(() => this.idPrestador.set(inicial));
    });

    effect(() => {
      const idServicio = this.idServicio();
      const fecha = this.fecha();
      const idPrestador = this.idPrestador();
      const idCitaExcluida = this.idCitaExcluida();
      this.recargar();
      untracked(() => this.consultar(idServicio, fecha, idPrestador, idCitaExcluida));
    });
  }

  protected esSeleccionada(franja: Franja): boolean {
    const actual = this.seleccionada();
    return actual !== null && actual.idPrestador === franja.idPrestador && actual.horaInicio === franja.horaInicio;
  }

  protected elegir(franja: Franja): void {
    this.seleccionada.set(franja);
    this.seleccion.emit({ fecha: this.fecha(), franja });
  }

  private consultar(idServicio: number, fecha: string, idPrestador: number | null, idCitaExcluida: number | null) {
    this.seleccionada.set(null);
    this.seleccion.emit(null);
    if (!fecha) {
      this.franjas.set([]);
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.api.disponibilidad(idServicio, fecha, idPrestador, idCitaExcluida).subscribe({
      next: (franjas) => {
        this.franjas.set(franjas);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.franjas.set([]);
        this.cargando.set(false);
      },
    });
  }
}
