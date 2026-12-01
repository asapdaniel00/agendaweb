import { Pipe, PipeTransform } from '@angular/core';
import { DiaSemana, EstadoCita } from '../core/modelos';

export const ETIQUETAS_ESTADO: Record<EstadoCita, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  COMPLETADA: 'Completada',
  CANCELADA: 'Cancelada',
};

export const DIAS_SEMANA: { valor: DiaSemana; etiqueta: string }[] = [
  { valor: 'LUNES', etiqueta: 'Lunes' },
  { valor: 'MARTES', etiqueta: 'Martes' },
  { valor: 'MIERCOLES', etiqueta: 'Miércoles' },
  { valor: 'JUEVES', etiqueta: 'Jueves' },
  { valor: 'VIERNES', etiqueta: 'Viernes' },
  { valor: 'SABADO', etiqueta: 'Sábado' },
  { valor: 'DOMINGO', etiqueta: 'Domingo' },
];

export function fechaISO(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

export function hoyISO(): string {
  return fechaISO(new Date());
}

export function sumarDias(fecha: string, dias: number): string {
  const base = new Date(`${fecha}T00:00:00`);
  base.setDate(base.getDate() + dias);
  return fechaISO(base);
}

export function horaParaApi(hora: string): string {
  return hora.slice(0, 5);
}

@Pipe({ name: 'hora' })
export class HoraPipe implements PipeTransform {
  transform(hora: string | null | undefined, parte: 'completa' | 'numero' | 'periodo' = 'completa'): string {
    if (!hora) {
      return '';
    }
    const [h, m] = hora.split(':').map(Number);
    const numero = `${h % 12 || 12}:${String(m).padStart(2, '0')}`;
    const periodo = h < 12 ? 'a. m.' : 'p. m.';
    if (parte === 'numero') {
      return numero;
    }
    return parte === 'periodo' ? periodo : `${numero} ${periodo}`;
  }
}

@Pipe({ name: 'fecha' })
export class FechaPipe implements PipeTransform {
  transform(fecha: string | null | undefined, formato: 'larga' | 'corta' = 'larga'): string {
    if (!fecha) {
      return '';
    }
    const valor = new Date(fecha.length === 10 ? `${fecha}T00:00:00` : fecha);
    return formato === 'larga'
      ? valor.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : valor.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
  }
}

@Pipe({ name: 'estado' })
export class EstadoPipe implements PipeTransform {
  transform(estado: EstadoCita | null | undefined): string {
    return estado ? ETIQUETAS_ESTADO[estado] : 'Nueva';
  }
}

@Pipe({ name: 'dia' })
export class DiaPipe implements PipeTransform {
  transform(dia: DiaSemana): string {
    return DIAS_SEMANA.find((d) => d.valor === dia)?.etiqueta ?? dia;
  }
}
