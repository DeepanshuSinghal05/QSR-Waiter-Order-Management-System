-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS TASK;

-- Use the database
USE TASK;

-- Create Waiters table if it doesn't exist
CREATE TABLE IF NOT EXISTS Waiters (
    waiter_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    is_logged_in BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Floors table if it doesn't exist
CREATE TABLE IF NOT EXISTS Floors (
    floor_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- Create Tables table if it doesn't exist
CREATE TABLE IF NOT EXISTS Tables (
    table_id INT AUTO_INCREMENT PRIMARY KEY,
    floor_id INT NOT NULL,
    capacity INT NOT NULL,
    status ENUM('VACANT', 'OCCUPIED') DEFAULT 'VACANT',
    current_waiter_id INT NULL,
    CONSTRAINT fk_tables_floor
        FOREIGN KEY (floor_id) REFERENCES Floors(floor_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_tables_waiter
        FOREIGN KEY (current_waiter_id) REFERENCES Waiters(waiter_id)
        ON DELETE SET NULL
);

-- Create Categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS Categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- Create Menu_Items table if it doesn't exist
CREATE TABLE IF NOT EXISTS Menu_Items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    image_url VARCHAR(255),
    CONSTRAINT fk_menu_category
        FOREIGN KEY (category_id) REFERENCES Categories(id)
        ON DELETE CASCADE
);

-- Create Orders table if it doesn't exist
CREATE TABLE IF NOT EXISTS Orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    unique_order_number VARCHAR(50) NOT NULL UNIQUE,
    table_id INT NOT NULL,
    waiter_id INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('PENDING', 'PREPARING', 'READY', 'SERVED') DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_table
        FOREIGN KEY (table_id) REFERENCES Tables(table_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_orders_waiter
        FOREIGN KEY (waiter_id) REFERENCES Waiters(waiter_id)
        ON DELETE CASCADE
);

-- Create Order_Items table if it doesn't exist
CREATE TABLE IF NOT EXISTS Order_Items (
    order_item_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    menu_item_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    CONSTRAINT fk_order_items_order
        FOREIGN KEY (order_id) REFERENCES Orders(order_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_order_items_menu_item
        FOREIGN KEY (menu_item_id) REFERENCES Menu_Items(id)
        ON DELETE CASCADE
);

