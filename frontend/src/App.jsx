
import { useEffect, useState } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL
const METRICS_API_URL =
  import.meta.env.VITE_METRICS_API_URL ||
  API_URL.replace(/\/deployments\/?$/, '/metrics')

function formatTime(value) {
  if (!value) return 'Time unavailable'

  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatMetric(value, suffix = '') {
  return value == null ? 'No data' : `${Number(value).toFixed(0)}${suffix}`
}

function App() {
  const [data, setData] = useState(null)
  const [metricsData, setMetricsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [metricsLoading, setMetricsLoading] = useState(true)
  const [error, setError] = useState('')
  const [metricsError, setMetricsError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  async function fetchDeployments() {
    setError('')

    try {
      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`)
      }

      setData(await response.json())
    } catch (err) {
      setError(err.message || 'Unable to load deployments.')
    } finally {
      setLoading(false)
    }
  }

  async function fetchMetrics() {
    setMetricsError('')

    try {
      const response = await fetch(METRICS_API_URL)

      if (!response.ok) {
        throw new Error(`Metrics API request failed: ${response.status}`)
      }

      setMetricsData(await response.json())
    } catch (err) {
      setMetricsError(err.message || 'Unable to load AWS metrics.')
    } finally {
      setMetricsLoading(false)
    }
  }

  async function refreshDashboard() {
    setRefreshing(true)
    await Promise.all([fetchDeployments(), fetchMetrics()])
    setRefreshing(false)
  }

  useEffect(() => {
    fetchDeployments()
    fetchMetrics()
  }, [])

  const summary = data?.summary
  const deployments = data?.deployments || []
  const functions = metricsData?.metrics || []

  const totalInvocations = functions.reduce(
    (total, item) => total + (item.invocations || 0),
    0
  )

  const totalErrors = functions.reduce(
    (total, item) => total + (item.errors || 0),
    0
  )

  const totalThrottles = functions.reduce(
    (total, item) => total + (item.throttles || 0),
    0
  )

  const successRate =
    summary?.total_deployments > 0
      ? (
          (summary.successful_deployments /
            summary.total_deployments) *
          100
        ).toFixed(1)
      : '0.0'

  const monitoringStatus = metricsLoading
    ? 'Loading'
    : metricsError
      ? 'Unavailable'
      : totalErrors > 0 || totalThrottles > 0
        ? 'Attention'
        : 'Healthy'

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <h2>CloudPulse</h2>
        </div>

        <p className="menu-label">WORKSPACE</p>
        <nav>
          <a className="active" href="#overview">Overview</a>
          <a href="#deployments">Deployments</a>
          <a href="#infrastructure">Infrastructure</a>
          <a href="#analytics">Analytics</a>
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
              Monitor deployments and AWS Lambda activity in one place.
            </p>
          </div>
          <div className="environment">
            <span className="status-dot"></span>
            Development
          </div>
        </header>

        {error && (
          <div className="panel">
            <p className="negative">
              Unable to load live deployment data: {error}
            </p>
          </div>
        )}

        <section className="stats-grid">
          <article className="stat-card">
            <p>Total Workflow Runs</p>
            <h2>{loading ? '...' : summary?.total_deployments ?? 0}</h2>
            <span>Live DynamoDB records</span>
          </article>

          <article className="stat-card">
            <p>Successful Runs</p>
            <h2>{loading ? '...' : summary?.successful_deployments ?? 0}</h2>
            <span className="positive">{successRate}% success rate</span>
          </article>

          <article className="stat-card">
            <p>Failed Runs</p>
            <h2>{loading ? '...' : summary?.failed_deployments ?? 0}</h2>
            <span className={summary?.failed_deployments > 0 ? 'negative' : 'positive'}>
              {summary?.failed_deployments > 0
                ? 'Needs attention'
                : 'No failures recorded'}
            </span>
          </article>

          <article className="stat-card">
            <p>AWS Lambda Monitoring</p>
            <h2>{metricsLoading ? '...' : monitoringStatus}</h2>
            <span>
              {metricsError
                ? 'CloudWatch unavailable'
                : `${totalInvocations} invocations in 24 hours`}
            </span>
          </article>
        </section>

        <section className="content-grid">
          <article className="panel deployments" id="deployments">
            <div className="panel-heading">
              <div>
                <h3>Recent Workflow Runs</h3>
                <p>Latest GitHub Actions activity</p>
              </div>
              <button
                onClick={refreshDashboard}
                disabled={refreshing}
              >
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            {loading && <p>Loading deployment records...</p>}

            {!loading && deployments.length === 0 && !error && (
              <p>No workflow records found.</p>
            )}

            {!loading && deployments.map((deployment) => (
              <div className="deployment-row" key={deployment.deployment_id}>
                <div>
                  <strong>{deployment.workflow || 'Unnamed workflow'}</strong>
                  <small>
                    {deployment.repository} · {deployment.branch || 'Unknown branch'} ·{' '}
                    {deployment.commit?.slice(0, 7) || 'No commit'}
                  </small>
                  <small>
                    Run #{deployment.run_number} · {formatTime(deployment.received_at)}
                  </small>
                  {deployment.html_url && (
                    <small>
                      <a href={deployment.html_url} target="_blank" rel="noreferrer">
                        View GitHub run
                      </a>
                    </small>
                  )}
                </div>

                <span
                  className={`pill ${
                    deployment.conclusion === 'success'
                      ? 'success'
                      : deployment.conclusion === 'failure'
                        ? 'failed'
                        : ''
                  }`}
                >
                  {deployment.conclusion || deployment.status || 'Unknown'}
                </span>
              </div>
            ))}
          </article>

          <article className="panel infrastructure" id="infrastructure">
            <div className="panel-heading">
              <div>
                <h3>AWS Lambda Monitoring</h3>
                <p>CloudWatch metrics · Last 24 hours</p>
              </div>
              <span className="live-label">
                {metricsLoading ? 'LOADING' : metricsError ? 'ERROR' : 'LIVE'}
              </span>
            </div>

            {metricsLoading && <p>Loading CloudWatch metrics...</p>}

            {metricsError && (
              <p className="negative">
                Unable to load AWS metrics: {metricsError}
              </p>
            )}

            {!metricsLoading && !metricsError && (
              <>
                <div className="stats-grid">
                  <article className="stat-card">
                    <p>Invocations</p>
                    <h2>{totalInvocations}</h2>
                  </article>
                  <article className="stat-card">
                    <p>Errors</p>
                    <h2>{totalErrors}</h2>
                  </article>
                  <article className="stat-card">
                    <p>Throttles</p>
                    <h2>{totalThrottles}</h2>
                  </article>
                </div>

                {functions.map((item) => (
                  <div className="deployment-row" key={item.function_name}>
                    <div>
                      <strong>{item.function_name}</strong>
                      <small>
                        Invocations: {formatMetric(item.invocations)}
                        {' · '}Errors: {formatMetric(item.errors)}
                        {' · '}Throttles: {formatMetric(item.throttles)}
                      </small>
                      <small>
                        Average duration:{' '}
                        {item.average_duration_ms == null
                          ? 'No datapoints'
                          : `${item.average_duration_ms} ms`}
                      </small>
                    </div>

                    <span
                      className={`pill ${
                        item.errors > 0 || item.throttles > 0
                          ? 'failed'
                          : 'success'
                      }`}
                    >
                      {item.errors > 0 || item.throttles > 0
                        ? 'Attention'
                        : 'Healthy'}
                    </span>
                  </div>
                ))}

                <p>
                  Monitoring covers the two CloudPulse Lambda functions,
                  not all AWS infrastructure resources.
                </p>
              </>
            )}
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
