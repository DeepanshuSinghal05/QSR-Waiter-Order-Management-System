import express from 'express'
import bcrypt from 'bcrypt'
import { pool } from '../config/database.js'

const router = express.Router()

// Signup endpoint
router.post('/signup', async (req, res) => {
  try {
    const { username, password, confirmPassword, firstName, lastName } = req.body

    // Validation
    if (!username || !password || !confirmPassword || !firstName || !lastName) {
      return res.status(400).json({ 
        success: false, 
        message: 'All fields are required' 
      })
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ 
        success: false, 
        message: 'Passwords do not match' 
      })
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      })
    }

    // Check if username already exists
    const [existingUsers] = await pool.execute(
      'SELECT waiter_id FROM Waiters WHERE username = ?',
      [username]
    )

    if (existingUsers.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: 'Username already exists' 
      })
    }

    // Hash password
    const saltRounds = 10
    const passwordHash = await bcrypt.hash(password, saltRounds)

    // Insert new waiter
    const [result] = await pool.execute(
      'INSERT INTO Waiters (username, password_hash, first_name, last_name, is_logged_in) VALUES (?, ?, ?, ?, ?)',
      [username, passwordHash, firstName, lastName, false]
    )

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      waiterId: result.insertId
    })

  } catch (error) {
    console.error('Signup error:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error.message 
    })
  }
})

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body

    // Validation
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username and password are required' 
      })
    }

    // Find user by username
    const [users] = await pool.execute(
      'SELECT waiter_id, username, password_hash, first_name, last_name FROM Waiters WHERE username = ?',
      [username]
    )

    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      })
    }

    const user = users[0]

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash)

    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      })
    }

    // Update is_logged_in status
    await pool.execute(
      'UPDATE Waiters SET is_logged_in = TRUE WHERE waiter_id = ?',
      [user.waiter_id]
    )

    // Return user data (excluding password)
    res.json({
      success: true,
      message: 'Login successful',
      waiter: {
        waiter_id: user.waiter_id,
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name
      }
    })

  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error.message 
    })
  }
})

export { router as authRouter }



