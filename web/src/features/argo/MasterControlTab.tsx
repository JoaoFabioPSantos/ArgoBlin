import { useState } from 'react'
import { apiRequest } from '../../core/api/client'
import type { ArgoItem, Character, Currency } from './types'

interface MasterControlTabProps {
  expeditionId: string
  characters: Character[]
  currencies: Currency[]
  allItems: ArgoItem[]
  onRefresh: () => Promise<void>
}

export function MasterControlTab({
  expeditionId,
  characters,
  currencies,
  allItems,
  onRefresh,
}: MasterControlTabProps) {
  const [error, setError] = useState<string | null>(null)

  // Nova expedição
  const [expName, setExpName] = useState('')
  const [expDesc, setExpDesc] = useState('')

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

  async function handleCreateExpedition(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await apiRequest('/api/argo/expeditions', {
        method: 'POST',
        body: JSON.stringify({ name: expName, description: expDesc }),
      })
      setExpName('')
      setExpDesc('')
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar expedição')
    }
  }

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

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      {/* Controle Monetário Geral */}
      <section style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Controle Monetário Geral da Expedição</h3>

        {currencies.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {currencies.map((cu) => (
              <div
                key={cu.id}
                style={{
                  border: '1px solid #ccc',
                  borderRadius: 8,
                  padding: 10,
                  background: '#fff',
                  minWidth: 200,
                }}
              >
                <div>
                  <strong>{cu.symbol} {cu.code}</strong> — {cu.name}
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>
                  Teto: <strong>{cu.total_supply}</strong> · Distribuído: <strong>{cu.distributed}</strong> · Livre: <strong>{cu.remaining_supply}</strong>
                </div>
              </div>
            ))}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 12,
          }}
        >
          <form
            onSubmit={handleCreateCurrency}
            style={{
              border: '1px solid #ccc',
              borderRadius: 8,
              padding: 14,
              background: '#fafafa',
              display: 'grid',
              gap: 10,
            }}
          >
            <strong>Criar Monetário (com Teto Máximo)</strong>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                Código (ex.: PO)
                <input
                  type="text"
                  value={curCode}
                  onChange={(e) => setCurCode(e.target.value)}
                  required
                  style={{ padding: 8 }}
                />
              </label>
              <label style={{ display: 'grid', gap: 4 }}>
                Ícone / Símbolo
                <input
                  type="text"
                  value={curSymbol}
                  onChange={(e) => setCurSymbol(e.target.value)}
                  style={{ padding: 8 }}
                />
              </label>
            </div>
            <label style={{ display: 'grid', gap: 4 }}>
              Nome da moeda
              <input
                type="text"
                value={curName}
                onChange={(e) => setCurName(e.target.value)}
                placeholder="Ex.: Peças de Ouro"
                required
                style={{ padding: 8 }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Quantia máxima total
              <input
                type="number"
                min={0}
                value={curSupply}
                onChange={(e) => setCurSupply(Number(e.target.value))}
                style={{ padding: 8 }}
              />
            </label>
            <button type="submit" style={{ padding: '8px 12px' }}>
              Criar moeda
            </button>
          </form>

          <form
            onSubmit={handleDistributeCurrency}
            style={{
              border: '1px solid #ccc',
              borderRadius: 8,
              padding: 14,
              background: '#fafafa',
              display: 'grid',
              gap: 10,
            }}
          >
            <strong>Distribuir / Ajustar Saldo do Personagem</strong>
            <label style={{ display: 'grid', gap: 4 }}>
              Moeda
              <select
                value={effectiveDistCurrency}
                onChange={(e) => setDistCurrencyId(e.target.value)}
                style={{ padding: 8 }}
              >
                {currencies.map((cu) => (
                  <option key={cu.id} value={cu.id}>
                    {cu.symbol} {cu.code} (Livre: {cu.remaining_supply})
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Personagem
              <select
                value={effectiveDistChar}
                onChange={(e) => setDistCharId(e.target.value)}
                style={{ padding: 8 }}
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.profile_name})
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Valor (+ adiciona / - retira)
              <input
                type="number"
                value={distAmount}
                onChange={(e) => setDistAmount(Number(e.target.value))}
                style={{ padding: 8 }}
              />
            </label>
            <button type="submit" style={{ padding: '8px 12px' }}>
              Aplicar saldo
            </button>
          </form>
        </div>
      </section>

      {/* Controle de Inventários dos Jogadores */}
      <section style={{ display: 'grid', gap: 12, borderTop: '1px solid #ddd', paddingTop: 16 }}>
        <h3 style={{ margin: 0 }}>Controle de Inventários (Adicionar / Retirar / Transferir)</h3>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 12,
          }}
        >
          <form
            onSubmit={handleGrantItem}
            style={{
              border: '1px solid #ccc',
              borderRadius: 8,
              padding: 14,
              background: '#fafafa',
              display: 'grid',
              gap: 10,
            }}
          >
            <strong>Adicionar Item ao Personagem</strong>
            <label style={{ display: 'grid', gap: 4 }}>
              Personagem
              <select
                value={effectiveGrantChar}
                onChange={(e) => setGrantCharId(e.target.value)}
                style={{ padding: 8 }}
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.profile_name})
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Nome do item
              <input
                type="text"
                value={grantName}
                onChange={(e) => setGrantName(e.target.value)}
                required
                style={{ padding: 8 }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Descrição física
              <input
                type="text"
                value={grantPhys}
                onChange={(e) => setGrantPhys(e.target.value)}
                style={{ padding: 8 }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Descrição de jogo
              <input
                type="text"
                value={grantGame}
                onChange={(e) => setGrantGame(e.target.value)}
                style={{ padding: 8 }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Quantidade
              <input
                type="number"
                min={1}
                value={grantQty}
                onChange={(e) => setGrantQty(Number(e.target.value))}
                style={{ padding: 8 }}
              />
            </label>
            <button type="submit" style={{ padding: '8px 12px' }}>
              Entregar item
            </button>
          </form>

          <div
            style={{
              border: '1px solid #ccc',
              borderRadius: 8,
              padding: 14,
              background: '#fafafa',
              display: 'grid',
              gap: 10,
              alignContent: 'start',
            }}
          >
            <strong>Retirar ou Transferir Item Entre Personagens</strong>
            <label style={{ display: 'grid', gap: 4 }}>
              Item atual de personagem
              <select
                value={effectiveItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                style={{ padding: 8 }}
              >
                {playerItems.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name} — {it.owner_character_name} (Qtd: {it.quantity})
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 4 }}>
              Quantidade
              <input
                type="number"
                min={1}
                value={actionQty}
                onChange={(e) => setActionQty(Number(e.target.value))}
                style={{ padding: 8 }}
              />
            </label>

            <label style={{ display: 'grid', gap: 4 }}>
              Transferir para personagem
              <select
                value={effectiveTransferChar}
                onChange={(e) => setTransferTargetCharId(e.target.value)}
                style={{ padding: 8 }}
              >
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.profile_name})
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                disabled={!effectiveItemId}
                onClick={() => void handleTransferItem()}
                style={{ padding: '8px 12px', cursor: 'pointer', flex: 1 }}
              >
                Transferir
              </button>
              <button
                type="button"
                disabled={!effectiveItemId}
                onClick={() => void handleRevokeItem()}
                style={{ padding: '8px 12px', color: 'crimson', cursor: 'pointer', flex: 1 }}
              >
                Retirar item
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Nova Expedição */}
      <section style={{ borderTop: '1px solid #ddd', paddingTop: 16 }}>
        <form
          onSubmit={handleCreateExpedition}
          style={{
            border: '1px solid #ccc',
            borderRadius: 8,
            padding: 14,
            background: '#fafafa',
            display: 'grid',
            gap: 10,
            maxWidth: 480,
          }}
        >
          <strong>Criar Nova Expedição</strong>
          <label style={{ display: 'grid', gap: 4 }}>
            Nome da expedição
            <input
              type="text"
              value={expName}
              onChange={(e) => setExpName(e.target.value)}
              placeholder="Ex.: Travessia das Cinzas"
              required
              style={{ padding: 8 }}
            />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Descrição
            <input
              type="text"
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              style={{ padding: 8 }}
            />
          </label>
          <button type="submit" style={{ padding: '8px 12px', justifySelf: 'start' }}>
            Criar expedição
          </button>
        </form>
      </section>
    </div>
  )
}