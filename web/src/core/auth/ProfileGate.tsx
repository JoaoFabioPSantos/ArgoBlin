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
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 24, fontFamily: 'sans-serif' }}>Carregando sessão...</div>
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
        maxWidth: 420,
        margin: '40px auto',
        padding: 20,
        fontFamily: 'sans-serif',
      }}
    >
      <h2 style={{ marginTop: 0 }}>ArGoblin — Acesso Local</h2>
      <p style={{ color: '#555' }}>
        Novo dispositivo ou jogador sem sessão ativa. Escolha como entrar:
      </p>

      {mode === 'choose' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            onClick={() => {
              setError(null)
              setDisplayName('')
              setPin('')
              setMode('new')
            }}
            style={{ padding: 12, cursor: 'pointer' }}
          >
            Sou um novo jogador / criar perfil
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null)
              setPin('')
              void loadExistingProfiles()
              setMode('existing')
            }}
            style={{ padding: 12, cursor: 'pointer' }}
          >
            Já tenho perfil (entrar com PIN)
          </button>
        </div>
      )}

      {mode === 'new' && (
        <form
          onSubmit={handleCreate}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <label>
            Nome
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ex.: Lucas"
              required
              style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
            />
          </label>
          <label>
            PIN de 4 dígitos
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="1234"
              required
              style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
            />
          </label>
          {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={submitting} style={{ padding: '10px 16px' }}>
              {submitting ? 'Criando...' : 'Criar perfil'}
            </button>
            <button
              type="button"
              onClick={() => setMode('choose')}
              style={{ padding: '10px 16px' }}
            >
              Voltar
            </button>
          </div>
        </form>
      )}

      {mode === 'existing' && (
        <form
          onSubmit={handleLoginExisting}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <label>
            Selecione seu perfil
            <select
              value={selectedProfileId}
              onChange={(e) => setSelectedProfileId(e.target.value)}
              style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
            >
              {existingProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name} ({p.role_slug})
                </option>
              ))}
            </select>
          </label>
          <label>
            PIN de 4 dígitos
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="0000"
              required
              style={{ width: '100%', padding: 10, marginTop: 4, boxSizing: 'border-box' }}
            />
          </label>
          {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={submitting} style={{ padding: '10px 16px' }}>
              {submitting ? 'Entrando...' : 'Entrar'}
            </button>
            <button
              type="button"
              onClick={() => setMode('choose')}
              style={{ padding: '10px 16px' }}
            >
              Voltar
            </button>
          </div>
        </form>
      )}
    </div>
  )
}