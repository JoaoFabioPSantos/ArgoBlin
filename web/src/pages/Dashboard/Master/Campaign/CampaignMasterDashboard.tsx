// src/pages/Dashboard/CampaignMasterDashboard.tsx
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Menu, Sun, Moon, Store, Package, Users, Coins, Settings, ChevronLeft } from 'lucide-react';
import './CampaignMasterDashboard.css';

// Importação dos subcomponentes modulares
import ArgoTab from '../../../../components/Dashboard/Master/ArgoTab';
import ItemsTab from '../../../../components/Dashboard/Master/ItensTab';
import InventoriesTab from '../../../../components/Dashboard/Master/InventoriesTab';
import SmgTab from '../../../../components/Dashboard/Master/SmgTab';
import OptionsTab from '../../../../components/Dashboard/Master/OptionsTab';

interface ShopMock {
  id: number;
  name: string;
  type: string;
  isOpen: boolean;
  itemsCount: number;
}

export default function CampaignMasterDashboard() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('argo');

  const campaignTitle = "A Relíquia do Goblin de Prata"; 
  const todayDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const [shops, setShops] = useState<ShopMock[]>([
    { id: 1, name: 'Taverna do Goblin Fatiado', type: 'Estalagem & Alimentos', isOpen: true, itemsCount: 14 },
    { id: 2, name: 'Forja de Ferro de Gobliania', type: 'Armas & Armaduras', isOpen: true, itemsCount: 22 },
    { id: 3, name: 'Bazar Alquímico de Brasa', type: 'Poções & Ingredientes', isOpen: false, itemsCount: 8 },
  ]);

  const toggleShopStatus = (shopId: number) => {
    setShops(shops.map(shop => 
      shop.id === shopId ? { ...shop, isOpen: !shop.isOpen } : shop
    ));
  };

  // Função auxiliar para renderizar a view sem lag de rota
  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'argo':
        return <ArgoTab shops={shops} onToggleShopStatus={toggleShopStatus} />;
      case 'items':
        return <ItemsTab />;
      case 'inventories':
        return <InventoriesTab />;
      case 'smg':
        return <SmgTab />;
      case 'options':
        return <OptionsTab />;
      default:
        return <ArgoTab shops={shops} onToggleShopStatus={toggleShopStatus} />;
    }
  };

  return (
    <div className={`campaign-master-layout ${isDarkMode ? 'dark-theme' : 'light-theme'}`}>
      
      {/* ================= HEADER SUPERIOR ================= */}
      <header className="campaign-top-header">
        <div className="header-left-area">
          <button 
            className="sidebar-toggle-trigger-btn"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            title={isSidebarOpen ? "Recolher Menu" : "Expandir Menu"}
          >
            <Menu size={20} />
          </button>
          <div className="campaign-identity-meta">
            <h1 className="header-campaign-name">{campaignTitle}</h1>
            <span className="header-current-date">{todayDate}</span>
          </div>
        </div>

        <div className="header-right-area">
          <button 
            className="theme-switcher-toggle-btn" 
            onClick={() => setIsDarkMode(!isDarkMode)}
            title={isDarkMode ? "Mudar para Modo Claro" : "Mudar para Modo Noturno"}
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <div className="user-profile-badge-zone">
            <span className="user-profile-name">Goblin_Fatiado</span>
            <div className="user-avatar-skeleton">GM</div>
          </div>
        </div>
      </header>

      <div className="campaign-workspace-wrapper">
        
        {/* ================= SIDEBAR RETRÁTIL ================= */}
        <aside className={`campaign-sidebar-nav ${isSidebarOpen ? 'expanded' : 'collapsed'}`}>
          <nav className="sidebar-menu-links">
            <button 
              className={`sidebar-menu-item ${activeTab === 'argo' ? 'active' : ''}`}
              onClick={() => setActiveTab('argo')}
              title={!isSidebarOpen ? "Argo" : ""}
            >
              <Store size={20} className="sidebar-icon" />
              <span className="sidebar-link-text">Argo</span>
            </button>

            <button 
              className={`sidebar-menu-item ${activeTab === 'items' ? 'active' : ''}`}
              onClick={() => setActiveTab('items')}
              title={!isSidebarOpen ? "Itens" : ""}
            >
              <Package size={20} className="sidebar-icon" />
              <span className="sidebar-link-text">Itens</span>
            </button>

            <button 
              className={`sidebar-menu-item ${activeTab === 'inventories' ? 'active' : ''}`}
              onClick={() => setActiveTab('inventories')}
              title={!isSidebarOpen ? "Inventário dos Jogadores" : ""}
            >
              <Users size={20} className="sidebar-icon" />
              <span className="sidebar-link-text">Inventário dos Jogadores</span>
            </button>

            <button 
              className={`sidebar-menu-item ${activeTab === 'smg' ? 'active' : ''}`}
              onClick={() => setActiveTab('smg')}
              title={!isSidebarOpen ? "SMG" : ""}
            >
              <Coins size={20} className="sidebar-icon" />
              <span className="sidebar-link-text">SMG</span>
            </button>

            <button 
              className={`sidebar-menu-item ${activeTab === 'options' ? 'active' : ''}`}
              onClick={() => setActiveTab('options')}
              title={!isSidebarOpen ? "Opções da Expedição" : ""}
            >
              <Settings size={20} className="sidebar-icon" />
              <span className="sidebar-link-text">Opções da Expedição</span>
            </button>
          </nav>

          <div className="sidebar-footer-action">
            <button 
              className="sidebar-back-button" 
              onClick={() => navigate('/dashboard/mestre')}
              title={!isSidebarOpen ? "Sair da Mesa" : ""}
            >
              <ChevronLeft size={16} className="sidebar-icon" />
              <span className="sidebar-link-text">Sair da Mesa</span>
            </button>
          </div>
        </aside>

        {/* ================= VIEWPORT DINÂMICO MODULAR ================= */}
        <main className="campaign-dynamic-viewport">
          {renderActiveTabContent()}
        </main>
      </div>
    </div>
  );
}