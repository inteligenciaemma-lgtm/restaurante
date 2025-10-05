// ==========================================
// CONFIGURACIÓN DE PORCENTAJES DE COMISIONES - SOCIOS
// ==========================================
// 
// ⚠️ IMPORTANTE: Este archivo contiene los porcentajes de comisiones
// Solo cambiar los números según la estructura de comisiones deseada
// 
// ESTRUCTURA MULTINIVEL:
// - Nivel 1 (Directo): Socio que trae el cliente directamente
// - Nivel 2 (Segundo): Socio que trajo al socio de nivel 1  
// - Nivel 3 (Tercero): Socio que trajo al socio de nivel 2
//
// ==========================================

module.exports = {
  // ==========================================
  // PORCENTAJES POR DEFECTO PARA NUEVOS SOCIOS
  // ==========================================
  DEFAULT_RATES: {
    DIRECT_COMMISSION: 15.00,    // % comisión por cliente directo
    LEVEL_2_COMMISSION: 5.00,    // % comisión segundo nivel  
    LEVEL_3_COMMISSION: 2.00,    // % comisión tercer nivel
    MAX_LEVELS: 3                // Máximo de niveles de comisiones
  },

  // ==========================================
  // PORCENTAJES ESPECIALES POR TIPO DE SOCIO
  // ==========================================
  PARTNER_TIERS: {
    // Socio Básico (recién ingresado)
    BASIC: {
      DIRECT_COMMISSION: 10.00,
      LEVEL_2_COMMISSION: 3.00,
      LEVEL_3_COMMISSION: 1.00,
      REQUIRED_CLIENTS: 0,        // Sin requisitos
      TITLE: 'Socio Básico'
    },

    // Socio Silver (5+ clientes activos)
    SILVER: {
      DIRECT_COMMISSION: 15.00,
      LEVEL_2_COMMISSION: 5.00,
      LEVEL_3_COMMISSION: 2.00,
      REQUIRED_CLIENTS: 5,
      TITLE: 'Socio Silver'
    },

    // Socio Gold (15+ clientes activos)
    GOLD: {
      DIRECT_COMMISSION: 20.00,
      LEVEL_2_COMMISSION: 7.00,
      LEVEL_3_COMMISSION: 3.00,
      REQUIRED_CLIENTS: 15,
      TITLE: 'Socio Gold'
    },

    // Socio Platinum (30+ clientes activos)
    PLATINUM: {
      DIRECT_COMMISSION: 25.00,
      LEVEL_2_COMMISSION: 10.00,
      LEVEL_3_COMMISSION: 5.00,
      REQUIRED_CLIENTS: 30,
      TITLE: 'Socio Platinum'
    },

    // Socio Diamond (50+ clientes activos)
    DIAMOND: {
      DIRECT_COMMISSION: 30.00,
      LEVEL_2_COMMISSION: 12.00,
      LEVEL_3_COMMISSION: 6.00,
      REQUIRED_CLIENTS: 50,
      TITLE: 'Socio Diamond'
    }
  },

  // ==========================================
  // BONIFICACIONES ESPECIALES
  // ==========================================
  BONUSES: {
    // Bonus por traer X clientes en un mes
    MONTHLY_CLIENT_BONUS: {
      5: 50000,     // $50.000 por traer 5 clientes en un mes
      10: 150000,   // $150.000 por traer 10 clientes en un mes
      20: 400000,   // $400.000 por traer 20 clientes en un mes
      50: 1200000   // $1.200.000 por traer 50 clientes en un mes
    },

    // Bonus anual por mantenimiento de clientes
    ANNUAL_RETENTION_BONUS: {
      MIN_CLIENTS: 10,          // Mínimo 10 clientes activos
      MIN_RETENTION_RATE: 85,   // 85% de retención mínimo
      BONUS_PERCENTAGE: 10      // 10% extra sobre todas las comisiones del año
    }
  },

  // ==========================================
  // CONFIGURACIÓN DE PAGOS
  // ==========================================
  PAYMENT_CONFIG: {
    MIN_PAYOUT_AMOUNT: 50000,     // Mínimo $50.000 para hacer pago
    PAYMENT_FREQUENCY: 'monthly', // Frecuencia de pagos
    PAYMENT_DAY: 15,             // Día 15 de cada mes
    TAX_WITHHOLDING: 0.04,       // 4% retención de fuente (ajustable)
    PAYMENT_METHODS: ['bank_transfer', 'check', 'paypal']
  },

  // ==========================================
  // CONFIGURACIÓN DE CÓDIGOS DE DESCUENTO
  // ==========================================
  DISCOUNT_CODES: {
    // Descuentos que pueden ofrecer los socios a nuevos clientes
    PARTNER_DISCOUNTS: {
      BASIC: {
        PERCENTAGE: 10,      // 10% descuento
        DURATION_MONTHS: 1   // Primer mes gratis
      },
      SILVER: {
        PERCENTAGE: 15,      // 15% descuento  
        DURATION_MONTHS: 2   // Dos primeros meses
      },
      GOLD: {
        PERCENTAGE: 20,      // 20% descuento
        DURATION_MONTHS: 3   // Tres primeros meses
      },
      PLATINUM: {
        PERCENTAGE: 25,      // 25% descuento
        DURATION_MONTHS: 6   // Seis primeros meses
      },
      DIAMOND: {
        PERCENTAGE: 30,      // 30% descuento
        DURATION_MONTHS: 12  // Todo el primer año
      }
    }
  },

  // ==========================================
  // FUNCIONES DE UTILIDAD
  // ==========================================

  // Obtener tier del socio según clientes activos
  getPartnerTier(activeClients) {
    if (activeClients >= 50) return 'DIAMOND';
    if (activeClients >= 30) return 'PLATINUM'; 
    if (activeClients >= 15) return 'GOLD';
    if (activeClients >= 5) return 'SILVER';
    return 'BASIC';
  },

  // Calcular comisión según tier del socio
  calculateCommission(baseAmount, level, partnerTier) {
    const tier = this.PARTNER_TIERS[partnerTier] || this.PARTNER_TIERS.BASIC;
    
    let rate = 0;
    switch(level) {
      case 1:
        rate = tier.DIRECT_COMMISSION;
        break;
      case 2:
        rate = tier.LEVEL_2_COMMISSION;
        break;
      case 3:
        rate = tier.LEVEL_3_COMMISSION;
        break;
      default:
        rate = 0;
    }

    return (baseAmount * rate) / 100;
  },

  // Verificar si aplica bonus mensual
  getMonthlyBonus(clientsThisMonth) {
    const bonuses = this.BONUSES.MONTHLY_CLIENT_BONUS;
    
    // Buscar el bonus más alto aplicable
    for (let threshold of Object.keys(bonuses).sort((a, b) => b - a)) {
      if (clientsThisMonth >= parseInt(threshold)) {
        return bonuses[threshold];
      }
    }
    
    return 0;
  }
};

// ==========================================
// EJEMPLO DE USO:
// ==========================================
/*
const commissionConfig = require('./partner-commission-rates');

// Obtener tier de un socio con 12 clientes
const tier = commissionConfig.getPartnerTier(12); // 'GOLD'

// Calcular comisión de $100.000 nivel 1 para socio GOLD
const commission = commissionConfig.calculateCommission(100000, 1, 'GOLD'); // $20.000

// Verificar bonus por traer 8 clientes este mes  
const bonus = commissionConfig.getMonthlyBonus(8); // $50.000
*/