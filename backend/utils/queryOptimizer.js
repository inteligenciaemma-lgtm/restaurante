// backend/utils/queryOptimizer.js - Optimizador de Consultas de BD
const db = require('../config/database');

class QueryOptimizer {
  
  // Crear índices optimizados para mejorar performance
  static async createOptimizedIndexes() {
    const indexes = [
      // Índices para tabla de órdenes
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_client_status_date 
       ON restaurant.orders (client_id, status, created_at DESC)`,
       
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_date_status 
       ON restaurant.orders (DATE(created_at), status) WHERE status = 'paid'`,
       
      // Índices para items de orden
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_order_items_product_date 
       ON restaurant.order_items (product_id, created_at DESC)`,
       
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_order_items_order_product 
       ON restaurant.order_items (order_id, product_id)`,
       
      // Índices para productos
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_client_active 
       ON restaurant.products (client_id, is_active) WHERE is_active = true`,
       
      // Índices para inventario
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_inventory_client_stock 
       ON inventory (client_id, quantity, min_stock)`,
       
      // Índices para auditoría
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_client_date 
       ON platform.audit_logs (client_id, created_at DESC)`,
       
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_logs_action_date 
       ON platform.audit_logs (action, created_at DESC)`,
       
      // Índices compuestos para reportes
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_financial_report 
       ON restaurant.orders (client_id, status, created_at) 
       WHERE status = 'paid'`,
       
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_order_items_analytics 
       ON restaurant.order_items (product_id, created_at, quantity, total_price)`
    ];
    
    console.log('🔧 Creando índices optimizados...');
    
    for (const indexQuery of indexes) {
      try {
        await db.query(indexQuery);
        console.log('✅ Índice creado exitosamente');
      } catch (error) {
        // Los índices CONCURRENTLY pueden fallar si ya existen, lo cual está bien
        if (!error.message.includes('already exists')) {
          console.warn('⚠️ Error creando índice:', error.message);
        }
      }
    }
    
    console.log('🎯 Índices de optimización completados');
  }
  
  // Consultas optimizadas para reportes financieros
  static getOptimizedFinancialQuery(clientId, startDate, endDate) {
    return {
      query: `
        WITH daily_stats AS (
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as orders_count,
            SUM(total_amount) as daily_revenue,
            SUM(subtotal) as daily_subtotal,
            SUM(tax_amount) as daily_tax,
            AVG(total_amount) as avg_ticket,
            MIN(total_amount) as min_order,
            MAX(total_amount) as max_order
          FROM restaurant.orders 
          WHERE client_id = $1 
            AND status = 'paid'
            AND created_at >= $2::date
            AND created_at < ($3::date + interval '1 day')
          GROUP BY DATE(created_at)
        )
        SELECT 
          COUNT(*) as total_days,
          COALESCE(SUM(orders_count), 0) as total_orders,
          COALESCE(SUM(daily_revenue), 0) as total_revenue,
          COALESCE(AVG(daily_revenue), 0) as avg_daily_revenue,
          COALESCE(AVG(avg_ticket), 0) as overall_avg_ticket,
          COALESCE(SUM(daily_tax), 0) as total_tax,
          COALESCE(MIN(min_order), 0) as min_transaction,
          COALESCE(MAX(max_order), 0) as max_transaction,
          COALESCE(STDDEV(daily_revenue), 0) as revenue_volatility
        FROM daily_stats
      `,
      params: [clientId, startDate, endDate]
    };
  }
  
  // Consulta optimizada para top productos
  static getOptimizedTopProductsQuery(clientId, days = 30) {
    return {
      query: `
        SELECT 
          p.id,
          p.name,
          p.emoji,
          c.name as category_name,
          SUM(oi.quantity) as units_sold,
          SUM(oi.total_price) as total_revenue,
          SUM(oi.quantity * oi.unit_cost) as total_cost,
          SUM(oi.total_price) - SUM(oi.quantity * oi.unit_cost) as profit,
          ROUND(
            CASE WHEN SUM(oi.total_price) > 0 
            THEN ((SUM(oi.total_price) - SUM(oi.quantity * oi.unit_cost)) / SUM(oi.total_price)) * 100 
            ELSE 0 END, 2
          ) as profit_margin,
          COUNT(DISTINCT o.id) as order_frequency,
          ROUND(SUM(oi.quantity)::numeric / $2, 2) as avg_daily_sales
        FROM restaurant.products p
        JOIN restaurant.order_items oi ON p.id = oi.product_id
        JOIN restaurant.orders o ON oi.order_id = o.id
        LEFT JOIN restaurant.categories c ON p.category_id = c.id
        WHERE p.client_id = $1 
          AND o.status = 'paid'
          AND o.created_at >= NOW() - INTERVAL '${days} days'
        GROUP BY p.id, p.name, p.emoji, c.name
        ORDER BY total_revenue DESC
        LIMIT 20
      `,
      params: [clientId, days]
    };
  }
  
  // Consulta optimizada para análisis temporal
  static getOptimizedTemporalQuery(clientId, days = 30) {
    return {
      query: `
        SELECT 
          EXTRACT(hour FROM created_at)::int as hour,
          EXTRACT(dow FROM created_at)::int as day_of_week,
          COUNT(*) as transaction_count,
          SUM(total_amount) as hour_revenue,
          AVG(total_amount) as avg_transaction_hour,
          CASE EXTRACT(dow FROM created_at)
            WHEN 0 THEN 'Domingo'
            WHEN 1 THEN 'Lunes' 
            WHEN 2 THEN 'Martes'
            WHEN 3 THEN 'Miércoles'
            WHEN 4 THEN 'Jueves'
            WHEN 5 THEN 'Viernes'
            WHEN 6 THEN 'Sábado'
          END as day_name
        FROM restaurant.orders 
        WHERE client_id = $1 
          AND status = 'paid'
          AND created_at >= NOW() - INTERVAL '${days} days'
        GROUP BY EXTRACT(hour FROM created_at), EXTRACT(dow FROM created_at)
        ORDER BY day_of_week, hour
      `,
      params: [clientId]
    };
  }
  
  // Query builder para consultas dinámicas optimizadas
  static buildOptimizedQuery(table, filters = {}, options = {}) {
    const {
      select = ['*'],
      groupBy = [],
      orderBy = [],
      limit = null,
      offset = null,
      joins = []
    } = options;
    
    let query = `SELECT ${select.join(', ')} FROM ${table}`;
    const params = [];
    let paramCount = 0;
    
    // Añadir JOINs
    if (joins.length > 0) {
      query += ' ' + joins.join(' ');
    }
    
    // Añadir filtros WHERE
    const whereConditions = [];
    Object.entries(filters).forEach(([column, value]) => {
      paramCount++;
      if (Array.isArray(value)) {
        whereConditions.push(`${column} = ANY($${paramCount})`);
      } else if (typeof value === 'object' && value.operator) {
        whereConditions.push(`${column} ${value.operator} $${paramCount}`);
        value = value.value;
      } else {
        whereConditions.push(`${column} = $${paramCount}`);
      }
      params.push(value);
    });
    
    if (whereConditions.length > 0) {
      query += ' WHERE ' + whereConditions.join(' AND ');
    }
    
    // Añadir GROUP BY
    if (groupBy.length > 0) {
      query += ' GROUP BY ' + groupBy.join(', ');
    }
    
    // Añadir ORDER BY
    if (orderBy.length > 0) {
      query += ' ORDER BY ' + orderBy.join(', ');
    }
    
    // Añadir LIMIT y OFFSET
    if (limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      params.push(limit);
    }
    
    if (offset) {
      paramCount++;
      query += ` OFFSET $${paramCount}`;
      params.push(offset);
    }
    
    return { query, params };
  }
  
  // Análisis de performance de consultas
  static async analyzeQueryPerformance(query, params = []) {
    try {
      const startTime = Date.now();
      
      // Ejecutar EXPLAIN ANALYZE
      const explainQuery = `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${query}`;
      const result = await db.query(explainQuery, params);
      
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      
      const plan = result.rows[0]['QUERY PLAN'][0];
      
      return {
        executionTime,
        totalCost: plan['Total Cost'],
        actualTime: plan['Actual Total Time'],
        rowsReturned: plan['Actual Rows'],
        bufferReads: plan['Shared Hit Blocks'] + plan['Shared Read Blocks'],
        recommendations: this.generateOptimizationRecommendations(plan)
      };
    } catch (error) {
      console.error('Error analyzing query performance:', error);
      return null;
    }
  }
  
  // Generar recomendaciones de optimización
  static generateOptimizationRecommendations(plan) {
    const recommendations = [];
    
    if (plan['Total Cost'] > 1000) {
      recommendations.push('Considerar añadir índices para reducir el costo de la consulta');
    }
    
    if (plan['Actual Total Time'] > 100) {
      recommendations.push('La consulta tarda más de 100ms, considerar optimización');
    }
    
    // Buscar seq scans en el plan
    const planStr = JSON.stringify(plan);
    if (planStr.includes('Seq Scan')) {
      recommendations.push('Se detectaron scans secuenciales, considerar índices');
    }
    
    if (planStr.includes('Sort') && plan['Actual Rows'] > 1000) {
      recommendations.push('Operación de ordenamiento en muchas filas, considerar índice ordenado');
    }
    
    return recommendations;
  }
  
  // Caché de consultas preparadas
  static preparedStatements = new Map();
  
  // Crear statement preparado optimizado
  static async createPreparedStatement(name, query) {
    try {
      await db.query(`PREPARE ${name} AS ${query}`);
      this.preparedStatements.set(name, query);
      console.log(`✅ Statement preparado creado: ${name}`);
    } catch (error) {
      console.warn(`⚠️ Error creando statement preparado ${name}:`, error.message);
    }
  }
  
  // Ejecutar statement preparado
  static async executePrepared(name, params = []) {
    try {
      const paramPlaceholders = params.map((_, i) => `$${i + 1}`).join(', ');
      const query = `EXECUTE ${name}${params.length > 0 ? `(${paramPlaceholders})` : ''}`;
      return await db.query(query, params);
    } catch (error) {
      console.error(`Error ejecutando statement preparado ${name}:`, error);
      throw error;
    }
  }
  
  // Inicializar statements preparados comunes
  static async initializeCommonStatements() {
    const statements = [
      {
        name: 'get_client_orders',
        query: `SELECT * FROM restaurant.orders WHERE client_id = $1 AND status = $2 ORDER BY created_at DESC LIMIT $3`
      },
      {
        name: 'get_product_sales',
        query: `SELECT SUM(quantity) as total_sold, SUM(total_price) as revenue 
                FROM restaurant.order_items oi 
                JOIN restaurant.orders o ON oi.order_id = o.id 
                WHERE oi.product_id = $1 AND o.status = 'paid' AND o.created_at >= $2`
      },
      {
        name: 'get_daily_revenue',
        query: `SELECT DATE(created_at) as date, SUM(total_amount) as revenue 
                FROM restaurant.orders 
                WHERE client_id = $1 AND status = 'paid' AND created_at >= $2 
                GROUP BY DATE(created_at) ORDER BY date`
      }
    ];
    
    for (const stmt of statements) {
      await this.createPreparedStatement(stmt.name, stmt.query);
    }
  }
}

module.exports = QueryOptimizer;