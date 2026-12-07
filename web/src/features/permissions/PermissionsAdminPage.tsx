import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../core/api/client'

interface RoleItem {
  slug: string
  name: string
  is_default: boolean
  is_system: boolean
}

interface PermissionItem {
  key: string
  module: string
  description: string
}

interface MatrixEntry {
  role_slug: string
  permission_key: string
  allowed: boolean
}

interface ProfileRow {
  id: string
  display_name: string
  role_slug: string
}

interface PermissionsAdminPageProps {
  canAdmin: boolean
  onRoleChanged?: () => Promise<void>
}

function moduleAccentClass(modName: string): string {
  const lower = modName.toLowerCase()
  if (lower === 'argo') return 'mod-argo'
  if (lower === 'homelinbrewer') return 'mod-hb'
  return 'mod-admin'
}

export function PermissionsAdminPage({
  canAdmin,
  onRoleChanged,
}: PermissionsAdminPageProps) {
  const [roles, setRoles] = useState<RoleItem[]>([])
  const [permissions, setPermissions] = useState<PermissionItem[]>([])
  const [matrixMap, setMatrixMap] = useState<Record<string, boolean>>({})
  const [profiles, setProfiles] = useState<ProfileRow[]>([])
  const [selectedRoleSlug, setSelectedRoleSlug] = useState<string>('player')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  async function loadAll() {
    setLoading(true)
    setFeedback(null)
    try {
      const profRes = await apiRequest<{ profiles: ProfileRow[] }>('/api/profiles')
      setProfiles(profRes.profiles)

      if (!canAdmin) {
        setLoading(false)
        return
      }

      const data = await apiRequest<{
        roles: RoleItem[]
        permissions: PermissionItem[]
        matrix: MatrixEntry[]
      }>('/api/admin/roles-matrix')

      setRoles(data.roles)
      setPermissions(data.permissions)

      const nextMap: Record<string, boolean> = {}
      for (const entry of data.matrix) {
        nextMap[`${entry.role_slug}:${entry.permission_key}`] = entry.allowed
      }
      setMatrixMap(nextMap)

      if (data.roles.length > 0 && !data.roles.some((r) => r.slug === selectedRoleSlug)) {
        setSelectedRoleSlug(data.roles[0].slug)
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao carregar permissões')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
  }, [canAdmin])

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, PermissionItem[]> = {}
    for (const p of permissions) {
      if (!groups[p.module]) groups[p.module] = []
      groups[p.module].push(p)
    }
    return groups
  }, [permissions])

  function togglePermission(permKey: string) {
    const mapKey = `${selectedRoleSlug}:${permKey}`
    setMatrixMap((prev) => ({
      ...prev,
      [mapKey]: !prev[mapKey],
    }))
  }

  async function handleSaveRolePermissions() {
    setSaving(true)
    setFeedback(null)
    try {
      const payload: Record<string, boolean> = {}
      for (const p of permissions) {
        payload[p.key] = Boolean(matrixMap[`${selectedRoleSlug}:${p.key}`])
      }

      await apiRequest(`/api/admin/roles/${selectedRoleSlug}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissions: payload }),
      })

      setFeedback(`Permissões do cargo "${selectedRoleSlug}" salvas.`)
      if (onRoleChanged) await onRoleChanged()
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao salvar permissões')
    } finally {
      setSaving(false)
    }
  }

  async function handleSetDefaultRole(roleSlug: string) {
    setSaving(true)
    setFeedback(null)
    try {
      await apiRequest(`/api/admin/roles/${roleSlug}/default`, {
        method: 'PUT',
      })
      setFeedback(`Cargo "${roleSlug}" definido como padrão para novos usuários.`)
      await loadAll()
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao definir cargo padrão')
    } finally {
      setSaving(false)
    }
  }

  async function handleChangeUserRole(profileId: string, nextRoleSlug: string) {
    setSaving(true)
    setFeedback(null)
    try {
      await apiRequest(`/api/admin/profiles/${profileId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role_slug: nextRoleSlug }),
      })
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, role_slug: nextRoleSlug } : p))
      )
      setFeedback('Cargo do usuário atualizado.')
      if (onRoleChanged) await onRoleChanged()
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao alterar cargo do usuário')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p style={{ color: 'var(--text-secondary)' }}>Carregando painel de cargos e permissões...</p>
  }

  if (!canAdmin) {
    return (
      <section className="card-panel" style={{ display: 'grid', gap: 14 }}>
        <h2 style={{ margin: 0 }}>Cargos e Permissões</h2>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Seu perfil não possui permissão administrativa (<code>core.admin.roles</code>) para
          alterar cargos ou matriz de permissões.
        </p>
        <h3 style={{ margin: '6px 0 0' }}>Jogadores cadastrados</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {profiles.map((p) => (
            <div key={p.id} className="sub-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{p.display_name}</strong>
              <span className="role-badge">{p.role_slug}</span>
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="card-panel" style={{ display: 'grid', gap: 14 }}>
        <div>
          <h2 style={{ margin: 0 }}>Cargos e Cargo Default para Novos Usuários</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Escolha um cargo para editar sua matriz de permissões ou defina o cargo padrão de entrada.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {roles.map((r) => {
            const isSelected = r.slug === selectedRoleSlug
            return (
              <div
                key={r.slug}
                className={`role-card ${isSelected ? 'selected' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{r.name}</strong>
                  <code>{r.slug}</code>
                </div>

                <div style={{ fontSize: '0.84rem', marginTop: 6, color: r.is_default ? 'var(--gold)' : 'var(--text-secondary)' }}>
                  {r.is_default ? '★ Cargo padrão de entrada (Default)' : 'Cargo secundário'}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={isSelected ? 'btn-primary' : 'btn-secondary'}
                    style={{ padding: '6px 12px', fontSize: '0.84rem' }}
                    onClick={() => setSelectedRoleSlug(r.slug)}
                  >
                    {isSelected ? 'Editando' : 'Editar permissões'}
                  </button>
                  {!r.is_default && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.84rem' }}
                      disabled={saving}
                      onClick={() => void handleSetDefaultRole(r.slug)}
                    >
                      Tornar Default
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card-panel" style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h3 style={{ margin: 0 }}>
            Matriz de Permissões — <code>{selectedRoleSlug}</code>
          </h3>
          <button
            type="button"
            disabled={saving}
            className="btn-primary"
            onClick={() => void handleSaveRolePermissions()}
          >
            {saving ? 'Salvando...' : `Salvar permissões de ${selectedRoleSlug}`}
          </button>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          {Object.entries(groupedPermissions).map(([modName, items]) => {
            const modClass = moduleAccentClass(modName)
            return (
              <div key={modName} className="sub-panel" style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className={modClass === 'mod-argo' ? 'gold-value' : 'status-success'}
                    style={{ textTransform: 'uppercase', fontSize: '0.85rem', letterSpacing: '0.06em' }}
                  >
                    {modName}
                  </span>
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  {items.map((perm) => {
                    const checked = Boolean(matrixMap[`${selectedRoleSlug}:${perm.key}`])
                    return (
                      <div
                        key={perm.key}
                        role="switch"
                        tabIndex={0}
                        aria-checked={checked}
                        className={`perm-row ${checked ? 'is-checked' : ''}`}
                        onClick={() => togglePermission(perm.key)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            togglePermission(perm.key)
                          }
                        }}
                      >
                        <div style={{ display: 'grid', gap: 3 }}>
                          <div>
                            <code>{perm.key}</code>
                          </div>
                          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                            {perm.description}
                          </span>
                        </div>

                        <div className={`checker-switch ${checked ? `checked ${modClass}` : ''}`}>
                          <span className="checker-thumb">{checked ? '✓' : ''}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        <div>
          <button
            type="button"
            disabled={saving}
            className="btn-primary"
            onClick={() => void handleSaveRolePermissions()}
          >
            {saving ? 'Salvando...' : `Salvar permissões de ${selectedRoleSlug}`}
          </button>
        </div>
      </section>

      <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Atribuição de Cargo por Usuário</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {profiles.map((p) => (
            <div
              key={p.id}
              className="sub-panel"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong>{p.display_name}</strong>
                <code>{p.id}</code>
              </div>
              <select
                className="input-control"
                style={{ width: 'auto', minWidth: 180, padding: '7px 10px' }}
                value={p.role_slug}
                disabled={saving}
                onChange={(e) => void handleChangeUserRole(p.id, e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.name} ({r.slug})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      {feedback && <div className="feedback-banner">{feedback}</div>}
    </div>
  )
}