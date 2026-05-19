// src/components/Dashboard/DashboardHeader.tsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, LogOut, User } from 'lucide-react';
import ThemeSwitch from '../UI/ThemeSwitch';
import './DashboardHeader.css';

interface DashboardHeaderProps {
  username: string;
}

export default function DashboardHeader({ username }: DashboardHeaderProps) {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Fecha o menu se o usuário clicar fora dele
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = (): void => {
    // Futura limpeza de tokens/sessão
    navigate('/login');
  };

  return (
    <header className="dashboard-header">
      <div className="header-left-profile" ref={menuRef}>
        {/* Gatilho do Perfil */}
        <button 
          className="profile-trigger-button" 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-haspopup="true"
          aria-expanded={isMenuOpen}
        >
          <div className="profile-avatar">
            <User size={20} />
          </div>
          <span className="profile-username">{username}</span>
        </button>

        {/* Menu Suspenso (Aparece posicionado acima/sobre o card de perfil) */}
        {isMenuOpen && (
          <div className="profile-dropdown-menu">
            <div className="dropdown-user-info">
              <p className="dropdown-label">Logado como</p>
              <p className="dropdown-name">@{username}</p>
            </div>
            <div className="dropdown-divider"></div>
            
            <button className="dropdown-item" onClick={() => navigate('/configuracoes')}>
              <Settings size={16} />
              <span>Configurações da Conta</span>
            </button>
            
            <button className="dropdown-item logout" onClick={handleLogout}>
              <LogOut size={16} />
              <span>Sair da Dashboard</span>
            </button>
          </div>
        )}
      </div>

      <div className="header-right-actions">
        <ThemeSwitch />
      </div>
    </header>
  );
}