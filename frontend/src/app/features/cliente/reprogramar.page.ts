import { Component, inject, input, numberAttribute, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CitasApi } from '../../core/api';
import { esConflicto, mensajeDeError } from '../../core/errores';
import { Cita } from '../../core/modelos';
import { AvisosService } from '../../shared/avisos';
import { BuscadorFranjasComponent, SeleccionFranja } from '../../shared/buscador-franjas';
import { FechaPipe, HoraPipe, horaParaApi } from '../../shared/formato';

@Component({
  selector: 'app-reprogramar',
  imports: [RouterLink, BuscadorFranjasComponent, FechaPipe, HoraPipe],
  template: `
    <a routerLink="/mis-citas" class="enlace-volver">← Volver a mis citas</a>

    @if (cita(); as cita) {
      <header class="encabezado-pagina">
        <h1>Reprogramar cita</h1>
        <p class="texto-suave">
          {{ cita.nombreServicio }} con {{ cita.nombrePrestador }} · actualmente el
          {{ cita.fecha | fecha }} a las {{ cita.horaInicio | hora }}
        </p>
      </header>

      <div class="disposicion-reserva">
        <section class="tarjeta">
          <h2>Elija el nuevo horario</h2>
          <app-buscador-franjas
            [idServicio]="cita.idServicio"
            [idCitaExcluida]="cita.id"
            [idPrestadorInicial]="cita.idPrestador"
            [recargar]="recargas()"
            (seleccion)="seleccion.set($event)"
          />
        </section>

        <aside class="tarjeta resumen-reserva">
          <h2>Nuevo horario</h2>
          @if (seleccion(); as elegido) {
            <p class="boleto-hora">
              <span class="numeral">{{ elegido.franja.horaInicio | hora: 'numero' }}</span>
              <span class="periodo">{{ elegido.franja.horaInicio | hora: 'periodo' }}</span>
            </p>
            <dl class="resumen">
              <dt>Prestador</dt><dd>{{ elegido.franja.nombrePrestador }}</dd>
              <dt>Fecha</dt><dd>{{ elegido.fecha | fecha }}</dd>
              <dt>Hora</dt><dd>{{ elegido.franja.horaInicio | hora }} – {{ elegido.franja.horaFin | hora }}</dd>
            </dl>
            <p class="ayuda-campo">La cita volverá a estado Pendiente hasta que sea confirmada.</p>
            <button type="button" class="boton boton-bloque" [disabled]="enviando()" (click)="confirmar(cita, elegido)">
              {{ enviando() ? 'Guardando…' : 'Guardar cambio' }}
            </button>
          } @else {
            <p class="texto-suave">Seleccione un horario disponible.</p>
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
export class ReprogramarPage implements OnInit {
  private readonly api = inject(CitasApi);
  private readonly avisos = inject(AvisosService);
  private readonly router = inject(Router);

  readonly idCita = input.required({ transform: numberAttribute });

  protected readonly cita = signal<Cita | null>(null);
  protected readonly seleccion = signal<SeleccionFranja | null>(null);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly recargas = signal(0);

  ngOnInit(): void {
    this.api.misCitas().subscribe({
      next: (lista) => {
        const encontrada = lista.find((c) => c.id === this.idCita());
        if (!encontrada) {
          this.error.set('La cita no existe.');
        } else if (!encontrada.modificable) {
          this.error.set('Esta cita ya no se puede reprogramar.');
        } else {
          this.cita.set(encontrada);
        }
      },
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected confirmar(cita: Cita, elegido: SeleccionFranja): void {
    this.enviando.set(true);
    this.api
      .reprogramar(cita.id, elegido.franja.idPrestador, elegido.fecha, horaParaApi(elegido.franja.horaInicio))
      .subscribe({
        next: () => {
          this.avisos.exito('La cita fue reprogramada correctamente.');
          this.router.navigateByUrl('/mis-citas');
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
