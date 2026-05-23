import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, ListTodo, LogOut, Zap } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'

export default function Sidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then(r => r.data),
    refetchInterval: 60_000,
  })

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navLinkStyle = ({ isActive }: { isActive: boolean }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 16px',
    fontSize: '13px',
    fontWeight: 500,
    color: isActive ? '#F59E0B' : '#A3A3A3',
    background: isActive ? 'rgba(245,158,11,0.08)' : 'transparent',
    borderLeft: isActive ? '2px solid #F59E0B' : '2px solid transparent',
    textDecoration: 'none',
    transition: 'all 0.15s ease',
    cursor: 'pointer',
  } as React.CSSProperties)

  return (
    <aside className="sidebar animate-slide-left">
      {/* Logo */}
      <div style={{ padding: '24px 16px 20px', borderBottom: '1px solid #1E1E1E' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Zap size={18} color="#F59E0B" />
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: '14px', color: '#F5F5F5', letterSpacing: '0.05em' }}>
            TASKFLOW
          </span>
        </div>
        <div style={{ marginTop: '4px', fontSize: '11px', color: '#525252', fontFamily: 'JetBrains Mono, monospace' }}>
          dashboard v1.0
        </div>
      </div>

      {/* User */}
      <div style={{ padding: '16px', borderBottom: '1px solid #1E1E1E' }}>
        <div style={{ fontSize: '12px', color: '#525252', marginBottom: '2px' }}>logado como</div>
        <div style={{ fontSize: '13px', color: '#F5F5F5', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user?.name}
        </div>
        <div style={{ fontSize: '11px', color: '#525252', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user?.email}
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px 0' }}>
        <NavLink to="/" end style={navLinkStyle}>
          <LayoutDashboard size={15} />
          Dashboard
        </NavLink>
        <NavLink to="/tasks" style={navLinkStyle}>
          <ListTodo size={15} />
          Tarefas
          {stats?.total > 0 && (
            <span style={{
              marginLeft: 'auto',
              background: 'rgba(245,158,11,0.15)',
              color: '#F59E0B',
              border: '1px solid rgba(245,158,11,0.3)',
              borderRadius: '2px',
              padding: '1px 6px',
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
            }}>
              {stats.total}
            </span>
          )}
        </NavLink>
      </nav>

      {/* Quick stats footer */}
      {stats?.overdue > 0 && (
        <div style={{
          margin: '8px 12px',
          padding: '10px 12px',
          background: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.2)',
          borderRadius: '2px',
        }}>
          <div style={{ fontSize: '11px', color: '#EF4444', fontWeight: 600 }}>
            ⚠ {stats.overdue} ATRASADA{stats.overdue > 1 ? 'S' : ''}
          </div>
        </div>
      )}

      {/* Logout */}
      <div style={{ padding: '12px', borderTop: '1px solid #1E1E1E' }}>
        <button
          onClick={handleLogout}
          className="btn btn-ghost"
          style={{ width: '100%', justifyContent: 'center' }}
          id="btn-logout"
        >
          <LogOut size={14} />
          Sair
        </button>
      </div>
    </aside>
  )
}
