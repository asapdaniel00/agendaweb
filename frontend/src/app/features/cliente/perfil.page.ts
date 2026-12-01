import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UsuarioApi } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { erroresDeCampos, mensajeDeError } from '../../core/errores';
import { AvisosService } from '../../shared/avisos';
import { PATRON_CONTRASENA } from '../auth/registro.page';

type Campo = 'nombre' | 'correo' | 'contrasenaActual' | 'contrasenaNueva';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule],
  template: `
    <section class="tarjeta tarjeta-estrecha">
      <h1>Mi perfil</h1>
      <p class="texto-suave">Rol: {{ auth.esAdministrador() ? 'Administrador' : 'Cliente' }}</p>

      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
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

        <fieldset>
          <legend>Cambiar contraseña (opcional)</legend>
          <div class="campo">
            <label for="actual">Contraseña actual</label>
            <input id="actual" type="password" formControlName="contrasenaActual" autocomplete="current-password"
                   [attr.aria-invalid]="!!error('contrasenaActual')" aria-describedby="error-actual" />
            @if (error('contrasenaActual'); as mensaje) {
              <small id="error-actual" class="error-campo">{{ mensaje }}</small>
            }
          </div>
          <div class="campo">
            <label for="nueva">Nueva contraseña</label>
            <input id="nueva" type="password" formControlName="contrasenaNueva" autocomplete="new-password"
                   [attr.aria-invalid]="!!error('contrasenaNueva')" aria-describedby="ayuda-nueva error-nueva" />
            <small id="ayuda-nueva" class="ayuda-campo">Mínimo 8 caracteres, con al menos una letra y un número.</small>
            @if (error('contrasenaNueva'); as mensaje) {
              <small id="error-nueva" class="error-campo">{{ mensaje }}</small>
            }
          </div>
        </fieldset>

        @if (errorGeneral()) {
          <p class="mensaje-error" role="alert">{{ errorGeneral() }}</p>
        }

        <button type="submit" class="boton boton-bloque" [disabled]="enviando()">
          {{ enviando() ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </form>
    </section>
  `,
})
export class PerfilPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(UsuarioApi);
  private readonly avisos = inject(AvisosService);

  protected readonly enviando = signal(false);
  protected readonly intentoEnvio = signal(false);
  protected readonly errorGeneral = signal<string | null>(null);
  protected readonly erroresServidor = signal<Record<string, string>>({});

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    contrasenaActual: [''],
    contrasenaNueva: ['', Validators.pattern(PATRON_CONTRASENA)],
  });

  constructor() {
    this.api.perfil().subscribe({
      next: (usuario) => this.formulario.patchValue({ nombre: usuario.nombre, correo: usuario.correo }),
      error: (e) => this.errorGeneral.set(mensajeDeError(e)),
    });
  }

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
    if (campo === 'contrasenaActual' && this.formulario.controls.contrasenaNueva.value && !control.value) {
      return 'Ingrese su contraseña actual para cambiarla.';
    }
    return null;
  }

  protected guardar(): void {
    this.intentoEnvio.set(true);
    this.erroresServidor.set({});
    this.errorGeneral.set(null);
    const valores = this.formulario.getRawValue();
    if (this.formulario.invalid || (valores.contrasenaNueva && !valores.contrasenaActual)) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.api
      .actualizarPerfil({
        nombre: valores.nombre,
        correo: valores.correo,
        contrasenaActual: valores.contrasenaActual || null,
        contrasenaNueva: valores.contrasenaNueva || null,
      })
      .subscribe({
        next: (usuario) => {
          this.auth.actualizarUsuario(usuario);
          this.formulario.patchValue({ contrasenaActual: '', contrasenaNueva: '' });
          this.intentoEnvio.set(false);
          this.formulario.markAsUntouched();
          this.avisos.exito('Sus datos fueron actualizados.');
          this.enviando.set(false);
        },
        error: (e) => {
          this.erroresServidor.set(erroresDeCampos(e));
          this.errorGeneral.set(mensajeDeError(e));
          this.enviando.set(false);
        },
      });
  }
}
