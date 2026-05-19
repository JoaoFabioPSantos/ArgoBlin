// src/pages/Auth/Register.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import ThemeSwitch from '../../components/UI/ThemeSwitch';
import './Login.css';

type RegisterStep = 'FORM' | 'CODE';

export default function Register() {
  const navigate = useNavigate();

  // Estados do Fluxo
  const [step, setStep] = useState<RegisterStep>('FORM');

  // Estados dos Campos - Etapa 1
  const [name, setName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  
  // Estado para o olho da senha
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Estados dos Campos - Etapa 2
  const [code, setCode] = useState<string>('');

  // Envio do Formulário Inicial (Etapa 1)
  const handleFormSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    console.log('Dados iniciais de cadastro:', { name, username, email, password });
    // Simulando o envio do código para o e-mail e avançando de etapa
    setStep('CODE');
  };

  // Envio do Código de Verificação (Etapa 2)
  const handleCodeSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    console.log('Verificando código de ativação:', code);
    // Cadastro finalizado com sucesso! Redireciona para o login
    alert('Conta criada com sucesso na ArGoblin!');
    navigate('/login');
  };

  return (
    <div className="login-page-container">
      {/* Botão de troca de modo claro/noturno no topo */}
      <div className="login-top-bar">
        <ThemeSwitch />
      </div>

      <div className="login-card">
        {/* Identidade visual constante do ArGoGoblin */}
        <div className="login-header-brand">
          <span className="brand-icon">🪙</span>
          <h1 className="brand-title">ArGo<span className="brand-sub">blin</span></h1>
          <p className="brand-tagline">Recrutamento de Novos Integrantes</p>
        </div>

        {/* ETAPA 1: Formulário de Cadastro */}
        {step === 'FORM' && (
          <form className="login-form" onSubmit={handleFormSubmit}>
            <div className="form-group">
              <label htmlFor="reg-name">Nome Completo</label>
              <input 
                type="text" 
                id="reg-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: João Silva"
                required 
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-username">Nome de Usuário (Nick)</label>
              <input 
                type="text" 
                id="reg-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex: Goblin Bizarro"
                required 
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">E-mail</label>
              <input 
                type="email" 
                id="reg-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemplo@argoblin.com"
                required 
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">Senha</label>
              <div className="password-input-container">
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  id="reg-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required 
                />
                <button
                  type="button"
                  className="password-toggle-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Esconder senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="main-login-button">
              Criar Conta
            </button>
          </form>
        )}

        {/* ETAPA 2: Código de Verificação de 6 dígitos */}
        {step === 'CODE' && (
          <form className="login-form" onSubmit={handleCodeSubmit}>
            <div className="form-group">
              <label htmlFor="reg-verification-code">Código de Ativação (6 dígitos)</label>
              <input 
                type="text" 
                id="reg-verification-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Digite o código enviado"
                maxLength={6}
                required 
              />
            </div>
            <button type="submit" className="main-login-button">
              Confirmar e Ativar Conta
            </button>
          </form>
        )}

        {/* Divisor sutil */}
        <div className="auth-divider"></div>

        {/* Botões Secundários Menos Destacados */}
        <div className="secondary-auth-actions">
          <button 
            className="minimal-auth-button" 
            onClick={() => navigate('/login')}
          >
            Voltar para o login
          </button>
          
          {/* O botão de recuperar senha faz sentido visível na Etapa 1 */}
          {step === 'FORM' && (
            <button 
              className="minimal-auth-button" 
              onClick={() => navigate('/recuperar-senha')}
            >
              Esqueci minha senha
            </button>
          )}
        </div>
      </div>
    </div>
  );
}