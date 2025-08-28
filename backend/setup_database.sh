#!/bin/bash

# =====================================================
# SCRIPT DE CONFIGURACIÓN DE BASE DE DATOS GASTROPYME
# =====================================================

# Configuración de colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para mostrar mensajes con colores
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

# Banner
echo -e "${BLUE}"
echo "=================================================="
echo "     🍽️ GASTROPYME DATABASE SETUP 🍽️"
echo "=================================================="
echo -e "${NC}"

# Verificar si Docker está corriendo
if ! docker ps >/dev/null 2>&1; then
    print_error "Docker no está corriendo. Inicia Docker y vuelve a ejecutar el script."
    exit 1
fi

print_info "Configurando base de datos PostgreSQL..."

# Variables de configuración
DB_NAME="gastropyme_db"
DB_USER="gastropyme_user"
DB_PASS="gastropyme_2024!"
DB_PORT="5432"

# Verificar si el contenedor ya existe
if docker ps -a | grep -q postgres_gastropyme; then
    print_warning "El contenedor postgres_gastropyme ya existe."
    read -p "¿Deseas eliminarlo y crear uno nuevo? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_info "Eliminando contenedor existente..."
        docker rm -f postgres_gastropyme >/dev/null 2>&1
    else
        print_info "Usando contenedor existente..."
    fi
fi

# Crear y ejecutar contenedor PostgreSQL
if ! docker ps | grep -q postgres_gastropyme; then
    print_info "Creando contenedor PostgreSQL..."
    docker run -d \
        --name postgres_gastropyme \
        --restart always \
        -e POSTGRES_DB=$DB_NAME \
        -e POSTGRES_USER=$DB_USER \
        -e POSTGRES_PASSWORD=$DB_PASS \
        -p $DB_PORT:5432 \
        -v gastropyme_data:/var/lib/postgresql/data \
        postgres:15-alpine

    # Esperar a que PostgreSQL esté listo
    print_info "Esperando a que PostgreSQL esté listo..."
    sleep 10

    # Verificar conexión
    for i in {1..30}; do
        if docker exec postgres_gastropyme pg_isready -U $DB_USER -d $DB_NAME >/dev/null 2>&1; then
            print_status "PostgreSQL está listo!"
            break
        fi
        if [ $i -eq 30 ]; then
            print_error "Timeout esperando a PostgreSQL"
            exit 1
        fi
        sleep 2
    done
else
    print_status "Contenedor PostgreSQL ya está corriendo"
fi

# Ejecutar migraciones
print_info "Ejecutando migraciones..."

# Buscar archivos de migración
MIGRATIONS_DIR="./migrations"
if [ ! -d "$MIGRATIONS_DIR" ]; then
    print_error "Directorio de migraciones no encontrado: $MIGRATIONS_DIR"
    exit 1
fi

# Ejecutar cada migración en orden
for migration in "$MIGRATIONS_DIR"/*.sql; do
    if [ -f "$migration" ]; then
        filename=$(basename "$migration")
        print_info "Ejecutando $filename..."
        
        if docker exec -i postgres_gastropyme psql -U $DB_USER -d $DB_NAME < "$migration" >/dev/null 2>&1; then
            print_status "$filename completada"
        else
            print_warning "$filename ya ejecutada o error (continuando...)"
        fi
    fi
done

# Verificar que las tablas se crearon correctamente
print_info "Verificando estructura de base de datos..."

# Contar tablas por esquema
PLATFORM_TABLES=$(docker exec postgres_gastropyme psql -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'platform';" | tr -d ' ')
RESTAURANT_TABLES=$(docker exec postgres_gastropyme psql -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'restaurant';" | tr -d ' ')
SYSTEM_TABLES=$(docker exec postgres_gastropyme psql -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'system';" | tr -d ' ')

print_status "Esquema 'platform': $PLATFORM_TABLES tablas"
print_status "Esquema 'restaurant': $RESTAURANT_TABLES tablas"
print_status "Esquema 'system': $SYSTEM_TABLES tablas"

# Verificar datos de ejemplo
CLIENTS_COUNT=$(docker exec postgres_gastropyme psql -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM platform.clients;" | tr -d ' ')
SUPERADMINS_COUNT=$(docker exec postgres_gastropyme psql -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM platform.super_admins;" | tr -d ' ')

print_status "Clientes de ejemplo: $CLIENTS_COUNT"
print_status "Superadministradores: $SUPERADMINS_COUNT"

# Mostrar información de conexión
echo
print_info "Información de conexión:"
echo "  Host: localhost"
echo "  Puerto: $DB_PORT"
echo "  Base de datos: $DB_NAME"
echo "  Usuario: $DB_USER"
echo "  Contraseña: $DB_PASS"

echo
print_info "Credenciales de superadministrador:"
echo "  📧 Email: admin@gastropyme.com"
echo "  🔑 Contraseña: admin123"
echo
echo "  📧 Email: emma@gastropyme.com" 
echo "  🔑 Contraseña: Emma#17219396"
echo
echo "  📧 Email: carlos@gastropyme.com"
echo "  🔑 Contraseña: carlos2024"

echo
print_info "Acceso al panel de superadministrador:"
echo "  🌐 URL: https://restaurante.agentesia.cloud/superadmin.html"
echo "  🏠 Local: http://localhost/superadmin.html"

# Test de conexión final
print_info "Probando conexión final..."
if docker exec postgres_gastropyme psql -U $DB_USER -d $DB_NAME -c "SELECT 'Conexión exitosa' as status;" >/dev/null 2>&1; then
    print_status "¡Base de datos configurada exitosamente!"
else
    print_error "Error en la conexión final"
    exit 1
fi

echo -e "${GREEN}"
echo "=================================================="
echo "     ✅ CONFIGURACIÓN COMPLETADA ✅"
echo "=================================================="
echo -e "${NC}"

echo "🚀 La base de datos GastroPyme está lista para usar!"
echo "📚 Revisa el archivo SUPERADMIN.md para más información"