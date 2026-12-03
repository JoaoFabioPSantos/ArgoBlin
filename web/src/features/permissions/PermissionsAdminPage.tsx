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
    return <p>Carregando painel de cargos e permissões...</p>
  }

  if (!canAdmin) {
    return (
      <section>
        <h2>Cargos e Permissões</h2>
        <p>
          Seu perfil não possui permissão administrativa (<code>core.admin.roles</code>) para
          alterar cargos ou matriz de permissões.
        </p>
        <h3>Jogadores cadastrados</h3>
        <ul>
          {profiles.map((p) => (
            <li key={p.id}>
              {p.display_name} — cargo: <code>{p.role_slug}</code>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section>
        <h2 style={{ marginTop: 0 }}>Cargos e Cargo Default para Novos Usuários</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {roles.map((r) => {
            const isSelected = r.slug === selectedRoleSlug
            return (
              <div
                key={r.slug}
                style={{
                  border: isSelected ? '2px solid #222' : '1px solid #ccc',
                  borderRadius: 6,
                  padding: 12,
                  minWidth: 200,
                }}
              >
                <div style={{ fontWeight: 'bold' }}>
                  {r.name} (<code>{r.slug}</code>)
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>
                  {r.is_default ? 'Cargo padrão de entrada (Default)' : 'Cargo secundário'}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedRoleSlug(r.slug)}
                    style={{ padding: '6px 10px' }}
                  >
                    Editar permissões
                  </button>
                  {!r.is_default && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSetDefaultRole(r.slug)}
                      style={{ padding: '6px 10px' }}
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

      <section>
        <h3>
          Matriz de Permissões — Cargo selecionado: <code>{selectedRoleSlug}</code>
        </h3>
        <div style={{ display: 'grid', gap: 16 }}>
          {Object.entries(groupedPermissions).map(([modName, items]) => (
            <div
              key={modName}
              style={{ border: '1px solid #ddd', borderRadius: 6, padding: 12 }}
            >
              <strong style={{ textTransform: 'uppercase' }}>{modName}</strong>
              <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                {items.map((perm) => {
                  const checked = Boolean(matrixMap[`${selectedRoleSlug}:${perm.key}`])
                  return (
                    <label
                      key={perm.key}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(perm.key)}
                      />
                      <span>
                        <code>{perm.key}</code> — {perm.description}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveRolePermissions()}
            style={{ padding: '10px 16px', cursor: 'pointer' }}
          >
            {saving ? 'Salvando...' : `Salvar permissões de ${selectedRoleSlug}`}
          </button>
        </div>
      </section>

      <section>
        <h3>Atribuição de Cargo por Usuário</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {profiles.map((p) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                padding: 10,
                border: '1px solid #e2e2e2',
                borderRadius: 6,
              }}
            >
              <div>
                <strong>{p.display_name}</strong> <code>({p.id})</code>
              </div>
              <select
                value={p.role_slug}
                disabled={saving}
                onChange={(e) => void handleChangeUserRole(p.id, e.target.value)}
                style={{ padding: 6 }}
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

      {feedback && (
        <p style={{ padding: 10, background: '#f4f4f4', borderRadius: 6 }}>{feedback}</p>
      )}
    </div>
  )
}