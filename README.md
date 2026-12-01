# AgendaWeb

Sistema web de agendamiento de citas. Proyecto académico de Ingeniería de Software I.

Los clientes se registran, consultan servicios y horarios libres, reservan, reprograman y cancelan citas. El administrador gestiona servicios, prestadores, horarios y bloqueos, y supervisa la agenda.

| Capa | Tecnología |
| --- | --- |
| Frontend | Angular 21 (componentes standalone, signals, sin Zone.js) |
| Backend | Java 17, Spring Boot 3.5, Spring Security (JWT), Spring Data JPA |
| Base de datos | PostgreSQL 17 con migraciones Flyway (H2 opcional para desarrollo) |
| Pruebas | JUnit 5 + MockMvc (backend), Vitest (frontend), colección Postman |

## Cómo ejecutarlo

### Requisitos

- Java 17 y Maven 3.9
- Node.js 20.19+ / 22.12+ / 24+
- Docker Desktop (solo si usa PostgreSQL)

### 1. Base de datos

Con PostgreSQL (recomendado, es la configuración por defecto):

```bash
docker compose up -d
```

### 2. Backend (puerto 8080)

```bash
cd backend
mvn spring-boot:run
```

Sin Docker, use el perfil H2 (base de datos en archivo `backend/data/`):

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=h2
```

### 3. Frontend (puerto 4200)

```bash
cd frontend
npm install
npm start
```

Abra http://localhost:4200. El servidor de desarrollo redirige `/api` al backend (`proxy.conf.json`).

### Usuarios de demostración

Se crean automáticamente la primera vez que arranca el backend con la base vacía:

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@agendaweb.com | Admin1234 |
| Cliente | cliente@agendaweb.com | Cliente1234 |

También se crean 4 servicios (uno inactivo), 2 prestadores y horarios de lunes a viernes 8:00–12:00 y 14:00–18:00.

## Pruebas

```bash
cd backend && mvn test           # 20 pruebas: reglas de negocio + API completa
cd frontend && npx ng test --watch=false
```

La colección `docs/AgendaWeb.postman_collection.json` recorre el flujo completo de la API. Ajuste la variable `fecha` a un día hábil futuro.

## Arquitectura

Cliente-servidor en tres capas (RNF-08). El backend se organiza por funcionalidad y, dentro de cada una, en controlador → servicio → repositorio:

```
backend/src/main/java/com/agendaweb/
├── auth/            registro e inicio de sesión (JWT)
├── usuario/         perfil del usuario
├── servicio/        catálogo de servicios
├── prestador/       prestadores o recursos de atención
├── agenda/          horarios semanales y bloqueos
├── disponibilidad/  cálculo de franjas libres (CalculadoraFranjas es lógica pura)
├── cita/            reservas, estados e historial
└── compartido/      seguridad, manejo de errores, configuración
```

```
frontend/src/app/
├── core/        modelos, sesión, interceptor JWT, guards, clientes de la API
├── shared/      pipes de formato, avisos, diálogo de confirmación, buscador de franjas
└── features/    auth/, cliente/, admin/ (una página por ruta, cargadas de forma diferida)
```

### Cómo se evita la doble reserva (RN-01, RN-06, RNF-07)

Tres barreras, de la más visible a la más profunda:

1. **Interfaz**: solo muestra franjas libres (no pasadas, no bloqueadas, no ocupadas).
2. **Servicio**: al confirmar, se bloquea la fila del prestador (`SELECT ... FOR UPDATE`) y se revalida la disponibilidad dentro de la misma transacción. Dos reservas simultáneas para el mismo prestador se atienden una después de la otra.
3. **Base de datos**: una restricción de exclusión de PostgreSQL (`EXCLUDE USING gist`) impide que existan dos citas activas superpuestas para el mismo prestador, aunque alguien escriba directo en la base.

## API REST

| Método | Ruta | Acceso | Requisito |
| --- | --- | --- | --- |
| POST | `/api/auth/registro` | Público | RF-01 |
| POST | `/api/auth/login` | Público | RF-02 |
| GET / PUT | `/api/usuarios/me` | Autenticado | RF-03 |
| GET | `/api/servicios` | Público | RF-04 |
| GET | `/api/prestadores` | Público | — |
| GET | `/api/disponibilidad?idServicio&fecha[&idPrestador]` | Público | RF-08 |
| POST | `/api/citas` | Cliente | RF-09, RF-10 |
| GET | `/api/citas/mias` | Autenticado | RF-11 |
| PUT | `/api/citas/{id}/reprogramar` | Propietario o admin | RF-12 |
| PUT | `/api/citas/{id}/cancelar` | Propietario o admin | RF-13 |
| GET | `/api/citas/{id}/historial` | Propietario o admin | RNF-13 |
| GET / POST / PUT | `/api/admin/servicios` | Admin | RF-05 |
| GET / POST / PUT | `/api/admin/prestadores` | Admin | — |
| GET / POST / PUT / DELETE | `/api/admin/horarios` | Admin | RF-06 |
| GET / POST / DELETE | `/api/admin/bloqueos` | Admin | RF-07 |
| GET | `/api/admin/citas?desde&hasta&estado&idPrestador` | Admin | RF-14 |
| PUT | `/api/admin/citas/{id}/estado` | Admin | RF-15 |

Los errores siguen un formato único: `{ "estado": 409, "mensaje": "...", "errores": { "campo": "..." } }`. Códigos: 400 datos inválidos o regla de negocio, 401 sin sesión, 403 sin permiso, 404 no existe, 409 conflicto de horario o correo duplicado.

## Reglas de negocio implementadas

| Regla | Dónde se aplica |
| --- | --- |
| RN-01 Sin citas superpuestas por prestador | `DisponibilidadService.exigirDisponible` + restricción `ex_cita_sin_solapamiento` |
| RN-02 Solo fechas futuras dentro del horario | `DisponibilidadService` (reloj del servidor, zona America/Bogota) |
| RN-03 La duración define la franja ocupada | `hora_fin = hora_inicio + duración del servicio` |
| RN-04 Solo el propietario modifica su cita; el admin gestiona todas | `CitaService.buscarAutorizada` |
| RN-05 Completadas y canceladas no se reprograman | `CitaService.reprogramar`, `EstadoCita` |
| RN-06 El servidor revalida al confirmar | Bloqueo pesimista + revalidación en la transacción |

Transiciones de estado válidas: `PENDIENTE → CONFIRMADA | CANCELADA`, `CONFIRMADA → COMPLETADA | CANCELADA`. Reprogramar devuelve la cita a `PENDIENTE`. Cada cambio queda en `cita_historial`.

## Cambios respecto a los diagramas entregados

Para cumplir requisitos que los diagramas no cubrían, el modelo agrega:

- Tabla **`cita_historial`** (id_historial, id_cita, id_usuario, estado_anterior, estado_nuevo, detalle, fecha): cumple HU-12 ("queda registro del estado") y RNF-13.
- `cita.fecha_creacion` es `TIMESTAMP` (en el diagrama era `date`).
- La herencia Cliente/Administrador del diagrama de clases se implementa con el atributo `rol` de `Usuario` (herencia de tabla única).

Conviene actualizar el diagrama de base de datos y el de clases con estos puntos antes de la entrega final.

## Respaldo y restauración (RNF-12)

```bash
docker exec agendaweb-db pg_dump -U agendaweb agendaweb > respaldo.sql
docker exec -i agendaweb-db psql -U agendaweb agendaweb < respaldo.sql
```
