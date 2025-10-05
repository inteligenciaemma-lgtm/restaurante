// backend/utils/cache.js - Sistema de Cache Avanzado
class CacheManager {
  constructor() {
    this.cache = new Map();
    this.ttl = new Map(); // Time to live para cada clave
    this.hitCount = new Map(); // Contador de accesos
    this.lastAccess = new Map(); // Último acceso
    this.maxSize = 10000; // Máximo de entradas
    this.compressionEnabled = true;
  }

  set(key, value, ttlSeconds = 300) { // 5 minutos por defecto
    // Verificar límite de tamaño
    if (this.cache.size >= this.maxSize) {
      this.evictLeastUsed();
    }
    
    const expireTime = Date.now() + (ttlSeconds * 1000);
    const now = Date.now();
    
    // Comprimir datos grandes si está habilitado
    let processedValue = value;
    if (this.compressionEnabled && typeof value === 'object') {
      const jsonString = JSON.stringify(value);
      if (jsonString.length > 1000) { // Solo comprimir objetos grandes
        processedValue = this.compress(value);
      }
    }
    
    this.cache.set(key, processedValue);
    this.ttl.set(key, expireTime);
    this.hitCount.set(key, 0);
    this.lastAccess.set(key, now);
    
    // Auto-cleanup después del TTL
    setTimeout(() => {
      this.delete(key);
    }, ttlSeconds * 1000);
  }

  get(key) {
    if (!this.cache.has(key)) {
      return null;
    }

    const expireTime = this.ttl.get(key);
    const now = Date.now();
    
    if (now > expireTime) {
      this.delete(key);
      return null;
    }

    // Actualizar estadísticas de uso
    this.hitCount.set(key, (this.hitCount.get(key) || 0) + 1);
    this.lastAccess.set(key, now);

    const value = this.cache.get(key);
    
    // Descomprimir si es necesario
    if (this.compressionEnabled && value && value.__compressed) {
      return this.decompress(value);
    }
    
    return value;
  }

  delete(key) {
    this.cache.delete(key);
    this.ttl.delete(key);
    this.hitCount.delete(key);
    this.lastAccess.delete(key);
  }

  clear() {
    this.cache.clear();
    this.ttl.clear();
    this.hitCount.clear();
    this.lastAccess.clear();
  }

  size() {
    return this.cache.size;
  }

  // Método para obtener o establecer cache
  async getOrSet(key, fetchFunction, ttlSeconds = 300) {
    const cached = this.get(key);
    if (cached !== null) {
      return cached;
    }

    const data = await fetchFunction();
    this.set(key, data, ttlSeconds);
    return data;
  }

  // ========== MÉTODOS AVANZADOS DE CACHE ==========
  
  // Evicción LRU (Least Recently Used)
  evictLeastUsed() {
    if (this.cache.size === 0) return;
    
    let leastUsedKey = null;
    let oldestAccess = Date.now();
    let lowestHitCount = Infinity;
    
    for (const [key] of this.cache) {
      const lastAccess = this.lastAccess.get(key) || 0;
      const hitCount = this.hitCount.get(key) || 0;
      
      // Priorizar por menor acceso y menor hit count
      if (lastAccess < oldestAccess || (lastAccess === oldestAccess && hitCount < lowestHitCount)) {
        oldestAccess = lastAccess;
        lowestHitCount = hitCount;
        leastUsedKey = key;
      }
    }
    
    if (leastUsedKey) {
      this.delete(leastUsedKey);
    }
  }
  
  // Compresión simple de objetos
  compress(obj) {
    return {
      __compressed: true,
      data: JSON.stringify(obj),
      timestamp: Date.now()
    };
  }
  
  // Descompresión de objetos
  decompress(compressedObj) {
    if (!compressedObj.__compressed) return compressedObj;
    
    try {
      return JSON.parse(compressedObj.data);
    } catch (error) {
      console.warn('Error decompressing cache data:', error);
      return null;
    }
  }
  
  // Cache con invalidación inteligente
  setWithTags(key, value, ttlSeconds = 300, tags = []) {
    if (!this.taggedCache) {
      this.taggedCache = new Map();
    }
    
    this.set(key, value, ttlSeconds);
    
    // Asociar tags con la clave
    tags.forEach(tag => {
      if (!this.taggedCache.has(tag)) {
        this.taggedCache.set(tag, new Set());
      }
      this.taggedCache.get(tag).add(key);
    });
  }
  
  // Invalidar cache por tags
  invalidateByTag(tag) {
    if (!this.taggedCache || !this.taggedCache.has(tag)) return;
    
    const keys = this.taggedCache.get(tag);
    keys.forEach(key => this.delete(key));
    this.taggedCache.delete(tag);
  }
  
  // Cache de múltiples niveles
  setTiered(key, value, ttlSeconds = 300, tier = 'default') {
    const tieredKey = `${tier}:${key}`;
    this.set(tieredKey, value, ttlSeconds);
  }
  
  getTiered(key, tier = 'default') {
    const tieredKey = `${tier}:${key}`;
    return this.get(tieredKey);
  }
  
  // Prefetch inteligente
  async prefetch(keys, fetchFunction, ttlSeconds = 300) {
    const missingKeys = keys.filter(key => !this.get(key));
    
    if (missingKeys.length > 0) {
      try {
        const data = await fetchFunction(missingKeys);
        if (Array.isArray(data)) {
          data.forEach((item, index) => {
            this.set(missingKeys[index], item, ttlSeconds);
          });
        }
      } catch (error) {
        console.warn('Error in prefetch:', error);
      }
    }
  }
  
  // Cache warming (precarga)
  async warmup(warmupConfig) {
    for (const config of warmupConfig) {
      try {
        const data = await config.fetchFunction();
        this.set(config.key, data, config.ttl || 300);
      } catch (error) {
        console.warn(`Error warming up cache for ${config.key}:`, error);
      }
    }
  }
  
  // Estadísticas del cache mejoradas
  getStats() {
    const now = Date.now();
    const validEntries = Array.from(this.ttl.entries()).filter(
      ([key, expireTime]) => now <= expireTime
    );

    // Calcular hit rate
    const totalHits = Array.from(this.hitCount.values()).reduce((sum, hits) => sum + hits, 0);
    const hitRate = this.cache.size > 0 ? (totalHits / this.cache.size) : 0;
    
    // Calcular memoria usada aproximada
    let memoryUsage = 0;
    try {
      memoryUsage = JSON.stringify(Array.from(this.cache.entries())).length;
    } catch (error) {
      memoryUsage = 0;
    }

    return {
      totalEntries: this.cache.size,
      validEntries: validEntries.length,
      expiredEntries: this.cache.size - validEntries.length,
      memoryUsage,
      hitRate: Math.round(hitRate * 100) / 100,
      totalHits,
      maxSize: this.maxSize,
      compressionEnabled: this.compressionEnabled,
      oldestEntry: this.getOldestEntryAge(),
      newestEntry: this.getNewestEntryAge()
    };
  }
  
  // Obtener edad de la entrada más antigua
  getOldestEntryAge() {
    if (this.lastAccess.size === 0) return 0;
    
    const oldestTime = Math.min(...Array.from(this.lastAccess.values()));
    return Date.now() - oldestTime;
  }
  
  // Obtener edad de la entrada más nueva
  getNewestEntryAge() {
    if (this.lastAccess.size === 0) return 0;
    
    const newestTime = Math.max(...Array.from(this.lastAccess.values()));
    return Date.now() - newestTime;
  }
  
  // Cleanup automático de entradas expiradas
  cleanup() {
    const now = Date.now();
    const expiredKeys = [];
    
    this.ttl.forEach((expireTime, key) => {
      if (now > expireTime) {
        expiredKeys.push(key);
      }
    });
    
    expiredKeys.forEach(key => this.delete(key));
    
    return expiredKeys.length;
  }
  
  // Configurar cleanup automático
  startAutoCleanup(intervalMinutes = 10) {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    
    this.cleanupInterval = setInterval(() => {
      const cleaned = this.cleanup();
      if (cleaned > 0) {
        console.log(`Cache cleanup: removed ${cleaned} expired entries`);
      }
    }, intervalMinutes * 60 * 1000);
  }
}

// Singleton instance
const cacheManager = new CacheManager();

module.exports = cacheManager;