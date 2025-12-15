import { useState, useEffect } from 'react'
import './OrderDetails.css'

function OrderDetails({ orderId, onBack }) {
  const [order, setOrder] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    fetchOrderDetails()
  }, [orderId])

  const fetchOrderDetails = async () => {
    try {
      setLoading(true)
      setError('')

      // Fetch order details
      const orderResponse = await fetch(`/api/orders/${orderId}`)
      const orderData = await orderResponse.json()

      if (!orderData.success) {
        setError(orderData.message || 'Failed to load order')
        return
      }

      setOrder(orderData.order)

      // Fetch order items
      const itemsResponse = await fetch(`/api/orders/${orderId}/items`)
      const itemsData = await itemsResponse.json()

      if (itemsData.success) {
        console.log('Order items fetched:', itemsData.items)
        setItems(itemsData.items || [])
      } else {
        console.error('Failed to fetch order items:', itemsData)
        setError(itemsData.message || 'Failed to load order items')
      }
    } catch (err) {
      setError('Network error. Please check if the server is running.')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (newStatus) => {
    if (updating) return

    if (!confirm(`Are you sure you want to update order status to ${newStatus}?`)) {
      return
    }

    setUpdating(true)
    setError('')

    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus })
      })

      const data = await response.json()

      if (data.success) {
        setOrder({ ...order, status: newStatus })
        alert(`Order status updated to ${newStatus}`)
      } else {
        setError(data.message || 'Failed to update order status')
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setUpdating(false)
    }
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING':
        return '#ff9800'
      case 'PREPARING':
        return '#2196f3'
      case 'READY':
        return '#4caf50'
      case 'SERVED':
        return '#9e9e9e'
      default:
        return '#666'
    }
  }

  const getNextStatus = (currentStatus) => {
    switch (currentStatus) {
      case 'PENDING':
        return 'PREPARING'
      case 'PREPARING':
        return 'READY'
      case 'READY':
        return 'SERVED'
      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="order-details-container">
        <div className="loading">Loading order details...</div>
      </div>
    )
  }

  if (error && !order) {
    return (
      <div className="order-details-container">
        <div className="error-banner">{error}</div>
        <button onClick={onBack} className="back-btn">Back</button>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="order-details-container">
        <div className="error-banner">Order not found</div>
        <button onClick={onBack} className="back-btn">Back</button>
      </div>
    )
  }

  const nextStatus = getNextStatus(order.status)

  return (
    <div className="order-details-container">
      <div className="order-details-header">
        <h1>Order Details</h1>
        <button onClick={onBack} className="back-btn">Back</button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="order-info-card">
        <div className="order-header-info">
          <div>
            <h2 className="order-number">{order.unique_order_number}</h2>
            <p className="order-meta">
              Table {order.table_id}
              {order.created_at && ` • ${new Date(order.created_at).toLocaleString()}`}
            </p>
          </div>
          <div className="order-status-badge" style={{ backgroundColor: getStatusColor(order.status) }}>
            {order.status}
          </div>
        </div>

        <div className="order-waiter-info">
          <span>Waiter: {order.first_name} {order.last_name}</span>
        </div>
      </div>

      <div className="order-items-card">
        <h2>Order Items</h2>
        <div className="items-list">
          {items.length === 0 ? (
            <div className="no-items">No items found</div>
          ) : (
            items.map(item => (
              <div key={item.order_item_id} className="order-item-row">
                <div className="item-details">
                  <span className="item-name">{item.item_name}</span>
                  {item.description && (
                    <span className="item-description">{item.description}</span>
                  )}
                </div>
                <div className="item-quantity">
                  <span>Qty: {item.quantity}</span>
                </div>
                <div className="item-price">
                  {formatPrice(parseFloat(item.price) * item.quantity)}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="order-total">
          <span>Total Amount:</span>
          <span className="total-amount">{formatPrice(parseFloat(order.total_amount))}</span>
        </div>
      </div>

      <div className="status-update-card">
        <h2>Update Order Status</h2>
        <div className="current-status">
          <span>Current Status: </span>
          <span className="status-text" style={{ color: getStatusColor(order.status) }}>
            {order.status}
          </span>
        </div>
        {nextStatus && (
          <div className="status-actions">
            <button
              onClick={() => handleStatusUpdate(nextStatus)}
              disabled={updating}
              className="status-update-btn"
              style={{ backgroundColor: getStatusColor(nextStatus) }}
            >
              {updating ? 'Updating...' : `Mark as ${nextStatus}`}
            </button>
          </div>
        )}
        {order.status === 'SERVED' && (
          <div className="status-complete">
            <p>✓ Order has been served</p>
          </div>
        )}
        <div className="manual-status-update">
          <h3>Manual Status Update</h3>
          <div className="status-buttons">
            <button
              onClick={() => handleStatusUpdate('PREPARING')}
              disabled={updating || order.status === 'PREPARING'}
              className="status-btn preparing"
            >
              PREPARING
            </button>
            <button
              onClick={() => handleStatusUpdate('READY')}
              disabled={updating || order.status === 'READY'}
              className="status-btn ready"
            >
              READY
            </button>
            <button
              onClick={() => handleStatusUpdate('SERVED')}
              disabled={updating || order.status === 'SERVED'}
              className="status-btn served"
            >
              SERVED
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderDetails

