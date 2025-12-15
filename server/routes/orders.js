import express from 'express'
import { pool } from '../config/database.js'

const router = express.Router()

// Generate unique order number
const generateOrderNumber = async () => {
  const year = new Date().getFullYear()
  const [result] = await pool.execute(
    'SELECT COUNT(*) as count FROM Orders WHERE unique_order_number LIKE ?',
    [`ORD-${year}-%`]
  )
  const count = result[0].count
  const orderNumber = `ORD-${year}-${String(count + 1).padStart(3, '0')}`
  return orderNumber
}

// Create a new order
router.post('/create', async (req, res) => {
  try {
    const { tableId, waiterId, items } = req.body

    if (!tableId || !waiterId || !items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Table ID, Waiter ID, and items are required'
      })
    }

    // Verify waiter is assigned to this table
    const [tableCheck] = await pool.execute(
      'SELECT current_waiter_id FROM Tables WHERE table_id = ?',
      [tableId]
    )

    if (tableCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      })
    }

    if (tableCheck[0].current_waiter_id !== waiterId) {
      return res.status(403).json({
        success: false,
        message: 'You are not assigned to this table'
      })
    }

    // Get menu items and calculate total
    let totalAmount = 0
    const menuItemIds = items.map(item => item.menu_item_id)
    const placeholders = menuItemIds.map(() => '?').join(',')
    const [menuItems] = await pool.execute(
      `SELECT id, price, is_available FROM Menu_Items WHERE id IN (${placeholders})`,
      menuItemIds
    )

    const menuItemMap = new Map(menuItems.map(item => [item.id, item]))

    // Calculate total and validate items
    for (const item of items) {
      const menuItem = menuItemMap.get(item.menu_item_id)
      if (!menuItem) {
        return res.status(400).json({
          success: false,
          message: `Menu item with ID ${item.menu_item_id} not found`
        })
      }
      if (!menuItem.is_available) {
        return res.status(400).json({
          success: false,
          message: `Menu item "${menuItem.name}" is not available`
        })
      }
      totalAmount += parseFloat(menuItem.price) * item.quantity
    }

    // Generate unique order number
    const uniqueOrderNumber = await generateOrderNumber()

    // Start transaction
    const connection = await pool.getConnection()
    await connection.beginTransaction()

    try {
      // Create order with PENDING status
      const [orderResult] = await connection.execute(
        'INSERT INTO Orders (unique_order_number, table_id, waiter_id, total_amount, status) VALUES (?, ?, ?, ?, ?)',
        [uniqueOrderNumber, tableId, waiterId, totalAmount, 'PENDING']
      )

      const orderId = orderResult.insertId

      // Insert order items
      for (const item of items) {
        await connection.execute(
          'INSERT INTO Order_Items (order_id, menu_item_id, quantity) VALUES (?, ?, ?)',
          [orderId, item.menu_item_id, item.quantity]
        )
      }

      await connection.commit()
      connection.release()

      res.json({
        success: true,
        message: 'Order created successfully',
        order: {
          order_id: orderId,
          unique_order_number: uniqueOrderNumber,
          table_id: tableId,
          waiter_id: waiterId,
          total_amount: totalAmount,
          status: 'PENDING'
        }
      })
    } catch (error) {
      await connection.rollback()
      connection.release()
      throw error
    }
  } catch (error) {
    console.error('Create order error:', error)
    res.status(500).json({
      success: false,
      message: 'Error creating order',
      error: error.message
    })
  }
})

// Get all orders for a table
router.get('/table/:tableId', async (req, res) => {
  try {
    const { tableId } = req.params

    const [orders] = await pool.execute(
      `SELECT 
        o.id as order_id,
        o.unique_order_number,
        o.table_id,
        o.waiter_id,
        o.total_amount,
        o.status,
        w.first_name,
        w.last_name
      FROM Orders o
      JOIN Waiters w ON o.waiter_id = w.waiter_id
      WHERE o.table_id = ?
      ORDER BY o.id DESC`,
      [tableId]
    )

    res.json({
      success: true,
      orders: orders
    })
  } catch (error) {
    console.error('Get orders error:', error)
    res.status(500).json({
      success: false,
      message: 'Error fetching orders',
      error: error.message
    })
  }
})

// Get a single order with details
router.get('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params

    const [orders] = await pool.execute(
      `SELECT 
        o.id as order_id,
        o.unique_order_number,
        o.table_id,
        o.waiter_id,
        o.total_amount,
        o.status,
        w.first_name,
        w.last_name
      FROM Orders o
      JOIN Waiters w ON o.waiter_id = w.waiter_id
      WHERE o.id = ?`,
      [orderId]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    res.json({
      success: true,
      order: orders[0]
    })
  } catch (error) {
    console.error('Get order error:', error)
    res.status(500).json({
      success: false,
      message: 'Error fetching order',
      error: error.message
    })
  }
})

// Get order items for a specific order
router.get('/:orderId/items', async (req, res) => {
  try {
    const { orderId } = req.params

    // Query without trying to select the primary key column
    // Just select the columns we know exist: order_id, menu_item_id, quantity
    const [items] = await pool.execute(
      `SELECT 
        oi.order_id,
        oi.menu_item_id,
        oi.quantity,
        mi.name as item_name,
        mi.price,
        mi.description
      FROM Order_Items oi
      JOIN Menu_Items mi ON oi.menu_item_id = mi.id
      WHERE oi.order_id = ?`,
      [orderId]
    )

    // Add a generated order_item_id for frontend compatibility
    const itemsWithId = items.map((item, index) => ({
      order_item_id: index + 1,
      ...item
    }))

    console.log(`Found ${itemsWithId.length} items for order ${orderId}`)

    res.json({
      success: true,
      items: itemsWithId
    })
  } catch (error) {
    console.error('Get order items error:', error)
    console.error('Error details:', {
      message: error.message,
      sqlMessage: error.sqlMessage,
      sql: error.sql,
      code: error.code
    })
    res.status(500).json({
      success: false,
      message: 'Error fetching order items',
      error: error.message,
      sqlMessage: error.sqlMessage
    })
  }
})

// Update order status
router.put('/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params
    const { status } = req.body

    const validStatuses = ['PENDING', 'PREPARING', 'READY', 'SERVED']
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      })
    }

    // Verify order exists
    const [orders] = await pool.execute(
      'SELECT id FROM Orders WHERE id = ?',
      [orderId]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    // Update status
    await pool.execute(
      'UPDATE Orders SET status = ? WHERE id = ?',
      [status, orderId]
    )

    res.json({
      success: true,
      message: 'Order status updated successfully',
      order: {
        order_id: parseInt(orderId),
        status: status
      }
    })
  } catch (error) {
    console.error('Update order status error:', error)
    res.status(500).json({
      success: false,
      message: 'Error updating order status',
      error: error.message
    })
  }
})

export { router as ordersRouter }

