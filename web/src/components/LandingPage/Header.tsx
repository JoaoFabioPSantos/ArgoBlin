// src/components/LandingPage/Header.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom'; // Importado o useNavigate
import { Menu, X } from 'lucide-react';
import ThemeSwitch from '../UI/ThemeSwitch';
import './Header.css';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const navigate = useNavigate(); // Inicializado o hook de navegação

  const toggleMenu = (): void => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = (): void => {
    setIsMenuOpen(false);
  };

  // Função para gerenciar o clique no botão de Dashboard
  const handleDashboardClick = (): void => {
    closeMenu(); // Garante que o menu mobile feche se estiver aberto
    navigate('/login'); // Redireciona o usuário para a página de login
  };

  return (
    <header className="landing-header">
      <div className="header-container">
        {/* Logotipo */}
        <div className="header-logo">
          <Link to="/" onClick={closeMenu}>
            <span className="logo-icon">🪙</span>
            <span className="logo-text">ArGo<span className="logo-sub">blin</span></span>
          </Link>
        </div>

        {/* Menu de Navegação - Classe dinâmica para mobile */}
        <nav className={`header-nav ${isMenuOpen ? 'is-open' : ''}`}>
          <ul className="nav-list">
            <li>
              <Link to="/" className="nav-link active" onClick={closeMenu}>Home</Link>
            </li>
            <li>
              <Link to="/documentacao" className="nav-link" onClick={closeMenu}>Documentação</Link>
            </li>
            <li>
              <Link to="/sobre" className="nav-link" onClick={closeMenu}>Sobre</Link>
            </li>
            <li>
              <Link to="/suporte" className="nav-link" onClick={closeMenu}>Suporte</Link>
            </li>
            {/* Esse item só vai aparecer dentro do menu mobile para economizar espaço */}
            <li className="mobile-only-action">
              <button 
                className="silver-nav-button full-width"
                onClick={handleDashboardClick}
              >
                Dashboard
              </button>
            </li>
          </ul>
        </nav>

        {/* Ações da Direita (Desktop) e Gatilhos Mobile */}
        <div className="header-actions">
          <ThemeSwitch />
          
          {/* Botão Desktop com redirecionamento para o login */}
          <button 
            className="silver-nav-button desktop-only"
            onClick={handleDashboardClick}
          >
            Dashboard
          </button>

          {/* Botão Hamburguer - Visível apenas em telas menores */}
          <button 
            className="mobile-menu-toggle" 
            onClick={toggleMenu}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
}