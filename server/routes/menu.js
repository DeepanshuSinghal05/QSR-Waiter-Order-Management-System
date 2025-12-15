import express from 'express'
import { pool } from '../config/database.js'

const router = express.Router()

// Get all menu items grouped by categories
router.get('/items', async (req, res) => {
  try {
    // Get all categories
    const [categories] = await pool.execute(
      'SELECT id, name FROM Categories ORDER BY name'
    )

    // Get all menu items
    const [menuItems] = await pool.execute(
      `SELECT 
        id, 
        category_id, 
        name, 
        description, 
        price, 
        is_available, 
        image_url 
      FROM Menu_Items 
      ORDER BY category_id, name`
    )

    // Group menu items by category
    const menuByCategory = categories.map(category => ({
      id: category.id,
      name: category.name,
      items: menuItems
        .filter(item => item.category_id === category.id)
        .map(item => ({
          id: item.id,
          name: item.name,
          description: item.description,
          price: parseFloat(item.price),
          is_available: Boolean(item.is_available),
          image_url: item.image_url
        }))
    }))

    res.json({
      success: true,
      menu: menuByCategory
    })
  } catch (error) {
    console.error('Menu error:', error)
    res.status(500).json({
      success: false,
      message: 'Error fetching menu items',
      error: error.message
    })
  }
})

export { router as menuRouter }


