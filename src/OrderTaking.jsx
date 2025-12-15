import { useState, useEffect } from 'react'
import './OrderTaking.css'

function OrderTaking({ tableId, waiterId, onBack, onViewOrder }) {
  const [menu, setMenu] = useState([])
  const [selectedItems, setSelectedItems] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchMenu()
    fetchOrders()
  }, [tableId])

  const fetchMenu = async () => {
    try {
      const response = await fetch('/api/menu/items')
      const data = await response.json()

      if (data.success) {
        setMenu(data.menu)
      } else {
        setError(data.message || 'Failed to load menu')
      }
    } catch (err) {
      setError('Network error. Please check if the server is running.')
    } finally {
      setLoading(false)
    }
  }

  const fetchOrders = async () => {
    try {
      const response = await fetch(`/api/orders/table/${tableId}`)
      const data = await response.json()

      if (data.success) {
        setOrders(data.orders)
      }
    } catch (err) {
      console.error('Error fetching orders:', err)
    }
  }

  const handleAddItem = (menuItem) => {
    if (!menuItem.is_available) {
      alert('This item is not available')
      return
    }

    const existingItem = selectedItems.find(item => item.menu_item_id === menuItem.id)
    
    if (existingItem) {
      setSelectedItems(selectedItems.map(item =>
        item.menu_item_id === menuItem.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ))
    } else {
      setSelectedItems([...selectedItems, {
        menu_item_id: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: 1
      }])
    }
  }

  const handleRemoveItem = (menuItemId) => {
    setSelectedItems(selectedItems.filter(item => item.menu_item_id !== menuItemId))
  }

  const handleQuantityChange = (menuItemId, newQuantity) => {
    if (newQuantity < 1) {
      handleRemoveItem(menuItemId)
      return
    }
    setSelectedItems(selectedItems.map(item =>
      item.menu_item_id === menuItemId
        ? { ...item, quantity: parseInt(newQuantity) }
        : item
    ))
  }

  const calculateTotal = () => {
    return selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price)
  }

  const handlePlaceOrder = async () => {
    if (selectedItems.length === 0) {
      alert('Please select at least one item')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const orderItems = selectedItems.map(item => ({
        menu_item_id: item.menu_item_id,
        quantity: item.quantity
      }))

      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tableId,
          waiterId,
          items: orderItems
        })
      })

      const data = await response.json()

      if (data.success) {
        const orderNumber = data.order.unique_order_number
        alert(`Order placed successfully! Order Number: ${orderNumber}`)
        setSelectedItems([])
        fetchOrders()
        // Optionally navigate to order details
        if (onViewOrder) {
          setTimeout(() => {
            onViewOrder(data.order.order_id)
          }, 500)
        }
      } else {
        setError(data.message || 'Failed to place order')
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="order-taking-container">
        <div className="loading">Loading...</div>
      </div>
    )
  }

  return (
    <div className="order-taking-container">
      <div className="order-header">
        <h1>Take Order - Table {tableId}</h1>
        <div className="header-actions">
          <button onClick={onBack} className="back-btn">Back to Dashboard</button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="order-content">
        <div className="order-left">
          <h2>Menu</h2>
          <div className="menu-sections">
            {menu.map(category => (
              <div key={category.id} className="category-section">
                <h3 className="category-title">{category.name}</h3>
                <div className="menu-items-list">
                  {category.items.map(item => (
                    <div 
                      key={item.id} 
                      className={`menu-item ${!item.is_available ? 'unavailable' : ''}`}
                    >
                      <div className="item-info">
                        <div className="item-name-price">
                          <span className="item-name">{item.name}</span>
                          <span className="item-price">{formatPrice(item.price)}</span>
                        </div>
                        {item.description && (
                          <p className="item-description">{item.description}</p>
                        )}
                        {!item.is_available && (
                          <span className="unavailable-badge">Unavailable</span>
                        )}
                      </div>
                      <button
                        onClick={() => handleAddItem(item)}
                        disabled={!item.is_available}
                        className="add-item-btn"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="order-right">
          <div className="cart-section">
            <h2>Current Order</h2>
            {selectedItems.length === 0 ? (
              <div className="empty-cart">No items selected</div>
            ) : (
              <>
                <div className="cart-items">
                  {selectedItems.map(item => (
                    <div key={item.menu_item_id} className="cart-item">
                      <div className="cart-item-info">
                        <span className="cart-item-name">{item.name}</span>
                        <span className="cart-item-price">{formatPrice(item.price)}</span>
                      </div>
                      <div className="cart-item-controls">
                        <button
                          onClick={() => handleQuantityChange(item.menu_item_id, item.quantity - 1)}
                          className="qty-btn"
                        >
                          -
                        </button>
                        <span className="qty-value">{item.quantity}</span>
                        <button
                          onClick={() => handleQuantityChange(item.menu_item_id, item.quantity + 1)}
                          className="qty-btn"
                        >
                          +
                        </button>
                        <button
                          onClick={() => handleRemoveItem(item.menu_item_id)}
                          className="remove-btn"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="cart-item-total">
                        Total: {formatPrice(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-footer">
                  <div className="cart-total">
                    <span>Grand Total:</span>
                    <span className="total-amount">{formatPrice(calculateTotal())}</span>
                  </div>
                  <button
                    onClick={handlePlaceOrder}
                    disabled={submitting}
                    className="place-order-btn"
                  >
                    {submitting ? 'Placing Order...' : 'Place Order'}
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="orders-history">
            <h2>Order History</h2>
            {orders.length === 0 ? (
              <div className="no-orders">No orders yet</div>
            ) : (
              <div className="orders-list">
                {orders.map(order => (
                  <div 
                    key={order.order_id} 
                    className="order-card"
                    onClick={() => onViewOrder && onViewOrder(order.order_id)}
                    style={{ cursor: onViewOrder ? 'pointer' : 'default' }}
                  >
                    <div className="order-header-info">
                      <span className="order-number">{order.unique_order_number}</span>
                      {order.created_at && (
                        <span className="order-date">
                          {new Date(order.created_at).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="order-status-info">
                      <span className={`order-status status-${order.status?.toLowerCase() || 'pending'}`}>
                        {order.status || 'PENDING'}
                      </span>
                    </div>
                    <div className="order-total">
                      Total: {formatPrice(parseFloat(order.total_amount))}
                    </div>
                    {onViewOrder && (
                      <div className="view-order-link">Click to view details →</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderTaking

