import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Package, Plus, Search, SlidersHorizontal, Edit2, Trash2, X, Save,
  Sword, Shield, Sparkles, Scroll, Heart, Info, Tag, MapPin, 
  HelpCircle, CheckCircle, XCircle, FileText
} from 'lucide-react';

// Tipagem para o Catálogo de Itens Gerais
interface CatalogItem {
  id: number;
  name: string;
  type: 'arma' | 'armadura' | 'item_quest' | 'consumivel' | 'outro';
  rarity: 'Comum' | 'Incomum' | 'Raro' | 'Épico' | 'Lendário';
  region: string;
  availableForSale: boolean;
  buyPrice: number;
  effects: string;
  description: string;
  iconName: keyof typeof CATALOG_ICONS;
}

// Banco de ícones temáticos idêntico ao InventoriesTab
const CATALOG_ICONS = {
  Sword: <Sword size={20} />,
  Shield: <Shield size={20} />,
  Sparkles: <Sparkles size={20} />,
  Scroll: <Scroll size={20} />,
  Heart: <Heart size={20} />,
  Package: <Package size={20} />
};

export default function ItemsTab() {
  // 1. Estado do Catálogo Geral de Itens
  const [items, setItems] = useState<CatalogItem[]>([
    { id: 1, name: "Espada de Aço Flamígero", type: "arma", rarity: "Raro", region: "Forjas de ArgoBlin", availableForSale: true, buyPrice: 450, effects: "+15 Dano de Fogo, +2 Força", description: "Uma lâmina forjada nas forjas profundas, infundida com a essência de um elemental do fogo.", iconName: "Sword" },
    { id: 2, name: "Escudo do Baluarte", type: "armadura", rarity: "Incomum", region: "Ruínas de Prata", availableForSale: true, buyPrice: 200, effects: "+20 Defesa, +5 Resistência Física", description: "Pesado e confiável. Traz marcas de garras de criaturas antigas.", iconName: "Shield" },
    { id: 3, name: "Amuleto do Olho de Goblin", type: "item_quest", rarity: "Épico", region: "Subterrâneos de ArgoBlin", availableForSale: false, buyPrice: 0, effects: "Permite decifrar runas antigas de clãs subterrâneos", description: "Um artefato grotesco que pulsa levemente quando se aproxima de portas secretas.", iconName: "Sparkles" },
    { id: 4, name: "Poção de Cura Maior", type: "consumivel", rarity: "Comum", region: "Vilarejos Globais", availableForSale: true, buyPrice: 50, effects: "Restaura 50 de PV instantaneamente", description: "Um líquido vermelho e efervescente com cheiro de cereja e ferro.", iconName: "Heart" }
  ]);

  // 2. Estados dos Filtros
  const [searchName, setSearchName] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("todos");
  const [filterRarity, setFilterRarity] = useState<string>("todos");
  const [filterRegion, setFilterRegion] = useState<string>("todos");
  const [filterSale, setFilterSale] = useState<string>("todos");

  // 3. Controle do Modal e Abas do Formulário
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeFormTab, setActiveFormTab] = useState<'base' | 'lore'>('base');

  // Campos do Formulário
  const [formName, setFormName] = useState<string>("");
  const [formType, setFormType] = useState<CatalogItem['type']>("arma");
  const [formRarity, setFormRarity] = useState<CatalogItem['rarity']>("Comum");
  const [formRegion, setFormRegion] = useState<string>("");
  const [formAvailable, setFormAvailable] = useState<boolean>(true);
  const [formBuyPrice, setFormBuyPrice] = useState<number>(0);
  const [formEffects, setFormEffects] = useState<string>("");
  const [formDescription, setFormDescription] = useState<string>("");
  const [formIcon, setFormIcon] = useState<keyof typeof CATALOG_ICONS>("Package");

  // Mapeamento de Regiões únicas cadastradas para alimentar o filtro dinamicamente
  const uniqueRegions = Array.from(new Set(items.map(item => item.region).filter(Boolean)));

  // 4. Lógica de Filtragem dos Cards
  const filteredItems = items.filter(item => {
    const matchesName = item.name.toLowerCase().includes(searchName.toLowerCase());
    const matchesType = filterType === "todos" || item.type === filterType;
    const matchesRarity = filterRarity === "todos" || item.rarity === filterRarity;
    const matchesRegion = filterRegion === "todos" || item.region === filterRegion;
    const matchesSale = filterSale === "todos" || 
      (filterSale === "sim" ? item.availableForSale : !item.availableForSale);

    return matchesName && matchesType && matchesRarity && matchesRegion && matchesSale;
  });

  // Funções de Abertura do Modal
  const handleOpenCreateModal = () => {
    setEditingId(null);
    setFormName("");
    setFormType("arma");
    setFormRarity("Comum");
    setFormRegion("");
    setFormAvailable(true);
    setFormBuyPrice(0);
    setFormEffects("");
    setFormDescription("");
    setFormIcon("Package");
    setActiveFormTab('base');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: CatalogItem) => {
    setEditingId(item.id);
    setFormName(item.name);
    setFormType(item.type);
    setFormRarity(item.rarity);
    setFormRegion(item.region);
    setFormAvailable(item.availableForSale);
    setFormBuyPrice(item.buyPrice);
    setFormEffects(item.effects);
    setFormDescription(item.description);
    setFormIcon(item.iconName);
    setActiveFormTab('base');
    setIsModalOpen(true);
  };

  // Salvar Item (Criar ou Editar)
  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();

    const itemData: Omit<CatalogItem, 'id'> = {
      name: formName,
      type: formType,
      rarity: formRarity,
      region: formRegion,
      availableForSale: formAvailable,
      buyPrice: formBuyPrice,
      effects: formEffects,
      description: formDescription,
      iconName: formIcon
    };

    if (editingId !== null) {
      setItems(items.map(i => i.id === editingId ? { ...i, ...itemData } : i));
    } else {
      const newId = items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
      setItems([...items, { id: newId, ...itemData }]);
    }

    setIsModalOpen(false);
  };

  const handleDeleteItem = (id: number, name: string) => {
    if (window.confirm(`Tem certeza de que deseja banir o item "${name}" do banco global de dados?`)) {
      setItems(items.filter(i => i.id !== id));
    }
  };

  // Estilos de Tags e Rarity organizados por coerência
  const getRarityColor = (rarity: CatalogItem['rarity']) => {
    switch (rarity) {
      case 'Comum': return { bg: 'rgba(156, 163, 175, 0.12)', text: '#9ca3af' };
      case 'Incomum': return { bg: 'rgba(34, 197, 94, 0.12)', text: '#22c55e' };
      case 'Raro': return { bg: 'rgba(59, 130, 246, 0.12)', text: '#3b82f6' };
      case 'Épico': return { bg: 'rgba(168, 85, 247, 0.12)', text: '#a855f7' };
      case 'Lendário': return { bg: 'rgba(234, 179, 8, 0.12)', text: '#eab308' };
    }
  };

  const getTypeLabel = (type: CatalogItem['type']) => {
    switch (type) {
      case 'arma': return '⚔️ Arma';
      case 'armadura': return '🛡️ Armadura';
      case 'item_quest': return '📜 Item de Quest';
      case 'consumivel': return '🧪 Consumível';
      case 'outro': return '📦 Outros';
    }
  };

  return (
    <div className="tab-pane-content animation-fade-in">
      
      {/* Cabeçalho */}
      <div className="pane-headline-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 className="pane-main-title">Controle de Itens Gerais</h2>
          <p className="pane-subtitle">Gerencie e cadastre o compêndio completo de equipamentos da sua campanha.</p>
        </div>
        <button onClick={handleOpenCreateModal} className="action-accent-button-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '40px' }}>
          <Plus size={16} />
          <span>Cadastrar Novo Item</span>
        </button>
      </div>

      {/* ================= SEÇÃO DE GRANDES FILTROS ================= */}
      <section className="shop-management-card" style={{ display: 'block', marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
          <SlidersHorizontal size={18} />
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Filtros de Pesquisa Avançada</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          
          {/* Busca por Nome */}
          <div style={{ gridColumn: 'span 2', minWidth: '240px' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', color: 'var(--text-secondary)' }} />
              <input 
                type="text" 
                placeholder="Buscar por nome do item..."
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                style={{
                  width: '100%', padding: '0.55rem 0.75rem 0.55rem 2.25rem', borderRadius: '6px',
                  border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)',
                  color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem'
                }}
              />
            </div>
          </div>

          {/* Filtro de Tipo */}
          <div>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
              style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem' }}
            >
              <option value="todos">⚔️ Todos os Tipos</option>
              <option value="arma">Armas</option>
              <option value="armadura">Armaduras</option>
              <option value="item_quest">Itens de Quest</option>
              <option value="consumivel">Consumíveis</option>
              <option value="outro">Outros</option>
            </select>
          </div>

          {/* Filtro de Raridade */}
          <div>
            <select value={filterRarity} onChange={(e) => setFilterRarity(e.target.value)}
              style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem' }}
            >
              <option value="todos">💎 Todas as Raridades</option>
              <option value="Comum">Comum</option>
              <option value="Incomum">Incomum</option>
              <option value="Raro">Raro</option>
              <option value="Épico">Épico</option>
              <option value="Lendário">Lendário</option>
            </select>
          </div>

          {/* Filtro de Região */}
          <div>
            <select value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)}
              style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem' }}
            >
              <option value="todos">🗺️ Todas as Regiões</option>
              {uniqueRegions.map(reg => (
                <option key={reg} value={reg}>{reg}</option>
              ))}
            </select>
          </div>

          {/* Filtro de Disponível a Venda */}
          <div>
            <select value={filterSale} onChange={(e) => setFilterSale(e.target.value)}
              style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem' }}
            >
              <option value="todos">🪙 Disponibilidade (Loja)</option>
              <option value="sim">Disponível para venda</option>
              <option value="nao">Indisponível (Drop/Quest)</option>
            </select>
          </div>

        </div>
      </section>

      {/* ================= GRADE DE EXIBIÇÃO DO CATÁLOGO GERAL ================= */}
      {filteredItems.length === 0 ? (
        <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '8px', backgroundColor: 'var(--bg-principal)' }}>
          <HelpCircle size={44} style={{ marginBottom: '0.5rem', opacity: 0.4 }} />
          <p style={{ margin: 0 }}>Nenhum item encontrado com os filtros selecionados.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {filteredItems.map((item) => {
            const rStyle = getRarityColor(item.rarity);
            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: 'var(--bg-principal)', border: '1px solid var(--border-color)',
                  borderRadius: '8px', padding: '1.25rem', display: 'flex', flexDirection: 'column',
                  justifyContent: 'space-between', position: 'relative', transition: 'border-color 0.15s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--accent-color)'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
              >
                {/* Linha Superior (Ícone + Tipo + Ações) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <div style={{ color: rStyle.text, backgroundColor: rStyle.bg, padding: '0.4rem', borderRadius: '6px' }}>
                      {CATALOG_ICONS[item.iconName] || <Package size={20} />}
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                        {getTypeLabel(item.type)}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button onClick={() => handleOpenEditModal(item)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }} title="Editar Propriedades">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDeleteItem(item.id, item.name)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.25rem' }} title="Deletar Artefato">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Conteúdo Central */}
                <div style={{ flexGrow: 1, marginBottom: '1rem' }}>
                  <h4 style={{ margin: '0 0 0.35rem 0', fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</h4>
                  <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.65rem' }}>
                    <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: rStyle.bg, color: rStyle.text, fontWeight: 700 }}>
                      {item.rarity}
                    </span>
                    {item.availableForSale ? (
                      <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(34,197,94,0.1)', color: '#22c55e', fontWeight: 600 }}>
                        🪙 Loja: {item.buyPrice} Pçs
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(239,68,68,0.1)', color: '#ef4444', fontWeight: 600 }}>
                        🔒 Drop Exclusivo
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHighlight: '1.3' }}>
                    {item.description || 'Nenhuma descrição adicionada.'}
                  </p>
                </div>

                {/* Linha Inferior (Localização de Circulação) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--text-secondary)', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '0.65rem' }}>
                  <MapPin size={12} />
                  <span>Região: <strong style={{ color: 'var(--text-primary)' }}>{item.region || 'Geral / Drop global'}</strong></span>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* ================= PORTAL DO MODAL DE CADASTRO / EDIÇÃO DE ITENS ================= */}
      {isModalOpen && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 9999, backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-principal)', border: '1px solid var(--border-color)',
            borderRadius: '12px', width: '90%', maxWidth: '540px', display: 'flex', flexDirection: 'column',
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)', overflow: 'hidden'
          }}>
            
            {/* Header do Modal */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Package size={18} style={{ color: 'var(--accent-color)' }} />
                {editingId !== null ? `Ajustar Item: ${formName || 'Item'}` : 'Cadastrar Artefato Global'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {/* Abas Supremas do Formulário */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)' }}>
              <button type="button" onClick={() => setActiveFormTab('base')}
                style={{
                  flex: 1, padding: '0.75rem', background: 'none', border: 'none', outline: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                  color: activeFormTab === 'base' ? 'var(--accent-color)' : 'var(--text-secondary)',
                  borderBottom: activeFormTab === 'base' ? '2px solid var(--accent-color)' : '2px solid transparent'
                }}
              >
                <SlidersHorizontal size={14} /> Atributos e Estrutura
              </button>
              <button type="button" onClick={() => setActiveFormTab('lore')}
                style={{
                  flex: 1, padding: '0.75rem', background: 'none', border: 'none', outline: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                  color: activeFormTab === 'lore' ? 'var(--accent-color)' : 'var(--text-secondary)',
                  borderBottom: activeFormTab === 'lore' ? '2px solid var(--accent-color)' : '2px solid transparent'
                }}
              >
                <FileText size={14} /> Descrição & Lore
              </button>
            </div>

            {/* Conteúdo do Formulário */}
            <form onSubmit={handleSaveItem} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
              
              {/* ABA 1: PROPRIEDADES DA MOEDA */}
              {activeFormTab === 'base' && (
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Nome do Item</label>
                    <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} required placeholder="Ex: Elmo de Ferro de Sombria"
                      style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Classificação do Tipo</label>
                      <select value={formType} onChange={(e) => setFormType(e.target.value as CatalogItem['type'])}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontWeight: 500 }}
                      >
                        <option value="arma">⚔️ Arma</option>
                        <option value="armadura">🛡️ Armadura</option>
                        <option value="item_quest">📜 Item de Quest</option>
                        <option value="consumivel">🧪 Consumível</option>
                        <option value="outro">📦 Outro</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Raridade</label>
                      <select value={formRarity} onChange={(e) => setFormRarity(e.target.value as CatalogItem['rarity'])}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontWeight: 500 }}
                      >
                        <option value="Comum">Comum</option>
                        <option value="Incomum">Incomum</option>
                        <option value="Raro">Raro</option>
                        <option value="Épico">Épico</option>
                        <option value="Lendário">Lendário</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Região de Circulação</label>
                      <input type="text" value={formRegion} onChange={(e) => setFormRegion(e.target.value)} placeholder="Ex: Forjas profundas"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Disponível para Compra?</label>
                      <select value={formAvailable ? "sim" : "nao"} onChange={(e) => setFormAvailable(e.target.value === "sim")}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontWeight: 500 }}
                      >
                        <option value="sim">🟢 Disponível em Lojas</option>
                        <option value="nao">🔴 Apenas Recompensa/Drop</option>
                      </select>
                    </div>
                  </div>

                  {formAvailable && (
                    <div className="animation-fade-in">
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Tag size={14} /> Preço Base de Compra (Padrão ouro)
                      </label>
                      <input type="number" min="0" value={formBuyPrice} onChange={(e) => setFormBuyPrice(parseInt(e.target.value) || 0)} required
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold' }}
                      />
                    </div>
                  )}

                  {/* SELETOR VISUAL DE ÍCONES */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Ícone de Atribuição Gráfica</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.5rem' }}>
                      {Object.keys(CATALOG_ICONS).map((iconKey) => {
                        const isSel = formIcon === iconKey;
                        return (
                          <button
                            key={iconKey}
                            type="button"
                            onClick={() => setFormIcon(iconKey as keyof typeof CATALOG_ICONS)}
                            style={{
                              padding: '0.6rem', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.1s ease',
                              backgroundColor: isSel ? 'var(--accent-color)' : 'var(--bg-principal)',
                              border: isSel ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                              color: isSel ? '#fff' : 'var(--text-secondary)',
                            }}
                          >
                            {CATALOG_ICONS[iconKey as keyof typeof CATALOG_ICONS]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>
              )}

              {/* ABA 2: DETALHES INTERNOS (EFETIVIDADE E LORE) */}
              {activeFormTab === 'lore' && (
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Sparkles size={14} /> Efeitos e Modificadores Mecânicos
                    </label>
                    <input type="text" value={formEffects} onChange={(e) => setFormEffects(e.target.value)} placeholder="Ex: +10 Força, Causa Envenenamento Crítico"
                      style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Info size={14} /> Histórico / Descrição Curta (Lore)
                    </label>
                    <textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="Descreva as origens, aparência ou lendas que cercam este artefato..." rows={5}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none', resize: 'vertical', fontSize: '0.85rem' }}
                    />
                  </div>

                </div>
              )}

              {/* Footer de Ações do Modal */}
              <div style={{ 
                padding: '1rem 1.5rem', backgroundColor: 'var(--bg-principal)', 
                borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' 
              }}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-secondary)', padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                  Cancelar
                </button>
                <button type="submit" className="action-accent-button-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1.2rem', height: 'auto' }}>
                  <Save size={16} />
                  <span>Salvar Item</span>
                </button>
              </div>

            </form>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}