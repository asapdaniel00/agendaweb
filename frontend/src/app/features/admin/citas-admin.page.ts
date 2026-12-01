import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminApi, CatalogoApi, CitasApi } from '../../core/api';
import { mensajeDeError } from '../../core/errores';
import { Cita, EstadoCita, Prestador, RegistroHistorial } from '../../core/modelos';
import { AvisosService } from '../../shared/avisos';
import { ConfirmacionService } from '../../shared/confirmacion';
import { ETIQUETAS_ESTADO, EstadoPipe, FechaPipe, HoraPipe, hoyISO, sumarDias } from '../../shared/formato';

interface Accion {
  estado: EstadoCita;
  etiqueta: string;
  clase: string;
}

const ACCIONES: Record<EstadoCita, Accion[]> = {
  PENDIENTE: [
    { estado: 'CONFIRMADA', etiqueta: 'Confirmar', clase: '' },
    { estado: 'CANCELADA', etiqueta: 'Cancelar', clase: 'boton-peligro' },
  ],
  CONFIRMADA: [
    { estado: 'COMPLETADA', etiqueta: 'Completar', clase: '' },
    { estado: 'CANCELADA', etiqueta: 'Cancelar', clase: 'boton-peligro' },
  ],
  COMPLETADA: [],
  CANCELADA: [],
};

@Component({
  selector: 'app-citas-admin',
  imports: [FormsModule, FechaPipe, HoraPipe, EstadoPipe],
  template: `
    <header class="encabezado-pagina">
      <h1>Agenda general</h1>
      <p class="texto-suave">Supervise todas las reservas y actualice su estado.</p>
    </header>

    <form class="tarjeta filtros" (ngSubmit)="buscar()" aria-label="Filtros de la agenda">
      <div class="campo">
        <label for="desde">Desde</label>
        <input id="desde" type="date" name="desde" [(ngModel)]="desde" />
      </div>
      <div class="campo">
        <label for="hasta">Hasta</label>
        <input id="hasta" type="date" name="hasta" [(ngModel)]="hasta" />
      </div>
      <div class="campo">
        <label for="estado">Estado</label>
        <select id="estado" name="estado" [(ngModel)]="estado">
          <option value="">Todos</option>
          @for (opcion of estados; track opcion.valor) {
            <option [value]="opcion.valor">{{ opcion.etiqueta }}</option>
          }
        </select>
      </div>
      <div class="campo">
        <label for="prestador">Prestador</label>
        <select id="prestador" name="prestador" [(ngModel)]="idPrestador">
          <option [ngValue]="null">Todos</option>
          @for (prestador of prestadores(); track prestador.id) {
            <option [ngValue]="prestador.id">{{ prestador.nombre }}</option>
          }
        </select>
      </div>
      <div class="acciones-filtro">
        <button type="submit" class="boton">Filtrar</button>
        <button type="button" class="boton boton-secundario" (click)="limpiar()">Limpiar</button>
      </div>
    </form>

    <ul class="contadores" aria-label="Resumen por estado">
      @for (opcion of estados; track opcion.valor) {
        <li class="contador estado-{{ opcion.valor }}">
          <strong>{{ conteo()[opcion.valor] }}</strong> {{ opcion.etiqueta }}
        </li>
      }
    </ul>

    @if (cargando()) {
      <p class="texto-suave" role="status">Cargando agenda…</p>
    } @else if (error()) {
      <p class="mensaje-error" role="alert">{{ error() }}</p>
    } @else if (citas().length === 0) {
      <p class="vacio">No hay citas con los filtros seleccionados.</p>
    } @else {
      <div class="tabla-contenedor">
        <table class="tabla tabla-apilable">
          <caption class="solo-lectores">Citas encontradas</caption>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Hora</th>
              <th scope="col">Cliente</th>
              <th scope="col">Servicio</th>
              <th scope="col">Prestador</th>
              <th scope="col">Estado</th>
              <th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (cita of citas(); track cita.id) {
              <tr>
                <td data-etiqueta="Fecha">{{ cita.fecha | fecha: 'corta' }}</td>
                <td data-etiqueta="Hora">{{ cita.horaInicio | hora }} – {{ cita.horaFin | hora }}</td>
                <td data-etiqueta="Cliente">
                  <span>{{ cita.nombreCliente }}<br /><small class="texto-suave">{{ cita.correoCliente }}</small></span>
                </td>
                <td data-etiqueta="Servicio">{{ cita.nombreServicio }}</td>
                <td data-etiqueta="Prestador">{{ cita.nombrePrestador }}</td>
                <td data-etiqueta="Estado"><span class="insignia estado-{{ cita.estado }}">{{ cita.estado | estado }}</span></td>
                <td data-etiqueta="Acciones">
                  <div class="acciones-fila">
                    @for (accion of acciones(cita); track accion.estado) {
                      <button type="button" class="boton boton-pequeno {{ accion.clase }}"
                              [disabled]="procesando() === cita.id" (click)="cambiarEstado(cita, accion)">
                        {{ accion.etiqueta }}
                      </button>
                    }
                    <button type="button" class="boton boton-secundario boton-pequeno"
                            [attr.aria-expanded]="historialAbierto() === cita.id" (click)="alternarHistorial(cita)">
                      Historial
                    </button>
                  </div>
                </td>
              </tr>
              @if (historialAbierto() === cita.id) {
                <tr class="fila-historial">
                  <td colspan="7">
                    @if (historial().length === 0) {
                      <span class="texto-suave">Cargando historial…</span>
                    } @else {
                      <ol class="historial">
                        @for (registro of historial(); track registro.id) {
                          <li>
                            <strong>{{ registro.estadoAnterior | estado }} → {{ registro.estadoNuevo | estado }}</strong>
                            · {{ registro.detalle }} · {{ registro.nombreUsuario }}
                            · <time [attr.datetime]="registro.fecha">{{ registro.fecha.replace('T', ' ').slice(0, 16) }}</time>
                          </li>
                        }
                      </ol>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class CitasAdminPage {
  private readonly api = inject(AdminApi);
  private readonly citasApi = inject(CitasApi);
  private readonly avisos = inject(AvisosService);
  private readonly confirmacion = inject(ConfirmacionService);

  protected readonly estados = (Object.keys(ETIQUETAS_ESTADO) as EstadoCita[]).map((valor) => ({
    valor,
    etiqueta: ETIQUETAS_ESTADO[valor],
  }));

  protected desde = hoyISO();
  protected hasta = sumarDias(hoyISO(), 30);
  protected estado: EstadoCita | '' = '';
  protected idPrestador: number | null = null;

  protected readonly prestadores = signal<Prestador[]>([]);
  protected readonly citas = signal<Cita[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly procesando = signal<number | null>(null);
  protected readonly historialAbierto = signal<number | null>(null);
  protected readonly historial = signal<RegistroHistorial[]>([]);

  protected readonly conteo = computed(() => {
    const totales: Record<EstadoCita, number> = { PENDIENTE: 0, CONFIRMADA: 0, COMPLETADA: 0, CANCELADA: 0 };
    this.citas().forEach((cita) => totales[cita.estado]++);
    return totales;
  });

  constructor() {
    inject(CatalogoApi).prestadoresActivos().subscribe((lista) => this.prestadores.set(lista));
    this.buscar();
  }

  protected acciones(cita: Cita): Accion[] {
    return ACCIONES[cita.estado];
  }

  protected buscar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.historialAbierto.set(null);
    this.api
      .citas({ desde: this.desde, hasta: this.hasta, estado: this.estado, idPrestador: this.idPrestador })
      .subscribe({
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

  protected limpiar(): void {
    this.desde = '';
    this.hasta = '';
    this.estado = '';
    this.idPrestador = null;
    this.buscar();
  }

  protected async cambiarEstado(cita: Cita, accion: Accion): Promise<void> {
    if (accion.estado === 'CANCELADA') {
      const aceptada = await this.confirmacion.preguntar({
        titulo: 'Cancelar cita',
        mensaje: `¿Cancelar la cita de ${cita.nombreCliente} (${cita.nombreServicio}) del ${new FechaPipe().transform(cita.fecha)} a las ${new HoraPipe().transform(cita.horaInicio)}?`,
        textoConfirmar: 'Sí, cancelar',
        peligrosa: true,
      });
      if (!aceptada) {
        return;
      }
    }
    this.procesando.set(cita.id);
    this.api.cambiarEstadoCita(cita.id, accion.estado).subscribe({
      next: (actualizada) => {
        this.citas.update((lista) => lista.map((c) => (c.id === actualizada.id ? actualizada : c)));
        this.avisos.exito(`Cita marcada como ${ETIQUETAS_ESTADO[actualizada.estado].toLowerCase()}.`);
        this.procesando.set(null);
        if (this.historialAbierto() === cita.id) {
          this.cargarHistorial(cita.id);
        }
      },
      error: (e) => {
        this.avisos.error(mensajeDeError(e));
        this.procesando.set(null);
      },
    });
  }

  protected alternarHistorial(cita: Cita): void {
    if (this.historialAbierto() === cita.id) {
      this.historialAbierto.set(null);
      return;
    }
    this.historialAbierto.set(cita.id);
    this.cargarHistorial(cita.id);
  }

  private cargarHistorial(idCita: number): void {
    this.historial.set([]);
    this.citasApi.historial(idCita).subscribe({
      next: (registros) => this.historial.set(registros),
      error: (e) => this.avisos.error(mensajeDeError(e)),
    });
  }
}
