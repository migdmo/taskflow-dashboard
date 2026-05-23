import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import type { Task, Category, Tag } from '../types'
import toast from 'react-hot-toast'
import { X, Plus, Tag as TagIcon } from 'lucide-react'

interface Props {
  task?: Task
  onClose: () => void
}

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Baixa', class: 'badge-low' },
  { value: 'MEDIUM', label: 'Média', class: 'badge-medium' },
  { value: 'URGENT', label: 'Urgente', class: 'badge-urgent' },
]

export default function TaskModal({ task, onClose }: Props) {
  const qc = useQueryClient()
  const isEditing = !!task

  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [dueDate, setDueDate] = useState(
    task?.dueDate ? task.dueDate.slice(0, 10) : ''
  )
  const [priority, setPriority] = useState(task?.priority ?? 'MEDIUM')
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? '')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(
    task?.tags.map((t) => t.tag.id) ?? []
  )

  // New category / tag inline creation
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newTagName, setNewTagName] = useState('')
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [showNewTag, setShowNewTag] = useState(false)

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then((r) => r.data),
  })

  const { data: tags = [] } = useQuery<Tag[]>({
    queryKey: ['tags'],
    queryFn: () => api.get('/tags').then((r) => r.data),
  })

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['tasks'] })
    qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title,
        description: description || undefined,
        dueDate: dueDate || undefined,
        priority,
        categoryId: categoryId || undefined,
        tagIds: selectedTagIds,
      }
      return isEditing
        ? api.patch(`/tasks/${task!.id}`, payload)
        : api.post('/tasks', payload)
    },
    onSuccess: () => {
      toast.success(isEditing ? 'Tarefa atualizada!' : 'Tarefa criada!')
      invalidate()
      onClose()
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Erro ao salvar.')
    },
  })

  const createCategoryMutation = useMutation({
    mutationFn: () => api.post('/categories', { name: newCategoryName }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['categories'] })
      setCategoryId(res.data.id)
      setNewCategoryName('')
      setShowNewCategory(false)
      toast.success('Categoria criada!')
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro.'),
  })

  const createTagMutation = useMutation({
    mutationFn: () => api.post('/tags', { name: newTagName }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['tags'] })
      setSelectedTagIds((prev) => [...prev, res.data.id])
      setNewTagName('')
      setShowNewTag(false)
      toast.success('Tag criada!')
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Erro.'),
  })

  const toggleTag = (id: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { toast.error('Título é obrigatório.'); return }
    saveMutation.mutate()
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '11px',
    color: '#A3A3A3',
    marginBottom: '6px',
    fontFamily: 'JetBrains Mono, monospace',
    letterSpacing: '0.05em',
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content" style={{ margin: '16px' }}>
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '20px 24px', borderBottom: '1px solid #2A2A2A',
        }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 700 }}>
              {isEditing ? 'Editar Tarefa' : 'Nova Tarefa'}
            </h2>
            <p style={{ fontSize: '11px', color: '#525252', marginTop: '2px', fontFamily: 'JetBrains Mono, monospace' }}>
              {isEditing ? `// editando: ${task!.id.slice(0, 8)}` : '// criar nova tarefa'}
            </p>
          </div>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '6px', border: 'none' }} id="btn-modal-close">
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Title */}
          <div>
            <label style={labelStyle}>TÍTULO *</label>
            <input
              id="input-task-title"
              className="input"
              type="text"
              placeholder="O que precisa ser feito?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label style={labelStyle}>DESCRIÇÃO</label>
            <textarea
              id="input-task-description"
              className="input"
              placeholder="Detalhes adicionais..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              style={{ resize: 'vertical', minHeight: '80px' }}
            />
          </div>

          {/* Due date + Priority */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={labelStyle}>DATA LIMITE</label>
              <input
                id="input-task-due-date"
                className="input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={{ colorScheme: 'dark' }}
              />
            </div>
            <div>
              <label style={labelStyle}>PRIORIDADE</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '6px' }}>
                {PRIORITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    id={`btn-priority-${opt.value.toLowerCase()}`}
                    onClick={() => setPriority(opt.value as Task['priority'])}
                    className={opt.class}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '2px',
                      fontSize: '10px',
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      cursor: 'pointer',
                      opacity: priority === opt.value ? 1 : 0.4,
                      transform: priority === opt.value ? 'scale(1.02)' : 'scale(1)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {opt.label.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category */}
          <div>
            <label style={labelStyle}>CATEGORIA</label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <select
                id="select-task-category"
                className="input"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                style={{ flex: 1 }}
              >
                <option value="">Sem categoria</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowNewCategory(!showNewCategory)}
                style={{ padding: '8px', flexShrink: 0 }}
                title="Nova categoria"
              >
                <Plus size={15} />
              </button>
            </div>
            {showNewCategory && (
              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <input
                  id="input-new-category"
                  className="input"
                  type="text"
                  placeholder="Nome da categoria"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), createCategoryMutation.mutate())}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => createCategoryMutation.mutate()}
                  disabled={!newCategoryName.trim() || createCategoryMutation.isPending}
                  style={{ flexShrink: 0 }}
                >
                  Criar
                </button>
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>
                <TagIcon size={11} style={{ display: 'inline', marginRight: '6px' }} />
                TAGS
              </label>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowNewTag(!showNewTag)}
                style={{ padding: '2px 8px', fontSize: '11px' }}
              >
                <Plus size={11} /> Nova tag
              </button>
            </div>

            {showNewTag && (
              <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                <input
                  id="input-new-tag"
                  className="input"
                  type="text"
                  placeholder="Nome da tag"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), createTagMutation.mutate())}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => createTagMutation.mutate()}
                  disabled={!newTagName.trim() || createTagMutation.isPending}
                  style={{ flexShrink: 0 }}
                >
                  Criar
                </button>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {tags.length === 0 && (
                <span style={{ fontSize: '12px', color: '#525252' }}>Nenhuma tag criada ainda.</span>
              )}
              {tags.map((tag) => {
                const selected = selectedTagIds.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    id={`btn-tag-${tag.id}`}
                    onClick={() => toggleTag(tag.id)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '2px',
                      fontSize: '11px',
                      fontFamily: 'JetBrains Mono, monospace',
                      cursor: 'pointer',
                      background: selected ? `${tag.color}22` : 'transparent',
                      color: selected ? tag.color : '#525252',
                      border: `1px solid ${selected ? tag.color + '60' : '#2A2A2A'}`,
                      transition: 'all 0.15s ease',
                      transform: selected ? 'scale(1.03)' : 'scale(1)',
                    }}
                  >
                    #{tag.name}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid #2A2A2A' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button
              id="btn-save-task"
              type="submit"
              className="btn btn-primary"
              disabled={saveMutation.isPending}
              style={{ minWidth: '120px', justifyContent: 'center' }}
            >
              {saveMutation.isPending ? (
                <span className="animate-spin-slow" style={{ display: 'inline-block', width: '14px', height: '14px', border: '2px solid #0A0A0A', borderTop: '2px solid transparent', borderRadius: '50%' }} />
              ) : isEditing ? 'Salvar Alterações' : 'Criar Tarefa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
