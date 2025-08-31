// backend/services/inventoryService.js

/**
 * Lógica de negocio para el Inventario.
 */

/**
 * Descuenta el stock de múltiples insumos basado en los productos vendidos.
 * @param {Array<{productId: string, quantity: number}>} items - Los productos vendidos.
 * @param {object} performingUser - El usuario que realiza la acción.
 */
function decreaseStock(items, performingUser) {
    console.log('Accediendo a la lógica para descontar stock...');
    
    for (const item of items) {
        // Lógica: Para cada producto, buscar su receta.
        // const recipe = getRecipeForProduct(item.productId);

        // Lógica: Para cada insumo en la receta, descontar la cantidad.
        // const requiredQuantity = recipe.ingredient.quantity * item.quantity;
        
        // Regla de negocio: Verificar si hay stock suficiente ANTES de descontar.
        // const currentStock = getStockOfIngredient(recipe.ingredient.id);
        // if (currentStock < requiredQuantity) {
        //     throw new Error(`Stock insuficiente para el producto ${item.productId}`);
        // }

        console.log(`Descontando stock para ${item.quantity} unidad(es) del producto ${item.productId}.`);
    }

    // Nota: En una implementación real, esto debería ser una transacción de base de datos
    // para asegurar que si falla un producto, no se descuente ninguno.
}

module.exports = {
    decreaseStock,
};
