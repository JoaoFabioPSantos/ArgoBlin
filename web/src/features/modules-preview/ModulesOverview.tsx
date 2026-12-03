interface ModulesOverviewProps {
  permissions: string[]
}

export function ModulesOverview({ permissions }: ModulesOverviewProps) {
  const hasPerm = (key: string) => permissions.includes(key)

  return (
    <section style={{ display: 'grid', gap: 16 }}>
      <div>
        <h2 style={{ marginTop: 0 }}>Módulos do ArGoblin</h2>
        <p style={{ color: '#555' }}>
          Base de identidade e permissões ativa. Os módulos abaixo serão plugados em fatias
          verticais respeitando as permissões configuradas.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 16,
        }}
      >
        <div style={{ border: '1px solid #ccc', borderRadius: 6, padding: 14 }}>
          <h3 style={{ marginTop: 0 }}>HomelinBrewer</h3>
          <p>Regras, materiais e arquivos (PDFs e imagens) em armazenamento local.</p>
          <div>
            Publicar: <strong>{hasPerm('homelinbrewer.publish') ? 'Sim' : 'Não'}</strong> ·
            Validar: <strong>{hasPerm('homelinbrewer.validate') ? 'Sim' : 'Não'}</strong>
          </div>
        </div>

        <div style={{ border: '1px solid #ccc', borderRadius: 6, padding: 14 }}>
          <h3 style={{ marginTop: 0 }}>Argo</h3>
          <p>Inventário, moedas, trocas e visão dual de Mestre e Jogador.</p>
          <div>
            Trocas: <strong>{hasPerm('argo.trade') ? 'Sim' : 'Não'}</strong> · Gerir tudo:{' '}
            <strong>{hasPerm('argo.manage_all') ? 'Sim' : 'Não'}</strong>
          </div>
        </div>
      </div>
    </section>
  )
}