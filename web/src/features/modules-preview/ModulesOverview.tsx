export type ModuleTargetRoute = 'argo' | 'homelinbrewer' | 'admin-permissions'

interface ModulesOverviewProps {
  permissions: string[]
  onNavigate: (target: ModuleTargetRoute) => void
}

export function ModulesOverview({ permissions, onNavigate }: ModulesOverviewProps) {
  const hasPerm = (key: string) => permissions.includes(key)

  const canManageArgo = hasPerm('argo.manage_items') || hasPerm('argo.manage_all')
  const canTradeArgo = hasPerm('argo.trade') || canManageArgo || permissions.length > 0

  return (
    <section style={{ display: 'grid', gap: 18 }}>
      <div>
        <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>Visão Geral — ArGoblin</h2>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.94rem' }}>
          Selecione um módulo para abrir diretamente. As ações disponíveis refletem as permissões do
          seu cargo atual.
        </p>
      </div>

      <div className="module-grid">
        <button
          type="button"
          className="module-card"
          onClick={() => onNavigate('argo')}
        >
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.12rem' }}>Argo</h3>
              <span className="gold-value" style={{ fontSize: '0.82rem' }}>
                Expedições &amp; Comércio
              </span>
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.45 }}>
              Controle de itens, inventário por personagem, lojas com escassez, trocas entre
              jogadores, anotações e monetário.
            </p>
          </div>

          <div style={{ display: 'grid', gap: 8, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Trocas: <strong style={{ color: canTradeArgo ? 'var(--accent)' : 'var(--text-secondary)' }}>{canTradeArgo ? 'Ativo' : 'Não'}</strong>
              {' · '}
              Mestre: <strong style={{ color: canManageArgo ? 'var(--gold)' : 'var(--text-secondary)' }}>{canManageArgo ? 'Sim' : 'Não'}</strong>
            </div>
            <span className="module-card-cta">Abrir Argo →</span>
          </div>
        </button>

        <button
          type="button"
          className="module-card"
          onClick={() => onNavigate('homelinbrewer')}
        >
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.12rem' }}>HomelinBrewer</h3>
              <span className="role-badge">Regras &amp; Arquivos</span>
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.45 }}>
              Árvore de pastas, regras estruturadas nos 4 pilares, modelos de sistema, imagens e
              PDFs em armazenamento local.
            </p>
          </div>

          <div style={{ display: 'grid', gap: 8, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Publicar:{' '}
              <strong style={{ color: hasPerm('homelinbrewer.publish') ? 'var(--accent)' : 'var(--text-secondary)' }}>
                {hasPerm('homelinbrewer.publish') ? 'Sim' : 'Não'}
              </strong>
              {' · '}
              Validar:{' '}
              <strong style={{ color: hasPerm('homelinbrewer.validate') ? 'var(--accent)' : 'var(--text-secondary)' }}>
                {hasPerm('homelinbrewer.validate') ? 'Sim' : 'Não'}
              </strong>
            </div>
            <span className="module-card-cta">Abrir HomelinBrewer →</span>
          </div>
        </button>

        <button
          type="button"
          className="module-card"
          onClick={() => onNavigate('admin-permissions')}
        >
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.12rem' }}>Permissões e Cargos</h3>
              <span className="role-badge">Controle de Acesso</span>
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.45 }}>
              Gerencie cargos, cargo padrão de entrada, matriz de permissões por módulo e função
              de cada jogador na mesa.
            </p>
          </div>

          <div style={{ display: 'grid', gap: 8, borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Administrar:{' '}
              <strong style={{ color: hasPerm('core.admin.roles') ? 'var(--accent)' : 'var(--text-secondary)' }}>
                {hasPerm('core.admin.roles') ? 'Sim' : 'Somente leitura'}
              </strong>
            </div>
            <span className="module-card-cta">Abrir Permissões →</span>
          </div>
        </button>
      </div>
    </section>
  )
}