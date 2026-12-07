import { useState } from 'react'
import { ProfileGate, type ActiveProfile } from './core/auth/ProfileGate'
import { ArgoPage } from './features/argo/ArgoPage'
import { HomelinBrewerPage } from './features/homelinbrewer/HomelinBrewerPage'
import { ModulesOverview } from './features/modules-preview/ModulesOverview'
import { PermissionsAdminPage } from './features/permissions/PermissionsAdminPage'

type RouteView = 'overview' | 'homelinbrewer' | 'argo' | 'admin-permissions'

export function App() {
  return (
    <ProfileGate>
      {({ profile, refreshProfile, onSwitchProfile }) => (
        <Shell
          profile={profile}
          refreshProfile={refreshProfile}
          onSwitchProfile={onSwitchProfile}
        />
      )}
    </ProfileGate>
  )
}

function Shell({
  profile,
  refreshProfile,
  onSwitchProfile,
}: {
  profile: ActiveProfile
  refreshProfile: () => Promise<void>
  onSwitchProfile: () => void
}) {
  const [route, setRoute] = useState<RouteView>('argo')
  const canAdmin = profile.permissions.includes('core.admin.roles')

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: 16, fontFamily: 'sans-serif' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          paddingBottom: 12,
          marginBottom: 20,
          borderBottom: '1px solid #ddd',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <strong>ArGoblin</strong>
          <nav style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setRoute('argo')}
              style={{
                padding: '6px 12px',
                fontWeight: route === 'argo' ? 'bold' : 'normal',
                cursor: 'pointer',
              }}
            >
              Argo
            </button>
            <button
              type="button"
              onClick={() => setRoute('homelinbrewer')}
              style={{
                padding: '6px 12px',
                fontWeight: route === 'homelinbrewer' ? 'bold' : 'normal',
                cursor: 'pointer',
              }}
            >
              HomelinBrewer
            </button>
            <button
              type="button"
              onClick={() => setRoute('overview')}
              style={{
                padding: '6px 12px',
                fontWeight: route === 'overview' ? 'bold' : 'normal',
                cursor: 'pointer',
              }}
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => setRoute('admin-permissions')}
              style={{
                padding: '6px 12px',
                fontWeight: route === 'admin-permissions' ? 'bold' : 'normal',
                cursor: 'pointer',
              }}
            >
              Permissões e Cargos
            </button>
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span>
            {profile.display_name} (<code>{profile.role_slug}</code>)
          </span>
          <button type="button" onClick={onSwitchProfile} style={{ padding: '6px 10px' }}>
            Trocar perfil
          </button>
        </div>
      </header>

      <main>
        {route === 'argo' && <ArgoPage permissions={profile.permissions} />}
        {route === 'homelinbrewer' && <HomelinBrewerPage permissions={profile.permissions} />}
        {route === 'overview' && <ModulesOverview permissions={profile.permissions} />}
        {route === 'admin-permissions' && (
          <PermissionsAdminPage canAdmin={canAdmin} onRoleChanged={refreshProfile} />
        )}
      </main>
    </div>
  )
}

export default App