import { useState } from 'react'
import { ProfileGate, type ActiveProfile } from './core/auth/ProfileGate'
import { ArgoPage } from './features/argo/ArgoPage'
import { HomelinBrewerPage } from './features/homelinbrewer/HomelinBrewerPage'
import {
  ModulesOverview,
  type ModuleTargetRoute,
} from './features/modules-preview/ModulesOverview'
import { PermissionsAdminPage } from './features/permissions/PermissionsAdminPage'

type RouteView = 'overview' | 'argo' | 'homelinbrewer' | 'admin-permissions'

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
  const [route, setRoute] = useState<RouteView>('overview')
  const canAdmin = profile.permissions.includes('core.admin.roles')

  function handleNavigate(target: ModuleTargetRoute) {
    setRoute(target)
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span className="brand-title">ArGoblin</span>
          <nav className="nav-group">
            <button
              type="button"
              onClick={() => setRoute('overview')}
              className={`nav-btn ${route === 'overview' ? 'active' : ''}`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setRoute('argo')}
              className={`nav-btn ${route === 'argo' ? 'active' : ''}`}
            >
              Argo
            </button>
            <button
              type="button"
              onClick={() => setRoute('homelinbrewer')}
              className={`nav-btn ${route === 'homelinbrewer' ? 'active' : ''}`}
            >
              HomelinBrewer
            </button>
            <button
              type="button"
              onClick={() => setRoute('admin-permissions')}
              className={`nav-btn ${route === 'admin-permissions' ? 'active' : ''}`}
            >
              Permissões e Cargos
            </button>
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>{profile.display_name}</span>
          <span className="role-badge">{profile.role_slug}</span>
          <button type="button" onClick={onSwitchProfile} className="btn-secondary">
            Trocar perfil
          </button>
        </div>
      </header>

      <main>
        {route === 'overview' && (
          <ModulesOverview
            permissions={profile.permissions}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'argo' && <ArgoPage profile={profile} permissions={profile.permissions} />}
        {route === 'homelinbrewer' && <HomelinBrewerPage permissions={profile.permissions} />}
        {route === 'admin-permissions' && (
          <PermissionsAdminPage canAdmin={canAdmin} onRoleChanged={refreshProfile} />
        )}
      </main>
    </div>
  )
}

export default App