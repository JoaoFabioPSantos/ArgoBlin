import { useState } from 'react'
import { apiRequest, getApiBaseUrl, getStoredProfileId } from '../../core/api/client'
import type { ArgoItem, Currency, Shop } from './types'

interface ShopMenuTabProps {
  expeditionId: string
  characterId: string
  shops: Shop[]
  shopItems: ArgoItem[]
  currencies: Currency[]
  canManage: boolean
  onRefresh: () => Promise<void>
}

export function ShopMenuTab({
  expeditionId,
  characterId,
  shops,
  shopItems,
  currencies,
  canManage,
  onRefresh,
}: ShopMenuTabProps) {
  const availableShops = canManage ? shops : shops.filter((s) => s.is_active !== false)

  const [selectedShopId, setSelectedShopId] = useState<string>('')
  const [buyQuantities, setBuyQuantities] = useState<Record<string, number>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Mestre: criar loja com NPC responsável
  const [shopName, setShopName] = useState('')
  const [npcName, setNpcName] = useState('')
  const [shopDesc, setShopDesc] = useState('')
  const [creatingShop, setCreatingShop] = useState(false)

  // Mestre: adicionar item à loja com campos definidos
  const [targetShopId, setTargetShopId] = useState('')
  const [itemName, setItemName] = useState('')
  const [physicalDesc, setPhysicalDesc] = useState('')
  const [gameDesc, setGameDesc] = useState('')
  const [itemQty, setItemQty] = useState(1)
  const [priceCurrencyId, setPriceCurrencyId] = useState('')
  const [priceAmount, setPriceAmount] = useState(0)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [addingItem, setAddingItem] = useState(false)

  const activeShopFilter = selectedShopId || availableShops[0]?.id || ''
  const activeShop = availableShops.find((s) => s.id === activeShopFilter) ?? null
  const isShopDisabled = activeShop ? activeShop.is_active === false : false

  const visibleItems = activeShopFilter
    ? shopItems.filter((it) => it.shop_id === activeShopFilter)
    : shopItems

  async function handleToggleShop(shop: Shop) {
    const nextOpen = !shop.is_open
    setBusyId(shop.id)
    setError(null)
    try {
        await apiRequest(`/api/argo/shops/${shop.id}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ is_open: nextOpen }),
        })
        await onRefresh()
    } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao alterar status da loja')
    } finally {
        setBusyId(null)
    }
    }

  async function handleBuy(item: ArgoItem) {
    if (!characterId) {
      setError('Selecione ou crie um personagem primeiro.')
      return
    }
    const qty = Math.max(1, Number(buyQuantities[item.id] ?? 1))
    setBusyId(item.id)
    setError(null)
    try {
      await apiRequest(`/api/argo/shop-items/${item.id}/buy`, {
        method: 'POST',
        body: JSON.stringify({
          character_id: characterId,
          quantity: qty,
        }),
      })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao comprar item')
    } finally {
      setBusyId(null)
    }
  }

  async function handleCreateShop(e: React.FormEvent) {
    e.preventDefault()
    setCreatingShop(true)
    setError(null)
    try {
      const created = await apiRequest<{ id: string }>('/api/argo/shops', {
        method: 'POST',
        body: JSON.stringify({
          expedition_id: expeditionId,
          name: shopName,
          npc_name: npcName,
          description: shopDesc,
        }),
      })
      setShopName('')
      setNpcName('')
      setShopDesc('')
      setSelectedShopId(created.id)
      setTargetShopId(created.id)
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar loja')
    } finally {
      setCreatingShop(false)
    }
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault()
    const effectiveShopId = targetShopId || activeShopFilter
    if (!effectiveShopId) {
      setError('Crie ou selecione uma loja para adicionar o item.')
      return
    }
    setAddingItem(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('name', itemName)
      fd.append('physical_desc', physicalDesc)
      fd.append('game_desc', gameDesc)
      fd.append('quantity', String(Math.max(1, itemQty)))
      fd.append('price_amount', String(Math.max(0, priceAmount)))
      if (priceCurrencyId) {
        fd.append('price_currency_id', priceCurrencyId)
      }
      if (imageFile) {
        fd.append('image', imageFile)
      }

      const headers: Record<string, string> = {}
      const profileId = getStoredProfileId()
      if (profileId) {
        headers['X-Profile-ID'] = profileId
      }

      const res = await fetch(`${getApiBaseUrl()}/api/argo/shops/${effectiveShopId}/items`, {
        method: 'POST',
        headers,
        body: fd,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Erro HTTP ${res.status}`)
      }

      setItemName('')
      setPhysicalDesc('')
      setGameDesc('')
      setItemQty(1)
      setPriceAmount(0)
      setImageFile(null)
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar item à loja')
    } finally {
      setAddingItem(false)
    }
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {error && <p className="error-text">{error}</p>}

      {/* Lojas da Expedição */}
      <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ margin: 0 }}>Lojas da Expedição</h3>
          {canManage && activeShop && (
            <button
              type="button"
              disabled={busyId === activeShop.id}
              onClick={() => void handleToggleShop(activeShop)}
              className={`argo-toggle-btn ${activeShop.is_active === false ? 'disabled' : 'enabled'}`}
            >
              <span>{activeShop.is_active === false ? 'Loja Desabilitada' : 'Loja Ativa'}</span>
              <strong>{activeShop.is_active === false ? 'OFF' : 'ON'}</strong>
            </button>
          )}
        </div>

        {availableShops.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Nenhuma loja disponível nesta expedição no momento.
          </p>
        ) : (
          <div className="argo-expedition-grid">
            {availableShops.map((s) => {
              const isSelected = activeShopFilter === s.id
              const disabled = s.is_active === false
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedShopId(s.id)}
                  className={`argo-shop-card ${isSelected ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong>{s.name}</strong>
                      <span className={disabled ? 'hb-pill-pending' : 'hb-pill-approved'}>
                        {disabled ? 'Desabilitada' : 'Aberta'}
                      </span>
                    </div>
                    {s.npc_name && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--gold)', marginTop: 4 }}>
                        NPC: {s.npc_name}
                      </div>
                    )}
                    {s.description && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {s.description}
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Vitrine de Itens */}
      <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ margin: 0 }}>
            {activeShop ? `Vitrine — ${activeShop.name}` : 'Itens à Venda'}
          </h3>
          {activeShop?.npc_name && (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Responsável: <strong style={{ color: 'var(--gold)' }}>{activeShop.npc_name}</strong>
            </span>
          )}
        </div>

        {visibleItems.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Nenhum item cadastrado nesta loja no momento.
          </p>
        ) : (
          <div className="argo-item-grid">
            {visibleItems.map((item) => {
              const qtyInput = buyQuantities[item.id] ?? 1
              const outOfStock = item.quantity <= 0 || isShopDisabled
              return (
                <div key={item.id} className="argo-item-card">
                  {item.has_image && (
                    <img
                      src={`${getApiBaseUrl()}/api/argo/items/${item.id}/image`}
                      alt={item.name}
                      style={{
                        width: '100%',
                        height: 145,
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    />
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{item.name}</strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Estoque: <strong style={{ color: item.quantity > 0 ? 'var(--accent)' : 'var(--warning)' }}>{item.quantity}</strong>
                    </span>
                  </div>

                  {item.physical_desc && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>Física:</strong> {item.physical_desc}
                    </div>
                  )}

                  {item.game_desc && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      <strong>Jogo:</strong> {item.game_desc}
                    </div>
                  )}

                  <div style={{ fontSize: '0.86rem' }}>
                    <strong>Preço:</strong>{' '}
                    {item.price_amount > 0 ? (
                      <span className="gold-value">
                        {item.price_amount} {item.price_symbol} ({item.price_currency_code})
                      </span>
                    ) : (
                      <span style={{ color: 'var(--accent)' }}>Grátis</span>
                    )}
                  </div>

                  {!canManage && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                      <input
                        type="number"
                        className="input-control"
                        min={1}
                        max={Math.max(1, item.quantity)}
                        disabled={outOfStock}
                        value={qtyInput}
                        onChange={(e) =>
                          setBuyQuantities((prev) => ({
                            ...prev,
                            [item.id]: Number(e.target.value),
                          }))
                        }
                        style={{ width: 72, padding: '6px 8px' }}
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ flex: 1, padding: '7px 12px' }}
                        disabled={busyId === item.id || !characterId || outOfStock}
                        onClick={() => void handleBuy(item)}
                      >
                        {busyId === item.id
                          ? 'Comprando...'
                          : isShopDisabled
                            ? 'Loja fechada'
                            : item.quantity <= 0
                              ? 'Esgotado'
                              : 'Comprar'}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Painel do Mestre: Criar Loja com NPC & Adicionar Item */}
      {canManage && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 16,
          }}
        >
          <form onSubmit={handleCreateShop} className="card-panel" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
            <strong>Nova Loja &amp; NPC Responsável</strong>

            <label className="form-field">
              Nome da loja
              <input
                type="text"
                className="input-control"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Ex.: Ferraria do Corvo"
                required
              />
            </label>

            <label className="form-field">
              NPC Responsável
              <input
                type="text"
                className="input-control"
                value={npcName}
                onChange={(e) => setNpcName(e.target.value)}
                placeholder="Ex.: Mestre Gorr"
                required
              />
            </label>

            <label className="form-field">
              Descrição da loja
              <input
                type="text"
                className="input-control"
                value={shopDesc}
                onChange={(e) => setShopDesc(e.target.value)}
                placeholder="Ex.: Armas forjadas, elixires e equipamentos de viagem"
              />
            </label>

            <button type="submit" disabled={creatingShop} className="btn-primary">
              {creatingShop ? 'Criando...' : 'Criar loja'}
            </button>
          </form>

          <form onSubmit={handleAddItem} className="card-panel" style={{ display: 'grid', gap: 12 }}>
            <strong>Adicionar Item à Loja</strong>

            <label className="form-field">
              Loja destino
              <select
                className="input-control"
                value={targetShopId || activeShopFilter}
                onChange={(e) => setTargetShopId(e.target.value)}
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.npc_name ? `(${s.npc_name})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              Nome do item
              <input
                type="text"
                className="input-control"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              Descrição física
              <textarea
                rows={2}
                className="input-control"
                value={physicalDesc}
                onChange={(e) => setPhysicalDesc(e.target.value)}
              />
            </label>

            <label className="form-field">
              Descrição de jogo
              <textarea
                rows={2}
                className="input-control"
                value={gameDesc}
                onChange={(e) => setGameDesc(e.target.value)}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label className="form-field">
                Quantidade (estoque)
                <input
                  type="number"
                  className="input-control"
                  min={1}
                  value={itemQty}
                  onChange={(e) => setItemQty(Number(e.target.value))}
                />
              </label>

              <label className="form-field">
                Preço
                <input
                  type="number"
                  className="input-control"
                  min={0}
                  value={priceAmount}
                  onChange={(e) => setPriceAmount(Number(e.target.value))}
                />
              </label>
            </div>

            <label className="form-field">
              Moeda do preço
              <select
                className="input-control"
                value={priceCurrencyId}
                onChange={(e) => setPriceCurrencyId(e.target.value)}
              >
                <option value="">Sem moeda / Grátis</option>
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.symbol} {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              Foto do item (opcional)
              <input
                type="file"
                className="input-control"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <button type="submit" disabled={addingItem} className="btn-primary">
              {addingItem ? 'Salvando...' : 'Adicionar item à loja'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}