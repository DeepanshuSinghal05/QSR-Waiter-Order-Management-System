import express from 'express'
import { pool } from '../config/database.js'

const router = express.Router()

// Get all floors with their tables
router.get('/floors-tables', async (req, res) => {
  try {
    // Get all floors
    const [floors] = await pool.execute(
      'SELECT floor_id, name FROM Floors ORDER BY name'
    )

    // Get all tables with their current status
    const [tables] = await pool.execute(
      `SELECT 
        table_id, 
        floor_id, 
        capacity, 
        status, 
        current_waiter_id,
        (SELECT first_name FROM Waiters WHERE waiter_id = Tables.current_waiter_id) as waiter_name
      FROM Tables 
      ORDER BY floor_id, table_id`
    )

    // Organize tables by floor
    const floorsWithTables = floors.map(floor => ({
      ...floor,
      tables: tables.filter(table => table.floor_id === floor.floor_id)
    }))

    res.json({
      success: true,
      floors: floorsWithTables,
      stats: {
        totalFloors: floors.length,
        totalTables: tables.length,
        vacantTables: tables.filter(t => t.status === 'VACANT').length,
        occupiedTables: tables.filter(t => t.status === 'OCCUPIED').length
      }
    })
  } catch (error) {
    console.error('Dashboard error:', error)
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data',
      error: error.message
    })
  }
})

// Update table status (assign waiter to table)
router.post('/assign-table', async (req, res) => {
  try {
    const { tableId, waiterId } = req.body

    if (!tableId || !waiterId) {
      return res.status(400).json({
        success: false,
        message: 'Table ID and Waiter ID are required'
      })
    }

    // Start transaction with SERIALIZABLE isolation level to prevent race conditions
    const connection = await pool.getConnection()
    
    // Set isolation level to SERIALIZABLE for maximum consistency
    await connection.execute('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE')
    await connection.beginTransaction()

    try {
      // Step 1: Check if waiter is already assigned to another table
      const [existingAssignments] = await connection.execute(
        'SELECT table_id FROM Tables WHERE current_waiter_id = ? AND table_id != ? FOR UPDATE',
        [waiterId, tableId]
      )

      if (existingAssignments.length > 0) {
        await connection.rollback()
        connection.release()
        return res.status(400).json({
          success: false,
          message: 'You are already assigned to another table. Please release your current table before assigning to a new one.'
        })
      }

      // Step 2: Verify target table exists and lock it
      const [tableCheck] = await connection.execute(
        'SELECT table_id, status, current_waiter_id FROM Tables WHERE table_id = ? FOR UPDATE',
        [tableId]
      )

      if (tableCheck.length === 0) {
        await connection.rollback()
        connection.release()
        return res.status(404).json({
          success: false,
          message: 'Table not found'
        })
      }

      // Step 3: Check if table is already assigned to this waiter
      if (tableCheck[0].current_waiter_id === waiterId) {
        await connection.commit()
        connection.release()
        return res.json({
          success: true,
          message: 'You are already assigned to this table'
        })
      }

      // Step 4: Check if table is already occupied by another waiter
      if (tableCheck[0].status === 'OCCUPIED' && tableCheck[0].current_waiter_id !== waiterId) {
        await connection.rollback()
        connection.release()
        return res.status(400).json({
          success: false,
          message: 'This table is already assigned to another waiter'
        })
      }

      // Step 5: Assign the new table
      const [result] = await connection.execute(
        'UPDATE Tables SET status = "OCCUPIED", current_waiter_id = ? WHERE table_id = ?',
        [waiterId, tableId]
      )

      if (result.affectedRows === 0) {
        await connection.rollback()
        connection.release()
        return res.status(404).json({
          success: false,
          message: 'Table not found or could not be updated'
        })
      }

      // Step 6: Double-check that waiter is not assigned to multiple tables (safety check)
      const [finalCheck] = await connection.execute(
        'SELECT COUNT(*) as count FROM Tables WHERE current_waiter_id = ?',
        [waiterId]
      )

      if (finalCheck[0].count > 1) {
        // This should never happen, but if it does, rollback
        console.error(`[ASSIGN] ERROR: Waiter ${waiterId} is assigned to ${finalCheck[0].count} tables after assignment! Rolling back...`)
        await connection.rollback()
        connection.release()
        return res.status(500).json({
          success: false,
          message: 'Assignment conflict detected. Please try again.'
        })
      }

      await connection.commit()
      connection.release()

      res.json({
        success: true,
        message: 'Table assigned successfully'
      })
    } catch (error) {
      await connection.rollback()
      connection.release()
      throw error
    }
  } catch (error) {
    console.error('Assign table error:', error)
    res.status(500).json({
      success: false,
      message: 'Error assigning table',
      error: error.message
    })
  }
})

// Release table (set to vacant)
// Only the waiter currently assigned to the table is allowed to release it
router.post('/release-table', async (req, res) => {
  try {
    const { tableId, waiterId } = req.body

    if (!tableId || !waiterId) {
      return res.status(400).json({
        success: false,
        message: 'Table ID and Waiter ID are required'
      })
    }

    // Verify that the table exists and is assigned to this waiter
    const [tables] = await pool.execute(
      'SELECT table_id, status, current_waiter_id FROM Tables WHERE table_id = ?',
      [tableId]
    )

    if (tables.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      })
    }

    const table = tables[0]

    if (table.current_waiter_id === null) {
      return res.status(400).json({
        success: false,
        message: 'This table is not currently assigned to any waiter'
      })
    }

    if (table.current_waiter_id !== waiterId) {
      return res.status(403).json({
        success: false,
        message: 'Only the waiter assigned to this table can release it'
      })
    }

    // Update table to vacant and remove waiter assignment
    const [result] = await pool.execute(
      'UPDATE Tables SET status = "VACANT", current_waiter_id = NULL WHERE table_id = ? AND current_waiter_id = ?',
      [tableId, waiterId]
    )

    if (result.affectedRows === 0) {
      return res.status(409).json({
        success: false,
        message: 'Table could not be released. It may have been changed by another operation.'
      })
    }

    res.json({
      success: true,
      message: 'Table released successfully'
    })
  } catch (error) {
    console.error('Release table error:', error)
    res.status(500).json({
      success: false,
      message: 'Error releasing table',
      error: error.message
    })
  }
})

export { router as dashboardRouter }


