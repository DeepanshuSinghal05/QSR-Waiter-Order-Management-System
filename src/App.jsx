import { useState, useEffect } from 'react'
import Login from './Login'
import Dashboard from './Dashboard'
import Menu from './Menu'
import OrderTaking from './OrderTaking'
import OrderDetails from './OrderDetails'
import './App.css'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentView, setCurrentView] = useState('dashboard') // 'dashboard', 'menu', 'order-taking', or 'order-details'
  const [orderTableId, setOrderTableId] = useState(null)
  const [orderWaiterId, setOrderWaiterId] = useState(null)
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is logged in
    const waiter = localStorage.getItem('waiter')
    if (waiter) {
      const waiterData = JSON.parse(waiter)
      setOrderWaiterId(waiterData.waiter_id)
    }
    setIsLoggedIn(!!waiter)
    setLoading(false)
  }, [])

  const handleLogin = () => {
    setIsLoggedIn(true)
    const waiter = localStorage.getItem('waiter')
    if (waiter) {
      const waiterData = JSON.parse(waiter)
      setOrderWaiterId(waiterData.waiter_id)
    }
  }

  const handleNavigateToOrder = (tableId) => {
    setOrderTableId(tableId)
    setCurrentView('order-taking')
  }

  if (loading) {
    return (
      <div style={{ 
        padding: '50px', 
        textAlign: 'center', 
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        fontSize: '24px'
      }}>
        Loading...
      </div>
    )
  }

  return (
    <div className="App">
      {isLoggedIn ? (
        currentView === 'menu' ? (
          <Menu onNavigateToDashboard={() => setCurrentView('dashboard')} />
        ) : currentView === 'order-details' ? (
          <OrderDetails
            orderId={selectedOrderId}
            onBack={() => {
              setCurrentView('order-taking')
              setSelectedOrderId(null)
            }}
          />
        ) : currentView === 'order-taking' ? (
          <OrderTaking 
            tableId={orderTableId}
            waiterId={orderWaiterId}
            onBack={() => {
              setCurrentView('dashboard')
              setOrderTableId(null)
            }}
            onViewOrder={(orderId) => {
              setSelectedOrderId(orderId)
              setCurrentView('order-details')
            }}
          />
        ) : (
          <Dashboard 
            onNavigateToMenu={() => setCurrentView('menu')}
            onNavigateToOrder={handleNavigateToOrder}
          />
        )
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  )
}

export default App
