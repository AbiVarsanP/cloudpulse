function formatTime(value) {
  if (!value) return 'Time unavailable'

  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function OverviewPage({
  data,
  metricsData,
  loading,
  metricsLoading,
  error,
  metricsError,
  refreshing,
  onRefresh,
}) {
  const summary = data?.summary
  const deployments = data?.deployments || []
  const functions = metricsData?.metrics || []

  const totalInvocations = functions.reduce(
    (total, item) => total + (item.invocations || 0),
    0,
  )

  const totalErrors = functions.reduce(
    (total, item) => total + (item.errors || 0),
    0,
  )

  const totalThrottles = functions.reduce(
    (total, item) => total + (item.throttles || 0),
    0,
  )

  const totalRuns = summary?.total_deployments || 0
  const successfulRuns = summary?.successful_deployments || 0
  const failedRuns = summary?.failed_deployments || 0

  const successRate =
    totalRuns > 0
      ? ((successfulRuns / totalRuns) * 100).toFixed(1)
      : '0.0'

  const monitoringStatus = metricsLoading
    ? 'Loading'
    : metricsError
      ? 'Unavailable'
      : totalErrors > 0 || totalThrottles > 0
        ? 'Attention'
        : 'Healthy'

  return (
    <>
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
          <h2>{loading ? '...' : totalRuns}</h2>
          <span>Live DynamoDB records</span>
        </article>

        <article className="stat-card">
          <p>Successful Runs</p>
          <h2>{loading ? '...' : successfulRuns}</h2>
          <span className="positive">{successRate}% success rate</span>
        </article>

        <article className="stat-card">
          <p>Failed Runs</p>
          <h2>{loading ? '...' : failedRuns}</h2>
          <span className={failedRuns > 0 ? 'negative' : 'positive'}>
            {failedRuns > 0 ? 'Needs attention' : 'No failures recorded'}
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
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Workflow Runs</h3>
              <p>Latest GitHub Actions activity</p>
            </div>

            <button onClick={onRefresh} disabled={refreshing}>
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {loading && <p>Loading deployment records...</p>}

          {!loading && deployments.length === 0 && !error && (
            <p>No workflow records found.</p>
          )}

          {!loading &&
            deployments.slice(0, 5).map((deployment) => (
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

        <article className="panel">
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
            <p className="negative">Unable to load AWS metrics: {metricsError}</p>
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
                      Invocations: {item.invocations ?? 0} · Errors: {item.errors ?? 0}
                      {' · '}Throttles: {item.throttles ?? 0}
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
                      item.errors > 0 || item.throttles > 0 ? 'failed' : 'success'
                    }`}
                  >
                    {item.errors > 0 || item.throttles > 0 ? 'Attention' : 'Healthy'}
                  </span>
                </div>
              ))}

              <p className="monitoring-note">
                Monitoring covers the two CloudPulse Lambda functions,
                not all AWS infrastructure resources.
              </p>
            </>
          )}
        </article>
      </section>
    </>
  )
}
