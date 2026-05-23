import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'
import type { DashboardStats, Task } from '../types'
import { format, isPast, isToday } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CheckCircle2, Clock, AlertTriangle, Zap, ListTodo, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import TaskModal from '../components/TaskModal'

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const [showModal, setShowModal] = useState(false)

  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then(r => r.data),
    refetchInterval: 30_000,
  })

  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Bom dia'
    if (h < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  const priorityLabel: Record<string, string> = { URGENT: 'URGENTE', MEDIUM: 'MÉDIA', LOW: 'BAIXA' }
  const priorityClass: Record<string, string> = { URGENT: 'badge-urgent', MEDIUM: 'badge-medium', LOW: 'badge-low' }

  if (isLoading) return <LoadingSkeleton />

  const statCards = [
    {
      label: 'Pendentes', value: stats?.total ?? 0,
      icon: <ListTodo size={20} />, accent: 'amber',
      sub: 'tarefas em aberto',
    },
    {
      label: 'Feitas Hoje', value: stats?.completedToday ?? 0,
      icon: <CheckCircle2 size={20} />, accent: 'green',
      sub: 'concluídas hoje',
    },
    {
      label: 'Atrasadas', value: stats?.overdue ?? 0,
      icon: <AlertTriangle size={20} />, accent: 'red',
      sub: 'além do prazo',
    },
    {
      label: 'Urgentes', value: stats?.urgent ?? 0,
      icon: <Zap size={20} />, accent: 'red',
      sub: 'alta prioridade',
    },
  ]

  return (
    <div style={{ padding: '32px', maxWidth: '900px' }}>
      {/* Header */}
      <div className="animate-fade-in" style={{ marginBottom: '40px' }}>
        <div style={{ fontSize: '11px', color: '#525252', fontFamily: 'JetBrains Mono, monospace', marginBottom: '6px' }}>
          {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR }).toUpperCase()}
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#F5F5F5', lineHeight: 1.2 }}>
          {getGreeting()}, <span style={{ color: '#F59E0B' }}>{user?.name?.split(' ')[0]}</span>.
        </h1>
        <p style={{ color: '#525252', fontSize: '14px', marginTop: '6px' }}>
          {stats?.total === 0
            ? 'Nenhuma tarefa pendente. Que tal criar uma?'
            : `Você tem ${stats?.total} tarefa${stats?.total !== 1 ? 's' : ''} pendente${stats?.total !== 1 ? 's' : ''}.`
          }
        </p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '40px' }}>
        {statCards.map((card, i) => (
          <div
            key={card.label}
            className={`stat-card ${card.accent} animate-fade-in stagger-${i + 1}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div style={{
                color: card.accent === 'green' ? '#22C55E' : card.accent === 'amber' ? '#F59E0B' : '#EF4444',
                opacity: 0.7,
              }}>
                {card.icon}
              </div>
            </div>
            <div style={{ fontSize: '36px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: '#F5F5F5', lineHeight: 1 }}>
              {card.value}
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#F5F5F5', marginTop: '8px' }}>{card.label}</div>
            <div style={{ fontSize: '11px', color: '#525252', marginTop: '2px' }}>{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      {(stats?.completedTotal ?? 0) + (stats?.total ?? 0) > 0 && (
        <div className="card animate-fade-in stagger-3" style={{ padding: '20px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={15} color="#F59E0B" />
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Progresso Geral</span>
            </div>
            <span style={{ fontSize: '12px', fontFamily: 'JetBrains Mono, monospace', color: '#F59E0B' }}>
              {Math.round(((stats?.completedTotal ?? 0) / ((stats?.completedTotal ?? 0) + (stats?.total ?? 0))) * 100)}%
            </span>
          </div>
          <div style={{ height: '4px', background: '#1A1A1A', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              background: '#F59E0B',
              borderRadius: '2px',
              width: `${Math.round(((stats?.completedTotal ?? 0) / ((stats?.completedTotal ?? 0) + (stats?.total ?? 0))) * 100)}%`,
              transition: 'width 0.6s ease',
            }} />
          </div>
          <div style={{ fontSize: '11px', color: '#525252', marginTop: '8px' }}>
            {stats?.completedTotal} concluídas de {(stats?.completedTotal ?? 0) + (stats?.total ?? 0)} no total
          </div>
        </div>
      )}

      {/* Recent tasks */}
      <div className="animate-fade-in stagger-4">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={15} color="#A3A3A3" />
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#A3A3A3' }}>ATIVIDADE RECENTE</span>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)} id="btn-new-task-dashboard" style={{ padding: '6px 14px', fontSize: '12px' }}>
            + Nova Tarefa
          </button>
        </div>

        {!stats?.recentTasks?.length ? (
          <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚡</div>
            <p style={{ color: '#525252', fontSize: '14px' }}>Nenhuma tarefa ainda. Comece agora!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {stats.recentTasks.map((task: Task) => (
              <RecentTaskRow key={task.id} task={task} priorityClass={priorityClass} priorityLabel={priorityLabel} />
            ))}
          </div>
        )}
      </div>

      {showModal && <TaskModal onClose={() => setShowModal(false)} />}
    </div>
  )
}

function RecentTaskRow({ task, priorityClass, priorityLabel }: {
  task: Task
  priorityClass: Record<string, string>
  priorityLabel: Record<string, string>
}) {
  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status === 'PENDING'
  const dueDateIsToday = task.dueDate && isToday(new Date(task.dueDate))

  return (
    <div className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div style={{
        width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0,
        background: task.status === 'COMPLETED' ? '#22C55E' : isOverdue ? '#EF4444' : '#F59E0B',
      }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '13px', fontWeight: 500, color: task.status === 'COMPLETED' ? '#525252' : '#F5F5F5',
          textDecoration: task.status === 'COMPLETED' ? 'line-through' : 'none',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {task.title}
        </div>
        {task.category && (
          <div style={{ fontSize: '11px', color: '#525252', marginTop: '2px' }}>{task.category.name}</div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <span className={priorityClass[task.priority]} style={{ padding: '2px 8px', borderRadius: '2px', fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
          {priorityLabel[task.priority]}
        </span>
        {task.dueDate && (
          <span style={{ fontSize: '11px', color: isOverdue ? '#EF4444' : dueDateIsToday ? '#F59E0B' : '#525252', fontFamily: 'JetBrains Mono, monospace' }}>
            {format(new Date(task.dueDate), 'dd/MM')}
          </span>
        )}
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div style={{ padding: '32px' }}>
      {[...Array(4)].map((_, i) => (
        <div key={i} className="card" style={{ height: '80px', marginBottom: '12px', opacity: 0.5 }} />
      ))}
    </div>
  )
}
