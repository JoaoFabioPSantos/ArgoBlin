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
  const [selectedShopId, setSelectedShopId] = useState<string>('')
  const [buyQuantities, setBuyQuantities] = useState<Record<string, number>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Formulário do Mestre: criar loja
  const [shopName, setShopName] = useState('')
  const [shopDesc, setShopDesc] = useState('')
  const [creatingShop, setCreatingShop] = useState(false)

  // Formulário do Mestre: adicionar item à loja (com foto opcional)
  const [targetShopId, setTargetShopId] = useState('')
  const [itemName, setItemName] = useState('')
  const [physicalDesc, setPhysicalDesc] = useState('')
  const [gameDesc, setGameDesc] = useState('')
  const [itemQty, setItemQty] = useState(1)
  const [priceCurrencyId, setPriceCurrencyId] = useState('')
  const [priceAmount, setPriceAmount] = useState(0)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [addingItem, setAddingItem] = useState(false)

  const activeShopFilter = selectedShopId || shops[0]?.id || ''
  const visibleItems = activeShopFilter
    ? shopItems.filter((it) => it.shop_id === activeShopFilter)
    : shopItems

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
          description: shopDesc,
        }),
      })
      setShopName('')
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
    <div style={{ display: 'grid', gap: 18 }}>
      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      {/* Seletor de Lojas */}
      <section style={{ display: 'grid', gap: 10 }}>
        <h3 style={{ margin: 0 }}>Lojas da Expedição</h3>
        {shops.length === 0 ? (
          <p style={{ color: '#666', margin: 0 }}>Nenhuma loja aberta ainda.</p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {shops.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedShopId(s.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 6,
                  border: activeShopFilter === s.id ? '2px solid #222' : '1px solid #ccc',
                  background: activeShopFilter === s.id ? '#f2f2f2' : '#fff',
                  fontWeight: activeShopFilter === s.id ? 'bold' : 'normal',
                  cursor: 'pointer',
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Vitrine com escassez */}
      <section style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Itens à Venda (Estoque / Escassez)</h3>
        {visibleItems.length === 0 ? (
          <p style={{ color: '#666', margin: 0 }}>
            Nenhum item disponível nesta loja no momento.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 12,
            }}
          >
            {visibleItems.map((item) => {
              const qtyInput = buyQuantities[item.id] ?? 1
              return (
                <div
                  key={item.id}
                  style={{
                    border: '1px solid #ccc',
                    borderRadius: 8,
                    padding: 12,
                    background: '#fff',
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  {item.has_image && (
                    <img
                      src={`${getApiBaseUrl()}/api/argo/items/${item.id}/image`}
                      alt={item.name}
                      style={{
                        width: '100%',
                        height: 150,
                        objectFit: 'cover',
                        borderRadius: 6,
                      }}
                    />
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{item.name}</strong>
                    <span style={{ fontSize: 12, color: '#444' }}>
                      Restam: <strong>{item.quantity}</strong>
                    </span>
                  </div>

                  {item.physical_desc && (
                    <div style={{ fontSize: 13, color: '#444' }}>
                      <strong>Física:</strong> {item.physical_desc}
                    </div>
                  )}

                  {item.game_desc && (
                    <div style={{ fontSize: 13, color: '#222' }}>
                      <strong>Jogo:</strong> {item.game_desc}
                    </div>
                  )}

                  <div style={{ fontSize: 13 }}>
                    <strong>Preço:</strong>{' '}
                    {item.price_amount > 0
                      ? `${item.price_amount} ${item.price_symbol} (${item.price_currency_code})`
                      : 'Grátis / Sem custo'}
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                    <input
                      type="number"
                      min={1}
                      max={item.quantity}
                      value={qtyInput}
                      onChange={(e) =>
                        setBuyQuantities((prev) => ({
                          ...prev,
                          [item.id]: Number(e.target.value),
                        }))
                      }
                      style={{ width: 64, padding: 6 }}
                    />
                    <button
                      type="button"
                      disabled={busyId === item.id || !characterId}
                      onClick={() => void handleBuy(item)}
                      style={{ padding: '6px 12px', cursor: 'pointer', flex: 1 }}
                    >
                      {busyId === item.id ? 'Comprando...' : 'Comprar'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Painel do Mestre: Criar Loja & Adicionar Item */}
      {canManage && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 14,
            borderTop: '1px solid #ddd',
            paddingTop: 16,
          }}
        >
          <form
            onSubmit={handleCreateShop}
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
            <strong>Mestre: Nova Loja</strong>
            <label style={{ display: 'grid', gap: 4 }}>
              Nome da loja
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Ex.: Ferraria do Corvo"
                required
                style={{ padding: 8 }}
              />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>
              Descrição
              <input
                type="text"
                value={shopDesc}
                onChange={(e) => setShopDesc(e.target.value)}
                style={{ padding: 8 }}
              />
            </label>
            <button type="submit" disabled={creatingShop} style={{ padding: '8px 12px' }}>
              {creatingShop ? 'Criando...' : 'Criar loja'}
            </button>
          </form>

          <form
            onSubmit={handleAddItem}
            style={{
              border: '1px solid #ccc',
              borderRadius: 8,
              padding: 14,
              background: '#fafafa',
              display: 'grid',
              gap: 10,
            }}
          >
            <strong>Mestre: Adicionar Item à Loja</strong>

            <label style={{ display: 'grid', gap: 4 }}>
              Loja destino
              <select
                value={targetShopId || activeShopFilter}
                onChange={(e) => setTargetShopId(e.target.value)}
                style={{ padding: 8 }}
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 4 }}>
              Nome do item
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
                style={{ padding: 8 }}
              />
            </label>

            <label style={{ display: 'grid', gap: 4 }}>
              Descrição física
              <textarea
                rows={2}
                value={physicalDesc}
                onChange={(e) => setPhysicalDesc(e.target.value)}
                style={{ padding: 8 }}
              />
            </label>

            <label style={{ display: 'grid', gap: 4 }}>
              Descrição de jogo
              <textarea
                rows={2}
                value={gameDesc}
                onChange={(e) => setGameDesc(e.target.value)}
                style={{ padding: 8 }}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={{ display: 'grid', gap: 4 }}>
                Quantidade (estoque)
                <input
                  type="number"
                  min={1}
                  value={itemQty}
                  onChange={(e) => setItemQty(Number(e.target.value))}
                  style={{ padding: 8 }}
                />
              </label>

              <label style={{ display: 'grid', gap: 4 }}>
                Preço
                <input
                  type="number"
                  min={0}
                  value={priceAmount}
                  onChange={(e) => setPriceAmount(Number(e.target.value))}
                  style={{ padding: 8 }}
                />
              </label>
            </div>

            <label style={{ display: 'grid', gap: 4 }}>
              Moeda do preço
              <select
                value={priceCurrencyId}
                onChange={(e) => setPriceCurrencyId(e.target.value)}
                style={{ padding: 8 }}
              >
                <option value="">Sem moeda / Grátis</option>
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.symbol} {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 4 }}>
              Foto do item (opcional)
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <button type="submit" disabled={addingItem} style={{ padding: '8px 12px' }}>
              {addingItem ? 'Salvando...' : 'Adicionar item à loja'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}