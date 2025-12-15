import { useState, useEffect } from 'react'
import './Menu.css'

function Menu({ onNavigateToDashboard }) {
  const [menu, setMenu] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchMenu()
  }, [])

  const fetchMenu = async () => {
    try {
      const response = await fetch('/api/menu/items')
      const data = await response.json()

      if (data.success) {
        setMenu(data.menu)
        setError('')
      } else {
        setError(data.message || 'Failed to load menu')
      }
    } catch (err) {
      setError('Network error. Please check if the server is running.')
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price)
  }

  if (loading) {
    return (
      <div className="menu-container">
        <div className="loading">Loading menu...</div>
      </div>
    )
  }

  return (
    <div className="menu-container">
      <div className="menu-header">
        <h1>Restaurant Menu</h1>
        <div className="header-actions">
          <button onClick={fetchMenu} className="refresh-btn">Refresh</button>
          <button 
            onClick={onNavigateToDashboard} 
            className="back-btn"
          >
            Back to Dashboard
          </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {menu.length === 0 ? (
        <div className="no-menu">
          <p>No menu items found. Please add categories and menu items to the database.</p>
        </div>
      ) : (
        <div className="menu-content">
          {menu.map(category => (
            <div key={category.id} className="category-section">
              <h2 className="category-title">{category.name}</h2>
              {category.items.length === 0 ? (
                <div className="no-items">No items in this category</div>
              ) : (
                <div className="items-grid">
                  {category.items.map(item => (
                    <div 
                      key={item.id} 
                      className={`menu-item-card ${!item.is_available ? 'unavailable' : ''}`}
                    >
                      {item.image_url && (
                        <div className="item-image">
                          <img src={item.image_url} alt={item.name} />
                        </div>
                      )}
                      <div className="item-content">
                        <div className="item-header">
                          <h3 className="item-name">{item.name}</h3>
                          <span className="item-price">{formatPrice(item.price)}</span>
                        </div>
                        {item.description && (
                          <p className="item-description">{item.description}</p>
                        )}
                        <div className="item-footer">
                          {!item.is_available && (
                            <span className="unavailable-badge">Unavailable</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Menu

