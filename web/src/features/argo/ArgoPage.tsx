import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../core/api/client'
import type { ActiveProfile } from '../../core/auth/ProfileGate'
import { InventoryAndNotesTab } from './InventoryAndNotesTab'
import { MasterControlTab, type MasterSectionMode } from './MasterControlTab'
import { ShopMenuTab } from './ShopMenuTab'
import { TradesMenuTab } from './TradesMenuTab'
import type { ArgoStateResponse } from './types'
import { WalletSummaryBar } from './WalletSummaryBar'

interface ArgoPageProps {
  profile: ActiveProfile
  permissions: string[]
}

type PlayerTab = 'shop' | 'trades' | 'inventory'
type MasterTab = 'shop' | 'economy' | 'inventories'

export function ArgoPage({ profile, permissions }: ArgoPageProps) {
  const canManage =
    permissions.includes('argo.manage_items') || permissions.includes('argo.manage_all')

  const [expeditionId, setExpeditionId] = useState('')
  const [characterId, setCharacterId] = useState('')
  const [playerTab, setPlayerTab] = useState<PlayerTab>('shop')
  const [masterTab, setMasterTab] = useState<MasterTab>('shop')
  const [state, setState] = useState<ArgoStateResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Criar personagem para o jogador na expedição atual
  const [newCharName, setNewCharName] = useState('')
  const [creatingChar, setCreatingChar] = useState(false)

  // Criar nova expedição (Mestre)
  const [expName, setExpName] = useState('')
  const [expDesc, setExpDesc] = useState('')
  const [creatingExp, setCreatingExp] = useState(false)

  const myCharacters = useMemo(() => {
    if (!state) return []
    if (Array.isArray(state.my_characters)) {
      return state.my_characters
    }
    return state.characters.filter((c) => c.profile_id === profile.id)
  }, [state, profile.id])

  const effectiveCharacterId = useMemo(() => {
    if (!state) return ''
    if (canManage) {
      return characterId || state.character_id || ''
    }
    const desired = characterId || state.character_id
    if (desired && myCharacters.some((c) => c.id === desired)) {
      return desired
    }
    return myCharacters[0]?.id ?? ''
  }, [state, canManage, characterId, myCharacters])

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

      if (!canManage) {
        const owned = Array.isArray(data.my_characters)
          ? data.my_characters
          : data.characters.filter((c) => c.profile_id === profile.id)
        const validChar =
          owned.find((c) => c.id === (charQ || data.character_id))?.id ?? owned[0]?.id ?? ''
        setCharacterId(validChar)
      } else {
        setCharacterId(data.character_id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar módulo Argo')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadArgo('', '')
  }, [profile.id])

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

  async function handleCreateExpedition(e: React.FormEvent) {
    e.preventDefault()
    if (!expName.trim()) return
    setCreatingExp(true)
    setError(null)
    try {
      const created = await apiRequest<{ id: string }>('/api/argo/expeditions', {
        method: 'POST',
        body: JSON.stringify({ name: expName.trim(), description: expDesc.trim() }),
      })
      setExpName('')
      setExpDesc('')
      setExpeditionId(created.id)
      setCharacterId('')
      await loadArgo(created.id, '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar expedição')
    } finally {
      setCreatingExp(false)
    }
  }

  const activeCharacter =
    (canManage ? state?.characters : myCharacters)?.find(
      (c) => c.id === effectiveCharacterId
    ) ?? null

  const visibleRoster = canManage ? state?.characters ?? [] : myCharacters

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Argo</h2>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {canManage
            ? 'Painel do Mestre: expedições, lojas com NPC, controle monetário e inventários dos jogadores.'
            : 'Expedição, seus personagens, lojas, trocas entre jogadores e anotações pessoais.'}
        </p>
      </div>

      {error && <p className="error-text">{error}</p>}

      {state && (
        <>
          {/* Cards de Expedições + Personagens */}
          <section className="card-panel" style={{ display: 'grid', gap: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <h3 style={{ margin: 0 }}>Expedições</h3>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Clique em um card para selecionar a expedição
              </span>
            </div>

            <div className="argo-expedition-grid">
              {state.expeditions.map((exp) => {
                const isSelected = exp.id === expeditionId
                return (
                  <button
                    key={exp.id}
                    type="button"
                    className={`argo-exp-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      setExpeditionId(exp.id)
                      setCharacterId('')
                      void loadArgo(exp.id, '')
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <strong>{exp.name}</strong>
                      {isSelected && <span className="hb-pill-approved">Ativa</span>}
                    </div>
                    {exp.description && (
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {exp.description}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Personagens do jogador (ou todos na visão do Mestre) */}
            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 12,
                display: 'grid',
                gap: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                  }}
                >
                  {canManage
                    ? `PLAYERS NA EXPEDIÇÃO (${visibleRoster.length})`
                    : `MEUS PERSONAGENS (${visibleRoster.length})`}
                </span>

                {!canManage && (
                  <form
                    onSubmit={handleCreateCharacter}
                    style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
                  >
                    <input
                      type="text"
                      className="input-control"
                      style={{ width: 'auto', minWidth: 180, padding: '6px 10px' }}
                      value={newCharName}
                      onChange={(e) => setNewCharName(e.target.value)}
                      placeholder="Novo personagem"
                    />
                    <button
                      type="submit"
                      disabled={creatingChar}
                      className="btn-secondary"
                      style={{ padding: '6px 12px' }}
                    >
                      {creatingChar ? '...' : '+ Personagem'}
                    </button>
                  </form>
                )}
              </div>

              <div className="argo-players-strip">
                {visibleRoster.length === 0 ? (
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {canManage
                      ? 'Nenhum player nesta expedição ainda.'
                      : 'Você ainda não criou personagem nesta expedição.'}
                  </span>
                ) : (
                  visibleRoster.map((ch) => {
                    const isCurrent = ch.id === effectiveCharacterId
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        disabled={canManage}
                        onClick={() => {
                          if (!canManage) {
                            setCharacterId(ch.id)
                            void loadArgo(expeditionId, ch.id)
                          }
                        }}
                        className={`argo-player-chip ${isCurrent && !canManage ? 'active' : ''}`}
                      >
                        <strong>{ch.name}</strong>
                        <span style={{ color: 'var(--text-secondary)' }}>({ch.profile_name})</span>
                      </button>
                    )
                  })
                )}
              </div>
            </div>

            {canManage && (
              <form
                onSubmit={handleCreateExpedition}
                className="sub-panel"
                style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
              >
                <input
                  type="text"
                  className="input-control"
                  style={{ flex: '1 1 180px', padding: '7px 10px' }}
                  value={expName}
                  onChange={(e) => setExpName(e.target.value)}
                  placeholder="Nome de nova expedição"
                  required
                />
                <input
                  type="text"
                  className="input-control"
                  style={{ flex: '1 1 200px', padding: '7px 10px' }}
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Descrição (opcional)"
                />
                <button
                  type="submit"
                  disabled={creatingExp}
                  className="btn-primary"
                  style={{ padding: '7px 14px' }}
                >
                  {creatingExp ? 'Criando...' : '+ Nova expedição'}
                </button>
              </form>
            )}
          </section>

          {/* Barra de monetário apenas para o Jogador */}
          {!canManage && (
            <WalletSummaryBar
              characterName={activeCharacter?.name ?? ''}
              wallet={state.wallet}
            />
          )}
        </>
      )}

      {/* Menus específicos: Jogador vs Mestre */}
      {canManage ? (
        <nav className="nav-group">
          <button
            type="button"
            onClick={() => setMasterTab('shop')}
            className={`nav-btn ${masterTab === 'shop' ? 'active' : ''}`}
          >
            Menu de Loja
          </button>
          <button
            type="button"
            onClick={() => setMasterTab('economy')}
            className={`nav-btn ${masterTab === 'economy' ? 'active' : ''}`}
          >
            Controle Monetário
          </button>
          <button
            type="button"
            onClick={() => setMasterTab('inventories')}
            className={`nav-btn ${masterTab === 'inventories' ? 'active' : ''}`}
          >
            Inventários dos Jogadores
          </button>
        </nav>
      ) : (
        <nav className="nav-group">
          <button
            type="button"
            onClick={() => setPlayerTab('shop')}
            className={`nav-btn ${playerTab === 'shop' ? 'active' : ''}`}
          >
            Loja
          </button>
          <button
            type="button"
            onClick={() => setPlayerTab('trades')}
            className={`nav-btn ${playerTab === 'trades' ? 'active' : ''}`}
          >
            Trocas
          </button>
          <button
            type="button"
            onClick={() => setPlayerTab('inventory')}
            className={`nav-btn ${playerTab === 'inventory' ? 'active' : ''}`}
          >
            Inventário e Anotações
          </button>
        </nav>
      )}

      {loading && !state ? (
        <p style={{ color: 'var(--text-secondary)' }}>Carregando dados do Argo...</p>
      ) : state ? (
        canManage ? (
          <>
            {masterTab === 'shop' && (
              <ShopMenuTab
                expeditionId={state.expedition_id}
                characterId={effectiveCharacterId}
                shops={state.shops}
                shopItems={state.shop_items}
                currencies={state.currencies}
                canManage={true}
                onRefresh={() => loadArgo(state.expedition_id, effectiveCharacterId)}
              />
            )}
            {(masterTab === 'economy' || masterTab === 'inventories') && (
              <MasterControlTab
                mode={masterTab as MasterSectionMode}
                expeditionId={state.expedition_id}
                characters={state.characters}
                currencies={state.currencies}
                allItems={state.all_items}
                onRefresh={() => loadArgo(state.expedition_id, effectiveCharacterId)}
              />
            )}
          </>
        ) : (
          <>
            {playerTab === 'shop' && (
              <ShopMenuTab
                expeditionId={state.expedition_id}
                characterId={effectiveCharacterId}
                shops={state.shops}
                shopItems={state.shop_items}
                currencies={state.currencies}
                canManage={false}
                onRefresh={() => loadArgo(state.expedition_id, effectiveCharacterId)}
              />
            )}

            {playerTab === 'trades' && (
              <TradesMenuTab
                expeditionId={state.expedition_id}
                activeCharacterId={effectiveCharacterId}
                characters={state.characters}
                inventory={state.inventory}
                currencies={state.currencies}
                trades={state.trades}
                onRefresh={() => loadArgo(state.expedition_id, effectiveCharacterId)}
              />
            )}

            {playerTab === 'inventory' && (
              <InventoryAndNotesTab
                characterId={effectiveCharacterId}
                characterName={activeCharacter?.name ?? ''}
                inventory={state.inventory}
                notes={state.notes}
                onRefresh={() => loadArgo(state.expedition_id, effectiveCharacterId)}
              />
            )}
          </>
        )
      ) : null}
    </div>
  )
}