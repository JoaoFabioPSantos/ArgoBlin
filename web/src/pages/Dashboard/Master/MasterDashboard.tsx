// src/pages/Dashboard/MasterDashboard.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, CalendarDays, ArrowLeftRight } from 'lucide-react';
import DashboardHeader from '../../../components/Dashboard/DashboardHeader';
import './MasterDashboard.css';

// Definição dos tipos de Status aceitos pelo sistema
type CampaignStatus = 'Em construção' | 'Em andamento' | 'Finalizada';

interface CampaignMock {
  id: number;
  title: string;
  type: 'Curta' | 'Longa';
  style: string;
  universe: string;
  playersCount: number;
  bgImage: string;
  startDate: string; // Formato YYYY-MM-DD
  status: CampaignStatus;
}

export default function MasterDashboard() {
  const navigate = useNavigate();

  // Estados dos Filtros e Ferramentas
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('todos');
  const [filterStyle, setFilterStyle] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [sortDateThreshold, setSortDateThreshold] = useState<string>('');

  // Mockups de Expedições com as novas propriedades de Data e Status
  // Mockups de Expedições com as novas propriedades de Data, Status e Imagens temáticas
  const mockCampaigns: CampaignMock[] = [
    {
      id: 1,
      title: 'A Relíquia do Goblin de Prata',
      type: 'Curta',
      style: 'Dark Fantasy',
      universe: 'Mundo Medieval / ArGobliania',
      playersCount: 5,
      // Uma arte misteriosa de uma masmorra antiga com tons de pedra e névoa
      bgImage: 'https://images.unsplash.com/photo-1778994549970-d9a5470cf5d1?q=80&w=1446&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
      startDate: '2026-02-15',
      status: 'Em andamento'
    },
    {
      id: 2,
      title: 'Operação Abismo de Ferro',
      type: 'Longa',
      style: 'futurista',
      universe: 'Futurista / Neo-Metrópole',
      playersCount: 4,
      bgImage: 'https://images.unsplash.com/photo-1535391879778-3bae11d29a24?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
      startDate: '2026-05-10',
      status: 'Em construção'
    }
  ];

  // Função auxiliar para formatar a exibição da data localmente (DD/MM/AAAA)
  const formatDateDisplay = (dateString: string): string => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };

  // Função para retornar a classe de cor correspondente ao status
  const getStatusClass = (status: CampaignStatus): string => {
    switch (status) {
      case 'Em construção': return 'status-building';
      case 'Em andamento': return 'status-active';
      case 'Finalizada': return 'status-finished';
      default: return '';
    }
  };

  // Processamento de Filtros e Ordenação combinados
  const filteredCampaigns = mockCampaigns
    .filter((campaign) => {
      const matchesSearch = campaign.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'todos' || campaign.type === filterType;
      const matchesStyle = filterStyle === 'todos' || campaign.style === filterStyle;
      const matchesStatus = filterStatus === 'todos' || campaign.status === filterStatus;
      
      // Se houver uma data estipulada, filtra apenas campanhas a partir ou iguais àquela data
      const matchesDate = !sortDateThreshold || campaign.startDate >= sortDateThreshold;

      return matchesSearch && matchesType && matchesStyle && matchesStatus && matchesDate;
    })
    // Ordenação cronológica automática baseada na proximidade da data
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  return (
    <div className="dashboard-layout-container">
      <DashboardHeader username="Goblin_Fatiado" />

      <main className="dashboard-main-content">
        
        {/* Topo com Título Centralizado e Botão de Troca de Painel Lateral */}
        <div className="dashboard-top-headline-area">
          <div className="headline-spacer"></div> {/* Equilíbrio visual */}
          
          <h2 className="dashboard-main-title">
            Escolha sua expedição para continuar narrando
          </h2>
          
          {/* Botão Chamativo para Alternar de Dashboard */}
          <button 
            className="switch-dashboard-button-highlight"
            onClick={() => navigate('/dashboard/jogador')}
            title="Mudar para visão de Jogador"
          >
            <ArrowLeftRight size={16} />
            <span>Painel do Jogador</span>
          </button>
        </div>

        {/* Seção de Filtros e Ferramentas de Busca Reformulada */}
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
            {/* Filtro: Tipo */}
            <div className="filter-select-wrapper">
              <SlidersHorizontal size={14} className="select-icon" />
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="todos">Todos os Tipos</option>
                <option value="Curta">Apenas Curtas</option>
                <option value="Longa">Apenas Longas</option>
              </select>
            </div>

            {/* Filtro: Estilo */}
            <div className="filter-select-wrapper">
              <select value={filterStyle} onChange={(e) => setFilterStyle(e.target.value)}>
                <option value="todos">Todos os Estilos</option>
                <option value="medieval">Medieval</option>
                <option value="futurista">Futurista</option>
                <option value="dark">Dark Fantasy</option>
              </select>
            </div>

            {/* Filtro Novo: Status da Campanha */}
            <div className="filter-select-wrapper">
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="todos">Todos os Status</option>
                <option value="Em construção">Em Construção</option>
                <option value="Em andamento">Em Andamento</option>
                <option value="Finalizada">Finalizadas</option>
              </select>
            </div>

            {/* Seletor Avançado de Data de Início para Ordenação */}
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
                <button 
                  className="clear-date-button" 
                  onClick={() => setSortDateThreshold('')}
                  title="Limpar filtro de data"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Grade Avançada preenchendo o máximo horizontalmente (Grid Auto-Fill) */}
        <section className="campaign-cards-grid-fluid">
          {filteredCampaigns.map((campaign) => (
            <div 
              key={campaign.id} 
              className="campaign-adventure-card"
              style={{ backgroundImage: `linear-gradient(to top, rgba(0, 0, 0, 0.9) 25%, rgba(0, 0, 0, 0.3) 100%), url(${campaign.bgImage})` }}
            >
              {/* Badges do Topo do Card */}
              <div className="card-top-badges-row">
                <span className="campaign-badge-duration">{campaign.type}</span>
                <span className={`campaign-badge-status ${getStatusClass(campaign.status)}`}>
                  {campaign.status}
                </span>
              </div>

              {/* Conteúdo Visível Padrão (Inferior do card) */}
              <div className="card-visible-default-content">
                <h3 className="campaign-card-title">{campaign.title}</h3>
                <p className="campaign-card-date-label">Início: {formatDateDisplay(campaign.startDate)}</p>
              </div>

              {/* Camada Invisível: Revelada no Hover (Mouse por cima) */}
              <div className="card-overlay-hover-details">
                <div className="hover-details-inner">
                  <p className="detail-meta-item">
                    <strong>Universo:</strong> {campaign.universe}
                  </p>
                  <p className="detail-meta-item">
                    <strong>Estilo:</strong> {campaign.style.charAt(0).toUpperCase() + campaign.style.slice(1)}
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
    </div>
  );
}