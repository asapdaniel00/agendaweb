import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from './modelos';

function cuerpoApi(error: unknown): ApiError | null {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    return error.error as ApiError;
  }
  return null;
}

export function mensajeDeError(error: unknown, porDefecto = 'Ocurrió un error. Intente nuevamente'): string {
  if (error instanceof HttpErrorResponse && error.status === 0) {
    return 'No fue posible conectar con el servidor. Verifique que el backend esté en ejecución';
  }
  return cuerpoApi(error)?.mensaje ?? porDefecto;
}

export function erroresDeCampos(error: unknown): Record<string, string> {
  return cuerpoApi(error)?.errores ?? {};
}

export function esConflicto(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 409;
}
