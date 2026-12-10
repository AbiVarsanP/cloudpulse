import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import { useAuth } from './hooks/useAuth'
import { getDeployments, getMetrics } from './services/api'

import AuthPage from './components/auth/AuthPage'
import AppLayout from './components/layout/AppLayout'
import OverviewPage from './components/dashboard/OverviewPage'
import DeploymentsPage from './components/dashboard/DeploymentsPage'
import InfrastructurePage from './components/dashboard/InfrastructurePage'
import AnalyticsPage from './components/analytics/AnalyticsPage'

import './App.css'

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

    try {
      await Promise.all([fetchDeployments(), fetchMetrics()])
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true)
      setMetricsLoading(true)

      fetchDeployments()
      fetchMetrics()
    }
  }, [isAuthenticated])

  const deployments = data?.deployments || []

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
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <AppLayout user={user} logout={logout} />
          }
        >
          <Route
            index
            element={
              <OverviewPage
                data={data}
                metricsData={metricsData}
                loading={loading}
                metricsLoading={metricsLoading}
                error={error}
                metricsError={metricsError}
                refreshing={refreshing}
                onRefresh={refreshDashboard}
              />
            }
          />

          <Route
            path="deployments"
            element={
              <DeploymentsPage
                deployments={deployments}
                loading={loading}
                error={error}
                refreshing={refreshing}
                onRefresh={refreshDashboard}
              />
            }
          />

          <Route
            path="infrastructure"
            element={
              <InfrastructurePage
                metricsData={metricsData}
                loading={metricsLoading}
                error={metricsError}
                refreshing={refreshing}
                onRefresh={refreshDashboard}
              />
            }
          />

          <Route
            path="analytics"
            element={
              <AnalyticsPage
                deployments={deployments}
                metricsData={metricsData}
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
