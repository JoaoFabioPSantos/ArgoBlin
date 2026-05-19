import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Users, ArrowLeft, Shield, Sword, Sparkles, 
  Scroll, HelpCircle, Heart, X, Save, 
  Package, Info, Tag, Layers
} from 'lucide-react';

// Tipagem para os itens do inventário
interface InventoryItem {
  id: number;
  name: string;
  rarity: 'Comum' | 'Incomum' | 'Raro' | 'Épico' | 'Lendário';
  buyPrice: number;
  effects: string;
  description: string;
  quantity: number;
  status: 'disponível' | 'vendido' | 'destruído';
  iconName: keyof typeof ITEM_ICONS;
}

// Tipagem para o Jogador e sua mochila
interface PlayerInventory {
  id: number;
  playerName: string;
  characterName: string;
  class: string;
  items: InventoryItem[];
}

// Banco de ícones temáticos para os itens
const ITEM_ICONS = {
  Sword: <Sword size={24} />,
  Shield: <Shield size={24} />,
  Sparkles: <Sparkles size={24} />,
  Scroll: <Scroll size={24} />,
  Heart: <Heart size={24} />,
  Package: <Package size={24} />
};

export default function InventoriesTab() {
  // 1. Mock de dados dos jogadores e seus respectivos inventários
  const [players, setPlayers] = useState<PlayerInventory[]>([
    {
      id: 1,
      playerName: "Thorgar_Machado",
      characterName: "Eldrin Olho-de-Corvo",
      class: "Guerreiro",
      items: [
        { id: 101, name: "Espada de Aço Flamígero", rarity: "Raro", buyPrice: 450, effects: "+15 Dano de Fogo, +2 Força", description: "Uma lâmina forjada nas forjas profundas, infundida com a essência de um elemental do fogo.", quantity: 1, status: "disponível", iconName: "Sword" },
        { id: 102, name: "Escudo do Baluarte", rarity: "Incomum", buyPrice: 200, effects: "+20 Defesa, +5 Resistência Física", description: "Pesado e confiável. Traz marcas de garras de criaturas antigas.", quantity: 1, status: "disponível", iconName: "Shield" },
        { id: 103, name: "Poção de Cura Maior", rarity: "Comum", buyPrice: 50, effects: "Restaura 50 de PV instantaneamente", description: "Um líquido vermelho e efervescente com cheiro de cereja e ferro.", quantity: 5, status: "disponível", iconName: "Heart" }
      ]
    },
    {
      id: 2,
      playerName: "Elysia_Myst",
      characterName: "Valerie Vance",
      class: "Maga",
      items: [
        { id: 201, name: "Cajado do Grimório Arcano", rarity: "Épico", buyPrice: 1200, effects: "+30 Poder Mágico, -10% Custo de Mana", description: "O cristal na ponta pulsa em sincronia com os batimentos cardíacos de quem o empunha.", quantity: 1, status: "disponível", iconName: "Sparkles" },
        { id: 202, name: "Pergaminho de Teleporte", rarity: "Raro", buyPrice: 300, effects: "Permite viagem instantânea para um círculo rúnico conhecido", description: "Inscrições antigas que parecem se mover quando ninguém está olhando.", quantity: 2, status: "disponível", iconName: "Scroll" }
      ]
    },
    {
      id: 3,
      playerName: "Gu_Opa",
      characterName: "Mestre Supremo",
      class: "Ladino",
      items: [
        { id: 301, name: "Adaga Sombria de Goblin", rarity: "Incomum", buyPrice: 150, effects: "+8 Dano de Perfuração, +15% Chance de Crítico por trás", description: "Uma adaga leve, perfeitamente balanceada e levemente envenenada.", quantity: 2, status: "disponível", iconName: "Sword" }
      ]
    }
  ]);

  // 2. Estados de Navegação e Seleção
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // 3. Estados do Formulário de Edição do Item (Modal)
  const [formQuantity, setFormQuantity] = useState<number>(1);
  const [formStatus, setFormStatus] = useState<InventoryItem['status']>("disponível");

  // Encontra o jogador selecionado atualmente
  const currentPlayer = players.find(p => p.id === selectedPlayerId);

  // Abre o modal carregando os estados editáveis do item
  const handleOpenItemModal = (item: InventoryItem) => {
    setSelectedItem(item);
    setFormQuantity(item.quantity);
    setFormStatus(item.status);
    setIsModalOpen(true);
  };

  // Salva as alterações de status e quantidade do item no estado global
  const handleSaveItemChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPlayerId === null || !selectedItem) return;

    setPlayers(players.map(player => {
      if (player.id === selectedPlayerId) {
        return {
          ...player,
          items: player.items.map(item => 
            item.id === selectedItem.id 
              ? { ...item, quantity: Math.max(0, formQuantity), status: formStatus }
              : item
          )
        };
      }
      return player;
    }));

    setIsModalOpen(false);
    setSelectedItem(null);
  };

  // Cores utilitárias para as raridades baseadas em opacidade sobre as variáveis do sistema
  const getRarityStyle = (rarity: InventoryItem['rarity']) => {
    switch (rarity) {
      case 'Comum': return { bg: 'rgba(156, 163, 175, 0.12)', text: '#9ca3af', border: 'rgba(156, 163, 175, 0.3)' };
      case 'Incomum': return { bg: 'rgba(34, 197, 94, 0.12)', text: '#22c55e', border: 'rgba(34, 197, 94, 0.3)' };
      case 'Raro': return { bg: 'rgba(59, 130, 246, 0.12)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.3)' };
      case 'Épico': return { bg: 'rgba(168, 85, 247, 0.12)', text: '#a855f7', border: 'rgba(168, 85, 247, 0.3)' };
      case 'Lendário': return { bg: 'rgba(234, 179, 8, 0.12)', text: '#eab308', border: 'rgba(234, 179, 8, 0.3)' };
    }
  };

  // Estilo visual baseado no status atual do item
  const getStatusBadgeStyle = (status: InventoryItem['status']) => {
    switch (status) {
      case 'disponível': return { bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e', label: 'Disponível' };
      case 'vendido': return { bg: 'rgba(234, 179, 8, 0.1)', text: '#eab308', label: 'Vendido' };
      case 'destruído': return { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444', label: 'Destruído' };
    }
  };

  return (
    <div className="tab-pane-content animation-fade-in">
      
      {/* ================= TELA 1: LISTA DE JOGADORES ================= */}
      {selectedPlayerId === null ? (
        <>
          <div className="pane-headline-row" style={{ marginBottom: '1.5rem' }}>
            <div>
              <h2 className="pane-main-title">Inventário dos Jogadores</h2>
              <p className="pane-subtitle">Selecione um integrante da expedição para gerenciar e auditar os itens carregados.</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {players.map((player) => (
              <div
                key={player.id}
                onClick={() => setSelectedPlayerId(player.id)}
                style={{
                  padding: '1.25rem',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-principal)',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transition: 'transform 0.15s ease, border-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-color)';
                  e.currentTarget.style.transform = 'translateX(4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    padding: '0.75rem',
                    borderRadius: '50%',
                    color: 'var(--text-secondary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Users size={24} />
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                      {player.characterName}
                    </h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      @{player.playerName} • <span style={{ color: 'var(--accent-color)' }}>{player.class}</span>
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textALign: 'right', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Slots Ocupados: <strong style={{ color: 'var(--text-primary)' }}>{player.items.length}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* ================= TELA 2: MOCHILA EM QUADRADOS DO JOGADOR ================= */
        <>
          <div className="pane-headline-row" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <button 
              onClick={() => setSelectedPlayerId(null)}
              style={{
                background: 'none', border: '1px solid var(--border-color)', borderRadius: '6px',
                color: 'var(--text-primary)', cursor: 'pointer', padding: '0.5rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-principal)'
              }}
              title="Voltar para a lista"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="pane-main-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                Mochila de {currentPlayer?.characterName}
              </h2>
              <p className="pane-subtitle">Clique sobre qualquer item da grade para inspecionar, alterar quantidades ou mudar o estado comercial.</p>
            </div>
          </div>

          {currentPlayer && currentPlayer.items.length === 0 ? (
            <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
              <HelpCircle size={44} style={{ marginBottom: '0.5rem', opacity: 0.4 }} />
              <p style={{ margin: 0 }}>Este inventário encontra-se totalmente vazio.</p>
            </div>
          ) : (
            /* Grade de Quadrados do Inventário */
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', 
              gap: '1rem' 
            }}>
              {currentPlayer?.items.map((item) => {
                const rarityStyle = getRarityStyle(item.rarity);
                const statusStyle = getStatusBadgeStyle(item.status);
                const isItemIndisponivel = item.status !== 'disponível';

                return (
                  <div
                    key={item.id}
                    onClick={() => handleOpenItemModal(item)}
                    style={{
                      aspectRatio: '1 / 1',
                      backgroundColor: 'var(--bg-principal)',
                      border: `1px solid ${rarityStyle.border}`,
                      borderRadius: '8px',
                      padding: '0.75rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      position: 'relative',
                      transition: 'all 0.15s ease',
                      opacity: isItemIndisponivel ? 0.5 : 1,
                      boxShadow: 'inset 0 0 10px rgba(0,0,0,0.2)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.03)';
                      e.currentTarget.style.boxShadow = `0 4px 12px ${rarityStyle.border}`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.boxShadow = 'inset 0 0 10px rgba(0,0,0,0.2)';
                    }}
                  >
                    {/* Indicador superior de quantidade */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <span style={{ 
                        fontSize: '0.7rem', fontWeight: 700, padding: '0.1rem 0.3rem', 
                        borderRadius: '4px', backgroundColor: statusStyle.bg, color: statusStyle.text 
                      }}>
                        {statusStyle.label}
                      </span>
                      <span style={{ 
                        fontSize: '0.8rem', fontWeight: 'bold', backgroundColor: 'rgba(255,255,255,0.08)',
                        padding: '0.1rem 0.4rem', borderRadius: '4px', color: 'var(--text-primary)'
                      }}>
                        x{item.quantity}
                      </span>
                    </div>

                    {/* Ícone Centralizado */}
                    <div style={{ 
                      color: rarityStyle.text, 
                      display: 'flex', justifyContent: 'center', alignItems: 'center',
                      flexGrow: 1, margin: '0.5rem 0'
                    }}>
                      {ITEM_ICONS[item.iconName] || <Package size={24} />}
                    </div>

                    {/* Nome do Item truncado no rodapé */}
                    <div style={{
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      textAlign: 'center',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      width: '100%'
                    }}>
                      {item.name}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ================= PORTAL DO MODAL DE DETALHES / ALTERAÇÃO DO ITEM ================= */}
      {isModalOpen && selectedItem && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 9999, backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-principal)', border: '1px solid var(--border-color)',
            borderRadius: '12px', width: '90%', maxWidth: '500px', display: 'flex', flexDirection: 'column',
            boxShadow: '0 20px 50px rgba(0,0,0,0.7)', overflow: 'hidden'
          }}>
            
            {/* Header do Modal */}
            <div style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
              padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' 
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: getRarityStyle(selectedItem.rarity).text }}>
                  {ITEM_ICONS[selectedItem.iconName]}
                </span>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                  Inspeção de Item
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {/* Corpo dos Dados do Item */}
            <form onSubmit={handleSaveItemChanges} style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                
                {/* Nome e Raridade */}
                <div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                    {selectedItem.name}
                  </div>
                  <span style={{ 
                    fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: '4px', 
                    backgroundColor: getRarityStyle(selectedItem.rarity).bg, color: getRarityStyle(selectedItem.rarity).text, 
                    fontWeight: 700, display: 'inline-block' 
                  }}>
                    {selectedItem.rarity}
                  </span>
                </div>

                {/* Caixa de Texto de Descrição Metálica */}
                <div style={{ 
                  backgroundColor: 'rgba(255,255,255,0.02)', padding: '0.75rem', 
                  borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.85rem'
                }}>
                  <div style={{ color: 'var(--text-secondary)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Info size={14} /> Descrição:
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-primary)', fontStyle: 'italic' }}>"{selectedItem.description}"</p>
                </div>

                {/* Efeitos & Valor Financeiro */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.85rem' }}>
                  <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                    <div style={{ color: 'var(--text-secondary)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Sparkles size={14} /> Atributos/Efeitos:
                    </div>
                    <span style={{ color: '#22c55e', fontWeight: 600 }}>{selectedItem.effects}</span>
                  </div>
                  
                  <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                    <div style={{ color: 'var(--text-secondary)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Tag size={14} /> Custo de Compra:
                    </div>
                    <span style={{ color: '#eab308', fontWeight: 700 }}>{selectedItem.buyPrice} Pçs ouro</span>
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '0.25rem 0' }} />

                {/* ================= SEÇÃO DE MODIFICAÇÃO (INTERATIVA) ================= */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  
                  {/* Modificador de Quantidade */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Layers size={14} /> Quantidade Atual
                    </label>
                    <input 
                      type="number" 
                      min="0"
                      value={formQuantity} 
                      onChange={(e) => setFormQuantity(parseInt(e.target.value) || 0)}
                      required
                      style={{ 
                        width: '100%', padding: '0.6rem', borderRadius: '6px', 
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', 
                        color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold' 
                      }}
                    />
                  </div>

                  {/* Modificador de Estado (Status) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                      Estado do Item
                    </label>
                    <select 
                      value={formStatus} 
                      onChange={(e) => setFormStatus(e.target.value as InventoryItem['status'])}
                      style={{ 
                        width: '100%', padding: '0.6rem', borderRadius: '6px', 
                        border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', 
                        color: 'var(--text-primary)', outline: 'none', fontWeight: 600 
                      }}
                    >
                      <option value="disponível">🟢 Disponível</option>
                      <option value="vendido">🟡 Vendido</option>
                      <option value="destruído">🔴 Destruído</option>
                    </select>
                  </div>

                </div>

              </div>

              {/* Ações do Modal */}
              <div style={{ 
                padding: '1rem 1.5rem', backgroundColor: 'var(--bg-principal)', 
                borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' 
              }}>
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  style={{
                    background: 'none', border: '1px solid var(--border-color)', borderRadius: '6px',
                    color: 'var(--text-secondary)', padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.85rem'
                  }}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="action-accent-button-sm" 
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1.2rem', height: 'auto' }}
                >
                  <Save size={16} />
                  <span>Atualizar Item</span>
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