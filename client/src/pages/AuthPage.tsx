import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { Zap, Eye, EyeOff } from 'lucide-react'

type Mode = 'login' | 'register'

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: async () => {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register'
      const payload = mode === 'login' ? { email, password } : { name, email, password }
      const { data } = await api.post(endpoint, payload)
      return data
    },
    onSuccess: (data) => {
      setAuth(data.user, data.token)
      toast.success(mode === 'login' ? 'Bem-vindo de volta!' : 'Conta criada com sucesso!')
      navigate('/')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Algo deu errado.')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate()
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0A0A0A',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
    }}>
      {/* Background grid */}
      <div style={{
        position: 'fixed', inset: 0,
        backgroundImage: 'linear-gradient(#1A1A1A 1px, transparent 1px), linear-gradient(90deg, #1A1A1A 1px, transparent 1px)',
        backgroundSize: '40px 40px',
        opacity: 0.3,
        pointerEvents: 'none',
      }} />

      <div className="animate-fade-in" style={{ width: '100%', maxWidth: '400px', position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <Zap size={24} color="#F59E0B" />
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: '20px', letterSpacing: '0.1em' }}>
              TASKFLOW
            </span>
          </div>
          <p style={{ color: '#525252', fontSize: '13px', fontFamily: 'JetBrains Mono, monospace' }}>
            {mode === 'login' ? '// acesse sua conta' : '// crie sua conta'}
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: '32px' }}>
          {/* Mode toggle */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '4px',
            background: '#0A0A0A',
            padding: '4px',
            borderRadius: '2px',
            marginBottom: '28px',
          }}>
            {(['login', 'register'] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  padding: '8px',
                  fontSize: '12px',
                  fontWeight: 600,
                  fontFamily: 'JetBrains Mono, monospace',
                  letterSpacing: '0.05em',
                  background: mode === m ? '#F59E0B' : 'transparent',
                  color: mode === m ? '#0A0A0A' : '#525252',
                  border: 'none',
                  borderRadius: '2px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {m === 'login' ? 'ENTRAR' : 'CADASTRAR'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {mode === 'register' && (
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: '#A3A3A3', marginBottom: '6px', fontFamily: 'JetBrains Mono, monospace' }}>
                  NOME
                </label>
                <input
                  id="input-name"
                  className="input"
                  type="text"
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#A3A3A3', marginBottom: '6px', fontFamily: 'JetBrains Mono, monospace' }}>
                EMAIL
              </label>
              <input
                id="input-email"
                className="input"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#A3A3A3', marginBottom: '6px', fontFamily: 'JetBrains Mono, monospace' }}>
                SENHA
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="input-password"
                  className="input"
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{
                    position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: '#525252', padding: 0,
                  }}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              id="btn-auth-submit"
              type="submit"
              className="btn btn-primary"
              disabled={mutation.isPending}
              style={{ width: '100%', justifyContent: 'center', marginTop: '8px', padding: '12px', fontSize: '13px', fontWeight: 700, letterSpacing: '0.05em' }}
            >
              {mutation.isPending ? (
                <span className="animate-spin-slow" style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid #0A0A0A', borderTop: '2px solid transparent', borderRadius: '50%' }} />
              ) : mode === 'login' ? 'ENTRAR' : 'CRIAR CONTA'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '11px', color: '#525252', fontFamily: 'JetBrains Mono, monospace' }}>
          taskflow © 2026
        </p>
      </div>
    </div>
  )
}
