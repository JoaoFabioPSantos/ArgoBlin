import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Coins, Plus, Edit2, Trash2, X, Save, 
  Users, DollarSign, Award, Archive, HelpCircle,
  Gem, Shield, Sparkles, Sliders
} from 'lucide-react';

// Tipagem para os itens monetários
interface CurrencyItem {
  id: number;
  name: string;
  rarity: 'Comum' | 'Incomum' | 'Raro' | 'Épico' | 'Lendário';
  origin: string;
  totalSupply: number;
  iconName: keyof typeof AVAILABLE_ICONS;
}

// Distribuição de Saldo dos Jogadores
interface PlayerDistribution {
  playerId: number;
  playerName: string;
  characterName: string;
  balances: { [currencyId: number]: number };
}

// Banco de ícones disponíveis expandido para temática RPG
const AVAILABLE_ICONS = {
  Coins: <Coins size={24} />,
  DollarSign: <DollarSign size={24} />,
  Award: <Award size={24} />,
  Archive: <Archive size={24} />,
  Gem: <Gem size={24} />,
  Shield: <Shield size={24} />,
  Sparkles: <Sparkles size={24} />
};

export default function SmgTab() {
  // 1. Estado das Moedas
  const [currencies, setCurrencies] = useState<CurrencyItem[]>([
    { id: 1, name: "Peça de Cobre do Goblin", rarity: "Comum", origin: "Subterrâneos de ArgoBlin", totalSupply: 50000, iconName: "Coins" },
    { id: 2, name: "Dobrão de Prata Antigo", rarity: "Raro", origin: "Ruínas de Prata", totalSupply: 1500, iconName: "Gem" },
  ]);

  // 2. Estado de Distribuição de Saldo
  const [playersData, setPlayersData] = useState<PlayerDistribution[]>([
    { playerId: 1, playerName: "Thorgar_Machado", characterName: "Eldrin Olho-de-Corvo", balances: { 1: 350, 2: 5 } },
    { playerId: 2, playerName: "Elysia_Myst", characterName: "Valerie Vance", balances: { 1: 120, 2: 12 } },
    { playerId: 3, playerName: "Gu_Opa", characterName: "Mestre Supremo", balances: { 1: 0, 2: 0 } },
  ]);

  // 3. Controle do Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'dados' | 'distribuicao'>('dados');

  // Campos do Formulário do Modal
  const [formName, setFormName] = useState<string>("");
  const [formRarity, setFormRarity] = useState<CurrencyItem['rarity']>("Comum");
  const [formOrigin, setFormOrigin] = useState<string>("");
  const [formTotalSupply, setFormTotalSupply] = useState<number>(0);
  const [formIcon, setFormIcon] = useState<keyof typeof AVAILABLE_ICONS>("Coins");
  
  // Estado temporário para controlar a distribuição dentro do modal antes de salvar de fato
  const [modalBalances, setModalBalances] = useState<{ [playerId: number]: number }>({});

  const [selectedCurrencyId, setSelectedCurrencyId] = useState<number>(1);

  const handleOpenCreateModal = () => {
    setEditingId(null);
    setFormName("");
    setFormRarity("Comum");
    setFormOrigin("");
    setFormTotalSupply(0);
    setFormIcon("Coins");
    
    // Zera os saldos temporários dos players para a nova moeda
    const initialBalances: { [playerId: number]: number } = {};
    playersData.forEach(p => { initialBalances[p.playerId] = 0; });
    setModalBalances(initialBalances);
    
    setActiveModalTab('dados');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (currency: CurrencyItem) => {
    setEditingId(currency.id);
    setFormName(currency.name);
    setFormRarity(currency.rarity);
    setFormOrigin(currency.origin);
    setFormTotalSupply(currency.totalSupply);
    setFormIcon(currency.iconName);

    // Carrega os saldos atuais dos players para o estado temporário do modal
    const currentBalances: { [playerId: number]: number } = {};
    playersData.forEach(p => {
      currentBalances[p.playerId] = p.balances[currency.id] || 0;
    });
    setModalBalances(currentBalances);

    setActiveModalTab('dados');
    setIsModalOpen(true);
  };

  const handleSaveCurrency = (e: React.FormEvent) => {
    e.preventDefault();
    let targetCurrencyId = editingId;

    if (editingId !== null) {
      // Editar metadados da moeda
      setCurrencies(currencies.map(c => c.id === editingId ? {
        ...c, name: formName, rarity: formRarity, origin: formOrigin, totalSupply: formTotalSupply, iconName: formIcon
      } : c));
    } else {
      // Criar nova moeda
      const newId = currencies.length > 0 ? Math.max(...currencies.map(c => c.id)) + 1 : 1;
      targetCurrencyId = newId;
      const newCurrency: CurrencyItem = {
        id: newId, name: formName, rarity: formRarity, origin: formOrigin, totalSupply: formTotalSupply, iconName: formIcon
      };
      setCurrencies([...currencies, newCurrency]);
      setSelectedCurrencyId(newId);
    }

    // Salva a distribuição configurada na aba do modal para o estado global
    if (targetCurrencyId !== null) {
      setPlayersData(playersData.map(p => ({
        ...p,
        balances: {
          ...p.balances,
          [targetCurrencyId!]: modalBalances[p.playerId] || 0
        }
      })));
    }

    setIsModalOpen(false);
  };

  const handleDeleteCurrency = (id: number, name: string) => {
    if (window.confirm(`Deseja realmente remover o padrão monetário "${name}"?`)) {
      setCurrencies(currencies.filter(c => c.id !== id));
      if (selectedCurrencyId === id && currencies.length > 1) {
        setSelectedCurrencyId(currencies.filter(c => c.id !== id)[0].id);
      }
    }
  };

  const handleUpdatePlayerBalance = (playerId: number, currencyId: number, value: number) => {
    setPlayersData(playersData.map(p => {
      if (p.playerId === playerId) {
        return { ...p, balances: { ...p.balances, [currencyId]: Math.max(0, value) } };
      }
      return p;
    }));
  };

  const getDistributedAmount = (currencyId: number) => {
    return playersData.reduce((acc, p) => acc + (p.balances[currencyId] || 0), 0);
  };

  // Soma a distribuição temporária que está rodando dentro do modal
  const getModalDistributedSum = () => {
    return Object.values(modalBalances).reduce((acc, val) => acc + val, 0);
  };

  const getRarityColor = (rarity: CurrencyItem['rarity']) => {
    switch (rarity) {
      case 'Comum': return { bg: 'rgba(156, 163, 175, 0.1)', text: '#9ca3af' };
      case 'Incomum': return { bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e' };
      case 'Raro': return { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6' };
      case 'Épico': return { bg: 'rgba(168, 85, 247, 0.1)', text: '#a855f7' };
      case 'Lendário': return { bg: 'rgba(234, 179, 8, 0.1)', text: '#eab308' };
    }
  };

  const selectedCurrency = currencies.find(c => c.id === selectedCurrencyId);

  return (
    <div className="tab-pane-content animation-fade-in">
      
      {/* Cabeçalho */}
      <div className="pane-headline-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 className="pane-main-title">SMG - Sistema Monetário Geral</h2>
          <p className="pane-subtitle">Configure e acompanhe o fluxo financeiro de sua expedição.</p>
        </div>
        <button onClick={handleOpenCreateModal} className="action-accent-button-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '40px' }}>
          <Plus size={16} />
          <span>Cadastrar Moeda</span>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* ================= GRADE DE VALORES MONETÁRIOS CADASTRADOS ================= */}
        <section className="shop-management-card" style={{ display: 'block' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <Coins size={20} style={{ color: 'var(--text-secondary)' }} />
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Padrões Monetários Ativos</h3>
          </div>

          {currencies.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
              <HelpCircle size={40} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
              <p style={{ margin: 0 }}>Nenhuma moeda cadastrada.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
              {currencies.map((currency) => {
                const distributed = getDistributedAmount(currency.id);
                const rarityStyle = getRarityColor(currency.rarity);
                const isSelected = selectedCurrencyId === currency.id;

                return (
                  <div 
                    key={currency.id} 
                    onClick={() => setSelectedCurrencyId(currency.id)}
                    style={{
                      padding: '1.25rem',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-principal)',
                      border: isSelected ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    {/* Ícone de Fundo Ampliado caso esteja selecionado */}
                    {isSelected && (
                      <div style={{
                        position: 'absolute', right: '-10px', bottom: '-10px', 
                        opacity: 0.08, color: 'var(--text-primary)', transform: 'scale(3.5)',
                        pointerEvents: 'none'
                      }}>
                        {AVAILABLE_ICONS[currency.iconName]}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {/* Ícone Grande na Listagem */}
                        <div style={{ 
                          color: rarityStyle.text, 
                          backgroundColor: rarityStyle.bg,
                          padding: '0.5rem',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {AVAILABLE_ICONS[currency.iconName]}
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>{currency.name}</h4>
                          <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.4rem', borderRadius: '4px', backgroundColor: rarityStyle.bg, color: rarityStyle.text, fontWeight: 600, display: 'inline-block', marginTop: '0.25rem' }}>
                            {currency.rarity}
                          </span>
                        </div>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '0.25rem' }} onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handleOpenEditModal(currency)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }} title="Editar">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDeleteCurrency(currency.id, currency.name)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.25rem' }} title="Deletar">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div style={{ marginBottom: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Origem: <span style={{ color: 'var(--text-primary)' }}>{currency.origin || 'Desconhecida'}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                      <div>
                        <span style={{ color: 'var(--text-secondary)' }}>Distribuído:</span>{' '}
                        <strong style={{ color: distributed > currency.totalSupply ? '#ef4444' : 'var(--text-primary)' }}>
                          {distributed.toLocaleString()}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-secondary)' }}>Lastro Total:</span>{' '}
                        <strong>{currency.totalSupply.toLocaleString()}</strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= TABELA DE DISTRIBUIÇÃO INFERIOR ================= */}
        {selectedCurrency && (
          <section className="shop-management-card" style={{ display: 'block' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <Users size={20} style={{ color: 'var(--text-secondary)' }} />
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                Painel Distributivo Quick-Edit: <span style={{ color: 'var(--accent-color)' }}>{selectedCurrency.name}</span>
              </h3>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Aventurando / Usuário</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Quantidade em Posse</th>
                  </tr>
                </thead>
                <tbody>
                  {playersData.map((player) => {
                    const currentBalance = player.balances[selectedCurrency.id] || 0;
                    return (
                      <tr key={player.playerId} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                        <td style={{ padding: '0.75rem 0.5rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{player.characterName}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>@{player.playerName}</span>
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input 
                              type="number" 
                              value={currentBalance}
                              onChange={(e) => handleUpdatePlayerBalance(player.playerId, selectedCurrency.id, parseInt(e.target.value) || 0)}
                              style={{
                                width: '130px', padding: '0.4rem 0.5rem', borderRadius: '4px',
                                border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)',
                                color: 'var(--text-primary)', outline: 'none', fontWeight: 'bold'
                              }}
                            />
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>unidades</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* ================= PORTAL DO MODAL DE CADASTRO / EDIÇÃO ================= */}
      {isModalOpen && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.75)', display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 9999, backdropFilter: 'blur(5px)'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-principal)', border: '1px solid var(--border-color)',
            borderRadius: '12px', width: '90%', maxWidth: '550px', display: 'flex', flexDirection: 'column',
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)', overflow: 'hidden', animation: 'scaleUp 0.2s ease'
          }}>
            {/* Header do Modal */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Coins size={18} style={{ color: 'var(--accent-color)' }} />
                {editingId !== null ? `Editar: ${formName || 'Moeda'}` : 'Cadastrar Padrão Monetário'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {/* Abas Supremas Internas do Modal */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)' }}>
              <button 
                type="button"
                onClick={() => setActiveModalTab('dados')}
                style={{
                  flex: 1, padding: '0.75rem', background: 'none', border: 'none', outline: 'none', cursor: 'pointer',
                  fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                  color: activeModalTab === 'dados' ? 'var(--accent-color)' : 'var(--text-secondary)',
                  borderBottom: activeModalTab === 'dados' ? '2px solid var(--accent-color)' : '2px solid transparent'
                }}
              >
                <Sliders size={14} /> Definições Base
              </button>
              <button 
                type="button"
                onClick={() => setActiveModalTab('distribuicao')}
                style={{
                  flex: 1, padding: '0.75rem', background: 'none', border: 'none', outline: 'none', cursor: 'pointer',
                  fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                  color: activeModalTab === 'distribuicao' ? 'var(--accent-color)' : 'var(--text-secondary)',
                  borderBottom: activeModalTab === 'distribuicao' ? '2px solid var(--accent-color)' : '2px solid transparent'
                }}
              >
                <Users size={14} /> Distribuir Fundos ({playersData.length})
              </button>
            </div>

            {/* Conteúdo do Formulário */}
            <form onSubmit={handleSaveCurrency} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
              
              {/* ABA 1: PROPRIEDADES DA MOEDA */}
              {activeModalTab === 'dados' && (
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Nome da Moeda</label>
                    <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} required placeholder="Ex: Peça de Ouro de Valíria"
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Raridade Cambial</label>
                      <select value={formRarity} onChange={(e) => setFormRarity(e.target.value as CurrencyItem['rarity'])}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                      >
                        <option value="Comum">Comum</option>
                        <option value="Incomum">Incomum</option>
                        <option value="Raro">Raro</option>
                        <option value="Épico">Épico</option>
                        <option value="Lendário">Lendário</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Lastro Emissão Máxima</label>
                      <input type="number" value={formTotalSupply} onChange={(e) => setFormTotalSupply(parseInt(e.target.value) || 0)} required min="0"
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Região Origem / Circulação</label>
                    <input type="text" value={formOrigin} onChange={(e) => setFormOrigin(e.target.value)} placeholder="Ex: Costa da Espada, Reinos do Leste"
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)', color: 'var(--text-primary)', outline: 'none' }}
                    />
                  </div>

                  {/* SELETOR VISUAL DE ÍCONES (GRID REAL) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Escolha o Ícone Representativo</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(50px, 1fr))', gap: '0.5rem' }}>
                      {Object.keys(AVAILABLE_ICONS).map((iconKey) => {
                        const isIconSelected = formIcon === iconKey;
                        return (
                          <button
                            key={iconKey}
                            type="button"
                            onClick={() => setFormIcon(iconKey as keyof typeof AVAILABLE_ICONS)}
                            style={{
                              padding: '0.75rem',
                              borderRadius: '6px',
                              backgroundColor: isIconSelected ? 'var(--accent-color)' : 'var(--bg-principal)',
                              border: isIconSelected ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                              color: isIconSelected ? '#fff' : 'var(--text-secondary)',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'all 0.1s ease'
                            }}
                          >
                            {AVAILABLE_ICONS[iconKey as keyof typeof AVAILABLE_ICONS]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 2: DISTRIBUIÇÃO DIRETA POR JOGADOR */}
              {activeModalTab === 'distribuicao' && (
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Defina o montante inicial que cada aventureiro possui armazenado na carteira física ou banco global.
                  </p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '240px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                    {playersData.map(player => (
                      <div 
                        key={player.playerId}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '0.65rem 0.75rem', borderRadius: '6px', backgroundColor: 'var(--bg-principal)',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{player.characterName}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>@{player.playerName}</span>
                        </div>

                        <input 
                          type="number"
                          min="0"
                          value={modalBalances[player.playerId] ?? 0}
                          onChange={(e) => setModalBalances({
                            ...modalBalances,
                            [player.playerId]: Math.max(0, parseInt(e.target.value) || 0)
                          })}
                          style={{
                            width: '110px', padding: '0.4rem 0.5rem', borderRadius: '4px',
                            border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-principal)',
                            color: 'var(--text-primary)', outline: 'none', textAlign: 'right', fontWeight: 'bold'
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Resumo Cambial Preventivo */}
                  <div style={{ 
                    marginTop: '0.5rem', padding: '0.75rem', borderRadius: '6px', 
                    backgroundColor: 'var(--bg-principal)', border: '1px solid var(--border-color)',
                    display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem'
                  }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Total Alocado Internamente:</span>
                    <strong style={{ color: getModalDistributedSum() > formTotalSupply ? '#ef4444' : 'var(--text-primary)' }}>
                      {getModalDistributedSum().toLocaleString()} / {formTotalSupply.toLocaleString()}
                    </strong>
                  </div>
                </div>
              )}

              {/* Footer de Ações do Modal */}
              <div style={{ 
                padding: '1rem 1.5rem', backgroundColor: 'var(--bg-principal)', 
                borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' 
              }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary-shop-action" style={{ padding: '0.6rem 1rem' }}>
                  Cancelar
                </button>
                <button type="submit" className="action-accent-button-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.2rem', height: 'auto' }}>
                  <Save size={16} />
                  <span>Salvar Definição</span>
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