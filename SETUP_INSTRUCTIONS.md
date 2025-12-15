# Setup Instructions

## Database Setup

1. Make sure MySQL is running on your system
2. Run the SQL script to create the database and table:
   ```sql
   -- You can run this in MySQL Workbench or command line
   CREATE DATABASE IF NOT EXISTS TASK;
   
   USE TASK;
   
   CREATE TABLE IF NOT EXISTS Waiters (
       waiter_id INT AUTO_INCREMENT PRIMARY KEY,
       username VARCHAR(100) NOT NULL UNIQUE,
       password_hash VARCHAR(255) NOT NULL,
       first_name VARCHAR(100) NOT NULL,
       last_name VARCHAR(100) NOT NULL,
       is_logged_in BOOLEAN DEFAULT FALSE,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );
   ```

   Or use the provided SQL file:
   ```bash
   mysql -u root -p < server/setup.sql
   ```
   (Press Enter when prompted for password since password is empty)

## Running the Application

### Option 1: Run Frontend and Backend Separately

1. **Start the backend server:**
   ```bash
   npm run server
   ```
   The server will run on `http://localhost:3001`

2. **Start the frontend (in a new terminal):**
   ```bash
   npm run dev
   ```
   The frontend will run on `http://localhost:5173` (or another port if 5173 is taken)

### Option 2: Run Both Together (if you install concurrently)

1. Install concurrently (optional):
   ```bash
   npm install --save-dev concurrently
   ```

2. Run both:
   ```bash
   npm run dev:all
   ```

## Testing

1. Open your browser and navigate to the frontend URL (usually `http://localhost:5173`)
2. Fill out the signup form with:
   - First Name
   - Last Name
   - Username (must be unique)
   - Password (minimum 6 characters)
   - Confirm Password
3. Submit the form
4. You should see a success message if the account is created successfully

## API Endpoints

- `POST /api/auth/signup` - Create a new waiter account
- `GET /api/health` - Health check endpoint

## Database Configuration

The database is configured in `server/config/database.js` with:
- Host: localhost
- User: root
- Password: (empty)
- Port: 3306
- Database: TASK



