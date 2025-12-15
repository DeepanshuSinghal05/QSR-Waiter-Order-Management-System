import { useState, useEffect } from 'react'
import './Dashboard.css'

function Dashboard({ onNavigateToMenu, onNavigateToOrder }) {
  const [floors, setFloors] = useState([])
  const [stats, setStats] = useState({
    totalFloors: 0,
    totalTables: 0,
    vacantTables: 0,
    occupiedTables: 0
  })
  const [waiterInfo, setWaiterInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [waiterId, setWaiterId] = useState(null)
  const [assigningTable, setAssigningTable] = useState(false)

  useEffect(() => {
    // Get waiter ID from localStorage if available
    const waiterData = localStorage.getItem('waiter')
    if (waiterData) {
      const waiter = JSON.parse(waiterData)
      setWaiterId(waiter.waiter_id)
      setWaiterInfo(waiter)
    }

    fetchDashboardData()
    // Refresh data every 5 seconds
    const interval = setInterval(fetchDashboardData, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchDashboardData = async () => {
    try {
      const response = await fetch('/api/dashboard/floors-tables')
      const data = await response.json()

      if (data.success) {
        setFloors(data.floors)
        setStats(data.stats)
        setError('')
      } else {
        setError(data.message || 'Failed to load dashboard data')
      }
    } catch (err) {
      setError('Network error. Please check if the server is running.')
    } finally {
      setLoading(false)
    }
  }

  const handleAssignTable = async (tableId) => {
    if (!waiterId) {
      alert('Please login first')
      return
    }

    // Prevent multiple simultaneous assignment requests
    if (assigningTable) {
      alert('Please wait, an assignment is already in progress...')
      return
    }

    // Check if waiter is already assigned to another table
    const alreadyAssigned = floors.some(floor =>
      floor.tables.some(table =>
        table.current_waiter_id === waiterId && 
        table.table_id !== tableId && 
        table.status === 'OCCUPIED'
      )
    )

    if (alreadyAssigned) {
      alert('You are already assigned to another table. Please release your current table before assigning to a new one.')
      return
    }

    setAssigningTable(true)

    try {
      const response = await fetch('/api/dashboard/assign-table', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tableId, waiterId })
      })

      const data = await response.json()

      if (data.success) {
        alert('Table assigned successfully!')
        fetchDashboardData() // Refresh data
      } else {
        alert(data.message || 'Failed to assign table')
      }
    } catch (err) {
      alert('Network error')
    } finally {
      setAssigningTable(false)
    }
  }

  // Check if waiter is currently assigned to any table
  const isWaiterAssigned = floors.some(floor =>
    floor.tables.some(table =>
      table.current_waiter_id === waiterId && 
      table.status === 'OCCUPIED'
    )
  )

  const handleReleaseTable = async (table) => {
    if (!waiterId) {
      alert('Please login first')
      return
    }

    // Frontend guard: only the waiter assigned to the table can release it
    if (table.current_waiter_id !== waiterId) {
      alert('Only the waiter assigned to this table can release it.')
      return
    }

    try {
      const response = await fetch('/api/dashboard/release-table', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tableId: table.table_id, waiterId })
      })

      const data = await response.json()

      if (data.success) {
        fetchDashboardData() // Refresh data
      } else {
        alert(data.message || 'Failed to release table')
      }
    } catch (err) {
      alert('Network error')
    }
  }

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="header-title-block">
          <h1>Waiter Dashboard</h1>
          {waiterInfo && (
            <div className="current-waiter">
              Logged in as: <span>{waiterInfo.first_name} {waiterInfo.last_name}</span>
            </div>
          )}
        </div>
        <div className="header-actions">
          <button onClick={onNavigateToMenu} className="menu-btn">View Menu</button>
          <button onClick={fetchDashboardData} className="refresh-btn">Refresh</button>
          <button onClick={() => {
            localStorage.removeItem('waiter')
            window.location.reload()
          }} className="logout-btn">Logout</button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-value">{stats.totalFloors}</div>
          <div className="stat-label">Total Floors</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalTables}</div>
          <div className="stat-label">Total Tables</div>
        </div>
        <div className="stat-card vacant">
          <div className="stat-value">{stats.vacantTables}</div>
          <div className="stat-label">Vacant Tables</div>
        </div>
        <div className="stat-card occupied">
          <div className="stat-value">{stats.occupiedTables}</div>
          <div className="stat-label">Occupied Tables</div>
        </div>
      </div>

      <div className="floors-container">
        {floors.length === 0 ? (
          <div className="no-data">No floors found. Please add floors and tables in the database.</div>
        ) : (
          floors.map(floor => (
            <div key={floor.floor_id} className="floor-section">
              <h2 className="floor-title">Floor: {floor.name}</h2>
              <div className="tables-grid">
                {floor.tables.length === 0 ? (
                  <div className="no-tables">No tables on this floor</div>
                ) : (
                  floor.tables.map(table => (
                    <div
                      key={table.table_id}
                      className={`table-card ${table.status.toLowerCase()}`}
                    >
                      <div className="table-header">
                        <span className="table-number">Table {table.table_id}</span>
                        <span className={`table-status ${table.status.toLowerCase()}`}>
                          {table.status}
                        </span>
                      </div>
                      <div className="table-info">
                        <div className="table-capacity">Capacity: {table.capacity}</div>
                        {table.waiter_name && (
                          <div className="table-waiter">Waiter: {table.waiter_name}</div>
                        )}
                      </div>
                      <div className="table-actions">
                        {table.status === 'VACANT' ? (
                          <button
                            onClick={() => handleAssignTable(table.table_id)}
                            disabled={assigningTable || isWaiterAssigned}
                            className="action-btn assign-btn"
                            title={isWaiterAssigned ? 'Please release your current table first' : ''}
                          >
                            {assigningTable ? 'Assigning...' : isWaiterAssigned ? 'Release Current Table First' : 'Assign to Me'}
                          </button>
                        ) : (
                          <div className="table-actions-group">
                            {table.current_waiter_id === waiterId && (
                              <>
                                <button
                                  onClick={() => onNavigateToOrder(table.table_id)}
                                  className="action-btn order-btn"
                                >
                                  Take Order
                                </button>
                                <button
                                  onClick={() => handleReleaseTable(table)}
                                  className="action-btn release-btn"
                                >
                                  Release Table
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default Dashboard

