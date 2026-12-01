import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CitasApi } from '../../core/api';
import { mensajeDeError } from '../../core/errores';
import { Cita } from '../../core/modelos';
import { AvisosService } from '../../shared/avisos';
import { ConfirmacionService } from '../../shared/confirmacion';
import { EstadoPipe, FechaPipe, HoraPipe } from '../../shared/formato';

type Pestana = 'proximas' | 'anteriores';

@Component({
  selector: 'app-mis-citas',
  imports: [RouterLink, FechaPipe, HoraPipe, EstadoPipe],
  template: `
    <header class="encabezado-pagina encabezado-con-accion">
      <div>
        <h1>Mis citas</h1>
        <p class="texto-suave">Consulte, reprograme o cancele sus reservas.</p>
      </div>
      <a class="boton" routerLink="/servicios">Nueva reserva</a>
    </header>

    <div class="pestanas" role="group" aria-label="Filtrar citas">
      <button type="button" class="pestana" [attr.aria-pressed]="pestana() === 'proximas'" (click)="pestana.set('proximas')">
        Próximas ({{ proximas().length }})
      </button>
      <button type="button" class="pestana" [attr.aria-pressed]="pestana() === 'anteriores'" (click)="pestana.set('anteriores')">
        Anteriores y canceladas ({{ anteriores().length }})
      </button>
    </div>

    @if (cargando()) {
      <p class="texto-suave" role="status">Cargando citas…</p>
    } @else if (error()) {
      <p class="mensaje-error" role="alert">{{ error() }}</p>
    } @else if (visibles().length === 0) {
      <p class="vacio">
        {{ pestana() === 'proximas' ? 'No tiene citas próximas.' : 'No hay citas anteriores.' }}
      </p>
    } @else {
      <ul class="lista-citas" role="list">
        @for (cita of visibles(); track cita.id) {
          <li class="cita" [class.cita-pasada]="!cita.modificable">
            <div class="cita-fecha">
              <small>{{ cita.fecha | fecha: 'corta' }}</small>
              <span><span class="numeral">{{ cita.horaInicio | hora: 'numero' }}</span><span class="periodo">{{ cita.horaInicio | hora: 'periodo' }}</span></span>
            </div>
            <div class="cita-detalle">
              <h2>{{ cita.nombreServicio }}</h2>
              <p class="texto-suave">Con {{ cita.nombrePrestador }} · hasta las {{ cita.horaFin | hora }}</p>
            </div>
            <span class="insignia estado-{{ cita.estado }}">{{ cita.estado | estado }}</span>
            @if (cita.modificable) {
              <div class="cita-acciones">
                <a class="boton boton-secundario boton-pequeno" [routerLink]="['/mis-citas', cita.id, 'reprogramar']">
                  Reprogramar
                </a>
                <button type="button" class="boton boton-peligro boton-pequeno" (click)="cancelar(cita)"
                        [disabled]="procesando() === cita.id">
                  Cancelar
                </button>
              </div>
            }
          </li>
        }
      </ul>
    }
  `,
})
export class MisCitasPage {
  private readonly api = inject(CitasApi);
  private readonly avisos = inject(AvisosService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly fecha = new FechaPipe();
  private readonly hora = new HoraPipe();

  protected readonly citas = signal<Cita[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly procesando = signal<number | null>(null);
  protected readonly pestana = signal<Pestana>('proximas');

  protected readonly proximas = computed(() =>
    this.citas()
      .filter((cita) => cita.modificable)
      .sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio)),
  );
  protected readonly anteriores = computed(() => this.citas().filter((cita) => !cita.modificable));
  protected readonly visibles = computed(() => (this.pestana() === 'proximas' ? this.proximas() : this.anteriores()));

  constructor() {
    this.cargar();
  }

  protected async cancelar(cita: Cita): Promise<void> {
    const aceptada = await this.confirmacion.preguntar({
      titulo: 'Cancelar cita',
      mensaje: `¿Desea cancelar "${cita.nombreServicio}" del ${this.fecha.transform(cita.fecha)} a las ${this.hora.transform(cita.horaInicio)}? El horario quedará libre para otras personas.`,
      textoConfirmar: 'Sí, cancelar cita',
      peligrosa: true,
    });
    if (!aceptada) {
      return;
    }
    this.procesando.set(cita.id);
    this.api.cancelar(cita.id).subscribe({
      next: (actualizada) => {
        this.citas.update((lista) => lista.map((c) => (c.id === actualizada.id ? actualizada : c)));
        this.avisos.exito('La cita fue cancelada y el horario quedó liberado.');
        this.procesando.set(null);
      },
      error: (e) => {
        this.avisos.error(mensajeDeError(e));
        this.procesando.set(null);
      },
    });
  }

  private cargar(): void {
    this.api.misCitas().subscribe({
      next: (lista) => {
        this.citas.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.cargando.set(false);
      },
    });
  }
}
