#!/bin/bash

# =====================================================
# GASTROPYME SETUP SCRIPT
# =====================================================
# Este script automatiza la instalación y configuración inicial

echo "🍽️  Configurando GastroPyme..."
echo "================================="

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Función para mostrar errores
error() {
    echo -e "${RED}❌ Error: $1${NC}"
    exit 1
}

# Función para mostrar éxito
success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Función para mostrar advertencias
warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Verificar que Docker esté instalado
if ! command -v docker &> /dev/null; then
    error "Docker no está instalado. Por favor instala Docker primero."
fi

if ! command -v docker-compose &> /dev/null; then
    error "Docker Compose no está instalado. Por favor instala Docker Compose primero."
fi

success "Docker y Docker Compose están instalados"

# Crear directorio de scripts si no existe
mkdir -p backend/scripts
chmod +x backend/scripts/run-migrations.js

echo ""
echo "🐳 Levantando servicios con Docker..."
echo "===================================="

# Parar contenedores existentes si están corriendo
docker-compose down

# Construir y levantar servicios
docker-compose up -d --build

echo ""
echo "⏳ Esperando que PostgreSQL esté listo..."

# Esperar a que PostgreSQL esté listo
max_attempts=30
attempt=1

while [ $attempt -le $max_attempts ]; do
    if docker-compose exec db pg_isready -U admin -d restaurante_db >/dev/null 2>&1; then
        success "PostgreSQL está listo"
        break
    fi
    
    if [ $attempt -eq $max_attempts ]; then
        error "PostgreSQL no se pudo conectar después de $max_attempts intentos"
    fi
    
    echo "Intento $attempt/$max_attempts - Esperando..."
    sleep 2
    ((attempt++))
done

echo ""
echo "📦 Instalando dependencias del backend..."
echo "========================================"

# Instalar dependencias del backend
docker-compose exec backend npm install

success "Dependencias instaladas"

echo ""
echo "🗄️  Ejecutando migraciones de base de datos..."
echo "============================================="

# Ejecutar migraciones
docker-compose exec backend npm run db:migrate

if [ $? -eq 0 ]; then
    success "Migraciones ejecutadas exitosamente"
else
    error "Error ejecutando las migraciones"
fi

echo ""
echo "🔍 Verificando estado de la base de datos..."
echo "==========================================="

# Verificar estado de la base de datos
docker-compose exec backend npm run db:status

echo ""
echo "🎉 ¡Configuración completada!"
echo "============================"
echo ""
echo "URLs disponibles:"
echo "• Frontend: http://restaurante.agentesia.cloud (o http://localhost si es local)"
echo "• Backend API: http://api.restaurante.agentesia.cloud (o http://localhost:3000 si es local)"
echo "• Base de datos: localhost:5432 (solo localmente)"
echo ""
echo "Credenciales por defecto:"
echo "• Super Admin: emma@gastropyme.com / Emma#17219396"
echo "• Admin Demo: admin@demo.restaurante.com / Emma#17219396"
echo "• Empleado Demo: empleado@demo.restaurante.com / Emma#17219396"
echo ""
echo "Comandos útiles:"
echo "• Ver logs: docker-compose logs -f"
echo "• Reiniciar servicios: docker-compose restart"
echo "• Parar servicios: docker-compose down"
echo "• Estado de DB: docker-compose exec backend npm run db:status"
echo ""
echo "🚀 ¡GastroPyme está listo para usar!"