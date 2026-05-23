import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import type { Task, Category, Tag } from '../types'
import { format, isPast, isToday } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Plus, Search, Filter, Check, Trash2, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import TaskModal from '../components/TaskModal'

type FilterStatus = 'ALL' | 'PENDING' | 'COMPLETED'
type FilterPriority = 'ALL' | 'URGENT' | 'MEDIUM' | 'LOW'

const priorityLabel: Record<string, string> = { URGENT: 'URGENTE', MEDIUM: 'MÉDIA', LOW: 'BAIXA' }
const priorityClass: Record<string, string> = { URGENT: 'badge-urgent', MEDIUM: 'badge-medium', LOW: 'badge-low' }

export default function TasksPage() {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL')
  const [filterPriority, setFilterPriority] = useState<FilterPriority>('ALL')
  const [filterCategoryId, setFilterCategoryId] = useState('')
  const [filterTagId, setFilterTagId] = useState('')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [showModal, setShowModal] = useState(false)
  const qc = useQueryClient()

  const params: Record<string, string> = {}
  if (filterStatus !== 'ALL') params.status = filterStatus
  if (filterPriority !== 'ALL') params.priority = filterPriority
  if (filterCategoryId) params.categoryId = filterCategoryId
  if (filterTagId) params.tagId = filterTagId
  if (search) params.search = search

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['tasks', params],
    queryFn: () => api.get('/tasks', { params }).then(r => r.data),
  })

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  })

  const { data: tags = [] } = useQuery<Tag[]>({
    queryKey: ['tags'],
    queryFn: () => api.get('/tags').then(r => r.data),
  })

  const toggleMutation = useMutation({
    mutationFn: (task: Task) => api.patch(`/tasks/${task.id}`, {
      status: task.status === 'PENDING' ? 'COMPLETED' : 'PENDING',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      toast.success('Tarefa removida.')
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })

  const filterButtonStyle = (active: boolean) => ({
    padding: '6px 12px',
    fontSize: '11px',
    fontFamily: 'JetBrains Mono, monospace',
    fontWeight: 600,
    background: active ? '#F59E0B' : 'transparent',
    color: active ? '#0A0A0A' : '#525252',
    border: `1px solid ${active ? '#F59E0B' : '#2A2A2A'}`,
    borderRadius: '2px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  } as React.CSSProperties)

  return (
    <div style={{ padding: '32px', maxWidth: '820px' }}>
      {/* Header */}
      <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '4px' }}>Tarefas</h1>
          <p style={{ color: '#525252', fontSize: '13px' }}>
            {tasks.length} tarefa{tasks.length !== 1 ? 's' : ''} encontrada{tasks.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          id="btn-new-task"
          className="btn btn-primary"
          onClick={() => { setEditingTask(null); setShowModal(true) }}
        >
          <Plus size={15} />
          Nova Tarefa
        </button>
      </div>

      {/* Filters */}
      <div className="card animate-fade-in stagger-1" style={{ padding: '16px', marginBottom: '20px' }}>
        {/* Search */}
        <div style={{ position: 'relative', marginBottom: '14px' }}>
          <Search size={14} color="#525252" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            id="input-search"
            className="input"
            type="text"
            placeholder="Buscar tarefas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '36px' }}
          />
        </div>

        {/* Filter row */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Filter size={13} color="#525252" />
          {(['ALL', 'PENDING', 'COMPLETED'] as FilterStatus[]).map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} style={filterButtonStyle(filterStatus === s)}>
              {s === 'ALL' ? 'TODAS' : s === 'PENDING' ? 'PENDENTES' : 'CONCLUÍDAS'}
            </button>
          ))}
          <div style={{ width: '1px', height: '20px', background: '#2A2A2A' }} />
          {(['ALL', 'URGENT', 'MEDIUM', 'LOW'] as FilterPriority[]).map(p => (
            <button key={p} onClick={() => setFilterPriority(p)} style={filterButtonStyle(filterPriority === p)}>
              {p === 'ALL' ? 'PRIO.' : priorityLabel[p]}
            </button>
          ))}
          {categories.length > 0 && (
            <>
              <div style={{ width: '1px', height: '20px', background: '#2A2A2A' }} />
              <select
                id="select-category-filter"
                value={filterCategoryId}
                onChange={(e) => setFilterCategoryId(e.target.value)}
                style={{ ...filterButtonStyle(!!filterCategoryId), paddingRight: '8px' }}
              >
                <option value="">CATEGORIA</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </>
          )}
          {tags.length > 0 && (
            <select
              id="select-tag-filter"
              value={filterTagId}
              onChange={(e) => setFilterTagId(e.target.value)}
              style={{ ...filterButtonStyle(!!filterTagId), paddingRight: '8px' }}
            >
              <option value="">TAG</option>
              {tags.map(t => <option key={t.id} value={t.id}>#{t.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Task list */}
      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card" style={{ height: '72px', opacity: 0.4 }} />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="card animate-fade-in" style={{ padding: '60px', textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '16px' }}>📋</div>
          <p style={{ color: '#525252', fontSize: '14px' }}>Nenhuma tarefa encontrada.</p>
          <button className="btn btn-primary" onClick={() => { setEditingTask(null); setShowModal(true) }} style={{ marginTop: '16px' }}>
            <Plus size={14} /> Criar primeira tarefa
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {tasks.map((task, i) => (
            <TaskRow
              key={task.id}
              task={task}
              index={i}
              priorityClass={priorityClass}
              priorityLabel={priorityLabel}
              onToggle={() => toggleMutation.mutate(task)}
              onEdit={() => { setEditingTask(task); setShowModal(true) }}
              onDelete={() => {
                if (confirm('Remover esta tarefa?')) deleteMutation.mutate(task.id)
              }}
            />
          ))}
        </div>
      )}

      {showModal && (
        <TaskModal
          task={editingTask ?? undefined}
          onClose={() => { setShowModal(false); setEditingTask(null) }}
        />
      )}
    </div>
  )
}

function TaskRow({ task, index, priorityClass, priorityLabel, onToggle, onEdit, onDelete }: {
  task: Task
  index: number
  priorityClass: Record<string, string>
  priorityLabel: Record<string, string>
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status === 'PENDING'
  const dueDateIsToday = task.dueDate && isToday(new Date(task.dueDate))
  const done = task.status === 'COMPLETED'

  return (
    <div
      className="card animate-fade-in"
      style={{
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        animationDelay: `${index * 0.04}s`,
        opacity: 0,
        borderLeft: isOverdue ? '2px solid #EF4444' : done ? '2px solid #22C55E' : '2px solid #2A2A2A',
      }}
    >
      {/* Toggle button */}
      <button
        onClick={onToggle}
        title={done ? 'Marcar como pendente' : 'Marcar como concluída'}
        style={{
          width: '20px', height: '20px', borderRadius: '2px', flexShrink: 0,
          border: `1.5px solid ${done ? '#22C55E' : '#3A3A3A'}`,
          background: done ? '#22C55E' : 'transparent',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.15s ease',
        }}
      >
        {done && <Check size={12} color="#0A0A0A" strokeWidth={3} />}
      </button>

      {/* Title + meta */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '14px', fontWeight: 500,
          color: done ? '#525252' : '#F5F5F5',
          textDecoration: done ? 'line-through' : 'none',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {task.title}
        </div>
        <div style={{ display: 'flex', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
          {task.category && (
            <span style={{
              fontSize: '10px', color: '#A3A3A3',
              background: '#1A1A1A', border: '1px solid #2A2A2A',
              borderRadius: '2px', padding: '1px 6px',
            }}>
              {task.category.name}
            </span>
          )}
          {task.tags.map(({ tag }) => (
            <span key={tag.id} style={{
              fontSize: '10px',
              color: tag.color,
              background: `${tag.color}18`,
              border: `1px solid ${tag.color}40`,
              borderRadius: '2px', padding: '1px 6px',
              fontFamily: 'JetBrains Mono, monospace',
            }}>
              #{tag.name}
            </span>
          ))}
        </div>
      </div>

      {/* Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        <span className={priorityClass[task.priority]} style={{ padding: '2px 8px', borderRadius: '2px', fontSize: '10px', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 }}>
          {priorityLabel[task.priority]}
        </span>
        {task.dueDate && (
          <span style={{
            fontSize: '11px', fontFamily: 'JetBrains Mono, monospace',
            color: isOverdue ? '#EF4444' : dueDateIsToday ? '#F59E0B' : '#525252',
          }}>
            {format(new Date(task.dueDate), "dd/MM", { locale: ptBR })}
          </span>
        )}
        <button onClick={onEdit} className="btn btn-ghost" style={{ padding: '4px 8px', border: 'none' }} title="Editar">
          <Pencil size={13} />
        </button>
        <button onClick={onDelete} className="btn btn-danger" style={{ padding: '4px 8px', border: 'none' }} title="Remover">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  )
}
