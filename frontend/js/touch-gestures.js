// ================================================
// GASTROPYME TOUCH GESTURES HANDLER
// Gestos touch avanzados para tablets y móviles
// ================================================

class TouchGestureHandler {
    constructor() {
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchEndX = 0;
        this.touchEndY = 0;
        this.touchStartTime = 0;
        this.touchEndTime = 0;
        this.isScrolling = false;
        this.isDoubleTap = false;
        this.lastTap = 0;
        
        // Configuración de gestos
        this.config = {
            swipeThreshold: 50,      // Mínima distancia para swipe
            velocityThreshold: 0.3,  // Velocidad mínima para swipe
            doubleTapDelay: 300,     // Tiempo máximo entre taps para doble tap
            longPressDelay: 500,     // Tiempo para long press
            pinchThreshold: 10       // Umbral para pinch zoom
        };
        
        this.handlers = new Map();
        this.activeElement = null;
        this.longPressTimer = null;
        
        this.init();
    }
    
    /**
     * Inicializar event listeners
     */
    init() {
        // Touch events
        document.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        document.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        document.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false });
        
        // Mouse events para desarrollo en desktop
        document.addEventListener('mousedown', this.handleMouseDown.bind(this));
        document.addEventListener('mousemove', this.handleMouseMove.bind(this));
        document.addEventListener('mouseup', this.handleMouseUp.bind(this));
        
        // Prevenir zoom accidental en iOS
        document.addEventListener('gesturestart', (e) => e.preventDefault());
        document.addEventListener('gesturechange', (e) => e.preventDefault());
        
        console.log('🤏 Touch Gesture Handler inicializado');
    }
    
    /**
     * Registrar handler para un elemento específico
     * @param {string} selector - Selector CSS del elemento
     * @param {Object} gestures - Objeto con callbacks de gestos
     */
    register(selector, gestures) {
        const elements = document.querySelectorAll(selector);
        
        elements.forEach(element => {
            this.handlers.set(element, gestures);
            
            // Agregar clase para indicar que soporta gestos
            element.classList.add('gesture-enabled');
            
            // Prevenir selección de texto durante gestos
            element.style.webkitUserSelect = 'none';
            element.style.userSelect = 'none';
            element.style.webkitTouchCallout = 'none';
        });
        
        console.log(`📱 Gestos registrados para ${elements.length} elementos: ${selector}`);
    }
    
    /**
     * Manejar inicio de touch
     */
    handleTouchStart(e) {
        const touch = e.touches[0];
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
        this.touchStartTime = Date.now();
        this.isScrolling = false;
        this.activeElement = e.target.closest('.gesture-enabled');
        
        if (this.activeElement) {
            const gestures = this.handlers.get(this.activeElement);
            
            // Manejar doble tap
            const now = Date.now();
            if (now - this.lastTap < this.config.doubleTapDelay) {
                this.isDoubleTap = true;
                if (gestures && gestures.onDoubleTap) {
                    gestures.onDoubleTap(e, this.activeElement);
                }
                // Prevenir zoom en doble tap
                e.preventDefault();
            } else {
                this.isDoubleTap = false;
            }
            this.lastTap = now;
            
            // Iniciar timer para long press
            if (gestures && gestures.onLongPress) {
                this.longPressTimer = setTimeout(() => {
                    if (this.activeElement && !this.isScrolling) {
                        gestures.onLongPress(e, this.activeElement);
                        this.triggerHapticFeedback();
                    }
                }, this.config.longPressDelay);
            }
            
            // Callback de touch start
            if (gestures && gestures.onTouchStart) {
                gestures.onTouchStart(e, this.activeElement);
            }
        }
        
        // Manejar pinch zoom (multi-touch)
        if (e.touches.length === 2) {
            this.handlePinchStart(e);
        }
    }
    
    /**
     * Manejar movimiento de touch
     */
    handleTouchMove(e) {
        if (!this.activeElement) return;
        
        const touch = e.touches[0];
        const deltaX = Math.abs(touch.clientX - this.touchStartX);
        const deltaY = Math.abs(touch.clientY - this.touchStartY);
        
        // Detectar si es scroll vertical
        if (deltaY > deltaX && deltaY > 10) {
            this.isScrolling = true;
        }
        
        // Cancelar long press si hay movimiento significativo
        if ((deltaX > 10 || deltaY > 10) && this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        
        // Callback de touch move
        const gestures = this.handlers.get(this.activeElement);
        if (gestures && gestures.onTouchMove) {
            gestures.onTouchMove(e, this.activeElement);
        }
        
        // Manejar pinch zoom
        if (e.touches.length === 2) {
            this.handlePinchMove(e);
            e.preventDefault(); // Prevenir scroll durante pinch
        }
    }
    
    /**
     * Manejar fin de touch
     */
    handleTouchEnd(e) {
        if (!this.activeElement) return;
        
        const touch = e.changedTouches[0];
        this.touchEndX = touch.clientX;
        this.touchEndY = touch.clientY;
        this.touchEndTime = Date.now();
        
        // Limpiar timer de long press
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        
        const gestures = this.handlers.get(this.activeElement);
        
        // Detectar swipe solo si no es scroll y no es doble tap
        if (!this.isScrolling && !this.isDoubleTap) {
            this.detectSwipe(gestures);
        }
        
        // Callback de touch end
        if (gestures && gestures.onTouchEnd) {
            gestures.onTouchEnd(e, this.activeElement);
        }
        
        // Tap simple (si no hubo swipe, long press o doble tap)
        if (gestures && gestures.onTap && !this.isScrolling && !this.isDoubleTap) {
            const deltaX = Math.abs(this.touchEndX - this.touchStartX);
            const deltaY = Math.abs(this.touchEndY - this.touchStartY);
            const duration = this.touchEndTime - this.touchStartTime;
            
            // Tap válido: movimiento mínimo y duración corta
            if (deltaX < 10 && deltaY < 10 && duration < this.config.longPressDelay) {
                gestures.onTap(e, this.activeElement);
            }
        }
        
        this.activeElement = null;
        this.isScrolling = false;
        this.isDoubleTap = false;
    }
    
    /**
     * Detectar gesto de swipe
     */
    detectSwipe(gestures) {
        const deltaX = this.touchEndX - this.touchStartX;
        const deltaY = this.touchEndY - this.touchStartY;
        const duration = this.touchEndTime - this.touchStartTime;
        
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);
        
        // Verificar si cumple umbrales de distancia y velocidad
        if (absX > this.config.swipeThreshold || absY > this.config.swipeThreshold) {
            const velocity = Math.max(absX, absY) / duration;
            
            if (velocity >= this.config.velocityThreshold) {
                let direction = '';
                
                // Determinar dirección principal
                if (absX > absY) {
                    direction = deltaX > 0 ? 'right' : 'left';
                } else {
                    direction = deltaY > 0 ? 'down' : 'up';
                }
                
                // Ejecutar callback correspondiente
                if (gestures) {
                    switch (direction) {
                        case 'left':
                            if (gestures.onSwipeLeft) {
                                gestures.onSwipeLeft(deltaX, deltaY, this.activeElement);
                                this.triggerHapticFeedback('light');
                            }
                            break;
                        case 'right':
                            if (gestures.onSwipeRight) {
                                gestures.onSwipeRight(deltaX, deltaY, this.activeElement);
                                this.triggerHapticFeedback('light');
                            }
                            break;
                        case 'up':
                            if (gestures.onSwipeUp) {
                                gestures.onSwipeUp(deltaX, deltaY, this.activeElement);
                                this.triggerHapticFeedback('light');
                            }
                            break;
                        case 'down':
                            if (gestures.onSwipeDown) {
                                gestures.onSwipeDown(deltaX, deltaY, this.activeElement);
                                this.triggerHapticFeedback('light');
                            }
                            break;
                    }
                    
                    // Callback genérico de swipe
                    if (gestures.onSwipe) {
                        gestures.onSwipe(direction, deltaX, deltaY, this.activeElement);
                    }
                }
            }
        }
    }
    
    /**
     * Manejar inicio de pinch
     */
    handlePinchStart(e) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        
        this.initialPinchDistance = Math.sqrt(
            Math.pow(touch2.clientX - touch1.clientX, 2) +
            Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        
        const gestures = this.handlers.get(this.activeElement);
        if (gestures && gestures.onPinchStart) {
            gestures.onPinchStart(e, this.activeElement);
        }
    }
    
    /**
     * Manejar movimiento de pinch
     */
    handlePinchMove(e) {
        if (!this.initialPinchDistance) return;
        
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        
        const currentDistance = Math.sqrt(
            Math.pow(touch2.clientX - touch1.clientX, 2) +
            Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        
        const scale = currentDistance / this.initialPinchDistance;
        const gestures = this.handlers.get(this.activeElement);
        
        if (gestures && gestures.onPinch) {
            gestures.onPinch(scale, e, this.activeElement);
        }
    }
    
    /**
     * Handlers para mouse (desarrollo en desktop)
     */
    handleMouseDown(e) {
        // Simular touch start
        const touchEvent = {
            touches: [{ clientX: e.clientX, clientY: e.clientY }],
            target: e.target,
            preventDefault: () => e.preventDefault()
        };
        this.handleTouchStart(touchEvent);
    }
    
    handleMouseMove(e) {
        if (!this.activeElement) return;
        
        const touchEvent = {
            touches: [{ clientX: e.clientX, clientY: e.clientY }],
            preventDefault: () => e.preventDefault()
        };
        this.handleTouchMove(touchEvent);
    }
    
    handleMouseUp(e) {
        if (!this.activeElement) return;
        
        const touchEvent = {
            changedTouches: [{ clientX: e.clientX, clientY: e.clientY }],
            preventDefault: () => e.preventDefault()
        };
        this.handleTouchEnd(touchEvent);
    }
    
    /**
     * Trigger haptic feedback si está disponible
     */
    triggerHapticFeedback(type = 'medium') {
        if ('vibrate' in navigator) {
            const patterns = {
                light: [50],
                medium: [100],
                heavy: [200],
                success: [100, 50, 100],
                error: [200, 100, 200, 100, 200]
            };
            
            navigator.vibrate(patterns[type] || patterns.medium);
        }
    }
    
    /**
     * Agregar animación de ripple effect
     */
    addRippleEffect(element, x, y) {
        const ripple = document.createElement('div');
        ripple.classList.add('ripple-effect');
        
        const rect = element.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = (x - rect.left - size / 2) + 'px';
        ripple.style.top = (y - rect.top - size / 2) + 'px';
        
        element.style.position = 'relative';
        element.style.overflow = 'hidden';
        element.appendChild(ripple);
        
        // Remover el ripple después de la animación
        setTimeout(() => {
            if (ripple.parentNode) {
                ripple.parentNode.removeChild(ripple);
            }
        }, 600);
    }
    
    /**
     * Utilities para manejo de elementos
     */
    static enableSmoothScrolling() {
        document.documentElement.style.scrollBehavior = 'smooth';
    }
    
    static disableScrollBounce() {
        document.body.style.overscrollBehavior = 'none';
    }
    
    static enablePullToRefresh(element, callback) {
        let startY = 0;
        let pulling = false;
        
        element.addEventListener('touchstart', (e) => {
            startY = e.touches[0].clientY;
        });
        
        element.addEventListener('touchmove', (e) => {
            const currentY = e.touches[0].clientY;
            const pullDistance = currentY - startY;
            
            if (pullDistance > 0 && element.scrollTop === 0) {
                pulling = true;
                element.style.transform = `translateY(${pullDistance * 0.5}px)`;
                
                if (pullDistance > 100) {
                    element.classList.add('pull-to-refresh-ready');
                }
            }
        });
        
        element.addEventListener('touchend', () => {
            if (pulling) {
                element.style.transform = '';
                
                if (element.classList.contains('pull-to-refresh-ready')) {
                    element.classList.remove('pull-to-refresh-ready');
                    callback();
                }
                
                pulling = false;
            }
        });
    }
}

// Crear instancia global
window.touchGestureHandler = new TouchGestureHandler();

// CSS para ripple effect
const rippleCSS = `
.ripple-effect {
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.6);
    transform: scale(0);
    animation: ripple 0.6s ease-out;
    pointer-events: none;
}

@keyframes ripple {
    to {
        transform: scale(2);
        opacity: 0;
    }
}

.gesture-enabled {
    touch-action: manipulation;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
}

.pull-to-refresh-ready::before {
    content: "Suelta para actualizar";
    position: absolute;
    top: -40px;
    left: 50%;
    transform: translateX(-50%);
    background: #4ECDC4;
    color: white;
    padding: 8px 16px;
    border-radius: 20px;
    font-size: 14px;
    z-index: 1000;
}
`;

// Inyectar CSS
const styleElement = document.createElement('style');
styleElement.textContent = rippleCSS;
document.head.appendChild(styleElement);

export default TouchGestureHandler;