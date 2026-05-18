import React from 'react';
import { useNavigate } from 'react-router-dom';
import './NotFound.css'

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="not-found-container">
      <div className="not-found-content">
        {/* Ícone ou Identificador Visual do Universo de Argo */}
        <div className="not-found-icon">🪙</div>
        
        <h1 className="not-found-title">Erro 404</h1>
        <p className="not-found-message">
          Esta rota não existe ainda; Tente outra hora
        </p>

        {/* Botão Centralizado com Estética Prateada Minimalista */}
        <button 
          className="silver-action-button"
          onClick={() => navigate('/')}
        >
          Voltar para a Taverna Inicial
        </button>
      </div>
    </div>
  );
}