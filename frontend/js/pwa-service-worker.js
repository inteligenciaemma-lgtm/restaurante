// ================================================
// GASTROPYME PWA SERVICE WORKER
// Progressive Web App para funcionalidad offline
// ================================================

const CACHE_NAME = 'gastropyme-pwa-v1.2.0';
const OFFLINE_URL = '/offline.html';

// Recursos críticos para cachear inmediatamente
const CORE_ASSETS = [
    '/',
    '/pos.html',
    '/inventario.html',
    '/usuarios.html',
    '/css/main.css',
    '/css/responsive.css',
    '/js/main.js',
    '/js/websocket-client.js',
    '/js/offline-manager.js',
    '/manifest.json',
    OFFLINE_URL
];

// Recursos dinámicos para cachear bajo demanda
const RUNTIME_CACHE_PATTERNS = [
    /^https:\/\/fonts\.googleapis\.com\//,
    /^https:\/\/fonts\.gstatic\.com\//,
    /^https:\/\/cdn\.jsdelivr\.net\//,
    /\.(?:png|gif|jpg|jpeg|svg|webp)$/,
    /\/api\/pos\/.*\/menu$/,
    /\/api\/inventory\/.*\/products$/
];

// Recursos que NO deben cachearse
const NEVER_CACHE_PATTERNS = [
    /\/api\/auth\//,
    /\/api\/superadmin\//,
    /\/api\/.*\/orders$/,  // Órdenes siempre frescas
    /\/api\/cash\//,       // Transacciones de caja críticas
    /websocket/,
    /\/ws$/
];

// Estrategias de cache
const CACHE_STRATEGIES = {
    CACHE_FIRST: 'cache-first',
    NETWORK_FIRST: 'network-first', 
    NETWORK_ONLY: 'network-only',
    CACHE_ONLY: 'cache-only',
    STALE_WHILE_REVALIDATE: 'stale-while-revalidate'
};

/**
 * Evento de instalación del Service Worker
 */
self.addEventListener('install', (event) => {
    console.log('[SW] Installing Service Worker v1.2.0');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW] Caching core assets');
                return cache.addAll(CORE_ASSETS);
            })
            .then(() => {
                console.log('[SW] Core assets cached successfully');
                return self.skipWaiting(); // Activar inmediatamente
            })
            .catch((error) => {
                console.error('[SW] Error caching core assets:', error);
            })
    );
});

/**
 * Evento de activación del Service Worker
 */
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating Service Worker');
    
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        // Eliminar caches obsoletos
                        if (cacheName !== CACHE_NAME && cacheName.startsWith('gastropyme-pwa-')) {
                            console.log('[SW] Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('[SW] Service Worker activated');
                return self.clients.claim(); // Tomar control inmediatamente
            })
    );
});

/**
 * Evento de fetch - Interceptar requests de red
 */
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    
    // Ignorar requests que no son GET
    if (request.method !== 'GET') {
        return;
    }
    
    // Ignorar requests a recursos que nunca deben cachearse
    if (shouldNeverCache(url)) {
        return;
    }
    
    // Manejar navegación (páginas HTML)
    if (request.mode === 'navigate') {
        event.respondWith(handleNavigationRequest(request));
        return;
    }
    
    // Manejar recursos estáticos
    if (isStaticAsset(url)) {
        event.respondWith(handleStaticAssetRequest(request));
        return;
    }
    
    // Manejar APIs críticas para POS
    if (isCriticalPOSApi(url)) {
        event.respondWith(handleCriticalApiRequest(request));
        return;
    }
    
    // Manejar otros recursos
    event.respondWith(handleGenericRequest(request));
});

/**
 * Verificar si un recurso nunca debe cachearse
 * @param {URL} url - URL del request
 * @returns {boolean}
 */
function shouldNeverCache(url) {
    return NEVER_CACHE_PATTERNS.some(pattern => pattern.test(url.href));
}

/**
 * Verificar si es un recurso estático
 * @param {URL} url - URL del request
 * @returns {boolean}
 */
function isStaticAsset(url) {
    return url.pathname.match(/\.(css|js|png|jpg|jpeg|gif|svg|woff|woff2|ttf|eot|ico)$/) ||
           RUNTIME_CACHE_PATTERNS.some(pattern => pattern.test(url.href));
}

/**
 * Verificar si es una API crítica para POS
 * @param {URL} url - URL del request
 * @returns {boolean}
 */
function isCriticalPOSApi(url) {
    return url.pathname.includes('/api/pos/') && 
           (url.pathname.includes('/menu') || url.pathname.includes('/products'));
}

/**
 * Manejar requests de navegación (páginas)
 * @param {Request} request - Request object
 * @returns {Promise<Response>}
 */
async function handleNavigationRequest(request) {
    try {
        // Intentar obtener de la red primero
        const response = await fetch(request);
        
        if (response.ok) {
            // Cachear la página si es exitosa
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
            return response;
        }
        
        throw new Error('Network response not ok');
        
    } catch (error) {
        console.log('[SW] Network failed for navigation, serving cached version');
        
        // Intentar servir desde cache
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Si no hay cache, servir página offline
        return caches.match(OFFLINE_URL);
    }
}

/**
 * Manejar recursos estáticos (cache-first)
 * @param {Request} request - Request object
 * @returns {Promise<Response>}
 */
async function handleStaticAssetRequest(request) {
    const cachedResponse = await caches.match(request);
    
    if (cachedResponse) {
        return cachedResponse;
    }
    
    try {
        const response = await fetch(request);
        
        if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
        }
        
        return response;
        
    } catch (error) {
        console.log('[SW] Failed to fetch static asset:', request.url);
        
        // Retornar placeholder para imágenes si falla
        if (request.destination === 'image') {
            return new Response(
                '<svg width="200" height="150" xmlns="http://www.w3.org/2000/svg">' +
                '<rect width="200" height="150" fill="#cccccc"/>' +
                '<text x="100" y="75" text-anchor="middle" fill="#666666">Sin conexión</text>' +
                '</svg>',
                { 
                    headers: { 
                        'Content-Type': 'image/svg+xml',
                        'Cache-Control': 'no-cache'
                    } 
                }
            );
        }
        
        throw error;
    }
}

/**
 * Manejar APIs críticas con cache de respaldo
 * @param {Request} request - Request object
 * @returns {Promise<Response>}
 */
async function handleCriticalApiRequest(request) {
    try {
        // Intentar red primero
        const response = await fetch(request, {
            timeout: 5000 // 5 segundos máximo
        });
        
        if (response.ok) {
            // Guardar en cache para uso offline
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
            return response;
        }
        
        throw new Error('API response not ok');
        
    } catch (error) {
        console.log('[SW] Critical API failed, using cached version:', request.url);
        
        // Usar versión cacheada
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            // Agregar header indicando que es data offline
            const modifiedResponse = new Response(cachedResponse.body, {
                status: cachedResponse.status,
                statusText: cachedResponse.statusText,
                headers: {
                    ...cachedResponse.headers,
                    'X-Served-From': 'cache',
                    'X-Cache-Date': new Date().toISOString()
                }
            });
            return modifiedResponse;
        }
        
        // Retornar respuesta offline básica para POS
        return new Response(JSON.stringify({
            success: false,
            error: 'Sin conexión - Datos no disponibles offline',
            offline: true,
            data: []
        }), {
            status: 503,
            headers: {
                'Content-Type': 'application/json',
                'X-Served-From': 'offline-fallback'
            }
        });
    }
}

/**
 * Manejar requests genéricos (network-first)
 * @param {Request} request - Request object
 * @returns {Promise<Response>}
 */
async function handleGenericRequest(request) {
    try {
        const response = await fetch(request);
        return response;
        
    } catch (error) {
        // Intentar servir desde cache
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        throw error;
    }
}

/**
 * Evento de sincronización en background
 */
self.addEventListener('sync', (event) => {
    console.log('[SW] Background sync triggered:', event.tag);
    
    if (event.tag === 'sync-offline-orders') {
        event.waitUntil(syncOfflineOrders());
    }
    
    if (event.tag === 'sync-inventory-updates') {
        event.waitUntil(syncInventoryUpdates());
    }
});

/**
 * Sincronizar órdenes offline
 */
async function syncOfflineOrders() {
    try {
        console.log('[SW] Syncing offline orders...');
        
        // Obtener órdenes pendientes del IndexedDB
        const offlineOrders = await getOfflineOrders();
        
        for (const order of offlineOrders) {
            try {
                const response = await fetch('/api/pos/orders', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Client-ID': order.clientId
                    },
                    body: JSON.stringify(order.data)
                });
                
                if (response.ok) {
                    // Marcar orden como sincronizada
                    await markOrderAsSynced(order.id);
                    console.log('[SW] Order synced successfully:', order.id);
                }
                
            } catch (error) {
                console.error('[SW] Failed to sync order:', order.id, error);
            }
        }
        
    } catch (error) {
        console.error('[SW] Error in syncOfflineOrders:', error);
    }
}

/**
 * Sincronizar actualizaciones de inventario
 */
async function syncInventoryUpdates() {
    try {
        console.log('[SW] Syncing inventory updates...');
        
        // Implementar sincronización de inventario
        const pendingUpdates = await getPendingInventoryUpdates();
        
        for (const update of pendingUpdates) {
            try {
                const response = await fetch(`/api/inventory/${update.clientId}/update`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Client-ID': update.clientId
                    },
                    body: JSON.stringify(update.data)
                });
                
                if (response.ok) {
                    await markInventoryUpdateAsSynced(update.id);
                    console.log('[SW] Inventory update synced:', update.id);
                }
                
            } catch (error) {
                console.error('[SW] Failed to sync inventory update:', update.id, error);
            }
        }
        
    } catch (error) {
        console.error('[SW] Error in syncInventoryUpdates:', error);
    }
}

/**
 * Evento de notificación push
 */
self.addEventListener('push', (event) => {
    if (!event.data) return;
    
    try {
        const data = event.data.json();
        const { title, body, icon, badge, tag, actions } = data;
        
        const options = {
            body,
            icon: icon || '/icons/icon-192x192.png',
            badge: badge || '/icons/badge-72x72.png',
            tag: tag || 'gastropyme-notification',
            vibrate: [200, 100, 200],
            actions: actions || [],
            requireInteraction: data.priority === 'high',
            data: data.payload || {}
        };
        
        event.waitUntil(
            self.registration.showNotification(title || 'GastroPyme', options)
        );
        
    } catch (error) {
        console.error('[SW] Error showing push notification:', error);
    }
});

/**
 * Evento de click en notificación
 */
self.addEventListener('notificationclick', (event) => {
    const { notification } = event;
    const { data } = notification;
    
    notification.close();
    
    // Determinar URL a abrir según tipo de notificación
    let targetUrl = '/';
    
    if (data.type === 'order_update') {
        targetUrl = `/pos.html?order=${data.orderId}`;
    } else if (data.type === 'inventory_alert') {
        targetUrl = `/inventario.html?ingredient=${data.ingredientId}`;
    } else if (data.type === 'user_message') {
        targetUrl = `/usuarios.html`;
    }
    
    // Abrir o enfocar ventana existente
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // Buscar ventana existente
                for (const client of clientList) {
                    if (client.url.includes(targetUrl.split('?')[0]) && 'focus' in client) {
                        return client.focus();
                    }
                }
                
                // Abrir nueva ventana si no existe
                if (clients.openWindow) {
                    return clients.openWindow(targetUrl);
                }
            })
    );
});

// ================================================
// UTILIDADES PARA OFFLINE STORAGE
// ================================================

/**
 * Obtener órdenes offline del IndexedDB
 * @returns {Promise<Array>}
 */
async function getOfflineOrders() {
    // Placeholder - implementar con IndexedDB real
    return [];
}

/**
 * Marcar orden como sincronizada
 * @param {string} orderId - ID de la orden
 */
async function markOrderAsSynced(orderId) {
    // Placeholder - implementar con IndexedDB real
    console.log('Marking order as synced:', orderId);
}

/**
 * Obtener actualizaciones pendientes de inventario
 * @returns {Promise<Array>}
 */
async function getPendingInventoryUpdates() {
    // Placeholder - implementar con IndexedDB real
    return [];
}

/**
 * Marcar actualización de inventario como sincronizada
 * @param {string} updateId - ID de la actualización
 */
async function markInventoryUpdateAsSynced(updateId) {
    // Placeholder - implementar con IndexedDB real
    console.log('Marking inventory update as synced:', updateId);
}