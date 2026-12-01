import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { TableroComponent } from '../../shared/tablero';
import { mensajeDeError } from '../../core/errores';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, TableroComponent],
  template: `
    <section class="acceso">
      <app-tablero />
      <div class="acceso-formulario">
      <h1>Iniciar sesión</h1>
      <p class="texto-suave">Ingrese para reservar y gestionar sus citas.</p>

      @if (sesionExpirada) {
        <p class="mensaje-info" role="status">Su sesión expiró. Vuelva a iniciar sesión.</p>
      }

      <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
        <div class="campo">
          <label for="correo">Correo electrónico</label>
          <input id="correo" type="email" formControlName="correo" autocomplete="email"
                 [attr.aria-invalid]="invalido('correo')" aria-describedby="error-correo" />
          @if (invalido('correo')) {
            <small id="error-correo" class="error-campo">Ingrese un correo válido.</small>
          }
        </div>
        <div class="campo">
          <label for="contrasena">Contraseña</label>
          <input id="contrasena" type="password" formControlName="contrasena" autocomplete="current-password"
                 [attr.aria-invalid]="invalido('contrasena')" aria-describedby="error-contrasena" />
          @if (invalido('contrasena')) {
            <small id="error-contrasena" class="error-campo">La contraseña es obligatoria.</small>
          }
        </div>

        @if (error()) {
          <p class="mensaje-error" role="alert">{{ error() }}</p>
        }

        <button type="submit" class="boton boton-bloque" [disabled]="enviando()">
          {{ enviando() ? 'Ingresando…' : 'Ingresar' }}
        </button>
      </form>

      <p class="pie-tarjeta">¿No tiene cuenta? <a routerLink="/registro">Regístrese aquí</a></p>
      </div>
    </section>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly sesionExpirada = this.ruta.snapshot.queryParamMap.has('expirada');
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly intentoEnvio = signal(false);

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', Validators.required],
  });

  protected invalido(campo: 'correo' | 'contrasena'): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && (control.touched || this.intentoEnvio());
  }

  protected enviar(): void {
    this.intentoEnvio.set(true);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const { correo, contrasena } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.auth.iniciarSesion(correo, contrasena).subscribe({
      next: () => {
        const volver = this.ruta.snapshot.queryParamMap.get('volver');
        this.router.navigateByUrl(volver && !this.auth.esAdministrador() ? volver : this.auth.rutaInicio());
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }
}
