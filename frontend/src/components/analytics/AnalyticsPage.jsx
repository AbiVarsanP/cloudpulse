export default function AnalyticsPage({ deployments = [], metricsData }) {
  const total = deployments.length

  const successful = deployments.filter(
    (item) => item.conclusion === 'success',
  ).length

  const failed = deployments.filter(
    (item) => item.conclusion === 'failure',
  ).length

  const other = total - successful - failed

  const successRate =
    total > 0 ? ((successful / total) * 100).toFixed(1) : '0.0'

  const functions = metricsData?.metrics || []

  const totalInvocations = functions.reduce(
    (sum, item) => sum + (item.invocations || 0),
    0,
  )

  const totalErrors = functions.reduce(
    (sum, item) => sum + (item.errors || 0),
    0,
  )

  const outcomes = [
    { label: 'Successful', value: successful, className: 'success' },
    { label: 'Failed', value: failed, className: 'failed' },
    { label: 'Other / In progress', value: other, className: 'other' },
  ]

  return (
    <>
      <section className="stats-grid">
        <article className="stat-card">
          <p>Success Rate</p>
          <h2>{successRate}%</h2>
          <span>Based on returned workflow records</span>
        </article>

        <article className="stat-card">
          <p>Total Runs</p>
          <h2>{total}</h2>
          <span>Recorded workflow events</span>
        </article>

        <article className="stat-card">
          <p>Lambda Invocations</p>
          <h2>{totalInvocations}</h2>
          <span>Last 24 hours</span>
        </article>

        <article className="stat-card">
          <p>Lambda Errors</p>
          <h2>{totalErrors}</h2>
          <span>Last 24 hours</span>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Workflow Outcome Analysis</h3>
            <p>Distribution of recorded GitHub Actions runs</p>
          </div>
        </div>

        {total === 0 ? (
          <p>No workflow data available for analysis.</p>
        ) : (
          <>
            <div className="analytics-summary">
              {outcomes.map((item) => (
                <div key={item.label}>
                  <strong>{item.value}</strong>
                  <small>{item.label}</small>
                </div>
              ))}
            </div>

            <div className="analytics-bar">
              {outcomes.map(
                (item) =>
                  item.value > 0 && (
                    <div
                      key={item.label}
                      className={`analytics-bar-segment ${item.className}`}
                      style={{ width: `${(item.value / total) * 100}%` }}
                      title={`${item.label}: ${item.value}`}
                    />
                  ),
              )}
            </div>
          </>
        )}
      </section>

      <section className="panel">
        <h3>Infrastructure Usage</h3>
        <p>CloudWatch metrics collected during the last 24 hours.</p>

        {functions.length === 0 ? (
          <p>No infrastructure metrics available.</p>
        ) : (
          functions.map((item) => (
            <article className="deployment-row" key={item.function_name}>
              <div>
                <strong>{item.function_name}</strong>
                <small>Invocations: {item.invocations ?? 0}</small>
                <small>Errors: {item.errors ?? 0}</small>
                <small>Throttles: {item.throttles ?? 0}</small>
              </div>
            </article>
          ))
        )}
      </section>

      <section className="panel">
        <h3>Analytics Scope</h3>
        <p>
          Analytics currently uses the workflow records returned by the
          Deployments API and CloudWatch metrics from the monitored Lambda
          functions. Historical trend analysis and additional AWS services
          can be added later.
        </p>
      </section>
    </>
  )
}
