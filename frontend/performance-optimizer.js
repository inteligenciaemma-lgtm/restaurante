// ================================================
// GASTROPYME PERFORMANCE OPTIMIZER
// ================================================

class PerformanceOptimizer {
    constructor() {
        this.initialized = false;
        this.lazyLoadObserver = null;
        this.performanceMetrics = {
            pageLoadTime: 0,
            firstContentfulPaint: 0,
            largestContentfulPaint: 0,
            cumulativeLayoutShift: 0,
            firstInputDelay: 0
        };
        
        this.init();
    }
    
    init() {
        if (this.initialized) return;
        
        // Initialize performance monitoring
        this.initPerformanceMonitoring();
        
        // Initialize lazy loading
        this.initLazyLoading();
        
        // Initialize image optimization
        this.initImageOptimization();
        
        // Initialize critical CSS loading
        this.initCriticalCSS();
        
        // Initialize service worker for caching
        this.initServiceWorker();
        
        // Initialize resource preloading
        this.initResourcePreloading();
        
        // Initialize intersection observer for animations
        this.initIntersectionObserver();
        
        this.initialized = true;
        
        console.log('🚀 GastroPyme Performance Optimizer initialized');
    }
    
    // Performance Monitoring
    initPerformanceMonitoring() {
        // Web Vitals monitoring
        if ('PerformanceObserver' in window) {
            // Largest Contentful Paint (LCP)
            new PerformanceObserver((entryList) => {
                for (const entry of entryList.getEntries()) {
                    this.performanceMetrics.largestContentfulPaint = entry.startTime;
                }
            }).observe({ type: 'largest-contentful-paint', buffered: true });
            
            // First Input Delay (FID)
            new PerformanceObserver((entryList) => {
                for (const entry of entryList.getEntries()) {
                    this.performanceMetrics.firstInputDelay = entry.processingStart - entry.startTime;
                }
            }).observe({ type: 'first-input', buffered: true });
            
            // Cumulative Layout Shift (CLS)
            new PerformanceObserver((entryList) => {
                for (const entry of entryList.getEntries()) {
                    if (!entry.hadRecentInput) {
                        this.performanceMetrics.cumulativeLayoutShift += entry.value;
                    }
                }
            }).observe({ type: 'layout-shift', buffered: true });
        }
        
        // Page load time
        window.addEventListener('load', () => {
            this.performanceMetrics.pageLoadTime = performance.now();
            this.reportPerformanceMetrics();
        });
    }
    
    // Lazy Loading Implementation
    initLazyLoading() {
        if ('IntersectionObserver' in window) {
            this.lazyLoadObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const element = entry.target;
                        
                        if (element.dataset.src) {
                            element.src = element.dataset.src;
                            element.removeAttribute('data-src');
                        }
                        
                        if (element.dataset.background) {
                            element.style.backgroundImage = `url(${element.dataset.background})`;
                            element.removeAttribute('data-background');
                        }
                        
                        element.classList.remove('lazy');
                        this.lazyLoadObserver.unobserve(element);
                    }
                });
            }, {
                root: null,
                rootMargin: '50px 0px',
                threshold: 0.01
            });
            
            // Observe all lazy elements
            document.querySelectorAll('[data-src], [data-background]').forEach(element => {
                this.lazyLoadObserver.observe(element);
            });
        }
    }
    
    // Image Optimization
    initImageOptimization() {
        // Add WebP support detection
        const supportsWebP = this.supportsWebP();
        
        // Optimize existing images
        document.querySelectorAll('img').forEach(img => {
            if (!img.loading) {
                img.loading = 'lazy';
            }
            
            if (supportsWebP && img.src && !img.src.includes('.webp')) {
                const webpSrc = img.src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
                // Try to load WebP version
                this.tryWebPImage(img, webpSrc);
            }
        });
    }
    
    supportsWebP() {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    }
    
    tryWebPImage(img, webpSrc) {
        const webpImg = new Image();
        webpImg.onload = () => {
            img.src = webpSrc;
        };
        webpImg.onerror = () => {
            // Keep original image if WebP fails
        };
        webpImg.src = webpSrc;
    }
    
    // Critical CSS Loading
    initCriticalCSS() {
        // Load non-critical CSS asynchronously
        const nonCriticalCSS = [
            '/frontend/animations.css',
            '/frontend/print.css'
        ];
        
        nonCriticalCSS.forEach(href => {
            this.loadCSSAsync(href);
        });
    }
    
    loadCSSAsync(href) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        link.media = 'print';
        link.onload = () => {
            link.media = 'all';
        };
        document.head.appendChild(link);
    }
    
    // Service Worker for Caching
    initServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/frontend/sw.js')
                    .then(registration => {
                        console.log('🔧 Service Worker registered:', registration);
                    })
                    .catch(error => {
                        console.log('❌ Service Worker registration failed:', error);
                    });
            });
        }
    }
    
    // Resource Preloading
    initResourcePreloading() {
        // Preload critical fonts
        const criticalFonts = [
            '/fonts/Inter-Regular.woff2',
            '/fonts/Inter-Medium.woff2',
            '/fonts/Inter-SemiBold.woff2'
        ];
        
        criticalFonts.forEach(font => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'font';
            link.type = 'font/woff2';
            link.crossOrigin = 'anonymous';
            link.href = font;
            document.head.appendChild(link);
        });
        
        // Preconnect to external domains
        const externalDomains = [
            'https://cdnjs.cloudflare.com',
            'https://cdn.jsdelivr.net',
            'https://fonts.googleapis.com',
            'https://fonts.gstatic.com'
        ];
        
        externalDomains.forEach(domain => {
            const link = document.createElement('link');
            link.rel = 'preconnect';
            link.href = domain;
            if (domain.includes('gstatic')) {
                link.crossOrigin = 'anonymous';
            }
            document.head.appendChild(link);
        });
    }
    
    // Intersection Observer for Animations
    initIntersectionObserver() {
        const animationObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                    animationObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '20px'
        });
        
        // Observe elements with animation classes
        document.querySelectorAll('.animate-on-scroll').forEach(element => {
            animationObserver.observe(element);
        });
    }
    
    // Performance Metrics Reporting
    reportPerformanceMetrics() {
        const metrics = {
            ...this.performanceMetrics,
            timestamp: Date.now(),
            url: window.location.href,
            userAgent: navigator.userAgent
        };
        
        // Send metrics to analytics (if configured)
        if (window.gtag) {
            gtag('event', 'page_performance', metrics);
        }
        
        console.log('📊 Performance Metrics:', metrics);
        
        // Store in localStorage for debugging
        localStorage.setItem('gastropyme_performance', JSON.stringify(metrics));
    }
    
    // Image Compression Utility
    compressImage(file, quality = 0.8, maxWidth = 1920) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const img = new Image();
            
            img.onload = () => {
                const ratio = Math.min(maxWidth / img.width, maxWidth / img.height);
                canvas.width = img.width * ratio;
                canvas.height = img.height * ratio;
                
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(resolve, 'image/jpeg', quality);
            };
            
            img.src = URL.createObjectURL(file);
        });
    }
    
    // Memory Management
    clearMemory() {
        // Clear observers
        if (this.lazyLoadObserver) {
            this.lazyLoadObserver.disconnect();
        }
        
        // Clear cached data older than 1 hour
        const cacheKeys = Object.keys(localStorage);
        const oneHour = 60 * 60 * 1000;
        const now = Date.now();
        
        cacheKeys.forEach(key => {
            if (key.startsWith('gastropyme_cache_')) {
                const cached = JSON.parse(localStorage.getItem(key) || '{}');
                if (cached.timestamp && (now - cached.timestamp) > oneHour) {
                    localStorage.removeItem(key);
                }
            }
        });
    }
    
    // Bundle Size Optimization
    async loadModuleOnDemand(moduleName) {
        try {
            const module = await import(`/frontend/modules/${moduleName}.js`);
            return module.default;
        } catch (error) {
            console.error(`Failed to load module ${moduleName}:`, error);
            return null;
        }
    }
}

// CSS Critical Path Optimization
class CriticalCSSOptimizer {
    static inlineAboveTheFold() {
        const aboveTheFoldCSS = `
            /* Critical CSS for above-the-fold content */
            body { margin: 0; font-family: Inter, sans-serif; }
            .navbar { position: fixed; top: 0; width: 100%; z-index: 1000; }
            .hero { min-height: 100vh; display: flex; align-items: center; }
            .loading { display: flex; justify-content: center; align-items: center; }
        `;
        
        const style = document.createElement('style');
        style.textContent = aboveTheFoldCSS;
        document.head.insertBefore(style, document.head.firstChild);
    }
}

// Advanced Caching Strategy
class CacheManager {
    constructor() {
        this.cachePrefix = 'gastropyme_';
        this.cacheVersion = '1.0.0';
    }
    
    set(key, data, ttl = 3600000) { // 1 hour default TTL
        const cacheData = {
            data,
            timestamp: Date.now(),
            ttl,
            version: this.cacheVersion
        };
        
        try {
            localStorage.setItem(this.cachePrefix + key, JSON.stringify(cacheData));
        } catch (e) {
            this.clearOldCache();
            localStorage.setItem(this.cachePrefix + key, JSON.stringify(cacheData));
        }
    }
    
    get(key) {
        try {
            const cached = localStorage.getItem(this.cachePrefix + key);
            if (!cached) return null;
            
            const cacheData = JSON.parse(cached);
            const now = Date.now();
            
            // Check version
            if (cacheData.version !== this.cacheVersion) {
                this.remove(key);
                return null;
            }
            
            // Check TTL
            if (now - cacheData.timestamp > cacheData.ttl) {
                this.remove(key);
                return null;
            }
            
            return cacheData.data;
        } catch (e) {
            return null;
        }
    }
    
    remove(key) {
        localStorage.removeItem(this.cachePrefix + key);
    }
    
    clearOldCache() {
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.startsWith(this.cachePrefix)) {
                try {
                    const cached = JSON.parse(localStorage.getItem(key));
                    if (cached.version !== this.cacheVersion) {
                        localStorage.removeItem(key);
                    }
                } catch (e) {
                    localStorage.removeItem(key);
                }
            }
        });
    }
}

// Initialize optimizations
document.addEventListener('DOMContentLoaded', () => {
    // Inline critical CSS
    CriticalCSSOptimizer.inlineAboveTheFold();
    
    // Initialize performance optimizer
    window.gastropymeOptimizer = new PerformanceOptimizer();
    
    // Initialize cache manager
    window.gastropymeCache = new CacheManager();
    
    // Clear memory every 5 minutes
    setInterval(() => {
        if (window.gastropymeOptimizer) {
            window.gastropymeOptimizer.clearMemory();
        }
    }, 5 * 60 * 1000);
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PerformanceOptimizer, CriticalCSSOptimizer, CacheManager };
}