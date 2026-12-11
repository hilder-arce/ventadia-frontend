# VentaDía — Frontend

Frontend de VentaDía: app pequeña para registrar productos, hacer ventas
y ver cuánto se vendió en el día.

## Stack

- Angular 21.2.33 (Standalone, sin NgModules, lazy loading por ruta)
- Tailwind CSS 4
- RxJS + HttpClient
- TypeScript

## Requisitos

- Node.js v24.22.1
- npm 10.9.4
- Backend corriendo en `http://localhost:3000` (ver `ventadia-backend`).
  La URL base de la API está en `src/environments/environment.ts`
  (`apiUrl: http://localhost:3000/api/v1`).

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm start
# o: ng serve
```

Abre `http://localhost:4200/`. La app recarga automáticamente al editar.

## Build de producción

```bash
npm run build
```

Los artefactos quedan en `dist/ventadia-frontend/`.

## Rutas

| Ruta | Pantalla | Protección |
| --- | --- | --- |
| `/login` | Login | Pública |
| `/dashboard` | Dashboard (total de hoy, ventas del día) | AuthGuard |
| `/products` | Productos (crear/editar/desactivar solo OWNER) | AuthGuard |
| `/sales/new` | Punto de venta (POS) | AuthGuard |
| `/reports` | Reporte del día | AuthGuard |

## Zona horaria

Todas las fechas `date=YYYY-MM-DD` que se envían a la API se calculan
en **America/Lima** con `Intl.DateTimeFormat('en-CA', { timeZone:
'America/Lima', ... })` (ver `src/app/shared/utils/date-lima.ts`),
nunca en la zona local del navegador. Las horas (`soldAt`, en UTC)
se muestran formateadas en America/Lima.

## Autenticación

El login guarda `accessToken` + usuario en `localStorage`. El
interceptor (`core/interceptors/auth.interceptor.ts`) añade
`Authorization: Bearer <token>` a cada petición y ante un 401 limpia
la sesión y redirige a `/login`. El botón **Cerrar sesión** del layout
llama a `POST /auth/logout` y limpia el token aunque el backend no
responda.
