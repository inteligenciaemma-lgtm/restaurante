# 🍽️ GastroPyme - Sistema Integral para Restaurantes

GastroPyme es una plataforma SaaS completa diseñada para la gestión de restaurantes, que incluye funcionalidades de superadministrador para gestionar múltiples clientes y sus módulos.

## 🏗️ Arquitectura

### Esquemas de Base de Datos

El sistema utiliza PostgreSQL con 3 esquemas separados:

- **`platform`**: Datos del superadmin y clientes
- **`restaurant`**: Datos específicos de cada restaurante
- **`system`**: Auditoría y configuraciones del sistema

### Tecnologías

- **Backend**: Node.js + Express + PostgreSQL
- **Frontend**: HTML/CSS/JavaScript vanilla (demo)
- **Infraestructura**: Docker + Docker Compose + Traefik
- **Base de Datos**: PostgreSQL 13

## 🚀 Instalación Rápida

### Requisitos Previos

- Docker y Docker Compose instalados
- Puerto 3000 disponible (backend)
- Puerto 80 disponible (frontend)
- Puerto 5432 disponible (PostgreSQL)

### Instalación Automática

```bash
# Clonar o acceder al directorio del proyecto
cd /var/www/restaurante.agentesia.cloud

# Ejecutar el script de instalación
./setup.sh
```

### Instalación Manual

```bash
# 1. Levantar servicios
docker-compose up -d --build

# 2. Esperar que PostgreSQL esté listo
docker-compose exec db pg_isready -U admin -d restaurante_db

# 3. Instalar dependencias
docker-compose exec backend npm install

# 4. Ejecutar migraciones
docker-compose exec backend npm run db:migrate

# 5. Verificar estado
docker-compose exec backend npm run db:status
```

## 🗄️ Base de Datos

### Comandos de Migración

```bash
# Ejecutar migraciones pendientes
npm run db:migrate

# Ver estado de la base de datos
npm run db:status

# Resetear base de datos (solo desarrollo)
npm run db:reset
```

### Esquema Principal

#### Plataforma (Superadmin)
- `platform.super_admins` - Superadministradores
- `platform.clients` - Restaurantes clientes
- `platform.available_modules` - Módulos disponibles
- `platform.client_modules` - Módulos por cliente
- `platform.plan_limits` - Límites por plan

#### Restaurante
- `restaurant.users` - Usuarios del restaurante
- `restaurant.products` - Menú/productos
- `restaurant.categories` - Categorías de productos
- `restaurant.ingredients` - Inventario
- `restaurant.tables` - Mesas
- `restaurant.orders` - Órdenes/ventas
- `restaurant.customers` - Clientes del restaurante

#### Sistema
- `system.audit_log` - Log de auditoría
- `system.configurations` - Configuraciones
- `system.user_sessions` - Sesiones de usuario

## 🔌 API Endpoints

### Superadmin

```bash
GET /api/superadmin/clients                    # Obtener todos los clientes
GET /api/superadmin/modules                    # Obtener módulos disponibles
GET /api/superadmin/clients/:id/modules        # Obtener módulos de un cliente
PUT /api/superadmin/clients/:id/modules        # Actualizar módulos de un cliente
GET /api/superadmin/dashboard                  # Dashboard del superadmin
```

### Restaurante

```bash
GET /api/restaurant/:clientId/products         # Productos del restaurante
GET /api/restaurant/:clientId/inventory        # Inventario del restaurante
```

### Sistema

```bash
GET /                                          # Health check
GET /api/data                                  # Datos legacy (compatibilidad)
```

## 👥 Usuarios por Defecto

### Super Administrador
- **Email**: `emma@gastropyme.com`
- **Contraseña**: `Emma#17219396`

### Restaurante Demo
- **Admin**: `admin@demo.restaurante.com` / `Emma#17219396`
- **Empleado**: `empleado@demo.restaurante.com` / `Emma#17219396`

## 📊 Planes y Módulos

### Planes Disponibles

| Plan | Precio | Módulos | Productos | Clientes | Usuarios |
|------|---------|---------|-----------|----------|-----------|
| Básico | $99,000/mes | 3 | 20 | 50 | 2 |
| Emprendedor | $135,000/mes | 5 | 40 | 100 | 5 |
| Profesional | $229,000/mes | 8 | 60 | 200 | 8 |

### Módulos Disponibles

1. **POS** 💳 - Punto de venta digital
2. **Usuarios y Caja** 👥 - Gestión de equipo y dinero
3. **Inventario** 📦 - Control de costos
4. **Informes** 📈 - Análisis de datos
5. **Asesor IA** 🤖 - Consultor inteligente
6. **Gestión de Mesas** 🪑 - Mapa del restaurante
7. **CRM y Lealtad** ❤️ - Programa de clientes
8. **Auditoría** 🔒 - Registro de acciones

## 🐳 Docker

### Servicios

- **db**: PostgreSQL 13
- **backend**: Node.js API
- **frontend**: Nginx estático

### Comandos Útiles

```bash
# Ver logs
docker-compose logs -f

# Reiniciar servicios
docker-compose restart

# Parar servicios
docker-compose down

# Acceder al contenedor del backend
docker-compose exec backend bash

# Acceder a PostgreSQL
docker-compose exec db psql -U admin -d restaurante_db
```

## 🌐 URLs

### Producción
- **Frontend**: https://restaurante.agentesia.cloud
- **API**: https://api.restaurante.agentesia.cloud

### Desarrollo Local
- **Frontend**: http://localhost
- **API**: http://localhost:3000
- **Base de Datos**: localhost:5432

## 🔧 Configuración

### Variables de Entorno

```bash
# Backend
DATABASE_URL=postgres://admin:admin@db:5432/restaurante_db
NODE_ENV=production

# Base de Datos
POSTGRES_USER=admin
POSTGRES_PASSWORD=admin
POSTGRES_DB=restaurante_db
```

### Archivos de Configuración

- `docker-compose.yml` - Configuración de Docker
- `backend/config/database.js` - Configuración de BD
- `backend/migrations/` - Migraciones SQL
- `backend/scripts/` - Scripts de utilidad

## 📈 Funcionalidad del Superadmin

### Dashboard
- Total de clientes
- Clientes activos
- Ingresos totales
- Módulos disponibles

### Gestión de Clientes
- Lista de todos los restaurantes
- Información de contacto y plan
- Estado de cada cliente
- Módulos activos por cliente

### Gestión de Módulos
- Activar/desactivar módulos por cliente
- Vista de todos los módulos disponibles
- Control granular por funcionalidad

## 🔒 Seguridad

- Contraseñas hasheadas con bcrypt
- Separación de esquemas en BD
- Log completo de auditoría
- Validación de permisos por rol
- Transacciones para operaciones críticas

## 🚧 Desarrollo

### Estructura del Proyecto

```
├── backend/
│   ├── config/database.js      # Configuración de BD
│   ├── migrations/             # Migraciones SQL
│   ├── scripts/               # Scripts de utilidad
│   └── server.js              # Servidor principal
├── frontend/                  # Frontend estático
├── docker-compose.yml         # Docker Compose
├── setup.sh                   # Script de instalación
└── README.md                  # Este archivo
```

### Próximos Pasos

1. **Autenticación completa** - JWT, roles, permisos
2. **Panel de Superadmin** - UI completa según PDF de diseño
3. **API completa del restaurante** - Todos los módulos
4. **Dashboard del restaurante** - Interfaz de administrador
5. **POS completo** - Sistema de punto de venta
6. **Informes avanzados** - Analytics y reportes
7. **IA Advisor** - Recomendaciones inteligentes

## 🆘 Soporte

### Logs y Debugging

```bash
# Ver logs del backend
docker-compose logs backend

# Ver logs de la base de datos
docker-compose logs db

# Estado de la base de datos
docker-compose exec backend npm run db:status

# Conectar a PostgreSQL
docker-compose exec db psql -U admin -d restaurante_db
```

### Problemas Comunes

1. **Puerto ocupado**: Cambiar puertos en docker-compose.yml
2. **BD no conecta**: Verificar que PostgreSQL esté corriendo
3. **Migraciones fallan**: Verificar sintaxis SQL y conexión
4. **Permisos**: Verificar permisos de archivos y directorio

---

## 📝 Notas de la Clave Emma#17219396

Esta clave se usa como contraseña por defecto para todos los usuarios del sistema durante el desarrollo. En producción, cada usuario debe tener su propia contraseña segura.

¡GastroPyme está listo para revolucionar la gestión de restaurantes! 🚀