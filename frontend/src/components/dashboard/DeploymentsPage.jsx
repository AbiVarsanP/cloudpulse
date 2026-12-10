function formatTime(value) {
  if (!value) return 'Time unavailable'

  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function DeploymentsPage({
  deployments = [],
  loading,
  error,
  onRefresh,
  refreshing,
}) {
  const successful = deployments.filter(
    (item) => item.conclusion === 'success',
  ).length

  const failed = deployments.filter(
    (item) => item.conclusion === 'failure',
  ).length

  return (
    <>
      <section className="stats-grid">
        <article className="stat-card">
          <p>Total Workflow Runs</p>
          <h2>{loading ? '...' : deployments.length}</h2>
          <span>Records returned by the API</span>
        </article>

        <article className="stat-card">
          <p>Successful Runs</p>
          <h2>{loading ? '...' : successful}</h2>
          <span className="positive">Completed successfully</span>
        </article>

        <article className="stat-card">
          <p>Failed Runs</p>
          <h2>{loading ? '...' : failed}</h2>
          <span className={failed > 0 ? 'negative' : 'positive'}>
            {failed > 0 ? 'Needs attention' : 'No failures recorded'}
          </span>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Workflow History</h3>
            <p>GitHub Actions events recorded by CloudPulse</p>
          </div>

          <button onClick={onRefresh} disabled={refreshing}>
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {loading && <p>Loading workflow history...</p>}

        {error && (
          <p className="negative">Unable to load workflow history: {error}</p>
        )}

        {!loading && !error && deployments.length === 0 && (
          <p>No workflow records available yet.</p>
        )}

        {!loading &&
          deployments.map((deployment) => (
            <article className="deployment-row" key={deployment.deployment_id}>
              <div>
                <strong>{deployment.workflow || 'Unnamed workflow'}</strong>

                <small>
                  Repository: {deployment.repository || 'Unknown'}
                </small>

                <small>
                  Branch: {deployment.branch || 'Unknown'} · Commit:{' '}
                  {deployment.commit?.slice(0, 7) || 'Unavailable'}
                </small>

                <small>
                  Run #{deployment.run_number ?? 'N/A'} ·{' '}
                  {formatTime(deployment.received_at)}
                </small>

                {deployment.html_url && (
                  <small>
                    <a
                      href={deployment.html_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open GitHub Actions run →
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
            </article>
          ))}
      </section>
    </>
  )
}
