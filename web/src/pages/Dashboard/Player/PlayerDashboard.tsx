// src/pages/Dashboard/PlayerDashboard.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, CalendarDays, ArrowLeftRight } from 'lucide-react';
import DashboardHeader from '../../../components/Dashboard/DashboardHeader';
import './PlayerDashboard.css';

type CampaignStatus = 'Em andamento' | 'Finalizada';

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

export default function PlayerDashboard() {
  const navigate = useNavigate();

  // Estados dos Filtros e Ferramentas
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('todos');
  const [filterStyle, setFilterStyle] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [sortDateThreshold, setSortDateThreshold] = useState<string>('');

  // Banco de dados fake do jogador (Apenas campanhas ativas ou concluídas aparecem aqui)
  const mockCampaigns: CampaignMock[] = [
    {
      id: 1,
      title: 'A Relíquia do Goblin de Prata',
      type: 'Curta',
      style: 'dark',
      universe: 'Mundo Medieval / ArGobliania',
      playersCount: 5,
      bgImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop',
      startDate: '2026-02-15',
      status: 'Em andamento'
    },
    {
      id: 3,
      title: 'O Enigma das Minas de Brasa',
      type: 'Longa',
      style: 'medieval',
      universe: 'Mundo Medieval / ArGobliania',
      playersCount: 6,
      bgImage: 'https://images.unsplash.com/photo-1619266465172-02a857c3556d?q=80&w=1331&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
      startDate: '2025-10-05',
      status: 'Finalizada'
    }
  ];

  const formatDateDisplay = (dateString: string): string => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };

  const getStatusClass = (status: CampaignStatus): string => {
    return status === 'Em andamento' ? 'status-active' : 'status-finished';
  };

  // Regra de Filtro e Ordenação Dinâmica
  const filteredCampaigns = mockCampaigns
    .filter((campaign) => {
      const matchesSearch = campaign.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'todos' || campaign.type === filterType;
      const matchesStyle = filterStyle === 'todos' || campaign.style === filterStyle;
      const matchesStatus = filterStatus === 'todos' || campaign.status === filterStatus;
      const matchesDate = !sortDateThreshold || campaign.startDate >= sortDateThreshold;

      return matchesSearch && matchesType && matchesStyle && matchesStatus && matchesDate;
    })
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  return (
    <div className="dashboard-layout-container">
      {/* Nome mockado do usuário mantendo o padrão */}
      <DashboardHeader username="Goblin_Fatiado" />

      <main className="dashboard-main-content">
        
        {/* Topo com Título Customizado e Botão de Troca */}
        <div className="dashboard-top-headline-area">
          <div className="headline-spacer"></div>
          
          <h2 className="dashboard-main-title">
            Escolha a sua expedição para continuar jogando
          </h2>
          
          {/* Botão Chamativo para Alternar de volta para a visão de Mestre */}
          <button 
            className="switch-dashboard-button-highlight mestre-theme-btn"
            onClick={() => navigate('/dashboard/mestre')}
            title="Mudar para visão de Mestre"
          >
            <ArrowLeftRight size={16} />
            <span>Painel do Mestre</span>
          </button>
        </div>

        {/* Seção de Filtros */}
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
                <option value="medieval">Medieval</option>
                <option value="futurista">Futurista</option>
                <option value="dark">Dark Fantasy</option>
              </select>
            </div>

            {/* Filtro de Status Exclusivo do Jogador (Sem a opção "Em construção") */}
            <div className="filter-select-wrapper">
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="todos">Todos os Status</option>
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

        {/* Grid de Cards Fluido */}
        <section className="campaign-cards-grid-fluid">
          {filteredCampaigns.map((campaign) => (
            <div 
              key={campaign.id} 
              className="campaign-adventure-card"
              style={{ backgroundImage: `linear-gradient(to top, rgba(0, 0, 0, 0.9) 25%, rgba(0, 0, 0, 0.3) 100%), url(${campaign.bgImage})` }}
            >
              <div className="card-top-badges-row">
                <span className="campaign-badge-duration">{campaign.type}</span>
                <span className={`campaign-badge-status ${getStatusClass(campaign.status)}`}>
                  {campaign.status}
                </span>
              </div>

              <div className="card-visible-default-content">
                <h3 className="campaign-card-title">{campaign.title}</h3>
                <p className="campaign-card-date-label">Início: {formatDateDisplay(campaign.startDate)}</p>
              </div>

              <div className="card-overlay-hover-details">
                <div className="hover-details-inner">
                  <p className="detail-meta-item">
                    <strong>Universo:</strong> {campaign.universe}
                  </p>
                  <p className="detail-meta-item">
                    <strong>Estilo:</strong> {campaign.style.charAt(0).toUpperCase() + campaign.style.slice(1)}
                  </p>
                  <p className="detail-meta-item">
                    <strong>Seu Início:</strong> {formatDateDisplay(campaign.startDate)}
                  </p>
                  <div className="hover-footer-stats">
                    <span className="players-counter-tag">
                      👥 {campaign.playersCount} Jogadores no grupo
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {filteredCampaigns.length === 0 && (
            <div className="no-campaigns-found-feedback">
              <p>Nenhuma expedição ativa ou finalizada corresponde aos filtros.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}