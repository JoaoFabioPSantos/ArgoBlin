import { useState } from 'react'
import { apiRequest } from '../../core/api/client'
import type { ArgoItem, Character, Currency, Trade } from './types'

interface TradesMenuTabProps {
  expeditionId: string
  activeCharacterId: string
  characters: Character[]
  inventory: ArgoItem[]
  currencies: Currency[]
  trades: Trade[]
  onRefresh: () => Promise<void>
}

export function TradesMenuTab({
  expeditionId,
  activeCharacterId,
  characters,
  inventory,
  currencies,
  trades,
  onRefresh,
}: TradesMenuTabProps) {
  const otherCharacters = characters.filter((c) => c.id !== activeCharacterId)

  const [toCharacterId, setToCharacterId] = useState('')
  const [offeredItemId, setOfferedItemId] = useState('')
  const [offeredQuantity, setOfferedQuantity] = useState(1)
  const [currencyId, setCurrencyId] = useState('')
  const [currencyAmount, setCurrencyAmount] = useState(0)
  const [symbolicNote, setSymbolicNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [busyTradeId, setBusyTradeId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const selectedInventoryItem = inventory.find((it) => it.id === offeredItemId) ?? null
  const targetCharId = toCharacterId || otherCharacters[0]?.id || ''

  async function handleProposeTrade(e: React.FormEvent) {
    e.preventDefault()
    if (!activeCharacterId || !targetCharId) {
      setError('Selecione o personagem destino para a troca.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await apiRequest('/api/argo/trades', {
        method: 'POST',
        body: JSON.stringify({
          expedition_id: expeditionId,
          from_character_id: activeCharacterId,
          to_character_id: targetCharId,
          offered_item_id: offeredItemId || null,
          offered_quantity: offeredItemId ? Math.max(1, offeredQuantity) : 0,
          currency_id: currencyId || null,
          currency_amount: currencyId ? Math.max(0, currencyAmount) : 0,
          symbolic_note: symbolicNote,
        }),
      })
      setOfferedItemId('')
      setOfferedQuantity(1)
      setCurrencyId('')
      setCurrencyAmount(0)
      setSymbolicNote('')
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar proposta de troca')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRespond(tradeId: string, action: 'accept' | 'reject') {
    setBusyTradeId(tradeId)
    setError(null)
    try {
      await apiRequest(`/api/argo/trades/${tradeId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao responder troca')
    } finally {
      setBusyTradeId(null)
    }
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {error && <p className="error-text">{error}</p>}

      <form onSubmit={handleProposeTrade} className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <strong>Propor Troca</strong>

        <label className="form-field">
          Trocar com qual personagem?
          <select
            className="input-control"
            value={targetCharId}
            onChange={(e) => setToCharacterId(e.target.value)}
          >
            {otherCharacters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.profile_name})
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <label className="form-field">
            Item do seu inventário (opcional)
            <select
              className="input-control"
              value={offeredItemId}
              onChange={(e) => {
                setOfferedItemId(e.target.value)
                setOfferedQuantity(1)
              }}
            >
              <option value="">Nenhum item</option>
              {inventory.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} (disp.: {it.quantity})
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
              max={selectedInventoryItem?.quantity ?? 999}
              disabled={!offeredItemId}
              value={offeredQuantity}
              onChange={(e) => setOfferedQuantity(Number(e.target.value))}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <label className="form-field">
            Monetário (opcional)
            <select
              className="input-control"
              value={currencyId}
              onChange={(e) => setCurrencyId(e.target.value)}
            >
              <option value="">Nenhum monetário</option>
              {currencies.map((cu) => (
                <option key={cu.id} value={cu.id}>
                  {cu.symbol} {cu.code} — {cu.name}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            Valor monetário
            <input
              type="number"
              className="input-control"
              min={0}
              disabled={!currencyId}
              value={currencyAmount}
              onChange={(e) => setCurrencyAmount(Number(e.target.value))}
            />
          </label>
        </div>

        <label className="form-field">
          Valor simbólico ou observação
          <input
            type="text"
            className="input-control"
            value={symbolicNote}
            onChange={(e) => setSymbolicNote(e.target.value)}
            placeholder="Ex.: Perdeu a aposta / Dívida de honra"
          />
        </label>

        <button
          type="submit"
          className="btn-primary"
          disabled={submitting || !activeCharacterId || !targetCharId}
          style={{ justifySelf: 'start' }}
        >
          {submitting ? 'Enviando...' : 'Enviar proposta de troca'}
        </button>
      </form>

      <section className="card-panel" style={{ display: 'grid', gap: 10 }}>
        <h3 style={{ margin: 0 }}>Trocas da Expedição</h3>
        {trades.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Nenhuma troca registrada ainda.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {trades.map((tr) => {
              const canRespond = tr.status === 'pending' && tr.to_character_id === activeCharacterId
              return (
                <div key={tr.id} className="sub-panel" style={{ display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <strong>
                      {tr.from_character_name} → {tr.to_character_name}
                    </strong>
                    <span className={tr.status === 'accepted' ? 'hb-pill-approved' : 'hb-pill-pending'}>
                      {tr.status}
                    </span>
                  </div>

                  {tr.offered_item_name && (
                    <div style={{ fontSize: '0.88rem' }}>
                      Item: <strong>{tr.offered_item_name}</strong> (x{tr.offered_quantity})
                    </div>
                  )}

                  {tr.currency_amount > 0 && (
                    <div style={{ fontSize: '0.88rem' }}>
                      Monetário:{' '}
                      <strong className="gold-value">
                        {tr.currency_amount} {tr.currency_symbol} ({tr.currency_code})
                      </strong>
                    </div>
                  )}

                  {tr.symbolic_note && (
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      Simbólico: <em>{tr.symbolic_note}</em>
                    </div>
                  )}

                  {canRespond && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={busyTradeId === tr.id}
                        onClick={() => void handleRespond(tr.id, 'accept')}
                      >
                        Aceitar
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={busyTradeId === tr.id}
                        onClick={() => void handleRespond(tr.id, 'reject')}
                      >
                        Recusar
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}