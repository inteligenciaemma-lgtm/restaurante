#!/bin/bash

# Script de exportación completa del proyecto restaurante.agentesia.cloud
# Autor: Claude Code
# Fecha: $(date)

set -e  # Salir en caso de error

EXPORT_DIR="restaurante_export_$(date +%Y%m%d_%H%M%S)"
PROJECT_NAME="restauranteagentesiacloud"

echo "🚀 Iniciando exportación completa del proyecto restaurante.agentesia.cloud"
echo "📁 Directorio de exportación: $EXPORT_DIR"

# Crear directorio de exportación
mkdir -p "$EXPORT_DIR"
cd "$EXPORT_DIR"

echo "📋 Paso 1: Exportando código fuente del proyecto..."
# Copiar todo el código fuente
cp -r /var/www/restaurante.agentesia.cloud project_source/
echo "✅ Código fuente exportado"

echo "🐳 Paso 2: Exportando imágenes Docker..."
mkdir docker_images

# Exportar imagen del backend (custom)
echo "Exportando imagen del backend..."
docker save ${PROJECT_NAME}-backend:latest > docker_images/restaurante-backend.tar

# Exportar imágenes base necesarias
echo "Exportando PostgreSQL 13..."
docker save postgres:13-alpine > docker_images/postgres-13-alpine.tar

echo "Exportando Nginx Alpine..."
docker save nginx:alpine > docker_images/nginx-alpine.tar

echo "✅ Imágenes Docker exportadas"

echo "💾 Paso 3: Exportando base de datos..."
mkdir database_backup

# Hacer backup de la base de datos PostgreSQL
echo "Creando backup de la base de datos restaurante_db..."
docker exec restaurante-db pg_dump -U admin -d restaurante_db > database_backup/restaurante_db_backup.sql

# Exportar esquema por separado
docker exec restaurante-db pg_dump -U admin -d restaurante_db -s > database_backup/restaurante_db_schema.sql

# Exportar solo datos
docker exec restaurante-db pg_dump -U admin -d restaurante_db -a > database_backup/restaurante_db_data.sql

echo "✅ Base de datos exportada"

echo "📦 Paso 4: Exportando volúmenes Docker..."
mkdir volumes_backup

# Crear backup del volumen de PostgreSQL
docker run --rm -v ${PROJECT_NAME}_postgres_data:/source -v $(pwd)/volumes_backup:/backup alpine tar czf /backup/postgres_data_volume.tar.gz -C /source .

echo "✅ Volúmenes exportados"

echo "📄 Paso 5: Creando documentación y scripts de importación..."

# Crear script de importación
cat > import_project.sh << 'EOL'
#!/bin/bash

# Script de importación del proyecto restaurante.agentesia.cloud
set -e

echo "🚀 Iniciando importación del proyecto restaurante.agentesia.cloud"

echo "📁 Paso 1: Copiando código fuente..."
if [ -d "project_source" ]; then
    cp -r project_source /var/www/restaurante.agentesia.cloud
    echo "✅ Código fuente copiado"
else
    echo "❌ Error: Directorio project_source no encontrado"
    exit 1
fi

echo "🐳 Paso 2: Cargando imágenes Docker..."
if [ -d "docker_images" ]; then
    docker load < docker_images/restaurante-backend.tar
    docker load < docker_images/postgres-13-alpine.tar  
    docker load < docker_images/nginx-alpine.tar
    echo "✅ Imágenes Docker cargadas"
else
    echo "❌ Error: Directorio docker_images no encontrado"
    exit 1
fi

echo "📦 Paso 3: Restaurando volúmenes..."
if [ -f "volumes_backup/postgres_data_volume.tar.gz" ]; then
    docker volume create restauranteagentesiacloud_postgres_data
    docker run --rm -v restauranteagentesiacloud_postgres_data:/target -v $(pwd)/volumes_backup:/backup alpine tar xzf /backup/postgres_data_volume.tar.gz -C /target
    echo "✅ Volúmenes restaurados"
else
    echo "⚠️  Advertencia: Backup de volúmenes no encontrado"
fi

echo "🐳 Paso 4: Levantando contenedores..."
cd /var/www/restaurante.agentesia.cloud
docker-compose up -d

echo "⏳ Esperando que los servicios estén listos..."
sleep 30

echo "💾 Paso 5: Restaurando base de datos (opcional)..."
if [ -f "$(pwd)/../database_backup/restaurante_db_backup.sql" ]; then
    echo "¿Deseas restaurar la base de datos desde el backup? (y/n)"
    read -r response
    if [ "$response" = "y" ] || [ "$response" = "Y" ]; then
        docker exec -i restaurante-db psql -U admin -d restaurante_db < ../database_backup/restaurante_db_backup.sql
        echo "✅ Base de datos restaurada"
    fi
fi

echo "🎉 ¡Importación completada!"
echo "🌐 El proyecto debería estar disponible en: http://localhost o tu dominio configurado"
echo "🔧 Para verificar el estado: docker-compose ps"
EOL

chmod +x import_project.sh

# Crear README de la exportación
cat > README_EXPORTACION.md << 'EOL'
# Exportación del Proyecto restaurante.agentesia.cloud

Esta exportación contiene todos los componentes necesarios para recrear el proyecto completo.

## Contenido de la exportación:

### 📁 project_source/
Código fuente completo del proyecto incluyendo:
- Backend (Node.js/Express)  
- Frontend (HTML/CSS/JS con Nginx)
- Configuración Docker (docker-compose.yml, Dockerfile)
- Migraciones de base de datos
- Documentación

### 🐳 docker_images/
Imágenes Docker necesarias:
- `restaurante-backend.tar` - Imagen personalizada del backend
- `postgres-13-alpine.tar` - Base de datos PostgreSQL 13
- `nginx-alpine.tar` - Servidor web Nginx

### 💾 database_backup/
Backups de la base de datos PostgreSQL:
- `restaurante_db_backup.sql` - Backup completo (esquema + datos)
- `restaurante_db_schema.sql` - Solo esquema de la base de datos
- `restaurante_db_data.sql` - Solo datos de la base de datos

### 📦 volumes_backup/
Backup de volúmenes Docker:
- `postgres_data_volume.tar.gz` - Datos persistentes de PostgreSQL

## Instrucciones de importación:

1. **Copiar la exportación** al servidor de destino
2. **Ejecutar el script de importación**:
   ```bash
   chmod +x import_project.sh
   ./import_project.sh
   ```

3. **Verificar el funcionamiento**:
   ```bash
   docker-compose ps
   docker-compose logs
   ```

## Requisitos del sistema destino:

- Docker Engine 20.10+
- Docker Compose 2.0+
- Mínimo 4GB RAM
- Mínimo 10GB espacio en disco
- Puertos disponibles: 80, 443, 3001, 5432

## Configuración de red:

El proyecto utiliza:
- Red interna: `internal_network` (bridge)
- Red externa: `dokploy-network` (overlay) - para Traefik/proxy reverso
- Dominio: `restaurante.agentesia.cloud`

## Variables de entorno importantes:

- `POSTGRES_USER=admin`
- `POSTGRES_PASSWORD=admin` 
- `POSTGRES_DB=restaurante_db`
- `DATABASE_URL=postgres://admin:admin@restaurante-db:5432/restaurante_db`

⚠️ **Importante**: Cambiar las credenciales por defecto en producción.

## Soporte:

Si encuentras problemas durante la importación:

1. Verificar logs: `docker-compose logs`
2. Verificar estado: `docker-compose ps`  
3. Reiniciar servicios: `docker-compose restart`
4. Reconstruir: `docker-compose up --build -d`
EOL

# Crear manifiesto de la exportación
cat > MANIFEST.json << EOL
{
  "export_info": {
    "project_name": "restaurante.agentesia.cloud",
    "export_date": "$(date -Iseconds)",
    "export_version": "1.0",
    "exported_by": "Claude Code"
  },
  "components": {
    "source_code": {
      "path": "project_source/",
      "description": "Código fuente completo del proyecto"
    },
    "docker_images": {
      "path": "docker_images/", 
      "images": [
        "restauranteagentesiacloud-backend:latest",
        "postgres:13-alpine",
        "nginx:alpine"
      ]
    },
    "database": {
      "path": "database_backup/",
      "engine": "PostgreSQL 13",
      "database_name": "restaurante_db"
    },
    "volumes": {
      "path": "volumes_backup/",
      "volumes": ["postgres_data"]
    }
  },
  "requirements": {
    "docker_version": "20.10+",
    "docker_compose_version": "2.0+",
    "min_ram_gb": 4,
    "min_disk_gb": 10
  }
}
EOL

echo "✅ Documentación creada"

echo "🗜️ Paso 6: Creando archivo comprimido final..."
cd ..
tar -czf "${EXPORT_DIR}.tar.gz" "$EXPORT_DIR"

echo ""
echo "🎉 ¡EXPORTACIÓN COMPLETADA!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📦 Archivo final: ${EXPORT_DIR}.tar.gz"
echo "📏 Tamaño: $(du -h ${EXPORT_DIR}.tar.gz | cut -f1)"
echo "📁 Directorio: $EXPORT_DIR/"
echo ""
echo "Para importar en otro servidor:"
echo "1. Copiar ${EXPORT_DIR}.tar.gz al servidor destino"
echo "2. tar -xzf ${EXPORT_DIR}.tar.gz"
echo "3. cd $EXPORT_DIR"
echo "4. ./import_project.sh"
echo ""
echo "¡Listo para transferir! 🚀"