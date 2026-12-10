
import './App.css'

function App() {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <h2>CloudPulse</h2>
        </div>

        <p className="menu-label">WORKSPACE</p>
        <nav>
          <a className="active" href="#overview">▦ Overview</a>
          <a href="#deployments">⇧ Deployments</a>
          <a href="#infrastructure">☁ Infrastructure</a>
          <a href="#analytics">◷ Analytics</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">AV</div>
          <div>
            <strong>Cloud Admin</strong>
            <small>Administrator</small>
          </div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / Overview</p>
            <h1>Deployment Overview</h1>
            <p className="subtitle">
              Monitor deployments and infrastructure health in one place.
            </p>
          </div>
          <div className="environment">
            <span className="status-dot"></span>
            Development
          </div>
        </header>

        <section className="stats-grid">
          <article className="stat-card">
            <p>Total Deployments</p>
            <h2>128</h2>
            <span className="positive">↑ 12% this month</span>
          </article>

          <article className="stat-card">
            <p>Successful Deployments</p>
            <h2>116</h2>
            <span className="positive">90.6% success rate</span>
          </article>

          <article className="stat-card">
            <p>Failed Deployments</p>
            <h2>12</h2>
            <span className="negative">Needs attention</span>
          </article>

          <article className="stat-card">
            <p>Infrastructure Health</p>
            <h2>98.2%</h2>
            <span className="positive">Healthy</span>
          </article>
        </section>

        <section className="content-grid">
          <article className="panel deployments" id="deployments">
            <div className="panel-heading">
              <div>
                <h3>Recent Deployments</h3>
                <p>Latest CI/CD pipeline activity</p>
              </div>
              <button>View all</button>
            </div>

            <div className="deployment-row">
              <div>
                <strong>Frontend Production</strong>
                <small>main · a82f91c · 10 minutes ago</small>
              </div>
              <span className="pill success">Successful</span>
            </div>

            <div className="deployment-row">
              <div>
                <strong>Backend API</strong>
                <small>develop · b31d72a · 35 minutes ago</small>
              </div>
              <span className="pill failed">Failed</span>
            </div>

            <div className="deployment-row">
              <div>
                <strong>Infrastructure Update</strong>
                <small>main · c91e45b · 2 hours ago</small>
              </div>
              <span className="pill success">Successful</span>
            </div>

            <div className="deployment-row">
              <div>
                <strong>Staging Environment</strong>
                <small>staging · d72a81f · 4 hours ago</small>
              </div>
              <span className="pill success">Successful</span>
            </div>
          </article>

          <article className="panel infrastructure" id="infrastructure">
            <div className="panel-heading">
              <div>
                <h3>Infrastructure Health</h3>
                <p>Selected AWS resource metrics</p>
              </div>
              <span className="live-label">● LIVE</span>
            </div>

            <div className="resource">
              <div><strong>Lambda Functions</strong><span>Healthy</span></div>
              <div className="progress"><div style={{ width: '96%' }} /></div>
            </div>

            <div className="resource">
              <div><strong>API Gateway</strong><span>Healthy</span></div>
              <div className="progress"><div style={{ width: '99%' }} /></div>
            </div>

            <div className="resource">
              <div><strong>DynamoDB</strong><span>Healthy</span></div>
              <div className="progress"><div style={{ width: '98%' }} /></div>
            </div>
          </article>
        </section>

        <footer>
          CloudPulse · AWS Deployment & Infrastructure Intelligence
        </footer>
      </main>
    </div>
  )
}

export default App
