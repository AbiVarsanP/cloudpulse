import { useEffect, useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { getDeployments, getMetrics } from './services/api'
import AuthPage from './components/auth/AuthPage'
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
  const {
    user,
    loading: authLoading,
    isAuthenticated,
    logout,
    login,
    register,
    verifyEmail,
  } = useAuth()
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
      const result = await getDeployments()
      setData(result)
    } catch (err) {
      setError(err.message || 'Unable to load deployments.')
    } finally {
      setLoading(false)
    }
  }

  async function fetchMetrics() {
    setMetricsError('')
    
    try {
      const result = await getMetrics()
      setMetricsData(result)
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
    if (isAuthenticated) {
      setLoading(true)
      setMetricsLoading(true)
      fetchDeployments()
      fetchMetrics()
    }
  }, [isAuthenticated])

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

  const successfulRuns = summary?.successful_deployments || 0
  const failedRuns = summary?.failed_deployments || 0
  const totalRuns = summary?.total_deployments || 0

  const otherRuns = Math.max(
    0,
    totalRuns - successfulRuns - failedRuns
  )

  const successPercentage = Number(successRate)

  const failurePercentage =
    totalRuns > 0 ? (failedRuns / totalRuns) * 100 : 0

  const recentActivity = deployments.slice(0, 5)

  const monitoringStatus = metricsLoading
    ? 'Loading'
    : metricsError
      ? 'Unavailable'
      : totalErrors > 0 || totalThrottles > 0
        ? 'Attention'
        : 'Healthy'

  if (authLoading) {
    return (
      <main className="auth-page">
        <p>Checking your session...</p>
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <AuthPage
        login={login}
        register={register}
        verifyEmail={verifyEmail}
      />
    )
  }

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
          <div className="user-info">
            <strong>
              {user?.signInDetails?.loginId || user?.username || 'Cloud Admin'}
            </strong>
            <small>Signed in</small>
          </div>
          <button className="signout-button" onClick={logout}>
            Sign out
          </button>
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

        <section className="analytics-section" id="analytics">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Workflow Analytics</h3>
                <p>Insights based on recorded GitHub Actions runs</p>
              </div>
              <span className="live-label">DYNAMODB DATA</span>
            </div>

            {loading ? (
              <p>Loading analytics...</p>
            ) : error ? (
              <p className="negative">Analytics unavailable.</p>
            ) : totalRuns === 0 ? (
              <p>No deployment history available yet.</p>
            ) : (
              <>
                <div className="analytics-grid">
                  <article className="analytics-card">
                    <p>Success rate</p>
                    <h2>{successRate}%</h2>
                    <div className="analytics-track">
                      <div
                        className="analytics-success"
                        style={{ width: `${successPercentage}%` }}
                      />
                    </div>
                  </article>

                  <article className="analytics-card">
                    <p>Workflow outcomes</p>
                    <div className="outcome-bar">
                      <div
                        className="outcome-success"
                        style={{
                          width: `${(successfulRuns / totalRuns) * 100}%`,
                        }}
                      />
                      <div
                        className="outcome-failed"
                        style={{ width: `${failurePercentage}%` }}
                      />
                    </div>
                    <div className="outcome-legend">
                      <span>{successfulRuns} Successful</span>
                      <span>{failedRuns} Failed</span>
                    </div>
                    {otherRuns > 0 && (
                      <small>{otherRuns} other or pending runs</small>
                    )}
                  </article>
                </div>

                <div className="analytics-history">
                  <h3>Recent Workflow Run Timeline</h3>

                  {recentActivity.map((deployment) => (
                    <div
                      className="timeline-item"
                      key={deployment.deployment_id}
                    >
                      <span
                        className={`timeline-dot ${
                          deployment.conclusion === 'success'
                            ? 'success'
                            : deployment.conclusion === 'failure'
                              ? 'failed'
                              : ''
                        }`}
                      />

                      <div className="timeline-content">
                        <strong>
                          {deployment.repository || 'Unknown repository'}
                        </strong>
                        <small>
                          {deployment.workflow || 'Unnamed workflow'}
                        </small>
                        <small>
                          Branch: {deployment.branch || 'Unknown'} · Run #
                          {deployment.run_number ?? 'N/A'} ·{' '}
                          {formatTime(deployment.received_at)}
                        </small>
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
                </div>
              </>
            )}
          </div>
        </section>


        <footer>
          CloudPulse · AWS Deployment & Infrastructure Intelligence
        </footer>
      </main>
    </div>
  )
}

export default App
