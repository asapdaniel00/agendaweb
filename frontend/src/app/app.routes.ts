import { Routes } from '@angular/router';
import { administradorGuard, autenticadoGuard, clienteGuard, invitadoGuard } from './core/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'servicios' },
  {
    path: 'login',
    title: 'Iniciar sesión · AgendaWeb',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    title: 'Crear cuenta · AgendaWeb',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: 'servicios',
    title: 'Servicios · AgendaWeb',
    loadComponent: () => import('./features/cliente/servicios.page').then((m) => m.ServiciosPage),
  },
  {
    path: 'reservar/:idServicio',
    title: 'Reservar cita · AgendaWeb',
    canActivate: [clienteGuard],
    loadComponent: () => import('./features/cliente/reservar.page').then((m) => m.ReservarPage),
  },
  {
    path: 'mis-citas',
    title: 'Mis citas · AgendaWeb',
    canActivate: [clienteGuard],
    loadComponent: () => import('./features/cliente/mis-citas.page').then((m) => m.MisCitasPage),
  },
  {
    path: 'mis-citas/:idCita/reprogramar',
    title: 'Reprogramar cita · AgendaWeb',
    canActivate: [clienteGuard],
    loadComponent: () => import('./features/cliente/reprogramar.page').then((m) => m.ReprogramarPage),
  },
  {
    path: 'perfil',
    title: 'Mi perfil · AgendaWeb',
    canActivate: [autenticadoGuard],
    loadComponent: () => import('./features/cliente/perfil.page').then((m) => m.PerfilPage),
  },
  {
    path: 'admin',
    canActivate: [administradorGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'citas' },
      {
        path: 'citas',
        title: 'Agenda general · AgendaWeb',
        loadComponent: () => import('./features/admin/citas-admin.page').then((m) => m.CitasAdminPage),
      },
      {
        path: 'servicios',
        title: 'Servicios · Administración',
        loadComponent: () => import('./features/admin/servicios-admin.page').then((m) => m.ServiciosAdminPage),
      },
      {
        path: 'prestadores',
        title: 'Prestadores · Administración',
        loadComponent: () => import('./features/admin/prestadores-admin.page').then((m) => m.PrestadoresAdminPage),
      },
      {
        path: 'horarios',
        title: 'Horarios · Administración',
        loadComponent: () => import('./features/admin/horarios-admin.page').then((m) => m.HorariosAdminPage),
      },
    ],
  },
  { path: '**', redirectTo: 'servicios' },
];
