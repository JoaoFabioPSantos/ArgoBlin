// src/pages/Landing/MainPage.tsx
import React from 'react';
import Header from '../../components/LandingPage/Header';
import './MainPage.css';

export default function MainPage() {
  return (
    <div className="main-page-layout">
      {/* O Header fixo no topo */}
      <Header />

      {/* Conteúdo de introdução da página */}
      <section className="hero-section">
        <h2>Faça o Controle de Itens & Comercial da sua Expedição</h2>
        <p className="hero-subtitle">
          Gerencie inventários de expedições, configure tabelas cambiais complexas 
          e automatize o mercado P2P do seu RPG com a agilidade de um Goblin de Prata.
        </p>
      </section>

      {/* Bloco dividido encostado nas extremidades laterais e inferiores */}
      <section className="dashboards-split-container">
        
        {/* ESQUERDA: Dashboard do Jogador */}
        <div className="dashboard-block player">
          <div className="block-icon">🎒</div>
          <h3 className="block-title">Jogador da Expedição</h3>
          
          <ul className="block-specifications">
            <li><span className="spec-bullet">›</span> Gerenciamento de inventário individual de carga.</li>
            <li><span className="spec-bullet">›</span> Envio de propostas de comércio P2P entre jogadores.</li>
            <li><span className="spec-bullet">›</span> Registro em tempo real de moedas e saques de masmorras.</li>
            <li><span className="spec-bullet">›</span> Histórico de transações comerciais entre comerciantes.</li>
          </ul>
        </div>

        {/* DIREITA: Dashboard do Mestre */}
        <div className="dashboard-block master">
          <div className="block-icon">📜</div>
          <h3 className="block-title">Narrador da História</h3>
          
          <ul className="block-specifications">
            <li><span className="spec-bullet">›</span> Controle total do estoque global do ecossistema.</li>
            <li><span className="spec-bullet">›</span> Configuração e auditoria de tabelas cambiais da sessão.</li>
            <li><span className="spec-bullet">›</span> Aprovação ou veto de transações entre jogadores e o sistema críticas.</li>
            <li><span className="spec-bullet">›</span> Criação de itens customizados com peso e raridade.</li>
          </ul>
        </div>

      </section>
    </div>
  );
}