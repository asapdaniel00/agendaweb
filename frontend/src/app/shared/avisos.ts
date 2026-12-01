import { Component, inject, Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  tipo: 'exito' | 'error';
  texto: string;
}

@Injectable({ providedIn: 'root' })
export class AvisosService {
  private siguienteId = 1;
  readonly avisos = signal<Aviso[]>([]);

  exito(texto: string): void {
    this.mostrar('exito', texto);
  }

  error(texto: string): void {
    this.mostrar('error', texto);
  }

  cerrar(id: number): void {
    this.avisos.update((lista) => lista.filter((aviso) => aviso.id !== id));
  }

  private mostrar(tipo: Aviso['tipo'], texto: string): void {
    const id = this.siguienteId++;
    this.avisos.update((lista) => [...lista, { id, tipo, texto }]);
    setTimeout(() => this.cerrar(id), tipo === 'error' ? 8000 : 5000);
  }
}

@Component({
  selector: 'app-avisos',
  template: `
    <div class="avisos" aria-live="polite" aria-atomic="false">
      @for (aviso of servicio.avisos(); track aviso.id) {
        <div class="aviso aviso-{{ aviso.tipo }}" [attr.role]="aviso.tipo === 'error' ? 'alert' : 'status'">
          <span>{{ aviso.texto }}</span>
          <button type="button" class="boton-icono" (click)="servicio.cerrar(aviso.id)" aria-label="Cerrar aviso">
            ×
          </button>
        </div>
      }
    </div>
  `,
})
export class AvisosComponent {
  protected readonly servicio = inject(AvisosService);
}
