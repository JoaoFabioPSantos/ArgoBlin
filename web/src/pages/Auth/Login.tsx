// src/pages/Auth/Login.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react'; // Importando os ícones para o olho
import ThemeSwitch from '../../components/UI/ThemeSwitch';
import './Login.css';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  
  // Estado para controlar a visibilidade da senha
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    console.log('Tentativa de login com:', { email, password });
    
    navigate('/dashboard/mestre');
    };

  return (
    <div className="login-page-container">
      {/* Topo isolado apenas com o controle de tema para não distrair o usuário */}
      <div className="login-top-bar">
        <ThemeSwitch />
      </div>

      <div className="login-card">
        {/* Identidade do Sistema sempre visível */}
        <div className="login-header-brand">
          <span className="brand-icon">🪙</span>
          <h1 className="brand-title">ArGo<span className="brand-sub">blin</span></h1>
          <p className="brand-tagline">Autenticação no ecossistema de expedições</p>
        </div>

        {/* Formulário de Acesso */}
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">E-mail</label>
            <input 
              type="email" 
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="exemplo@argoblin.com"
              required 
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Senha</label>
            {/* Container estrutural para alinhar o input e o botão do olho */}
            <div className="password-input-container">
              <input 
                type={showPassword ? 'text' : 'password'} 
                id="password"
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

          {/* Botão de Destaque Principal */}
          <button type="submit" className="main-login-button">
            Entrar
          </button>
        </form>

        {/* Divisor sutil */}
        <div className="auth-divider"></div>

        {/* Botões Secundários Menos Destacados */}
        <div className="secondary-auth-actions">
          <button 
            className="minimal-auth-button" 
            onClick={() => navigate('/recuperar-senha')}
          >
            Esqueci minha senha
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