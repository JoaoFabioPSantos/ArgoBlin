import { useEffect, useState } from 'react'
import {
  apiRequest,
  getStoredProfileId,
  setStoredProfileId,
} from '../api/client'

export interface ActiveProfile {
  id: string
  display_name: string
  role_slug: string
  permissions: string[]
}

interface ProfileSummary {
  id: string
  display_name: string
  role_slug: string
}

interface ProfileGateProps {
  children: (props: {
    profile: ActiveProfile
    refreshProfile: () => Promise<void>
    onSwitchProfile: () => void
  }) => React.ReactNode
}

interface PinPadProps {
  value: string
  onChange: (nextPin: string) => void
  disabled?: boolean
}

function PinPad({ value, onChange, disabled = false }: PinPadProps) {
  function appendDigit(digit: string) {
    if (disabled || value.length >= 4) return
    onChange(value + digit)
  }

  function removeLastDigit() {
    if (disabled || value.length === 0) return
    onChange(value.slice(0, -1))
  }

  function clearAll() {
    if (disabled || value.length === 0) return
    onChange('')
  }

  // Permite digitar diretamente no teclado físico no PC (sem interferir em inputs de texto)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (disabled) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return
      }

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault()
        if (value.length < 4) {
          onChange(value + e.key)
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        if (value.length > 0) {
          onChange(value.slice(0, -1))
        }
      } else if (e.key === 'Escape' || e.key === 'Delete') {
        e.preventDefault()
        onChange('')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [value, onChange, disabled])

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

  return (
    <div className="pinpad-wrapper" aria-label="Teclado numérico de PIN">
      <div className={`pinpad-dots ${value.length > 0 ? 'active' : ''}`}>
        {[0, 1, 2, 3].map((idx) => {
          const isFilled = idx < value.length
          return (
            <div
              key={idx}
              className={`pinpad-dot ${isFilled ? 'filled' : ''}`}
            >
              {isFilled ? '●' : '○'}
            </div>
          )
        })}
      </div>

      <div className="pinpad-grid">
        {digits.map((d) => (
          <button
            key={d}
            type="button"
            className="pinpad-key"
            disabled={disabled || value.length >= 4}
            onClick={() => appendDigit(d)}
          >
            {d}
          </button>
        ))}

        <button
          type="button"
          className="pinpad-key action-clear"
          disabled={disabled || value.length === 0}
          onClick={clearAll}
        >
          Limpar
        </button>

        <button
          type="button"
          className="pinpad-key"
          disabled={disabled || value.length >= 4}
          onClick={() => appendDigit('0')}
        >
          0
        </button>

        <button
          type="button"
          className="pinpad-key action-back"
          disabled={disabled || value.length === 0}
          onClick={removeLastDigit}
          aria-label="Apagar último dígito"
        >
          ⌫
        </button>
      </div>
    </div>
  )
}

export function ProfileGate({ children }: ProfileGateProps) {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<ActiveProfile | null>(null)
  const [mode, setMode] = useState<'choose' | 'new' | 'existing'>('choose')

  const [existingProfiles, setExistingProfiles] = useState<ProfileSummary[]>([])
  const [selectedProfileId, setSelectedProfileId] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function loadExistingProfiles() {
    try {
      const data = await apiRequest<{ profiles: ProfileSummary[] }>('/api/profiles')
      setExistingProfiles(data.profiles)
      if (data.profiles.length > 0 && !selectedProfileId) {
        setSelectedProfileId(data.profiles[0].id)
      }
    } catch {
      // Silencioso ao abrir se API ainda estiver iniciando
    }
  }

  async function refreshProfile() {
    const me = await apiRequest<ActiveProfile>('/api/me')
    setProfile(me)
  }

  useEffect(() => {
    async function init() {
      const savedId = getStoredProfileId()
      if (!savedId) {
        await loadExistingProfiles()
        setLoading(false)
        return
      }

      try {
        await refreshProfile()
      } catch {
        setStoredProfileId(null)
        await loadExistingProfiles()
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [])

  function handleSwitchProfile() {
    setStoredProfileId(null)
    setProfile(null)
    setPin('')
    setError(null)
    setMode('choose')
    void loadExistingProfiles()
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (pin.length !== 4) {
      setError('Informe os 4 dígitos do PIN.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const created = await apiRequest<ActiveProfile>('/api/profiles', {
        method: 'POST',
        body: JSON.stringify({ display_name: displayName, pin }),
      })
      setStoredProfileId(created.id)
      setProfile(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar perfil')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLoginExisting(e: React.FormEvent) {
    e.preventDefault()
    if (pin.length !== 4) {
      setError('Informe os 4 dígitos do PIN.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const logged = await apiRequest<ActiveProfile>('/api/profiles/login', {
        method: 'POST',
        body: JSON.stringify({ profile_id: selectedProfileId, pin }),
      })
      setStoredProfileId(logged.id)
      setProfile(logged)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar no perfil')
      setPin('')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--text-secondary)',
        }}
      >
        Carregando sessão...
      </div>
    )
  }

  if (profile) {
    return (
      <>
        {children({
          profile,
          refreshProfile,
          onSwitchProfile: handleSwitchProfile,
        })}
      </>
    )
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div className="card-panel" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ marginBottom: 20 }}>
          <span className="role-badge" style={{ marginBottom: 8 }}>Mesa Local</span>
          <h2 style={{ margin: '6px 0 4px', fontSize: '1.4rem' }}>ArGoblin</h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.92rem' }}>
            Escolha um perfil existente ou crie o seu para entrar na sessão.
          </p>
        </div>

        {mode === 'choose' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setError(null)
                setPin('')
                void loadExistingProfiles()
                setMode('existing')
              }}
            >
              Já tenho perfil (entrar com PIN)
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setError(null)
                setDisplayName('')
                setPin('')
                setMode('new')
              }}
            >
              Sou um novo jogador / criar perfil
            </button>
          </div>
        )}

        {mode === 'new' && (
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label className="form-field">
              Nome do jogador
              <input
                type="text"
                className="input-control"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex.: Lucas"
                required
              />
            </label>

            <div className="form-field">
              <span>Defina seu PIN de 4 dígitos (clique ou digite)</span>
              <PinPad value={pin} onChange={setPin} disabled={submitting} />
            </div>

            {error && <p className="error-text">{error}</p>}

            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button
                type="submit"
                disabled={submitting || pin.length !== 4}
                className="btn-primary"
                style={{ flex: 1 }}
              >
                {submitting ? 'Criando...' : 'Criar perfil'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPin('')
                  setMode('choose')
                }}
                className="btn-secondary"
              >
                Voltar
              </button>
            </div>
          </form>
        )}

        {mode === 'existing' && (
          <form onSubmit={handleLoginExisting} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label className="form-field">
              Selecione seu perfil
              <select
                className="input-control"
                value={selectedProfileId}
                onChange={(e) => {
                  setSelectedProfileId(e.target.value)
                  setPin('')
                  setError(null)
                }}
              >
                {existingProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name} ({p.role_slug})
                  </option>
                ))}
              </select>
            </label>

            <div className="form-field">
              <span>PIN de 4 dígitos (clique ou digite)</span>
              <PinPad value={pin} onChange={setPin} disabled={submitting} />
            </div>

            {error && <p className="error-text">{error}</p>}

            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button
                type="submit"
                disabled={submitting || pin.length !== 4}
                className="btn-primary"
                style={{ flex: 1 }}
              >
                {submitting ? 'Entrando...' : 'Entrar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPin('')
                  setMode('choose')
                }}
                className="btn-secondary"
              >
                Voltar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}