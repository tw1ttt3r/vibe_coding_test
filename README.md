# API REST de eventos (Express + TypeScript)

## Requisitos
- Node.js 20+

## Instalación
```bash
npm install
```

## Ejecutar en desarrollo
```bash
npm run dev
```

## Endpoints solicitados

### Autenticación
- `POST /auth/register` → registro inicial (devuelve JWT)
- `POST /auth/login` → login (devuelve JWT)

### Creación de usuarios
- `POST /users` (requiere JWT de admin)

### Listar eventos
- `GET /events` (requiere JWT)

### Listar asistentes
- `GET /events/:eventId/attendees` (requiere JWT)

### Registro de evento
- `POST /events/:eventId/register` (requiere JWT)

## Credenciales seed
- `admin@example.com`
- `admin123`
