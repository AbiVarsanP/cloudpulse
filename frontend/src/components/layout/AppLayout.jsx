import { NavLink, Outlet, useLocation } from 'react-router-dom'
import './AppLayout.css'

const navigation = [
  { label: 'Overview', path: '/', icon: '◫' },
  { label: 'Deployments', path: '/deployments', icon: '⇧' },
  { label: 'Infrastructure', path: '/infrastructure', icon: '☁' },
  { label: 'Analytics', path: '/analytics', icon: '▥' },
]

const pageTitles = {
  '/': {
    title: 'Deployment Overview',
    description: 'Monitor deployments and AWS activity in one place.',
  },
  '/deployments': {
    title: 'Deployments',
    description: 'Explore GitHub Actions workflow runs and deployment history.',
  },
  '/infrastructure': {
    title: 'Infrastructure',
    description: 'Monitor CloudPulse AWS Lambda infrastructure health.',
  },
  '/analytics': {
    title: 'Analytics',
    description: 'Understand workflow performance and deployment outcomes.',
  },
}

export default function AppLayout({ user, logout }) {
  const location = useLocation()
  const currentPage = pageTitles[location.pathname] || pageTitles['/']

  const email = user?.signInDetails?.loginId || user?.username || 'Cloud Admin'
  const initials = email.slice(0, 2).toUpperCase()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <h2>CloudPulse</h2>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">{initials}</div>

          <div className="user-info">
            <strong>{email}</strong>
            <small>Signed in</small>
          </div>

          <button className="signout-button" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">
              Workspace / {currentPage.title}
            </p>
            <h1>{currentPage.title}</h1>
            <p className="subtitle">{currentPage.description}</p>
          </div>

          <div className="environment">
            <span className="status-dot" />
            Development
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>

        <footer>
          CloudPulse · AWS Deployment & Infrastructure Intelligence
        </footer>
      </main>
    </div>
  )
}
