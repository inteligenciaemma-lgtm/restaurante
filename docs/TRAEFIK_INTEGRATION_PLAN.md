# 🌐 INTEGRACIÓN TRAEFIK - GASTROPYME MULTI-TENANT

## 🎯 OBJETIVO
Implementar Traefik como reverse proxy para manejar routing por subdominio sin afectar el sistema actual.

## 📊 CONFIGURACIÓN ACTUAL VS OBJETIVO

### 🔧 ACTUAL (Nginx)
```
restaurante.agentesia.cloud/pos.html → Backend :3001
restaurante.agentesia.cloud/superadmin.html → Backend :3001  
restaurante.agentesia.cloud/caja.html → Backend :3001
```

### 🎯 OBJETIVO (Traefik + Nginx coexistiendo)
```
# Mantener funcionando (Nginx)
restaurante.agentesia.cloud/pos.html → Backend :3001

# Nuevas rutas (Traefik)  
panaderia.gastropyme.cloud/pos → Backend :3001 (con middleware client-resolver)
asador.gastropyme.cloud/caja → Backend :3001 (con middleware client-resolver)
cliente.gastropyme.cloud/crm → Backend :3001 (con middleware client-resolver)
```

---

## 🏗️ ARQUITECTURA DE COEXISTENCIA

### 📋 FASE 1: INSTALACIÓN SIN CONFLICTOS
```yaml
# traefik/docker-compose.yml
version: '3.8'
services:
  traefik:
    image: traefik:v3.0
    ports:
      - "8080:8080"   # Dashboard Traefik (NO conflicto con :80/:443)
      - "8443:443"    # HTTPS alternativo temporal
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - ./traefik.yml:/traefik.yml:ro
    networks:
      - gastropyme-net
    
  gastropyme-backend:
    image: node:18
    working_dir: /app
    volumes:
      - /var/www/restaurante.agentesia.cloud/backend:/app
    ports:
      - "3002:3001"  # Puerto alternativo para testing
    networks:
      - gastropyme-net
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.client-subdomains.rule=Host(`{subdomain:[a-z0-9-]+}.gastropyme.cloud`)"
      - "traefik.http.services.gastropyme.loadbalancer.server.port=3001"
      
networks:
  gastropyme-net:
    external: false
```

### 🔧 CONFIGURACIÓN TRAEFIK
```yaml
# traefik.yml
api:
  dashboard: true
  insecure: true

entryPoints:
  web:
    address: ":80"
  websecure:
    address: ":443"

providers:
  docker:
    exposedByDefault: false
  file:
    filename: /dynamic.yml
    watch: true

certificatesResolvers:
  letsencrypt:
    acme:
      email: admin@gastropyme.com
      storage: /letsencrypt/acme.json
      httpChallenge:
        entryPoint: web
```

### 🎯 ROUTING DINÁMICO
```yaml
# dynamic.yml
http:
  routers:
    # Router para subdomains de clientes
    client-router:
      rule: "Host(`{subdomain:[a-z0-9-]+}.gastropyme.cloud`)"
      service: gastropyme-service
      middlewares:
        - client-auth
        - client-resolver
      tls:
        certResolver: letsencrypt
    
    # Router para dominio principal (mantener funcionando)
    main-router:
      rule: "Host(`restaurante.agentesia.cloud`)"
      service: gastropyme-service
      priority: 100

  services:
    gastropyme-service:
      loadBalancer:
        servers:
          - url: "http://localhost:3001"

  middlewares:
    client-auth:
      forwardAuth:
        address: "http://localhost:3001/api/auth/validate-client"
        authResponseHeaders:
          - "X-Client-ID" 
          - "X-Client-Modules"
    
    client-resolver:
      headers:
        customRequestHeaders:
          X-Client-Subdomain: "{subdomain}"
```

---

## 🔧 IMPLEMENTACIÓN PASO A PASO

### PASO 1: INSTALACIÓN TRAEFIK (SIN CONFLICTOS)
```bash
# Crear directorio para Traefik
mkdir -p /var/www/gastropyme-traefik

# Instalar Traefik en puerto alternativo  
cd /var/www/gastropyme-traefik
curl -L https://github.com/traefik/traefik/releases/download/v3.0.0/traefik_v3.0.0_linux_amd64.tar.gz -o traefik.tar.gz
tar -xzf traefik.tar.gz
chmod +x traefik

# Crear configuración inicial
cat > traefik.yml << 'EOF'
api:
  dashboard: true
  insecure: true

entryPoints:
  web-alt:
    address: ":8080"
    
providers:
  file:
    filename: /var/www/gastropyme-traefik/dynamic.yml
    watch: true
EOF
```

### PASO 2: MIDDLEWARE EN BACKEND ACTUAL
```javascript
// Agregar al server.js existente (SIN modificar funcionamiento actual)
app.use((req, res, next) => {
  // Detectar si viene de Traefik  
  if (req.headers['x-client-subdomain']) {
    req.clientSubdomain = req.headers['x-client-subdomain'];
    req.isMultiTenant = true;
    console.log('🏢 Solicitud multi-tenant:', req.clientSubdomain);
  } else {
    req.isMultiTenant = false;
    console.log('🔄 Solicitud tradicional (mantener funcionando)');
  }
  next();
});

// Nuevo endpoint para validación de clientes
app.get('/api/auth/validate-client', (req, res) => {
  const subdomain = req.headers['x-forwarded-host']?.split('.')[0];
  
  // Validar que el subdominio existe en la base de datos
  const client = findClientBySubdomain(subdomain);
  
  if (client) {
    res.set('X-Client-ID', client.id);
    res.set('X-Client-Modules', JSON.stringify(client.modules));
    res.status(200).send('OK');
  } else {
    res.status(403).send('Cliente no encontrado');
  }
});
```

### PASO 3: TESTING INCREMENTAL
```bash
# Test 1: Verificar que sistema actual sigue funcionando
curl -I https://restaurante.agentesia.cloud/pos.html
# Debe retornar 200 OK

# Test 2: Configurar DNS temporal para testing
echo "127.0.0.1 panaderia.gastropyme.cloud" >> /etc/hosts

# Test 3: Probar routing Traefik
curl -H "Host: panaderia.gastropyme.cloud" http://localhost:8080/api/health
```

---

## 🚦 PLAN DE MIGRACIÓN GRADUAL

### SEMANA 1: PREPARACIÓN
- [x] Backup completo del sistema
- [x] Documentación de arquitectura actual  
- [ ] Instalación Traefik en ambiente desarrollo
- [ ] Testing de coexistencia Nginx/Traefik

### SEMANA 2: IMPLEMENTACIÓN BASE
- [ ] Configuración Traefik para subdominios
- [ ] Middleware multi-tenant en backend
- [ ] Sistema de templates básico
- [ ] Testing con 1 cliente piloto

### SEMANA 3: INTEGRACIÓN  
- [ ] SuperAdmin → Creación automática de clientes
- [ ] Sistema de personalización (logos, colores)
- [ ] APIs multi-tenant completas
- [ ] Testing con 3-5 clientes piloto

### SEMANA 4: PRODUCCIÓN
- [ ] DNS configurado para *.gastropyme.cloud
- [ ] SSL automático con Let's Encrypt
- [ ] Monitoreo y métricas
- [ ] Documentación usuario final

---

## ⚠️ CONSIDERACIONES CRÍTICAS

### 🔒 SEGURIDAD
- Validación estricta de subdominios
- Rate limiting por cliente  
- Aislamiento total de datos
- Audit logs por tenant

### 🚀 PERFORMANCE
- Cache por cliente independiente  
- Connection pooling optimizado
- CDN para assets estáticos
- Monitoring por tenant

### 📊 MONITOREO
```yaml
# metrics.yml
traefik:
  metrics:
    prometheus:
      addEntryPointsLabels: true
      addServicesLabels: true
      
# Métricas personalizadas por cliente
- client_requests_total{client="panaderia"}
- client_response_time{client="asador"} 
- client_active_users{client="cafe"}
```

---

**Estado:** Documentado y listo para implementación
**Prioridad:** Alta - Base para todo el sistema multi-tenant
**Riesgo:** Bajo - Coexistencia con sistema actual