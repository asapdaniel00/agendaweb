import { Component, effect, ElementRef, inject, Injectable, signal, viewChild } from '@angular/core';

interface Pregunta {
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  peligrosa: boolean;
  responder: (aceptada: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  readonly pregunta = signal<Pregunta | null>(null);

  preguntar(opciones: {
    titulo: string;
    mensaje: string;
    textoConfirmar?: string;
    peligrosa?: boolean;
  }): Promise<boolean> {
    return new Promise((resolver) => {
      this.pregunta.set({
        titulo: opciones.titulo,
        mensaje: opciones.mensaje,
        textoConfirmar: opciones.textoConfirmar ?? 'Confirmar',
        peligrosa: opciones.peligrosa ?? false,
        responder: (aceptada) => {
          this.pregunta.set(null);
          resolver(aceptada);
        },
      });
    });
  }
}

@Component({
  selector: 'app-confirmacion',
  template: `
    <dialog #dialogo class="dialogo" aria-labelledby="titulo-confirmacion" (cancel)="responder(false, $event)">
      @if (servicio.pregunta(); as pregunta) {
        <h2 id="titulo-confirmacion">{{ pregunta.titulo }}</h2>
        <p>{{ pregunta.mensaje }}</p>
        <div class="acciones">
          <button type="button" class="boton boton-secundario" (click)="responder(false)">Volver</button>
          <button
            type="button"
            class="boton"
            [class.boton-peligro]="pregunta.peligrosa"
            (click)="responder(true)"
          >
            {{ pregunta.textoConfirmar }}
          </button>
        </div>
      }
    </dialog>
  `,
})
export class ConfirmacionComponent {
  protected readonly servicio = inject(ConfirmacionService);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const elemento = this.dialogo().nativeElement;
      if (this.servicio.pregunta()) {
        if (!elemento.open) {
          elemento.showModal();
        }
      } else if (elemento.open) {
        elemento.close();
      }
    });
  }

  protected responder(aceptada: boolean, evento?: Event): void {
    evento?.preventDefault();
    this.servicio.pregunta()?.responder(aceptada);
  }
}
