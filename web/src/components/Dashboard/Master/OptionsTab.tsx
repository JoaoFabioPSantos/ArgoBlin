import React, { useState } from 'react';
import { 
  Settings, Save, Mail, Plus, Key, Copy, 
  UserMinus, Users, ShieldAlert, Check
} from 'lucide-react';

interface PlayerMock {
  id: number;
  name: string;
  characterName: string; // Novo campo para o nome dentro da expedição
  email: string;
  role: 'Jogador' | 'Co-Mestre';
}

export default function OptionsTab() {
  const [campaignName, setCampaignName] = useState<string>("A Relíquia do Goblin de Prata");
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [playerEmail, setPlayerEmail] = useState<string>("",);
  const [generatedCode, setGeneratedCode] = useState<string>("");
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [players, setPlayers] = useState<PlayerMock[]>([
    { id: 1, name: "Thorgar_Machado", characterName: "Eldrin Olho-de-Corvo", email: "thorgar@rpgmail.com", role: "Jogador" },
    { id: 2, name: "Elysia_Myst", characterName: "Valéria Vance", email: "elysia.myst@rpgmail.com", role: "Jogador" },
    { id: 3, name: "Gu_Opa", characterName: "Magus Supremus", email: "gu.master@rpgmail.com", role: "Co-Mestre" },
  ]);

  const handleSaveCampaignName = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleSendEmailInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerEmail) return;
    alert(`Convite de acesso enviado com sucesso para: ${playerEmail}`);
    setPlayerEmail("");
  };

  const handleGenerateInviteCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const segment = (len: number) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    const code = `GOB-${segment(4)}-${segment(4)}`;
    setGeneratedCode(code);
    setIsCopied(false);
  };

  const handleCopyCode = () => {
    if (!generatedCode) return;
    navigator.clipboard.writeText(generatedCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleKickPlayer = (id: number, name: string) => {
    const confirmKick = window.confirm(`Tem certeza que deseja revogar o acesso de "${name}" a esta expedição?`);
    if (confirmKick) {
      setPlayers(players.filter(player => player.id !== id));
    }
  };

  return (
    <div className="tab-pane-content animation-fade-in">
      
      {/* Cabeçalho do Módulo */}
      <div className="pane-headline-row">
        <div>
          <h2 className="pane-main-title">Opções da Expedição</h2>
          <p className="pane-subtitle">Gerencie as propriedades da mesa, convites de novos integrantes e controle o acesso dos jogadores ativos.</p>
        </div>
      </div>

      <div className="options-workspace-layout" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* ================= SEÇÃO 1: METADADOS / NOME ================= */}
        <section className="shop-management-card" style={{ display: 'block' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <Settings size={20} style={{ color: 'var(--text-secondary)' }} />
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Identidade da Mesa</h3>
          </div>
          
          <form onSubmit={handleSaveCampaignName} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                Nome da Campanha / Expedição
              </label>
              <input 
                type="text" 
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-principal)',
                  color: 'var(--text-primary)',
                  outline: 'none'
                }}
              />
            </div>
            <button 
              type="submit" 
              className="action-accent-button-sm"
              style={{ height: '42px', backgroundColor: isSaved ? '#10b981' : 'var(--accent-color)' }}
            >
              {isSaved ? <Check size={16} /> : <Save size={16} />}
              <span>{isSaved ? 'Salvo!' : 'Salvar Nome'}</span>
            </button>
          </form>
        </section>

        {/* Grid de Convites */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          
          {/* ================= SEÇÃO 2: CONVITE POR EMAIL ================= */}
          <section className="shop-management-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <Mail size={20} style={{ color: 'var(--text-secondary)' }} />
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Convidar por E-mail</h3>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 1.25rem 0' }}>
                O jogador receberá um link de acesso direto vinculado à conta dele.
              </p>
            </div>

            <form onSubmit={handleSendEmailInvite} style={{ display: 'flex', gap: '0.5rem' }}>
              <input 
                type="email" 
                placeholder="exemplo@rpg.com"
                value={playerEmail}
                onChange={(e) => setPlayerEmail(e.target.value)}
                required
                style={{
                  flex: 1,
                  padding: '0.65rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-principal)',
                  color: 'var(--text-primary)',
                  outline: 'none'
                }}
              />
              <button type="submit" className="action-accent-button-sm" style={{ padding: '0.65rem 1rem' }}>
                <Plus size={16} />
              </button>
            </form>
          </section>

          {/* ================= SEÇÃO 3: CÓDIGO DE INGRESSO ================= */}
          <section className="shop-management-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <Key size={20} style={{ color: 'var(--text-secondary)' }} />
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Gerar Token Único</h3>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 1.25rem 0' }}>
                Gere chaves alfanuméricas descartáveis para que jogadores entrem na sala.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                type="button" 
                onClick={handleGenerateInviteCode} 
                className="btn-secondary-shop-action"
                style={{ flex: 'none', padding: '0 1rem', whiteSpace: 'nowrap' }}
              >
                Gerar Novo Código
              </button>
              
              {generatedCode && (
                <div style={{ 
                  flex: 1, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  padding: '0 0.75rem', 
                  backgroundColor: 'var(--bg-principal)', 
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px'
                }}>
                  <code style={{ fontFamily: 'monospace', fontWeight: 'bold', letterSpacing: '1px' }}>
                    {generatedCode}
                  </code>
                  <button 
                    onClick={handleCopyCode}
                    style={{ background: 'none', border: 'none', color: isCopied ? '#10b981' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    title="Copiar token"
                  >
                    {isCopied ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ================= SEÇÃO 4: GERENCIAMENTO DE JOGADORES ================= */}
        <section className="shop-management-card" style={{ display: 'block' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <Users size={20} style={{ color: 'var(--text-secondary)' }} />
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Aventureiros Vinculados ({players.length})</h3>
          </div>
          
          {players.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
              <ShieldAlert size={32} style={{ marginBottom: '0.5rem', opacity: 0.5 }} />
              <p style={{ margin: 0, fontSize: '0.9rem' }}>Nenhum jogador conectado a esta expedição no momento.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Identificação do Usuário</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 500 }}>E-mail</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Cargo</th>
                    <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 500, textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((player) => (
                    <tr key={player.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      {/* Agrupamento do Nome de Usuário + Nome na Expedição */}
                      <td style={{ padding: '0.85rem 0.5rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {player.name}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                            Em jogo: {player.characterName}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', color: 'var(--text-secondary)', verticalAlign: 'middle' }}>
                        {player.email}
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', verticalAlign: 'middle' }}>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          padding: '0.15rem 0.4rem', 
                          borderRadius: '4px', 
                          backgroundColor: player.role === 'Co-Mestre' ? 'var(--metal-shine)' : 'rgba(0,0,0,0.05)',
                          border: '1px solid var(--border-color)',
                          color: player.role === 'Co-Mestre' ? 'var(--text-primary)' : 'var(--text-secondary)'
                        }}>
                          {player.role}
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right', verticalAlign: 'middle' }}>
                        <button 
                          onClick={() => handleKickPlayer(player.id, player.name)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            padding: '0.3rem',
                            borderRadius: '4px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem'
                          }}
                          title="Revogar acesso à mesa"
                        >
                          <UserMinus size={16} />
                          <span style={{ fontSize: '0.8rem' }}>Banir</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </div>
  );
}