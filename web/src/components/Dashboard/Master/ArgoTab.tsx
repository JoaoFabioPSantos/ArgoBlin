import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Plus, ShoppingBag, Eye, EyeOff, ArrowLeft, User, Store, 
  Trash2, Search, Tag, Check, X, Save, DollarSign 
} from 'lucide-react';

// === INTERFACES ===
interface ShopMock {
  id: number;
  name: string;
  type: string;
  isOpen: boolean;
  itemsCount: number;
  vendorName: string;
  inventory: ShopInventoryItem[];
}

interface ShopInventoryItem {
  globalItemId: number;
  name: string;
  type: string;
  customPrice: number;
}

// Simulando o banco de dados global de itens já registrados no sistema (ItemsTab)
interface GlobalItemMock {
  id: number;
  name: string;
  type: string;
  basePrice: number;
}

interface ArgoTabProps {
  shops: ShopMock[];
  onToggleShopStatus: (shopId: number) => void;
  onUpdateShops?: (updatedShops: ShopMock[]) => void; // Callback opcional para refletir no estado pai
}

const GLOBAL_ITEMS_DATABASE: GlobalItemMock[] = [
  { id: 1, name: "Espada de Aço Flamígero", type: "Arma", basePrice: 450 },
  { id: 2, name: "Escudo do Baluarte", type: "Armadura", basePrice: 200 },
  { id: 3, name: "Poção de Cura Maior", type: "Consumível", basePrice: 50 },
  { id: 4, name: "Anel da Perspicácia", type: "Acessório", basePrice: 300 },
  { id: 5, name: "Capa de Camuflagem Goblin", type: "Armadura", basePrice: 150 }
];

export default function ArgoTab({ shops: initialShops, onToggleShopStatus }: ArgoTabProps) {
  // Estado local para gerenciar as modificações das lojas nesta aba
  const [shops, setShops] = useState<ShopMock[]>(
    initialShops.map(shop => ({
      ...shop,
      vendorName: shop.vendorName || "Vendedor Desconhecido",
      inventory: shop.inventory || []
    }))
  );

  // Controle de Navegação Interna: null = lista de lojas | number = ID da loja sendo gerenciada
  const [activeShopId, setActiveShopId] = useState<number | null>(null);

  // Estados para o Modal de Vincular Item Global
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState<boolean>(false);
  const [selectedGlobalItemId, setSelectedGlobalItemId] = useState<number | "">("");
  const [customPriceInput, setCustomPriceInput] = useState<number>(0);

  // Encontra a loja ativa se houver uma selecionada
  const activeShop = shops.find(s => s.id === activeShopId);

  // 1. Ações de Gerenciamento da Loja Ativa
  const handleUpdateShopMeta = (field: 'name' | 'vendorName', value: string) => {
    if (!activeShopId) return;
    setShops(prev => prev.map(shop => 
      shop.id === activeShopId ? { ...shop, [field]: value } : shop
    ));
  };

  const handleRemoveItemFromShop = (globalItemId: number) => {
    if (!activeShopId) return;
    setShops(prev => prev.map(shop => {
      if (shop.id === activeShopId) {
        const updatedInventory = shop.inventory.filter(item => item.globalItemId !== globalItemId);
        return {
          ...shop,
          inventory: updatedInventory,
          itemsCount: updatedInventory.length
        };
      }
      return shop;
    }));
  };

  const handleOpenAddItemModal = () => {
    setSelectedGlobalItemId("");
    setCustomPriceInput(0);
    setIsAddItemModalOpen(true);
  };

  const handleLinkItemToShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShopId || !selectedGlobalItemId) return;

    const globalItem = GLOBAL_ITEMS_DATABASE.find(item => item.id === Number(selectedGlobalItemId));
    if (!globalItem) return;

    setShops(prev => prev.map(shop => {
      if (shop.id === activeShopId) {
        // Evita duplicados no estoque da mesma loja
        if (shop.inventory.some(i => i.globalItemId === globalItem.id)) {
          alert("Este item já está à venda nesta loja!");
          return shop;
        }

        const newItem: ShopInventoryItem = {
          globalItemId: globalItem.id,
          name: globalItem.name,
          type: globalItem.type,
          customPrice: customPriceInput || globalItem.basePrice
        };

        const updatedInventory = [...shop.inventory, newItem];
        return {
          ...shop,
          inventory: updatedInventory,
          itemsCount: updatedInventory.length
        };
      }
      return shop;
    }));

    setIsAddItemModalOpen(false);
  };

  // Preenche o preço sugerido automaticamente ao selecionar o item global no modal
  const handleGlobalItemSelectChange = (idStr: string) => {
    setSelectedGlobalItemId(idStr ? Number(idStr) : "");
    if (idStr) {
      const gItem = GLOBAL_ITEMS_DATABASE.find(i => i.id === Number(idStr));
      if (gItem) setCustomPriceInput(gItem.basePrice);
    }
  };

  const handleCreateNewShop = () => {
    const newId = shops.length > 0 ? Math.max(...shops.map(s => s.id)) + 1 : 1;
    const newShop: ShopMock = {
      id: newId,
      name: `Nova Loja de Quadrante #${newId}`,
      type: "Mercado Geral",
      isOpen: false,
      itemsCount: 0,
      vendorName: "Mercador Itinerante",
      inventory: []
    };
    setShops([...shops, newShop]);
    setActiveShopId(newId);
  };

  // ================= VISÃO 2: TELA DE GERENCIAMENTO INTERNO DA LOJA =================
  if (activeShopId && activeShop) {
    return (
      <div className="tab-pane-content animation-fade-in">
        {/* Botão Voltar */}
        <button 
          onClick={() => setActiveShopId(null)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '1.25rem', fontSize: '0.9rem', fontWeight: 500 }}
        >
          <ArrowLeft size={16} /> Voltar para o Painel de Lojas
        </button>

        {/* Configurações de Identidade da Loja (Inputs Diretos) */}
        <section className="shop-management-card" style={{ display: 'block', padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                <Store size={14} /> Nome do Estabelecimento comercial
              </label>
              <input 
                type="text" 
                value={activeShop.name} 
                onChange={(e) => handleUpdateShopMeta('name', e.target.value)}
                style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem', fontWeight: 600 }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                <User size={14} /> Nome do NPC / Vendedor Responsável
              </label>
              <input 
                type="text" 
                value={activeShop.vendorName} 
                onChange={(e) => handleUpdateShopMeta('vendorName', e.target.value)}
                style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontSize: '0.95rem' }}
              />
            </div>
          </div>
        </section>

        {/* Listagem de Itens Vinculados */}
        <div className="pane-headline-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>Itens em Exposição (Estoque Local)</h3>
            <p className="pane-subtitle" style={{ margin: 0 }}>Estes são os itens do compêndio que este vendedor possui para comercializar.</p>
          </div>
          <button 
            onClick={handleOpenAddItemModal}
            className="action-accent-button-sm" 
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '36px', padding: '0 1rem' }}
          >
            <Plus size={14} />
            <span>Adicionar Item ao Estoque</span>
          </button>
        </div>

        {activeShop.inventory.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '8px', backgroundColor: 'var(--bg-principal)' }}>
            <ShoppingBag size={40} style={{ marginBottom: '0.5rem', opacity: 0.3 }} />
            <p style={{ margin: 0, fontSize: '0.9rem' }}>Esta loja está vazia. Clique em "Adicionar Item ao Estoque" para puxar itens do sistema.</p>
          </div>
        ) : (
          <div style={{ backgroundColor: 'var(--bg-principal)', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Item</th>
                  <th style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Tipo</th>
                  <th style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Preço Customizado nesta Loja</th>
                  <th style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)', fontWeight: 600, textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {activeShop.inventory.map((item) => (
                  <tr key={item.globalItemId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{item.name}</td>
                    <td style={{ padding: '0.85rem 1rem', color: 'var(--text-secondary)' }}>
                      <span className="shop-category-tag" style={{ margin: 0 }}>{item.type}</span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                      🪙 {item.customPrice} Pçs
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                      <button 
                        onClick={() => handleRemoveItemFromShop(item.globalItemId)}
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.25rem' }} 
                        title="Retirar item da loja"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PROTÓTIPO DE PORTAL MODAL PARA ABASTECER ESTOQUE LOCAL */}
        {isAddItemModalOpen && createPortal(
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0, 0, 0, 0.75)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999, backdropFilter: 'blur(3px)' }}>
            <div style={{ backgroundColor: 'var(--bg-principal)', border: '1px solid var(--border-color)', borderRadius: '10px', width: '90%', maxWidth: '440px', padding: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Tag size={18} style={{ color: 'var(--accent-color)' }} />
                  Colocar Item à Venda
                </h3>
                <button onClick={() => setIsAddItemModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}><X size={18} /></button>
              </div>

              <form onSubmit={handleLinkItemToShop} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Selecionar Item do Sistema</label>
                  <select 
                    value={selectedGlobalItemId} 
                    onChange={(e) => handleGlobalItemSelectChange(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                  >
                    <option value="">-- Escolha um item cadastrado --</option>
                    {GLOBAL_ITEMS_DATABASE.map(gItem => (
                      <option key={gItem.id} value={gItem.id}>{gItem.name} ({gItem.type})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Preço de Venda nesta Loja (Pçs de Ouro)</label>
                  <input 
                    type="number" 
                    min="0" 
                    value={customPriceInput} 
                    onChange={(e) => setCustomPriceInput(parseInt(e.target.value) || 0)}
                    required
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold' }}
                  />
                  <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                    Modifique o preço livremente para este estabelecimento específico.
                  </small>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button type="button" onClick={() => setIsAddItemModalOpen(false)} style={{ background: 'none', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-secondary)', padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.85rem' }}>Cancelar</button>
                  <button type="submit" className="action-accent-button-sm" style={{ padding: '0 1.25rem', height: '38px' }}>Vincular ao Estoque</button>
                </div>
              </form>

            </div>
          </div>,
          document.body
        )}
      </div>
    );
  }

  // ================= VISÃO 1: LISTAGEM DE ESTABELECIMENTOS COMERCIAIS =================
  return (
    <div className="tab-pane-content animation-fade-in">
      <div className="pane-headline-row">
        <div>
          <h2 className="pane-main-title">Painel Comercial Argo</h2>
          <p className="pane-subtitle">Gerencie os estabelecimentos comerciais e controle quais mercados estão visíveis aos jogadores.</p>
        </div>
        <button className="action-accent-button-sm" onClick={handleCreateNewShop}>
          <Plus size={16} />
          <span>Criar Nova Loja</span>
        </button>
      </div>

      <div className="shops-grid-dashboard">
        {shops.map((shop) => (
          <div key={shop.id} className={`shop-management-card ${!shop.isOpen ? 'shop-disabled' : ''}`}>
            <div className="shop-card-upper-details">
              <div className="shop-icon-avatar-box">
                <ShoppingBag size={22} />
              </div>
              <div className="shop-title-meta-block">
                <h3>{shop.name}</h3>
                <span className="shop-category-tag">{shop.type}</span>
              </div>
            </div>

            {/* Sub-alinhamento mostrando o NPC Responsável */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '0 1.25rem', marginTop: '-0.25rem' }}>
              <User size={12} />
              <span>Dono: <strong style={{ color: 'var(--text-primary)' }}>{shop.vendorName}</strong></span>
            </div>

            <div className="shop-card-stats-row">
              <div className="shop-stat-metric">
                <span className="metric-value">{shop.itemsCount}</span>
                <span className="metric-label">Itens à Venda</span>
              </div>
              
              <div className="shop-status-indicator-badge">
                <span className={`status-dot ${shop.isOpen ? 'online' : 'offline'}`}></span>
                <span className="status-text-label">{shop.isOpen ? 'Aberta p/ Jogadores' : 'Oculta'}</span>
              </div>
            </div>

            <div className="shop-card-actions-toolbar">
              <button 
                className="btn-secondary-shop-action"
                onClick={() => setActiveShopId(shop.id)}
              >
                Gerenciar Itens & Loja
              </button>
              
              <button 
                type="button"
                className={`btn-toggle-shop-visibility ${shop.isOpen ? 'hide-mode' : 'show-mode'}`}
                onClick={() => onToggleShopStatus(shop.id)}
                title={shop.isOpen ? "Ocultar loja dos jogadores" : "Tornar loja visível"}
              >
                {shop.isOpen ? <EyeOff size={16} /> : <Eye size={16} />}
                <span>{shop.isOpen ? 'Ocultar Loja' : 'Liberar Loja'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}