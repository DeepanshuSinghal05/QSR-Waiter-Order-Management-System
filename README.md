## QSR Waiter Order Management System

React + Node.js + MySQL based **waiter dashboard** and **order management** system for Quick Service Restaurants.  
Includes a frontend (Vite + React) and a backend REST API that can be tested directly via **Postman**.

---

### 1. Tech Stack

- **Frontend**: React 18, Vite
- **Backend**: Node.js, Express
- **Database**: MySQL

---

### 2. Prerequisites

- **Node.js**: v18+ recommended
- **npm**
- **MySQL** running locally
- Optional: **Postman** (or any REST client)

---

### 3. Environment & Configuration

#### 3.1. Backend server

The backend listens on:

- **PORT**: `3001` (default; from `server/index.js`)
- **Base URL**: `http://localhost:3001`

You can optionally create a `.env` file inside the `server` folder to override the port:

```env
PORT=3001
```

#### 3.2. Database connection

Configured in `server/config/database.js`:

- **Host**: `localhost`
- **User**: `root`
- **Password**: `""` (empty string by default)
- **Port**: `3306`
- **Database**: `TASK`

If your local MySQL settings are different, update `server/config/database.js` accordingly.

---

### 4. Setup Steps

#### 4.1. Install dependencies

From the project root:

```bash
npm install
```

#### 4.2. Setup database

Make sure MySQL is running, then run the schema script:

```bash
mysql -u root -p < server/setup.sql
```

If your MySQL root has no password, you can just press Enter when prompted.

This will:
- Create the `TASK` database (if it doesn’t exist).
- Create tables like `Waiters`, `Floors`, `Tables`, `Categories`, `Menu_Items`, `Orders`, `Order_Items`, etc.

---

### 5. Running the Project

#### Option A – Run backend and frontend separately

1. **Start backend (API server)**:

   ```bash
   npm run server
   ```

   Backend will run on `http://localhost:3001`.

2. **Start frontend (Vite dev server) in another terminal**:

   ```bash
   npm run dev
   ```

   Frontend will run on `http://localhost:5173` by default.

#### Option B – Run both together (requires `concurrently`)

1. Install concurrently (if not already installed):

   ```bash
   npm install --save-dev concurrently
   ```

2. Run both servers:

   ```bash
   npm run dev:all
   ```

---

### 6. Test Credentials (Suggested)

The system stores **waiters** in the `Waiters` table. There is no hard-coded test user, but you can create one quickly:

#### 6.1. Using the signup API (recommended)

Send a POST request to `http://localhost:3001/api/auth/signup` with body:

```json
{
  "firstName": "Demo",
  "lastName": "Waiter",
  "username": "demo_waiter",
  "password": "password123",
  "confirmPassword": "password123"
}
```

After that, you can log in with:

- **Username**: `demo_waiter`
- **Password**: `password123`

#### 6.2. Using the frontend

1. Open `http://localhost:5173/signup.html`.
2. Fill the signup form with any values.
3. Use those credentials on the login page.

---

### 7. Using the APIs with Postman

Base URL for API calls:

- `http://localhost:3001`

Make sure you have started the backend:

```bash
npm run server
```

#### 7.1. Health check

- **Method**: `GET`
- **URL**: `http://localhost:3001/api/health`

Expected response:

```json
{ "status": "OK", "message": "Server is running" }
```

#### 7.2. Auth APIs

- **Signup**
  - **Method**: `POST`
  - **URL**: `http://localhost:3001/api/auth/signup`
  - **Body (JSON)**:

    ```json
    {
      "firstName": "Demo",
      "lastName": "Waiter",
      "username": "demo_waiter",
      "password": "password123",
      "confirmPassword": "password123"
    }
    ```

- **Login**
  - **Method**: `POST`
  - **URL**: `http://localhost:3001/api/auth/login`
  - **Body (JSON)**:

    ```json
    {
      "username": "demo_waiter",
      "password": "password123"
    }
    ```

  - Returns `waiter` object with `waiter_id`, `first_name`, `last_name`, etc.  
    You will use `waiter_id` in subsequent calls (assign table, create order, etc.).

#### 7.3. Dashboard / Table assignment APIs

- **Get floors and tables**
  - **Method**: `GET`
  - **URL**: `http://localhost:3001/api/dashboard/floors-tables`

- **Assign waiter to a table**
  - **Method**: `POST`
  - **URL**: `http://localhost:3001/api/dashboard/assign-table`
  - **Body (JSON)**:

    ```json
    {
      "tableId": 1,
      "waiterId": 1
    }
    ```

  - Rules:
    - A waiter can only be assigned to **one table at a time**.
    - Returns error if table is already assigned to another waiter.

- **Release a table**
  - **Method**: `POST`
  - **URL**: `http://localhost:3001/api/dashboard/release-table`
  - **Body (JSON)**:

    ```json
    {
      "tableId": 1,
      "waiterId": 1
    }
    ```

  - Rules:
    - Only the **same waiter** assigned to the table can release it.

#### 7.4. Menu APIs

- **Get menu grouped by category**
  - **Method**: `GET`
  - **URL**: `http://localhost:3001/api/menu/items`

  Returns categories with nested menu items, e.g.:

  ```json
  {
    "success": true,
    "menu": [
      {
        "id": 1,
        "name": "Starters",
        "items": [
          {
            "id": 10,
            "name": "French Fries",
            "description": "Crispy fries",
            "price": 99,
            "is_available": true,
            "image_url": null
          }
        ]
      }
    ]
  }
  ```

#### 7.5. Orders APIs

- **Create a new order**
  - **Method**: `POST`
  - **URL**: `http://localhost:3001/api/orders/create`
  - **Body (JSON)**:

    ```json
    {
      "tableId": 1,
      "waiterId": 1,
      "items": [
        { "menu_item_id": 10, "quantity": 2 },
        { "menu_item_id": 11, "quantity": 1 }
      ]
    }
    ```

  - Requirements:
    - `waiterId` must match the waiter assigned to that table.
    - Menu items must exist and be available.

- **Get all orders for a table**
  - **Method**: `GET`
  - **URL**: `http://localhost:3001/api/orders/table/1`

- **Get a single order**
  - **Method**: `GET`
  - **URL**: `http://localhost:3001/api/orders/{orderId}`

- **Get items for an order**
  - **Method**: `GET`
  - **URL**: `http://localhost:3001/api/orders/{orderId}/items`

- **Update order status**
  - **Method**: `PUT`
  - **URL**: `http://localhost:3001/api/orders/{orderId}/status`
  - **Body (JSON)**:

    ```json
    {
      "status": "PREPARING"
    }
    ```

  - Valid statuses: `"PENDING"`, `"PREPARING"`, `"READY"`, `"SERVED"`.

---

### 8. Using the Frontend UI (Optional)

If you prefer UI instead of Postman:

- **Login page**: `http://localhost:5173/`
- **Signup page**: `http://localhost:5173/signup.html`
- **Dashboard**: opens after login, letting the waiter:
  - See floors and tables.
  - Assign themselves to a table.
  - Release a table (only if they are assigned).
  - Navigate to order-taking screens.

---

### 9. Troubleshooting

- If frontend doesn’t load, see `TROUBLESHOOTING.md` and `QUICK_START.md`.
- If backend cannot connect to MySQL:
  - Verify credentials in `server/config/database.js`.
  - Ensure MySQL is running and `TASK` database exists.
- Use `GET /api/health` to confirm the backend is up.

