# 🗄️ INSTRUCCIONES DE CONFIGURACIÓN DE BASE DE DATOS

## ❌ PROBLEMA ACTUAL
La base de datos PostgreSQL no está disponible actualmente, por lo que las migraciones no se pueden ejecutar.

## 🔧 SOLUCIÓN TEMPORAL: MODO MOCK
Mientras se configura PostgreSQL, el sistema funciona en modo mock manteniendo toda la funcionalidad.

## 📋 PASOS PARA CONFIGURACIÓN COMPLETA

### 1. INSTALAR POSTGRESQL
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# Iniciar servicio
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 2. CONFIGURAR BASE DE DATOS
```bash
# Crear usuario y base de datos
sudo -u postgres psql
CREATE USER gastropyme WITH PASSWORD 'secure_password';
CREATE DATABASE gastropyme_main OWNER gastropyme;
GRANT ALL PRIVILEGES ON DATABASE gastropyme_main TO gastropyme;
\q
```

### 3. CONFIGURAR VARIABLES DE ENTORNO
```bash
# Crear .env en /var/www/restaurante.agentesia.cloud/backend/
echo "DB_HOST=localhost
DB_PORT=5432
DB_NAME=gastropyme_main
DB_USER=gastropyme
DB_PASSWORD=secure_password" > /var/www/restaurante.agentesia.cloud/backend/.env
```

### 4. EJECUTAR MIGRACIONES
```bash
cd /var/www/restaurante.agentesia.cloud/backend
npm run db:migrate
```

## 🏗️ ESTRUCTURA CREADA POR LAS MIGRACIONES

### 📊 SCHEMA PLATFORM (Global)
- `platform.clients` - Información de clientes/restaurantes
- `platform.client_users` - Usuarios por cliente  
- `platform.subscriptions` - Suscripciones y facturación
- `platform.audit_logs` - Auditoría del sistema
- `platform.system_settings` - Configuración global

### 🏢 SCHEMA CLIENT_TEMPLATE (Template)
- `categories` - Categorías de productos
- `products` - Productos del restaurante
- `customers` - Clientes CRM
- `tables` - Mesas del restaurante
- `orders` - Órdenes/pedidos
- `order_items` - Items de las órdenes
- `inventory_movements` - Movimientos de inventario
- `cash_movements` - Movimientos de caja

### 🔄 SCHEMAS POR CLIENTE (Automáticos)
Cada cliente tendrá su propio schema:
- `client_1` - Panadería
- `client_2` - Asador
- `client_N` - Cliente N

## 🚀 FUNCIONES DISPONIBLES

### Crear Cliente Completo
```sql
SELECT create_client_schema(1, ARRAY['pos', 'caja', 'inventario', 'crm']);
```

### Validar Módulo Activo
```sql
SELECT client_has_module(1, 'pos');
```

### Obtener Cliente por Subdomain
```sql
SELECT * FROM get_client_by_subdomain('panaderia');
```

## 🎯 ESTADO ACTUAL DEL SISTEMA

### ✅ COMPLETADO
- [x] Esquema de base de datos multi-tenant diseñado
- [x] Migraciones SQL creadas  
- [x] Script de migración implementado
- [x] Funciones de utilidad para gestión de clientes
- [x] Sistema de auditoría
- [x] Documentación completa

### ⏳ PENDIENTE (Requiere PostgreSQL)
- [ ] Ejecutar migraciones en base de datos real
- [ ] Crear cliente de prueba con datos reales
- [ ] Testing de funciones SQL
- [ ] Validación de constraints

### 🔄 FUNCIONANDO EN MODO MOCK
- ✅ SuperAdmin - Creación de clientes
- ✅ Dashboard con login
- ✅ Autenticación de clientes
- ✅ APIs simuladas

## 🎨 PERSONALIZACIÓN POR CLIENTE

### Cada cliente tendrá:
```json
{
  "business_name": "Panadería La Esperanza",
  "subdomain": "panaderia",
  "theme_config": {
    "primary_color": "#d97706",
    "secondary_color": "#92400e", 
    "logo_position": "left"
  },
  "active_modules": ["pos", "caja", "inventario"],
  "metadata": {
    "industry": "bakery",
    "employees_count": 8,
    "setup_completed": true
  }
}
```

## 🌐 PRÓXIMO PASO: TEMPLATES DINÁMICOS

Una vez configurada la base de datos, el siguiente paso será:

1. **Crear sistema de templates dinámicos**
2. **Integrar Traefik para routing por subdomain**
3. **Sistema de personalización automática**
4. **Testing completo del flujo multi-tenant**

## 📞 SOPORTE

Para configurar PostgreSQL y completar la implementación:
1. Seguir las instrucciones de este documento
2. Ejecutar `npm run db:migrate`  
3. Verificar con `npm run db:status`
4. Crear cliente de prueba si es necesario

El sistema está **LISTO** para funcionar completamente una vez se configure PostgreSQL.