import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { TableroComponent } from '../../shared/tablero';
import { erroresDeCampos, mensajeDeError } from '../../core/errores';
import { AvisosService } from '../../shared/avisos';

export const PATRON_CONTRASENA = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

function contrasenasIguales(grupo: AbstractControl): ValidationErrors | null {
  const contrasena = grupo.get('contrasena')?.value;
  const confirmacion = grupo.get('confirmacion')?.value;
  return contrasena && confirmacion && contrasena !== confirmacion ? { noCoinciden: true } : null;
}

type Campo = 'nombre' | 'correo' | 'contrasena' | 'confirmacion';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, TableroComponent],
  template: `
    <section class="acceso">
      <app-tablero />
      <div class="acceso-formulario">
      <h1>Crear cuenta</h1>
      <p class="texto-suave">Regístrese para reservar citas en línea.</p>

      <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
        <div class="campo">
          <label for="nombre">Nombre completo</label>
          <input id="nombre" formControlName="nombre" autocomplete="name" maxlength="100"
                 [attr.aria-invalid]="!!error('nombre')" aria-describedby="error-nombre" />
          @if (error('nombre'); as mensaje) {
            <small id="error-nombre" class="error-campo">{{ mensaje }}</small>
          }
        </div>
        <div class="campo">
          <label for="correo">Correo electrónico</label>
          <input id="correo" type="email" formControlName="correo" autocomplete="email" maxlength="150"
                 [attr.aria-invalid]="!!error('correo')" aria-describedby="error-correo" />
          @if (error('correo'); as mensaje) {
            <small id="error-correo" class="error-campo">{{ mensaje }}</small>
          }
        </div>
        <div class="campo">
          <label for="contrasena">Contraseña</label>
          <input id="contrasena" type="password" formControlName="contrasena" autocomplete="new-password"
                 [attr.aria-invalid]="!!error('contrasena')" aria-describedby="ayuda-contrasena error-contrasena" />
          <small id="ayuda-contrasena" class="ayuda-campo">Mínimo 8 caracteres, con al menos una letra y un número.</small>
          @if (error('contrasena'); as mensaje) {
            <small id="error-contrasena" class="error-campo">{{ mensaje }}</small>
          }
        </div>
        <div class="campo">
          <label for="confirmacion">Confirmar contraseña</label>
          <input id="confirmacion" type="password" formControlName="confirmacion" autocomplete="new-password"
                 [attr.aria-invalid]="!!error('confirmacion')" aria-describedby="error-confirmacion" />
          @if (error('confirmacion'); as mensaje) {
            <small id="error-confirmacion" class="error-campo">{{ mensaje }}</small>
          }
        </div>

        @if (errorGeneral()) {
          <p class="mensaje-error" role="alert">{{ errorGeneral() }}</p>
        }

        <button type="submit" class="boton boton-bloque" [disabled]="enviando()">
          {{ enviando() ? 'Creando cuenta…' : 'Crear cuenta' }}
        </button>
      </form>

      <p class="pie-tarjeta">¿Ya tiene cuenta? <a routerLink="/login">Inicie sesión</a></p>
      </div>
    </section>
  `,
})
export class RegistroPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly avisos = inject(AvisosService);

  protected readonly enviando = signal(false);
  protected readonly intentoEnvio = signal(false);
  protected readonly errorGeneral = signal<string | null>(null);
  protected readonly erroresServidor = signal<Record<string, string>>({});

  protected readonly formulario = inject(FormBuilder).nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      contrasena: ['', [Validators.required, Validators.pattern(PATRON_CONTRASENA)]],
      confirmacion: ['', Validators.required],
    },
    { validators: contrasenasIguales },
  );

  protected error(campo: Campo): string | null {
    const servidor = this.erroresServidor()[campo];
    if (servidor) {
      return servidor;
    }
    const control = this.formulario.controls[campo];
    if (!(control.touched || this.intentoEnvio())) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }
    if (control.hasError('email')) {
      return 'Ingrese un correo válido.';
    }
    if (control.hasError('pattern')) {
      return 'La contraseña no cumple los requisitos.';
    }
    if (control.hasError('maxlength')) {
      return 'El texto es demasiado largo.';
    }
    if (campo === 'confirmacion' && this.formulario.hasError('noCoinciden')) {
      return 'Las contraseñas no coinciden.';
    }
    return null;
  }

  protected enviar(): void {
    this.intentoEnvio.set(true);
    this.erroresServidor.set({});
    this.errorGeneral.set(null);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { nombre, correo, contrasena } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.auth.registrar(nombre, correo, contrasena).subscribe({
      next: (respuesta) => {
        this.avisos.exito(`¡Bienvenido(a), ${respuesta.usuario.nombre}! Su cuenta fue creada.`);
        this.router.navigateByUrl('/servicios');
      },
      error: (e) => {
        this.erroresServidor.set(erroresDeCampos(e));
        this.errorGeneral.set(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }
}
