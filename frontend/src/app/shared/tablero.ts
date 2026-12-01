import { Component } from '@angular/core';
import { FechaPipe, hoyISO } from './formato';

interface FilaTablero {
  hora: string;
  periodo: string;
  servicio: string;
  prestador: string;
  libre: boolean;
}

@Component({
  selector: 'app-tablero',
  imports: [FechaPipe],
  host: { class: 'tablero', 'aria-hidden': 'true' },
  template: `
    <div class="tablero-cabecera">
      <strong>Agenda de hoy</strong>
      <span>{{ hoy | fecha: 'corta' }}</span>
    </div>
    <ul class="tablero-filas">
      @for (fila of filas; track fila.hora) {
        <li>
          <span><span class="numeral">{{ fila.hora }}</span><span class="periodo">{{ fila.periodo }}</span></span>
          <span><b>{{ fila.servicio }}</b><small>{{ fila.prestador }}</small></span>
          <span class="tablero-estado" [class.tablero-libre]="fila.libre">{{ fila.libre ? 'Libre' : 'Reservado' }}</span>
        </li>
      }
    </ul>
    <p class="tablero-nota">Vista de ejemplo. Los horarios reales aparecen al reservar.</p>
  `,
})
export class TableroComponent {
  protected readonly hoy = hoyISO();
  protected readonly filas: FilaTablero[] = [
    { hora: '8:00', periodo: 'a. m.', servicio: 'Corte de cabello', prestador: 'Laura Gómez', libre: false },
    { hora: '8:30', periodo: 'a. m.', servicio: 'Corte de cabello', prestador: 'Laura Gómez', libre: true },
    { hora: '9:00', periodo: 'a. m.', servicio: 'Asesoría académica', prestador: 'Carlos Pérez', libre: false },
    { hora: '10:00', periodo: 'a. m.', servicio: 'Manicure', prestador: 'Laura Gómez', libre: true },
    { hora: '2:00', periodo: 'p. m.', servicio: 'Asesoría académica', prestador: 'Carlos Pérez', libre: true },
    { hora: '3:30', periodo: 'p. m.', servicio: 'Corte de cabello', prestador: 'Carlos Pérez', libre: false },
  ];
}
