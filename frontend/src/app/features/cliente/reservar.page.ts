import { Component, inject, input, numberAttribute, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogoApi, CitasApi } from '../../core/api';
import { esConflicto, mensajeDeError } from '../../core/errores';
import { Cita, Servicio } from '../../core/modelos';
import { AvisosService } from '../../shared/avisos';
import { BuscadorFranjasComponent, SeleccionFranja } from '../../shared/buscador-franjas';
import { EstadoPipe, FechaPipe, HoraPipe, horaParaApi } from '../../shared/formato';

@Component({
  selector: 'app-reservar',
  imports: [RouterLink, BuscadorFranjasComponent, FechaPipe, HoraPipe, EstadoPipe],
  template: `
    <a routerLink="/servicios" class="enlace-volver">← Volver a servicios</a>

    @if (reservada(); as cita) {
      <section class="tarjeta confirmacion" aria-labelledby="titulo-confirmada">
        <h1 id="titulo-confirmada" tabindex="-1">Reserva registrada</h1>
        <p class="boleto-hora">
          <span class="numeral">{{ cita.horaInicio | hora: 'numero' }}</span>
          <span class="periodo">{{ cita.horaInicio | hora: 'periodo' }}</span>
        </p>
        <p>Su cita quedó en estado <span class="insignia estado-{{ cita.estado }}">{{ cita.estado | estado }}</span>.</p>
        <dl class="resumen">
          <dt>Servicio</dt><dd>{{ cita.nombreServicio }}</dd>
          <dt>Prestador</dt><dd>{{ cita.nombrePrestador }}</dd>
          <dt>Fecha</dt><dd>{{ cita.fecha | fecha }}</dd>
          <dt>Hora</dt><dd>{{ cita.horaInicio | hora }} – {{ cita.horaFin | hora }}</dd>
        </dl>
        <div class="acciones">
          <a class="boton" routerLink="/mis-citas">Ver mis citas</a>
          <a class="boton boton-secundario" routerLink="/servicios">Reservar otro servicio</a>
        </div>
      </section>
    } @else if (servicio(); as servicio) {
      <header class="encabezado-pagina">
        <h1>{{ servicio.nombre }}</h1>
        <p class="texto-suave">{{ servicio.duracionMinutos }} minutos. {{ servicio.descripcion }}</p>
      </header>

      <div class="disposicion-reserva">
        <section class="tarjeta">
          <h2>1. Elija fecha y horario</h2>
          <app-buscador-franjas
            [idServicio]="servicio.id"
            [recargar]="recargas()"
            (seleccion)="seleccion.set($event)"
          />
        </section>

        <aside class="tarjeta resumen-reserva" aria-labelledby="titulo-resumen">
          <h2 id="titulo-resumen">2. Confirme su reserva</h2>
          @if (seleccion(); as elegido) {
            <p class="boleto-hora">
              <span class="numeral">{{ elegido.franja.horaInicio | hora: 'numero' }}</span>
              <span class="periodo">{{ elegido.franja.horaInicio | hora: 'periodo' }}</span>
            </p>
            <dl class="resumen">
              <dt>Servicio</dt><dd>{{ servicio.nombre }}</dd>
              <dt>Prestador</dt><dd>{{ elegido.franja.nombrePrestador }}</dd>
              <dt>Fecha</dt><dd>{{ elegido.fecha | fecha }}</dd>
              <dt>Hora</dt><dd>{{ elegido.franja.horaInicio | hora }} – {{ elegido.franja.horaFin | hora }}</dd>
            </dl>
            <button type="button" class="boton boton-bloque" [disabled]="enviando()" (click)="confirmar(servicio, elegido)">
              {{ enviando() ? 'Reservando…' : 'Confirmar reserva' }}
            </button>
          } @else {
            <p class="texto-suave">Seleccione un horario disponible para continuar.</p>
          }
        </aside>
      </div>
    } @else if (error()) {
      <p class="mensaje-error" role="alert">{{ error() }}</p>
    } @else {
      <p class="texto-suave" role="status">Cargando…</p>
    }
  `,
})
export class ReservarPage implements OnInit {
  private readonly catalogo = inject(CatalogoApi);
  private readonly citas = inject(CitasApi);
  private readonly avisos = inject(AvisosService);

  readonly idServicio = input.required({ transform: numberAttribute });

  protected readonly servicio = signal<Servicio | null>(null);
  protected readonly seleccion = signal<SeleccionFranja | null>(null);
  protected readonly reservada = signal<Cita | null>(null);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly recargas = signal(0);

  ngOnInit(): void {
    this.catalogo.serviciosActivos().subscribe({
      next: (lista) => {
        const encontrado = lista.find((s) => s.id === this.idServicio());
        if (encontrado) {
          this.servicio.set(encontrado);
        } else {
          this.error.set('El servicio no existe o no está disponible.');
        }
      },
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected confirmar(servicio: Servicio, elegido: SeleccionFranja): void {
    this.enviando.set(true);
    this.citas
      .crear(servicio.id, elegido.franja.idPrestador, elegido.fecha, horaParaApi(elegido.franja.horaInicio))
      .subscribe({
        next: (cita) => {
          this.reservada.set(cita);
          this.avisos.exito('Su cita fue reservada correctamente.');
          this.enviando.set(false);
          queueMicrotask(() => document.getElementById('titulo-confirmada')?.focus());
        },
        error: (e) => {
          this.avisos.error(mensajeDeError(e));
          this.enviando.set(false);
          if (esConflicto(e)) {
            this.recargas.update((n) => n + 1);
          }
        },
      });
  }
}
