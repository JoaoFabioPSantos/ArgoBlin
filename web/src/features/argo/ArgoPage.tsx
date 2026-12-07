import { useEffect, useState } from 'react'
import { apiRequest } from '../../core/api/client'
import { InventoryAndNotesTab } from './InventoryAndNotesTab'
import { MasterControlTab } from './MasterControlTab'
import { ShopMenuTab } from './ShopMenuTab'
import { TradesMenuTab } from './TradesMenuTab'
import type { ArgoStateResponse } from './types'
import { WalletSummaryBar } from './WalletSummaryBar'

interface ArgoPageProps {
  permissions: string[]
}

type ArgoTab = 'shop' | 'trades' | 'inventory' | 'master'

export function ArgoPage({ permissions }: ArgoPageProps) {
  const canManage = permissions.includes('argo.manage_items')

  const [expeditionId, setExpeditionId] = useState('')
  const [characterId, setCharacterId] = useState('')
  const [tab, setTab] = useState<ArgoTab>('shop')
  const [state, setState] = useState<ArgoStateResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Criar personagem para o jogador na expedição atual
  const [newCharName, setNewCharName] = useState('')
  const [creatingChar, setCreatingChar] = useState(false)

  async function loadArgo(expOverride?: string, charOverride?: string) {
    setLoading(true)
    setError(null)
    try {
      const expQ = expOverride !== undefined ? expOverride : expeditionId
      const charQ = charOverride !== undefined ? charOverride : characterId
      const params = new URLSearchParams()
      if (expQ) params.set('expedition_id', expQ)
      if (charQ) params.set('character_id', charQ)
      const qs = params.toString() ? `?${params.toString()}` : ''

      const data = await apiRequest<ArgoStateResponse>(`/api/argo/state${qs}`)
      setState(data)
      setExpeditionId(data.expedition_id)
      setCharacterId(data.character_id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar módulo Argo')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadArgo('', '')
  }, [])

  async function handleCreateCharacter(e: React.FormEvent) {
    e.preventDefault()
    if (!expeditionId || !newCharName.trim()) return
    setCreatingChar(true)
    setError(null)
    try {
      const created = await apiRequest<{ id: string }>('/api/argo/characters', {
        method: 'POST',
        body: JSON.stringify({
          expedition_id: expeditionId,
          name: newCharName.trim(),
        }),
      })
      setNewCharName('')
      setCharacterId(created.id)
      await loadArgo(expeditionId, created.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar personagem')
    } finally {
      setCreatingChar(false)
    }
  }

  const activeCharacter =
    state?.characters.find((c) => c.id === (state?.character_id || characterId)) ?? null

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div>
        <h2 style={{ margin: 0 }}>Argo</h2>
        <p style={{ margin: '4px 0 0', color: '#555', fontSize: 14 }}>
          Controle de itens, inventário por personagem, lojas com escassez, trocas e monetário.
        </p>
      </div>

      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      {state && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            padding: 12,
            borderRadius: 8,
            background: '#f5f5f5',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
              <strong>Expedição:</strong>
              <select
                value={expeditionId}
                onChange={(e) => {
                  const nextExp = e.target.value
                  setExpeditionId(nextExp)
                  setCharacterId('')
                  void loadArgo(nextExp, '')
                }}
                style={{ padding: 6 }}
              >
                {state.expeditions.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
              <strong>Personagem:</strong>
              <select
                value={characterId}
                onChange={(e) => {
                  const nextChar = e.target.value
                  setCharacterId(nextChar)
                  void loadArgo(expeditionId, nextChar)
                }}
                style={{ padding: 6 }}
              >
                {state.characters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name} ({ch.profile_name})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <form onSubmit={handleCreateCharacter} style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              value={newCharName}
              onChange={(e) => setNewCharName(e.target.value)}
              placeholder="Novo personagem nesta expedição"
              style={{ padding: 6 }}
            />
            <button type="submit" disabled={creatingChar} style={{ padding: '6px 10px' }}>
              {creatingChar ? '...' : '+ Personagem'}
            </button>
          </form>
        </div>
      )}

      {state && (
        <WalletSummaryBar
          characterName={activeCharacter?.name ?? ''}
          wallet={state.wallet}
        />
      )}

      {/* Menus do Jogador e do Mestre */}
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          onClick={() => setTab('shop')}
          style={{
            padding: '8px 14px',
            fontWeight: tab === 'shop' ? 'bold' : 'normal',
            cursor: 'pointer',
          }}
        >
          Menu de Loja
        </button>
        <button
          type="button"
          onClick={() => setTab('trades')}
          style={{
            padding: '8px 14px',
            fontWeight: tab === 'trades' ? 'bold' : 'normal',
            cursor: 'pointer',
          }}
        >
          Menu de Trocas
        </button>
        <button
          type="button"
          onClick={() => setTab('inventory')}
          style={{
            padding: '8px 14px',
            fontWeight: tab === 'inventory' ? 'bold' : 'normal',
            cursor: 'pointer',
          }}
        >
          Inventário e Anotações
        </button>
        {canManage && (
          <button
            type="button"
            onClick={() => setTab('master')}
            style={{
              padding: '8px 14px',
              fontWeight: tab === 'master' ? 'bold' : 'normal',
              cursor: 'pointer',
            }}
          >
            Controle do Mestre
          </button>
        )}
      </nav>

      {loading && !state ? (
        <p>Carregando dados do Argo...</p>
      ) : state ? (
        <>
          {tab === 'shop' && (
            <ShopMenuTab
              expeditionId={state.expedition_id}
              characterId={state.character_id}
              shops={state.shops}
              shopItems={state.shop_items}
              currencies={state.currencies}
              canManage={canManage}
              onRefresh={() => loadArgo(state.expedition_id, state.character_id)}
            />
          )}

          {tab === 'trades' && (
            <TradesMenuTab
              expeditionId={state.expedition_id}
              activeCharacterId={state.character_id}
              characters={state.characters}
              inventory={state.inventory}
              currencies={state.currencies}
              trades={state.trades}
              onRefresh={() => loadArgo(state.expedition_id, state.character_id)}
            />
          )}

          {tab === 'inventory' && (
            <InventoryAndNotesTab
              characterId={state.character_id}
              characterName={activeCharacter?.name ?? ''}
              inventory={state.inventory}
              notes={state.notes}
              onRefresh={() => loadArgo(state.expedition_id, state.character_id)}
            />
          )}

          {tab === 'master' && canManage && (
            <MasterControlTab
              expeditionId={state.expedition_id}
              characters={state.characters}
              currencies={state.currencies}
              allItems={state.all_items}
              onRefresh={() => loadArgo(state.expedition_id, state.character_id)}
            />
          )}
        </>
      ) : null}
    </div>
  )
}