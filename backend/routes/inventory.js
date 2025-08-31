const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// =====================================================
// RUTAS DE INGREDIENTES
// =====================================================

// GET /api/inventory/:clientId/ingredients - Obtener todos los ingredientes
router.get('/:clientId/ingredients', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        id,
        name,
        unit,
        current_stock,
        minimum_stock,
        cost_per_unit,
        supplier,
        is_active,
        CASE 
          WHEN current_stock <= minimum_stock THEN 'low'
          ELSE 'normal'
        END as status,
        created_at,
        updated_at
      FROM restaurant.ingredients
      WHERE client_id = $1 AND is_active = true
      ORDER BY name
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching ingredients:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ingredientes',
      error: error.message
    });
  }
});

// GET /api/inventory/:clientId/ingredients/:ingredientId - Obtener ingrediente específico
router.get('/:clientId/ingredients/:ingredientId', async (req, res) => {
  try {
    const { clientId, ingredientId } = req.params;
    
    const result = await query(`
      SELECT * FROM restaurant.ingredients
      WHERE client_id = $1 AND id = $2 AND is_active = true
    `, [clientId, ingredientId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ingrediente no encontrado'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching ingredient:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ingrediente',
      error: error.message
    });
  }
});

// POST /api/inventory/:clientId/ingredients - Crear nuevo ingrediente
router.post('/:clientId/ingredients', async (req, res) => {
  try {
    const { clientId } = req.params;
    const {
      name,
      unit,
      current_stock = 0,
      minimum_stock = 0,
      cost_per_unit,
      supplier
    } = req.body;
    
    if (!name || !unit) {
      return res.status(400).json({
        success: false,
        message: 'Nombre y unidad son requeridos'
      });
    }
    
    const result = await query(`
      INSERT INTO restaurant.ingredients (
        client_id, name, unit, current_stock, minimum_stock, cost_per_unit, supplier
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      clientId, name, unit, current_stock, minimum_stock, cost_per_unit, supplier
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Ingrediente creado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating ingredient:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear ingrediente',
      error: error.message
    });
  }
});

// PUT /api/inventory/:clientId/ingredients/:ingredientId - Actualizar ingrediente
router.put('/:clientId/ingredients/:ingredientId', async (req, res) => {
  try {
    const { clientId, ingredientId } = req.params;
    const {
      name,
      unit,
      current_stock,
      minimum_stock,
      cost_per_unit,
      supplier
    } = req.body;
    
    const result = await query(`
      UPDATE restaurant.ingredients 
      SET name = COALESCE($3, name),
          unit = COALESCE($4, unit),
          current_stock = COALESCE($5, current_stock),
          minimum_stock = COALESCE($6, minimum_stock),
          cost_per_unit = COALESCE($7, cost_per_unit),
          supplier = COALESCE($8, supplier),
          updated_at = NOW()
      WHERE client_id = $1 AND id = $2
      RETURNING *
    `, [
      clientId, ingredientId, name, unit, current_stock, minimum_stock,
      cost_per_unit, supplier
    ]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ingrediente no encontrado'
      });
    }
    
    res.json({
      success: true,
      message: 'Ingrediente actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating ingredient:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar ingrediente',
      error: error.message
    });
  }
});

// DELETE /api/inventory/:clientId/ingredients/:ingredientId - Desactivar ingrediente
router.delete('/:clientId/ingredients/:ingredientId', async (req, res) => {
  try {
    const { clientId, ingredientId } = req.params;
    
    const result = await query(`
      UPDATE restaurant.ingredients 
      SET is_active = false, updated_at = NOW()
      WHERE client_id = $1 AND id = $2
      RETURNING name
    `, [clientId, ingredientId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ingrediente no encontrado'
      });
    }
    
    res.json({
      success: true,
      message: `Ingrediente ${result.rows[0].name} desactivado exitosamente`
    });
  } catch (error) {
    console.error('Error deactivating ingredient:', error);
    res.status(500).json({
      success: false,
      message: 'Error al desactivar ingrediente',
      error: error.message
    });
  }
});

// =====================================================
// RUTAS DE RECETAS
// =====================================================

// GET /api/inventory/:clientId/recipes/:productId - Obtener receta de un producto
router.get('/:clientId/recipes/:productId', async (req, res) => {
  try {
    const { clientId, productId } = req.params;
    
    const result = await query(`
      SELECT 
        r.id,
        r.quantity_needed,
        r.waste_percentage,
        i.id as ingredient_id,
        i.name as ingredient_name,
        i.unit,
        i.cost_per_unit,
        (r.quantity_needed * COALESCE(i.cost_per_unit, 0)) as ingredient_cost
      FROM restaurant.recipes r
      JOIN restaurant.ingredients i ON r.ingredient_id = i.id
      WHERE r.client_id = $1 AND r.product_id = $2 AND i.is_active = true
      ORDER BY i.name
    `, [clientId, productId]);
    
    const totalCost = result.rows.reduce((sum, recipe) => sum + parseFloat(recipe.ingredient_cost || 0), 0);
    
    res.json({
      success: true,
      data: {
        product_id: productId,
        total_cost: totalCost,
        ingredients: result.rows
      }
    });
  } catch (error) {
    console.error('Error fetching recipe:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener receta',
      error: error.message
    });
  }
});

// POST /api/inventory/:clientId/recipes - Crear/actualizar receta
router.post('/:clientId/recipes', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { product_id, ingredients } = req.body;
    
    if (!product_id || !ingredients || !Array.isArray(ingredients)) {
      return res.status(400).json({
        success: false,
        message: 'product_id e ingredients (array) son requeridos'
      });
    }
    
    const client = await require('../config/database').getClient();
    
    try {
      await client.query('BEGIN');
      
      // Eliminar receta existente
      await client.query(
        'DELETE FROM restaurant.recipes WHERE client_id = $1 AND product_id = $2',
        [clientId, product_id]
      );
      
      // Insertar nuevos ingredientes
      for (const ingredient of ingredients) {
        await client.query(`
          INSERT INTO restaurant.recipes (client_id, product_id, ingredient_id, quantity_needed, waste_percentage)
          VALUES ($1, $2, $3, $4, $5)
        `, [clientId, product_id, ingredient.ingredient_id, ingredient.quantity_needed, ingredient.waste_percentage || 0]);
      }
      
      await client.query('COMMIT');
      
      res.json({
        success: true,
        message: 'Receta actualizada exitosamente'
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error updating recipe:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar receta',
      error: error.message
    });
  }
});

// =====================================================
// RUTAS DE MOVIMIENTOS DE INVENTARIO
// =====================================================

// GET /api/inventory/:clientId/movements - Obtener movimientos de inventario
router.get('/:clientId/movements', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { page = 1, limit = 50, ingredient_id, movement_type, date_from, date_to } = req.query;
    
    let whereConditions = ['im.client_id = $1'];
    let queryParams = [clientId];
    let paramCount = 1;
    
    if (ingredient_id) {
      paramCount++;
      whereConditions.push(`im.ingredient_id = $${paramCount}`);
      queryParams.push(ingredient_id);
    }
    
    if (movement_type) {
      paramCount++;
      whereConditions.push(`im.movement_type = $${paramCount}`);
      queryParams.push(movement_type);
    }
    
    if (date_from) {
      paramCount++;
      whereConditions.push(`DATE(im.created_at) >= $${paramCount}`);
      queryParams.push(date_from);
    }
    
    if (date_to) {
      paramCount++;
      whereConditions.push(`DATE(im.created_at) <= $${paramCount}`);
      queryParams.push(date_to);
    }
    
    const offset = (page - 1) * limit;
    paramCount++;
    queryParams.push(limit);
    paramCount++;
    queryParams.push(offset);
    
    const result = await query(`
      SELECT 
        im.id,
        im.movement_type,
        im.quantity,
        im.cost_per_unit,
        im.total_cost,
        im.notes,
        im.created_at,
        i.name as ingredient_name,
        i.unit,
        i.supplier
      FROM restaurant.inventory_movements im
      JOIN restaurant.ingredients i ON im.ingredient_id = i.id
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY im.created_at DESC
      LIMIT $${paramCount-1} OFFSET $${paramCount}
    `, queryParams);
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rowCount
      }
    });
  } catch (error) {
    console.error('Error fetching inventory movements:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener movimientos de inventario',
      error: error.message
    });
  }
});

// POST /api/inventory/:clientId/movements - Crear movimiento de inventario
router.post('/:clientId/movements', async (req, res) => {
  try {
    const { clientId } = req.params;
    const {
      ingredient_id,
      movement_type,
      quantity,
      cost_per_unit,
      notes,
      user_id
    } = req.body;
    
    if (!ingredient_id || !movement_type || !quantity) {
      return res.status(400).json({
        success: false,
        message: 'ingredient_id, movement_type y quantity son requeridos'
      });
    }
    
    const validMovementTypes = ['purchase', 'usage', 'adjustment', 'waste'];
    if (!validMovementTypes.includes(movement_type)) {
      return res.status(400).json({
        success: false,
        message: `movement_type debe ser uno de: ${validMovementTypes.join(', ')}`
      });
    }
    
    const client = await require('../config/database').getClient();
    
    try {
      await client.query('BEGIN');
      
      const total_cost = cost_per_unit ? parseFloat(cost_per_unit) * Math.abs(parseFloat(quantity)) : null;
      
      // Crear movimiento
      const movementResult = await client.query(`
        INSERT INTO restaurant.inventory_movements (
          client_id, ingredient_id, movement_type, quantity, cost_per_unit,
          total_cost, notes, user_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `, [
        clientId, ingredient_id, movement_type, quantity, cost_per_unit,
        total_cost, notes, user_id
      ]);
      
      // Actualizar stock del ingrediente
      const stockChange = movement_type === 'purchase' ? Math.abs(parseFloat(quantity)) : -Math.abs(parseFloat(quantity));
      
      await client.query(`
        UPDATE restaurant.ingredients 
        SET current_stock = current_stock + $3,
            last_purchase_price = CASE WHEN $4 = 'purchase' AND $5 IS NOT NULL THEN $5 ELSE last_purchase_price END,
            updated_at = NOW()
        WHERE client_id = $1 AND id = $2
      `, [clientId, ingredient_id, stockChange, movement_type, cost_per_unit]);
      
      await client.query('COMMIT');
      
      res.status(201).json({
        success: true,
        message: 'Movimiento de inventario creado exitosamente',
        data: movementResult.rows[0]
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error creating inventory movement:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear movimiento de inventario',
      error: error.message
    });
  }
});

// =====================================================
// RUTAS DE REPORTES Y DASHBOARD
// =====================================================

// GET /api/inventory/:clientId/dashboard - Dashboard de inventario
router.get('/:clientId/dashboard', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const [ingredientsStats, lowStockItems, recentMovements, topCategories] = await Promise.all([
      // Estadísticas generales
      query(`
        SELECT 
          COUNT(*) as total_ingredients,
          COUNT(CASE WHEN current_stock <= minimum_stock THEN 1 END) as low_stock_count,
          SUM(current_stock * COALESCE(cost_per_unit, 0)) as total_inventory_value
        FROM restaurant.ingredients
        WHERE client_id = $1 AND is_active = true
      `, [clientId]),
      
      // Productos con stock bajo
      query(`
        SELECT name, current_stock, minimum_stock, unit
        FROM restaurant.ingredients
        WHERE client_id = $1 AND is_active = true AND current_stock <= minimum_stock
        ORDER BY (current_stock / NULLIF(minimum_stock, 0)) ASC
        LIMIT 10
      `, [clientId]),
      
      // Movimientos recientes
      query(`
        SELECT 
          im.movement_type,
          im.quantity,
          im.created_at,
          i.name as ingredient_name,
          i.unit
        FROM restaurant.inventory_movements im
        JOIN restaurant.ingredients i ON im.ingredient_id = i.id
        WHERE im.client_id = $1
        ORDER BY im.created_at DESC
        LIMIT 10
      `, [clientId]),
      
      // Top proveedores
      query(`
        SELECT 
          supplier,
          COUNT(*) as ingredient_count,
          SUM(current_stock * COALESCE(cost_per_unit, 0)) as supplier_value
        FROM restaurant.ingredients
        WHERE client_id = $1 AND is_active = true AND supplier IS NOT NULL
        GROUP BY supplier
        ORDER BY supplier_value DESC
        LIMIT 10
      `, [clientId])
    ]);
    
    res.json({
      success: true,
      data: {
        stats: ingredientsStats.rows[0],
        low_stock_items: lowStockItems.rows,
        recent_movements: recentMovements.rows,
        top_suppliers: topCategories.rows
      }
    });
  } catch (error) {
    console.error('Error fetching inventory dashboard:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener dashboard de inventario',
      error: error.message
    });
  }
});

// GET /api/inventory/:clientId/alerts - Alertas de inventario
router.get('/:clientId/alerts', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const result = await query(`
      SELECT 
        id,
        name,
        current_stock,
        minimum_stock,
        unit,
        supplier,
        CASE 
          WHEN current_stock <= 0 THEN 'critical'
          WHEN current_stock <= minimum_stock * 0.5 THEN 'high'
          WHEN current_stock <= minimum_stock THEN 'medium'
          ELSE 'low'
        END as priority,
        CASE 
          WHEN current_stock <= 0 THEN 'Sin stock disponible'
          WHEN current_stock <= minimum_stock * 0.5 THEN 'Stock crítico - Ordenar inmediatamente'
          WHEN current_stock <= minimum_stock THEN 'Stock bajo - Considerar reorden'
          ELSE 'Stock normal'
        END as message
      FROM restaurant.ingredients
      WHERE client_id = $1 AND is_active = true AND current_stock <= minimum_stock
      ORDER BY 
        CASE 
          WHEN current_stock <= 0 THEN 1
          WHEN current_stock <= minimum_stock * 0.5 THEN 2
          ELSE 3
        END,
        name
    `, [clientId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching inventory alerts:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener alertas de inventario',
      error: error.message
    });
  }
});

// =====================================================
// PRODUCTOS ROUTES
// =====================================================

// Obtener todos los productos del cliente
router.get('/:clientId/products', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { category, search, page = 1, limit = 50 } = req.query;
    
    let whereConditions = ['p.client_id = $1'];
    let queryParams = [clientId];
    let paramCount = 1;
    
    if (category) {
      paramCount++;
      whereConditions.push(`p.category = $${paramCount}`);
      queryParams.push(category);
    }
    
    if (search) {
      paramCount++;
      whereConditions.push(`(p.name ILIKE $${paramCount} OR p.description ILIKE $${paramCount})`);
      queryParams.push(`%${search}%`);
    }
    
    const offset = (page - 1) * limit;
    paramCount++;
    queryParams.push(limit);
    paramCount++;
    queryParams.push(offset);
    
    const result = await query(`
      SELECT 
        p.*,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'ingredient_id', r.ingredient_id,
              'ingredient_name', i.name,
              'quantity_needed', r.quantity_needed,
              'unit', i.unit,
              'cost_per_unit', i.cost_per_unit
            )
          ) FILTER (WHERE r.ingredient_id IS NOT NULL),
          '[]'
        ) as recipe_ingredients
      FROM restaurant.products p
      LEFT JOIN restaurant.recipes r ON p.id = r.product_id
      LEFT JOIN restaurant.ingredients i ON r.ingredient_id = i.id
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT $${paramCount-1} OFFSET $${paramCount}
    `, queryParams);
    
    // Calcular costo total de cada producto
    const products = result.rows.map(product => {
      const totalCost = product.recipe_ingredients.reduce((sum, ingredient) => {
        return sum + (parseFloat(ingredient.quantity_needed) * parseFloat(ingredient.cost_per_unit || 0));
      }, 0);
      
      return {
        ...product,
        total_cost: totalCost,
        recipe_count: product.recipe_ingredients.length
      };
    });
    
    res.json({
      success: true,
      data: products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: products.length
      }
    });
    
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener productos'
    });
  }
});

// Crear un nuevo producto
router.post('/:clientId/products', async (req, res) => {
  try {
    const { clientId } = req.params;
    const {
      name,
      description,
      price,
      category,
      image_url,
      is_active = true,
      recipe_ingredients = []
    } = req.body;
    
    // Validaciones
    if (!name || !price || !category) {
      return res.status(400).json({
        success: false,
        message: 'Nombre, precio y categoría son requeridos'
      });
    }
    
    // Crear el producto
    const productResult = await query(`
      INSERT INTO restaurant.products (
        client_id, name, description, price, category, image_url, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [clientId, name, description, price, category, image_url, is_active]);
    
    const product = productResult.rows[0];
    
    // Agregar ingredientes de la receta si los hay
    if (recipe_ingredients.length > 0) {
      const recipeValues = recipe_ingredients.map((ingredient, index) => {
        const baseIndex = index * 3;
        return `($1, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4})`;
      }).join(', ');
      
      const recipeParams = [product.id];
      recipe_ingredients.forEach(ingredient => {
        recipeParams.push(ingredient.ingredient_id, ingredient.quantity_needed, clientId);
      });
      
      await query(`
        INSERT INTO restaurant.recipes (product_id, ingredient_id, quantity_needed, client_id)
        VALUES ${recipeValues}
      `, recipeParams);
    }
    
    res.json({
      success: true,
      data: product,
      message: 'Producto creado exitosamente'
    });
    
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear producto'
    });
  }
});

// Actualizar un producto
router.put('/:clientId/products/:productId', async (req, res) => {
  try {
    const { clientId, productId } = req.params;
    const {
      name,
      description,
      price,
      category,
      image_url,
      is_active,
      recipe_ingredients = []
    } = req.body;
    
    // Actualizar el producto
    const result = await query(`
      UPDATE restaurant.products 
      SET name = $1, description = $2, price = $3, category = $4, 
          image_url = $5, is_active = $6, updated_at = NOW()
      WHERE id = $7 AND client_id = $8
      RETURNING *
    `, [name, description, price, category, image_url, is_active, productId, clientId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }
    
    // Actualizar receta - primero eliminar la actual
    await query(`
      DELETE FROM restaurant.recipes 
      WHERE product_id = $1 AND client_id = $2
    `, [productId, clientId]);
    
    // Agregar nueva receta
    if (recipe_ingredients.length > 0) {
      const recipeValues = recipe_ingredients.map((ingredient, index) => {
        const baseIndex = index * 3;
        return `($1, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4})`;
      }).join(', ');
      
      const recipeParams = [productId];
      recipe_ingredients.forEach(ingredient => {
        recipeParams.push(ingredient.ingredient_id, ingredient.quantity_needed, clientId);
      });
      
      await query(`
        INSERT INTO restaurant.recipes (product_id, ingredient_id, quantity_needed, client_id)
        VALUES ${recipeValues}
      `, recipeParams);
    }
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Producto actualizado exitosamente'
    });
    
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar producto'
    });
  }
});

// Eliminar un producto
router.delete('/:clientId/products/:productId', async (req, res) => {
  try {
    const { clientId, productId } = req.params;
    
    // Eliminar recetas primero
    await query(`
      DELETE FROM restaurant.recipes 
      WHERE product_id = $1 AND client_id = $2
    `, [productId, clientId]);
    
    // Eliminar producto
    const result = await query(`
      DELETE FROM restaurant.products 
      WHERE id = $1 AND client_id = $2
      RETURNING *
    `, [productId, clientId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }
    
    res.json({
      success: true,
      message: 'Producto eliminado exitosamente'
    });
    
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar producto'
    });
  }
});

// Generar código QR para un producto
router.get('/:clientId/products/:productId/qr', async (req, res) => {
  try {
    const { clientId, productId } = req.params;
    
    // Verificar que el producto existe
    const productResult = await query(`
      SELECT * FROM restaurant.products 
      WHERE id = $1 AND client_id = $2
    `, [productId, clientId]);
    
    if (productResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }
    
    const product = productResult.rows[0];
    
    // Generar URL del producto (puedes customizar esto)
    const productUrl = `https://restaurante.agentesia.cloud/producto/${productId}`;
    
    // Datos del QR (formato JSON)
    const qrData = {
      type: 'product',
      id: productId,
      name: product.name,
      price: product.price,
      url: productUrl,
      restaurant: 'La Pergola Italiana'
    };
    
    res.json({
      success: true,
      data: {
        product_id: productId,
        product_name: product.name,
        qr_data: JSON.stringify(qrData),
        qr_url: productUrl,
        qr_text: `${product.name} - $${parseFloat(product.price).toLocaleString('es-CO')}`
      }
    });
    
  } catch (error) {
    console.error('Error generating QR:', error);
    res.status(500).json({
      success: false,
      message: 'Error al generar código QR'
    });
  }
});

// =====================================================
// PROVEEDORES ROUTES  
// =====================================================

// Obtener todos los proveedores
router.get('/:clientId/suppliers', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { search, page = 1, limit = 50 } = req.query;
    
    let whereConditions = ['1=1']; // Para proveedores únicos de ingredientes
    let queryParams = [clientId];
    let paramCount = 1;
    
    if (search) {
      paramCount++;
      whereConditions.push(`supplier ILIKE $${paramCount}`);
      queryParams.push(`%${search}%`);
    }
    
    const result = await query(`
      SELECT 
        supplier,
        COUNT(*) as ingredient_count,
        SUM(current_stock * cost_per_unit) as total_inventory_value,
        AVG(cost_per_unit) as avg_cost_per_unit,
        MIN(created_at) as first_purchase,
        MAX(updated_at) as last_update
      FROM restaurant.ingredients 
      WHERE client_id = $1 AND ${whereConditions.join(' AND ')}
      GROUP BY supplier
      ORDER BY total_inventory_value DESC
      LIMIT ${limit} OFFSET ${(page - 1) * limit}
    `, queryParams);
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });
    
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener proveedores'
    });
  }
});

// Obtener ingredientes de un proveedor específico
router.get('/:clientId/suppliers/:supplierName/ingredients', async (req, res) => {
  try {
    const { clientId, supplierName } = req.params;
    
    const result = await query(`
      SELECT 
        id,
        name,
        unit,
        current_stock,
        minimum_stock,
        cost_per_unit,
        current_stock * cost_per_unit as total_value,
        CASE 
          WHEN current_stock <= minimum_stock THEN 'critical'
          WHEN current_stock <= minimum_stock * 1.5 THEN 'low'
          ELSE 'normal'
        END as stock_status,
        created_at,
        updated_at
      FROM restaurant.ingredients 
      WHERE client_id = $1 AND supplier = $2
      ORDER BY name
    `, [clientId, supplierName]);
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('Error fetching supplier ingredients:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ingredientes del proveedor'
    });
  }
});

module.exports = router;
