export default function InfrastructurePage({
  metricsData,
  loading,
  error,
  onRefresh,
  refreshing,
}) {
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

  const healthyFunctions = functions.filter(
    (item) => item.errors === 0 && item.throttles === 0,
  ).length

  return (
    <>
      <section className="stats-grid">
        <article className="stat-card">
          <p>Lambda Functions</p>
          <h2>{loading ? '...' : functions.length}</h2>
          <span>Monitored functions</span>
        </article>

        <article className="stat-card">
          <p>Total Invocations</p>
          <h2>{loading ? '...' : totalInvocations}</h2>
          <span>Last 24 hours</span>
        </article>

        <article className="stat-card">
          <p>Errors</p>
          <h2>{loading ? '...' : totalErrors}</h2>
          <span className={totalErrors > 0 ? 'negative' : 'positive'}>
            {totalErrors > 0 ? 'Errors detected' : 'No errors detected'}
          </span>
        </article>

        <article className="stat-card">
          <p>Throttles</p>
          <h2>{loading ? '...' : totalThrottles}</h2>
          <span>{healthyFunctions} functions without errors or throttles</span>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Lambda Function Health</h3>
            <p>CloudWatch metrics · Last 24 hours</p>
          </div>

          <button onClick={onRefresh} disabled={refreshing}>
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {loading && <p>Loading infrastructure metrics...</p>}

        {error && (
          <p className="negative">
            Unable to load infrastructure metrics: {error}
          </p>
        )}

        {!loading && !error && functions.length === 0 && (
          <p>No Lambda metrics available.</p>
        )}

        {!loading &&
          !error &&
          functions.map((item) => {
            const attention = item.errors > 0 || item.throttles > 0

            return (
              <article className="deployment-row" key={item.function_name}>
                <div>
                  <strong>{item.function_name}</strong>

                  <small>Invocations: {item.invocations ?? 0}</small>
                  <small>Errors: {item.errors ?? 0}</small>
                  <small>Throttles: {item.throttles ?? 0}</small>

                  <small>
                    Average duration:{' '}
                    {item.average_duration_ms == null
                      ? 'No datapoints'
                      : `${item.average_duration_ms} ms`}
                  </small>
                </div>

                <span className={`pill ${attention ? 'failed' : 'success'}`}>
                  {attention ? 'Attention' : 'Healthy'}
                </span>
              </article>
            )
          })}
      </section>

      <div className="panel infrastructure-note">
        <h3>Monitoring scope</h3>
        <p>
          CloudPulse currently monitors the two configured Lambda functions
          using CloudWatch metrics. It does not yet monitor all AWS resources.
        </p>
      </div>
    </>
  )
}