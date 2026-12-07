import { useState } from 'react'
import { apiRequest } from '../../core/api/client'
import type { ArgoItem, Character, Currency } from './types'

export type MasterSectionMode = 'economy' | 'inventories'

interface MasterControlTabProps {
  mode: MasterSectionMode
  expeditionId: string
  characters: Character[]
  currencies: Currency[]
  allItems: ArgoItem[]
  onRefresh: () => Promise<void>
}

export function MasterControlTab({
  mode,
  expeditionId,
  characters,
  currencies,
  allItems,
  onRefresh,
}: MasterControlTabProps) {
  const [error, setError] = useState<string | null>(null)

  // Criar moeda com teto máximo
  const [curCode, setCurCode] = useState('')
  const [curName, setCurName] = useState('')
  const [curSymbol, setCurSymbol] = useState('◈')
  const [curSupply, setCurSupply] = useState(1000)

  // Distribuir / ajustar moeda por personagem
  const [distCurrencyId, setDistCurrencyId] = useState('')
  const [distCharId, setDistCharId] = useState('')
  const [distAmount, setDistAmount] = useState(50)

  // Adicionar item direto a um personagem
  const [grantCharId, setGrantCharId] = useState('')
  const [grantName, setGrantName] = useState('')
  const [grantPhys, setGrantPhys] = useState('')
  const [grantGame, setGrantGame] = useState('')
  const [grantQty, setGrantQty] = useState(1)

  // Retirar ou transferir item existente de personagem
  const playerItems = allItems.filter((it) => it.owner_character_id !== null)
  const [selectedItemId, setSelectedItemId] = useState('')
  const [transferTargetCharId, setTransferTargetCharId] = useState('')
  const [actionQty, setActionQty] = useState(1)

  const effectiveDistCurrency = distCurrencyId || currencies[0]?.id || ''
  const effectiveDistChar = distCharId || characters[0]?.id || ''
  const effectiveGrantChar = grantCharId || characters[0]?.id || ''
  const effectiveItemId = selectedItemId || playerItems[0]?.id || ''
  const effectiveTransferChar = transferTargetCharId || characters[0]?.id || ''

  async function handleCreateCurrency(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await apiRequest('/api/argo/currencies', {
        method: 'POST',
        body: JSON.stringify({
          expedition_id: expeditionId,
          code: curCode,
          name: curName,
          symbol: curSymbol,
          total_supply: Number(curSupply),
        }),
      })
      setCurCode('')
      setCurName('')
      setCurSupply(1000)
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar monetário')
    }
  }

  async function handleDistributeCurrency(e: React.FormEvent) {
    e.preventDefault()
    if (!effectiveDistCurrency || !effectiveDistChar) return
    setError(null)
    try {
      await apiRequest(`/api/argo/currencies/${effectiveDistCurrency}/distribute`, {
        method: 'PATCH',
        body: JSON.stringify({
          character_id: effectiveDistChar,
          amount: Number(distAmount),
        }),
      })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao distribuir monetário')
    }
  }

  async function handleGrantItem(e: React.FormEvent) {
    e.preventDefault()
    if (!effectiveGrantChar) return
    setError(null)
    try {
      await apiRequest('/api/argo/master/items/grant', {
        method: 'POST',
        body: JSON.stringify({
          expedition_id: expeditionId,
          character_id: effectiveGrantChar,
          name: grantName,
          physical_desc: grantPhys,
          game_desc: grantGame,
          quantity: Math.max(1, Number(grantQty)),
        }),
      })
      setGrantName('')
      setGrantPhys('')
      setGrantGame('')
      setGrantQty(1)
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar item')
    }
  }

  async function handleRevokeItem() {
    if (!effectiveItemId) return
    setError(null)
    try {
      await apiRequest('/api/argo/master/items/revoke', {
        method: 'POST',
        body: JSON.stringify({
          item_id: effectiveItemId,
          quantity: Math.max(1, Number(actionQty)),
        }),
      })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao retirar item')
    }
  }

  async function handleTransferItem() {
    if (!effectiveItemId || !effectiveTransferChar) return
    setError(null)
    try {
      await apiRequest('/api/argo/master/items/transfer', {
        method: 'POST',
        body: JSON.stringify({
          item_id: effectiveItemId,
          target_character_id: effectiveTransferChar,
          quantity: Math.max(1, Number(actionQty)),
        }),
      })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao transferir item')
    }
  }

  if (mode === 'economy') {
    return (
      <div style={{ display: 'grid', gap: 18 }}>
        {error && <p className="error-text">{error}</p>}

        <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
          <h3 style={{ margin: 0 }}>Painel de Controle Monetário da Expedição</h3>

          {currencies.length > 0 && (
            <div className="argo-expedition-grid">
              {currencies.map((cu) => (
                <div key={cu.id} className="sub-panel" style={{ display: 'grid', gap: 4 }}>
                  <div>
                    <strong className="gold-value">
                      {cu.symbol} {cu.code}
                    </strong>{' '}
                    — {cu.name}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Teto: <strong>{cu.total_supply}</strong> · Distribuído: <strong>{cu.distributed}</strong> · Livre: <strong style={{ color: 'var(--accent)' }}>{cu.remaining_supply}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 14 }}>
            <form onSubmit={handleCreateCurrency} className="sub-panel" style={{ display: 'grid', gap: 10 }}>
              <strong>Criar Moeda e Quantidade Máxima</strong>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <label className="form-field">
                  Código (ex.: PO)
                  <input
                    type="text"
                    className="input-control"
                    value={curCode}
                    onChange={(e) => setCurCode(e.target.value)}
                    required
                  />
                </label>
                <label className="form-field">
                  Símbolo
                  <input
                    type="text"
                    className="input-control"
                    value={curSymbol}
                    onChange={(e) => setCurSymbol(e.target.value)}
                  />
                </label>
              </div>
              <label className="form-field">
                Nome da moeda
                <input
                  type="text"
                  className="input-control"
                  value={curName}
                  onChange={(e) => setCurName(e.target.value)}
                  placeholder="Ex.: Peças de Ouro"
                  required
                />
              </label>
              <label className="form-field">
                Quantia máxima total
                <input
                  type="number"
                  className="input-control"
                  min={0}
                  value={curSupply}
                  onChange={(e) => setCurSupply(Number(e.target.value))}
                />
              </label>
              <button type="submit" className="btn-primary">
                Criar moeda
              </button>
            </form>

            <form onSubmit={handleDistributeCurrency} className="sub-panel" style={{ display: 'grid', gap: 10 }}>
              <strong>Atribuir / Ajustar Valor por Personagem</strong>
              <label className="form-field">
                Moeda
                <select
                  className="input-control"
                  value={effectiveDistCurrency}
                  onChange={(e) => setDistCurrencyId(e.target.value)}
                >
                  {currencies.map((cu) => (
                    <option key={cu.id} value={cu.id}>
                      {cu.symbol} {cu.code} (Livre: {cu.remaining_supply})
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Personagem da campanha
                <select
                  className="input-control"
                  value={effectiveDistChar}
                  onChange={(e) => setDistCharId(e.target.value)}
                >
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.profile_name})
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Valor (+ atribui / - remove)
                <input
                  type="number"
                  className="input-control"
                  value={distAmount}
                  onChange={(e) => setDistAmount(Number(e.target.value))}
                />
              </label>
              <button type="submit" className="btn-primary">
                Atribuir valor
              </button>
            </form>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {error && <p className="error-text">{error}</p>}

      {/* Inventário completo dos jogadores em cards/lista por personagem */}
      <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Inventário Completo dos Jogadores</h3>

        {characters.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Nenhum personagem cadastrado nesta expedição.
          </p>
        ) : (
          <div className="argo-item-grid">
            {characters.map((ch) => {
              const charItems = playerItems.filter((it) => it.owner_character_id === ch.id)
              return (
                <div key={ch.id} className="sub-panel" style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong>{ch.name}</strong>
                    <span className="role-badge">{ch.profile_name}</span>
                  </div>

                  {charItems.length === 0 ? (
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Inventário vazio.
                    </span>
                  ) : (
                    <div style={{ display: 'grid', gap: 6 }}>
                      {charItems.map((it) => (
                        <div
                          key={it.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                            fontSize: '0.86rem',
                          }}
                        >
                          <span>{it.name}</span>
                          <strong className="gold-value">x{it.quantity}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Ações de entrega, transferência e retirada */}
      <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Administrar Itens dos Personagens</h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 14 }}>
          <form onSubmit={handleGrantItem} className="sub-panel" style={{ display: 'grid', gap: 10 }}>
            <strong>Entregar Item ao Personagem</strong>
            <label className="form-field">
              Personagem
              <select
                className="input-control"
                value={effectiveGrantChar}
                onChange={(e) => setGrantCharId(e.target.value)}
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.profile_name})
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              Nome do item
              <input
                type="text"
                className="input-control"
                value={grantName}
                onChange={(e) => setGrantName(e.target.value)}
                required
              />
            </label>
            <label className="form-field">
              Descrição física
              <input
                type="text"
                className="input-control"
                value={grantPhys}
                onChange={(e) => setGrantPhys(e.target.value)}
              />
            </label>
            <label className="form-field">
              Descrição de jogo
              <input
                type="text"
                className="input-control"
                value={grantGame}
                onChange={(e) => setGrantGame(e.target.value)}
              />
            </label>
            <label className="form-field">
              Quantidade
              <input
                type="number"
                className="input-control"
                min={1}
                value={grantQty}
                onChange={(e) => setGrantQty(Number(e.target.value))}
              />
            </label>
            <button type="submit" className="btn-primary">
              Entregar item
            </button>
          </form>

          <div className="sub-panel" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
            <strong>Transferir ou Retirar Item</strong>
            <label className="form-field">
              Item atual de personagem
              <select
                className="input-control"
                value={effectiveItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
              >
                {playerItems.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name} — {it.owner_character_name} (Qtd: {it.quantity})
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              Quantidade
              <input
                type="number"
                className="input-control"
                min={1}
                value={actionQty}
                onChange={(e) => setActionQty(Number(e.target.value))}
              />
            </label>

            <label className="form-field">
              Transferir para personagem
              <select
                className="input-control"
                value={effectiveTransferChar}
                onChange={(e) => setTransferTargetCharId(e.target.value)}
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.profile_name})
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={!effectiveItemId}
                onClick={() => void handleTransferItem()}
                style={{ flex: 1 }}
              >
                Transferir
              </button>
              <button
                type="button"
                className="btn-danger"
                disabled={!effectiveItemId}
                onClick={() => void handleRevokeItem()}
                style={{ flex: 1 }}
              >
                Retirar item
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}