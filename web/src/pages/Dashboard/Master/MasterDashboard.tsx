// src/pages/Dashboard/MasterDashboard.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, CalendarDays, ArrowLeftRight, Plus, Pencil, X } from 'lucide-react';
import DashboardHeader from '../../../components/Dashboard/DashboardHeader';
import './MasterDashboard.css';

type CampaignStatus = 'Em construção' | 'Em andamento' | 'Finalizada';

interface CampaignMock {
  id: number;
  title: string;
  type: 'Curta' | 'Longa';
  style: string; 
  universe: string;
  playersCount: number;
  bgImage: string;
  startDate: string; 
  status: CampaignStatus;
}

export default function MasterDashboard() {
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState<CampaignMock[]>([
    {
      id: 1,
      title: 'A Relíquia do Goblin de Prata',
      type: 'Curta',
      style: 'Dark Fantasy',
      universe: 'Mundo Medieval / ArGobliania',
      playersCount: 5,
      bgImage: 'https://images.unsplash.com/photo-1778994549970-d9a5470cf5d1?q=80&w=1446&auto=format&fit=crop',
      startDate: '2026-02-15',
      status: 'Em andamento'
    },
    {
      id: 2,
      title: 'Operação Abismo de Ferro',
      type: 'Longa',
      style: 'Futurista',
      universe: 'Futurista / Neo-Metrópole',
      playersCount: 4,
      bgImage: 'https://images.unsplash.com/photo-1535391879778-3bae11d29a24?q=80&w=1170&auto=format&fit=crop',
      startDate: '2026-05-10',
      status: 'Em construção'
    }
  ]);

  const [availableUniverses, setAvailableUniverses] = useState<string[]>([
    'Mundo Medieval / ArGobliania',
    'Futurista / Neo-Metrópole',
    'Cyberpunk / Tech'
  ]);
  
  const [availableStyles, setAvailableStyles] = useState<string[]>([
    'Dark Fantasy', 'Futurista', 'Medieval', 'Cyberpunk', 'Steampunk'
  ]);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('todos');
  const [filterStyle, setFilterStyle] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [sortDateThreshold, setSortDateThreshold] = useState<string>('');

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingCampaignId, setEditingCampaignId] = useState<number | null>(null);

  const [formTitle, setFormTitle] = useState<string>('');
  const [formType, setFormType] = useState<'Curta' | 'Longa'>('Curta');
  const [formUniverse, setFormUniverse] = useState<string>('');
  const [isCreatingCustomUniverse, setIsCreatingCustomUniverse] = useState<boolean>(false);
  const [customUniverseText, setCustomUniverseText] = useState<string>('');
  
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [newCustomTag, setNewCustomTag] = useState<string>('');

  const openCreateModal = () => {
    setEditingCampaignId(null);
    setFormTitle('');
    setFormType('Curta');
    setFormUniverse(availableUniverses[0] || '');
    setIsCreatingCustomUniverse(false);
    setCustomUniverseText('');
    setSelectedStyles([]);
    setIsModalOpen(true);
  };

  const openEditModal = (campaign: CampaignMock, e: React.MouseEvent) => {
    e.stopPropagation(); 
    setEditingCampaignId(campaign.id);
    setFormTitle(campaign.title);
    setFormType(campaign.type);
    
    if (availableUniverses.includes(campaign.universe)) {
      setFormUniverse(campaign.universe);
      setIsCreatingCustomUniverse(false);
    } else {
      setFormUniverse('custom');
      setIsCreatingCustomUniverse(true);
      setCustomUniverseText(campaign.universe);
    }

    const stylesArray = campaign.style.split(', ').filter(Boolean);
    setSelectedStyles(stylesArray);
    setIsModalOpen(true);
  };

  const toggleStyleTag = (style: string) => {
    if (selectedStyles.includes(style)) {
      setSelectedStyles(selectedStyles.filter(s => s !== style));
    } else {
      setSelectedStyles([...selectedStyles, style]);
    }
  };

  const handleAddNewCustomTag = () => {
    const trimmed = newCustomTag.trim();
    if (trimmed && !availableStyles.includes(trimmed)) {
      setAvailableStyles([...availableStyles, trimmed]);
      setSelectedStyles([...selectedStyles, trimmed]);
      setNewCustomTag('');
    }
  };

  // Nova função para deletar tags da lista de disponíveis
  const handleDeleteStyleTag = (styleToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Evita marcar/desmarcar a tag ao clicar no X
    setAvailableStyles(availableStyles.filter(style => style !== styleToDelete));
    setSelectedStyles(selectedStyles.filter(style => style !== styleToDelete));
  };

  const handleSaveCampaign = (e: React.FormEvent) => {
    e.preventDefault();

    const finalUniverse = isCreatingCustomUniverse ? customUniverseText.trim() : formUniverse;
    if (isCreatingCustomUniverse && customUniverseText.trim() && !availableUniverses.includes(customUniverseText.trim())) {
      setAvailableUniverses([...availableUniverses, customUniverseText.trim()]);
    }

    const finalStylesString = selectedStyles.join(', ') || 'Nenhum';

    if (editingCampaignId !== null) {
      setCampaigns(campaigns.map(camp => {
        if (camp.id === editingCampaignId) {
          return {
            ...camp,
            title: formTitle,
            type: formType,
            universe: finalUniverse,
            style: finalStylesString
          };
        }
        return camp;
      }));
    } else {
      const newCampaign: CampaignMock = {
        id: Date.now(),
        title: formTitle,
        type: formType,
        universe: finalUniverse,
        style: finalStylesString,
        playersCount: 0,
        bgImage: formType === 'Curta' 
          ? 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop'
          : 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=800&auto=format&fit=crop',
        startDate: new Date().toISOString().split('T')[0], 
        status: 'Em construção'
      };
      setCampaigns([...campaigns, newCampaign]);
    }

    setIsModalOpen(false);
  };

  const formatDateDisplay = (dateString: string): string => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };

  const getStatusClass = (status: CampaignStatus): string => {
    switch (status) {
      case 'Em construção': return 'status-building';
      case 'Em andamento': return 'status-active';
      case 'Finalizada': return 'status-finished';
      default: return '';
    }
  };

  const filteredCampaigns = campaigns
    .filter((campaign) => {
      const matchesSearch = campaign.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'todos' || campaign.type === filterType;
      const matchesStyle = filterStyle === 'todos' || campaign.style.toLowerCase().includes(filterStyle.toLowerCase());
      const matchesStatus = filterStatus === 'todos' || campaign.status === filterStatus;
      const matchesDate = !sortDateThreshold || campaign.startDate >= sortDateThreshold;

      return matchesSearch && matchesType && matchesStyle && matchesStatus && matchesDate;
    })
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  return (
    <div className="dashboard-layout-container">
      <DashboardHeader username="Goblin_Fatiado" />

      <main className="dashboard-main-content">
        
        <div className="dashboard-top-headline-area">
          <button className="create-expedition-button-highlight" onClick={openCreateModal}>
            <Plus size={18} />
            <span>Criar Expedição</span>
          </button>
          
          <h2 className="dashboard-main-title">
            Escolha sua expedição para continuar narrando
          </h2>
          
          <button 
            className="switch-dashboard-button-highlight"
            onClick={() => navigate('/dashboard/jogador')}
            title="Mudar para visão de Jogador"
          >
            <ArrowLeftRight size={16} />
            <span>Painel do Jogador</span>
          </button>
        </div>

        {/* Filtros */}
        <section className="filters-toolbar-container">
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon-inside" />
            <input 
              type="text" 
              placeholder="Buscar expedição por nome..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="select-filters-group">
            <div className="filter-select-wrapper">
              <SlidersHorizontal size={14} className="select-icon" />
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="todos">Todos os Tipos</option>
                <option value="Curta">Apenas Curtas</option>
                <option value="Longa">Apenas Longas</option>
              </select>
            </div>

            <div className="filter-select-wrapper">
              <select value={filterStyle} onChange={(e) => setFilterStyle(e.target.value)}>
                <option value="todos">Todos os Estilos</option>
                {availableStyles.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="filter-select-wrapper">
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="todos">Todos os Status</option>
                <option value="Em construção">Em Construção</option>
                <option value="Em andamento">Em Andamento</option>
                <option value="Finalizada">Finalizadas</option>
              </select>
            </div>

            <div className="date-picker-filter-wrapper">
              <CalendarDays size={16} className="date-filter-icon" />
              <span className="date-picker-label">A partir de:</span>
              <input 
                type="date" 
                value={sortDateThreshold} 
                onChange={(e) => setSortDateThreshold(e.target.value)}
                className="inline-date-input"
              />
              {sortDateThreshold && (
                <button className="clear-date-button" onClick={() => setSortDateThreshold('')}>✕</button>
              )}
            </div>
          </div>
        </section>

        {/* Grade de Cards */}
        <section className="campaign-cards-grid-fluid">
          {filteredCampaigns.map((campaign) => (
            <div 
              key={campaign.id} 
              className="campaign-adventure-card"
              style={{ backgroundImage: `linear-gradient(to top, rgba(0, 0, 0, 0.9) 25%, rgba(0, 0, 0, 0.3) 100%), url(${campaign.bgImage})` }}
              onClick={() => navigate(`/dashboard/mestre/${campaign.id}`)}
            >
              {/* Botão Flutuante de Edição Rápida (Acionado estritamente via Hover CSS) */}
              <button 
                className="quick-edit-hover-trigger" 
                title="Editar expedição"
                onClick={(e) => openEditModal(campaign, e)}
              >
                <Pencil size={14} />
              </button>

              {/* Badges superiores limpos */}
              <div className="card-top-badges-row">
                <div className="card-top-left-badges">
                  <span className="campaign-badge-duration">{campaign.type}</span>
                  <span className={`campaign-badge-status ${getStatusClass(campaign.status)}`}>
                    {campaign.status}
                  </span>
                </div>
              </div>

              {/* Título e Data Base */}
              <div className="card-visible-default-content">
                <h3 className="campaign-card-title">{campaign.title}</h3>
                <p className="campaign-card-date-label">Início: {formatDateDisplay(campaign.startDate)}</p>
              </div>

              {/* Camada Hover de detalhes */}
              <div className="card-overlay-hover-details">
                <div className="hover-details-inner">
                  {/* Título duplicado mantido aqui para persistir e não sumir no hover */}
                  <h3 className="campaign-card-title-hover-duplicate">{campaign.title}</h3>
                  
                  <p className="detail-meta-item">
                    <strong>Universo:</strong> {campaign.universe}
                  </p>
                  <p className="detail-meta-item">
                    <strong>Estilo/Tags:</strong> {campaign.style}
                  </p>
                  <p className="detail-meta-item">
                    <strong>Data de Início:</strong> {formatDateDisplay(campaign.startDate)}
                  </p>
                  <div className="hover-footer-stats">
                    <span className="players-counter-tag">
                      👥 {campaign.playersCount} Jogadores na mesa
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {filteredCampaigns.length === 0 && (
            <div className="no-campaigns-found-feedback">
              <p>Nenhuma expedição encontrada para os filtros selecionados.</p>
            </div>
          )}
        </section>
      </main>

      {/* ================= MODAL DE CRIAÇÃO / EDIÇÃO DE EXPEDIÇÃO ================= */}
      {isModalOpen && (
        <div className="modal-overlay-backdrop">
          <div className="modal-container-box">
            <div className="modal-header-row">
              <h3>{editingCampaignId !== null ? '⚙️ Editar Expedição' : '📜 Nova Expedição'}</h3>
              <button className="modal-close-icon-btn" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCampaign} className="modal-form-body">
              <div className="form-input-group">
                <label>Nome da Expedição</label>
                <input 
                  type="text" 
                  required 
                  placeholder="Ex: A Vingança de ArGobliania..."
                  value={formTitle} 
                  onChange={(e) => setFormTitle(e.target.value)}
                />
              </div>

              <div className="form-input-group">
                <label>Duração da Aventura</label>
                <div className="form-radio-toggle-group">
                  <button 
                    type="button"
                    className={`radio-toggle-btn ${formType === 'Curta' ? 'active' : ''}`}
                    onClick={() => setFormType('Curta')}
                  >
                    Expedição Curta
                  </button>
                  <button 
                    type="button"
                    className={`radio-toggle-btn ${formType === 'Longa' ? 'active' : ''}`}
                    onClick={() => setFormType('Longa')}
                  >
                    Expedição Longa
                  </button>
                </div>
              </div>

              <div className="form-input-group">
                <label>Universo / Cenário</label>
                <select 
                  value={isCreatingCustomUniverse ? 'custom' : formUniverse}
                  onChange={(e) => {
                    if (e.target.value === 'custom') {
                      setIsCreatingCustomUniverse(true);
                    } else {
                      setIsCreatingCustomUniverse(false);
                      setFormUniverse(e.target.value);
                    }
                  }}
                >
                  {availableUniverses.map(uni => (
                    <option key={uni} value={uni}>{uni}</option>
                  ))}
                  <option value="custom">+ Adicionar novo universo...</option>
                </select>

                {isCreatingCustomUniverse && (
                  <input 
                    type="text"
                    className="custom-universe-input-fade"
                    required
                    placeholder="Digite o nome do novo universo..."
                    value={customUniverseText}
                    onChange={(e) => setCustomUniverseText(e.target.value)}
                  />
                )}
              </div>

              {/* Seção das Labels/Tags com botão de exclusão interna */}
              <div className="form-input-group">
                <label>Temáticas & Estilos (Selecione os labels)</label>
                <div className="modal-tags-selection-wrapper">
                  {availableStyles.map(style => {
                    const isSelected = selectedStyles.includes(style);
                    return (
                      <span 
                        key={style}
                        className={`clickable-form-tag-label ${isSelected ? 'selected' : ''}`}
                        onClick={() => toggleStyleTag(style)}
                      >
                        <span className="tag-label-text-content">{style}</span>
                        <button 
                          type="button" 
                          className="delete-tag-inline-x"
                          title={`Remover tag "${style}" definitivamente`}
                          onClick={(e) => handleDeleteStyleTag(style, e)}
                        >
                          ✕
                        </button>
                      </span>
                    );
                  })}
                </div>

                <div className="add-new-tag-inline-form">
                  <input 
                    type="text" 
                    placeholder="Nova tag..." 
                    value={newCustomTag}
                    onChange={(e) => setNewCustomTag(e.target.value)}
                  />
                  <button type="button" onClick={handleAddNewCustomTag}>
                    + Inserir Tag
                  </button>
                </div>
              </div>

              <div className="modal-actions-footer">
                <button type="button" className="btn-cancel-modal" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-submit-modal">
                  {editingCampaignId !== null ? 'Salvar Alterações' : 'Iniciar Expedição'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}