// ================================================
// GASTROPYME SERVICE WORKER - PERFORMANCE CACHING
// ================================================

const CACHE_NAME = 'gastropyme-v1.0.0';
const STATIC_CACHE = 'gastropyme-static-v1.0.0';
const DYNAMIC_CACHE = 'gastropyme-dynamic-v1.0.0';

// Static assets to cache immediately
const STATIC_ASSETS = [
    '/',
    '/frontend/style.css',
    '/frontend/app.js',
    '/frontend/performance-optimizer.js',
    '/frontend/gastropyme-design-system.css',
    '/frontend/superadmin.html',
    '/frontend/superadmin.js',
    '/frontend/socios.html',
    '/frontend/socios.js',
    '/frontend/dashboard-main.html',
    '/offline.html'
];

// API endpoints to cache with network-first strategy
const API_ENDPOINTS = [
    '/api/dashboard/analytics',
    '/api/pos/menu',
    '/api/users',
    '/api/inventory',
    '/api/reports'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('🔧 Service Worker installing...');
    
    event.waitUntil(
        Promise.all([
            caches.open(STATIC_CACHE).then(cache => {
                console.log('📦 Caching static assets...');
                return cache.addAll(STATIC_ASSETS);
            }),
            caches.open(DYNAMIC_CACHE).then(cache => {
                console.log('🔄 Dynamic cache initialized...');
            })
        ])
    );
    
    self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
    console.log('🚀 Service Worker activating...');
    
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== STATIC_CACHE && 
                        cacheName !== DYNAMIC_CACHE && 
                        cacheName.startsWith('gastropyme-')) {
                        console.log('🗑️ Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    
    self.clients.claim();
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
    const requestUrl = new URL(event.request.url);
    
    // Skip non-GET requests
    if (event.request.method !== 'GET') {
        return;
    }
    
    // Skip chrome-extension requests
    if (requestUrl.protocol === 'chrome-extension:') {
        return;
    }
    
    // Handle different types of requests
    if (isStaticAsset(event.request.url)) {
        // Cache-first for static assets
        event.respondWith(cacheFirst(event.request));
    } else if (isAPIEndpoint(event.request.url)) {
        // Network-first for API endpoints
        event.respondWith(networkFirst(event.request));
    } else if (isImageRequest(event.request)) {
        // Cache-first for images with longer TTL
        event.respondWith(imageCache(event.request));
    } else {
        // Stale-while-revalidate for everything else
        event.respondWith(staleWhileRevalidate(event.request));
    }
});

// Cache-first strategy (for static assets)
async function cacheFirst(request) {
    try {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        const networkResponse = await fetch(request);
        
        if (networkResponse.status === 200) {
            const cache = await caches.open(STATIC_CACHE);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.error('Cache-first failed:', error);
        return getOfflineResponse(request);
    }
}

// Network-first strategy (for API endpoints)
async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.status === 200) {
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.log('Network failed, trying cache:', error.message);
        
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        return getAPIOfflineResponse();
    }
}

// Stale-while-revalidate strategy
async function staleWhileRevalidate(request) {
    const cachedResponse = await caches.match(request);
    
    const networkResponsePromise = fetch(request).then(response => {
        if (response.status === 200) {
            const cache = caches.open(DYNAMIC_CACHE);
            cache.then(c => c.put(request, response.clone()));
        }
        return response;
    }).catch(() => null);
    
    return cachedResponse || networkResponsePromise || getOfflineResponse(request);
}

// Image caching with optimization
async function imageCache(request) {
    try {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        const networkResponse = await fetch(request);
        
        if (networkResponse.status === 200) {
            const cache = await caches.open(STATIC_CACHE);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        // Return placeholder image for offline
        return getPlaceholderImage();
    }
}

// Helper functions
function isStaticAsset(url) {
    return url.includes('.css') || 
           url.includes('.js') || 
           url.includes('.html') ||
           url.includes('/frontend/') ||
           url.match(/\.(woff2?|ttf|eot)$/);
}

function isAPIEndpoint(url) {
    return url.includes('/api/') || API_ENDPOINTS.some(endpoint => url.includes(endpoint));
}

function isImageRequest(request) {
    return request.destination === 'image' || 
           request.url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i);
}

function getOfflineResponse(request) {
    if (request.destination === 'document') {
        return caches.match('/offline.html');
    }
    
    return new Response('Offline', {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'text/plain' }
    });
}

function getAPIOfflineResponse() {
    return new Response(JSON.stringify({
        success: false,
        message: 'No connection available',
        offline: true,
        timestamp: Date.now()
    }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
    });
}

function getPlaceholderImage() {
    // 1x1 transparent pixel
    const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    return fetch(pixel);
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
    if (event.tag === 'background-sync') {
        event.waitUntil(doBackgroundSync());
    }
});

async function doBackgroundSync() {
    // Sync offline actions when connection is restored
    console.log('🔄 Background sync triggered');
    
    // Implementation for syncing offline actions
    // This would sync any cached POST/PUT/DELETE requests
}

// Push notifications
self.addEventListener('push', (event) => {
    const options = {
        body: event.data ? event.data.text() : 'GastroPyme Notification',
        icon: '/icons/gastropyme-192x192.png',
        badge: '/icons/gastropyme-badge.png',
        vibrate: [200, 100, 200],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'explore',
                title: 'View Dashboard',
                icon: '/icons/checkmark.png'
            },
            {
                action: 'close',
                title: 'Close',
                icon: '/icons/xmark.png'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification('GastroPyme', options)
    );
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    if (event.action === 'explore') {
        event.waitUntil(
            clients.openWindow('/dashboard-main.html')
        );
    }
});

// Periodic background sync (if supported)
self.addEventListener('periodicsync', (event) => {
    if (event.tag === 'content-sync') {
        event.waitUntil(syncContent());
    }
});

async function syncContent() {
    // Sync critical content in background
    console.log('📱 Periodic sync triggered');
}

// Performance optimizations
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'GET_VERSION') {
        event.ports[0].postMessage({ version: CACHE_NAME });
    }
    
    if (event.data && event.data.type === 'CLEAN_CACHE') {
        cleanOldCaches().then(() => {
            event.ports[0].postMessage({ success: true });
        });
    }
});

async function cleanOldCaches() {
    const cacheNames = await caches.keys();
    const oldCaches = cacheNames.filter(name => 
        name.startsWith('gastropyme-') && 
        name !== STATIC_CACHE && 
        name !== DYNAMIC_CACHE
    );
    
    return Promise.all(oldCaches.map(name => caches.delete(name)));
}