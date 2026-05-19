// src/pages/Auth/ForgotPassword.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react'; // Importando os ícones do olho
import ThemeSwitch from '../../components/UI/ThemeSwitch';
import './Login.css'; 

type RecoveryStep = 'EMAIL' | 'CODE' | 'RESET';

export default function ForgotPassword() {
  const navigate = useNavigate();
  
  // Estados do Fluxo
  const [step, setStep] = useState<RecoveryStep>('EMAIL');
  
  // Estados dos Campos
  const [email, setEmail] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  // Estados de Visibilidade das Senhas
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // Envio do E-mail (Etapa 1)
  const handleEmailSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    console.log('Solicitando código para:', email);
    setStep('CODE');
  };

  // Validação do Código (Etapa 2)
  const handleCodeSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    console.log('Validando código:', code);
    setStep('RESET');
  };

  // Configuração da Nova Senha (Etapa 3)
  const handlePasswordSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert('As senhas não coincidem!');
      return;
    }
    console.log('Senha atualizada com sucesso!');
    navigate('/login');
  };

  return (
    <div className="login-page-container">
      <div className="login-top-bar">
        <ThemeSwitch />
      </div>

      <div className="login-card">
        <div className="login-header-brand">
          <span className="brand-icon">🪙</span>
          <h1 className="brand-title">ArGo<span className="brand-sub">blin</span></h1>
          <p className="brand-tagline">Recuperação de Chave de Acesso</p>
        </div>

        {/* ETAPA 1: Digitar o E-mail */}
        {step === 'EMAIL' && (
          <form className="login-form" onSubmit={handleEmailSubmit}>
            <div className="form-group">
              <label htmlFor="recovery-email">Digite seu e-mail</label>
              <input 
                type="email" 
                id="recovery-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemplo@argoblin.com"
                required 
              />
            </div>
            <button type="submit" className="main-login-button">
              Enviar Código
            </button>
          </form>
        )}

        {/* ETAPA 2: Digitar o Código de Verificação */}
        {step === 'CODE' && (
          <form className="login-form" onSubmit={handleCodeSubmit}>
            <div className="form-group">
              <label htmlFor="verification-code">Código de Verificação</label>
              <input 
                type="text" 
                id="verification-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Digite o código enviado"
                maxLength={6}
                required 
              />
            </div>
            <button type="submit" className="main-login-button">
              Verificar Código
            </button>
          </form>
        )}

        {/* ETAPA 3: Configurar Nova Senha */}
        {step === 'RESET' && (
          <form className="login-form" onSubmit={handlePasswordSubmit}>
            
            {/* Campo: Nova Senha */}
            <div className="form-group">
              <label htmlFor="new-password">Nova Senha</label>
              <div className="password-input-container">
                <input 
                  type={showNewPassword ? 'text' : 'password'} 
                  id="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required 
                />
                <button
                  type="button"
                  className="password-toggle-button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Esconder senha' : 'Mostrar senha'}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Campo: Confirmar Nova Senha */}
            <div className="form-group">
              <label htmlFor="confirm-password">Confirmar Nova Senha</label>
              <div className="password-input-container">
                <input 
                  type={showConfirmPassword ? 'text' : 'password'} 
                  id="confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required 
                />
                <button
                  type="button"
                  className="password-toggle-button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Esconder senha' : 'Mostrar senha'}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="main-login-button">
              Alterar Senha e Sair
            </button>
          </form>
        )}

        <div className="auth-divider"></div>

        <div className="secondary-auth-actions">
          <button 
            className="minimal-auth-button" 
            onClick={() => navigate('/login')}
          >
            Voltar para o login
          </button>
          
          <button 
            className="minimal-auth-button registration" 
            onClick={() => navigate('/cadastro')}
          >
            Não tem uma conta? Criar cadastro
          </button>
        </div>
      </div>
    </div>
  );
}