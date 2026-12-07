import { useEffect, useMemo, useState } from 'react'
import { apiRequest, getApiBaseUrl } from '../../core/api/client'
import { EntryViewerPanel } from './EntryViewerPanel'
import { FileUploadForm } from './FileUploadForm'
import { FolderForm } from './FolderForm'
import { RuleEditorForm } from './RuleEditorForm'
import type { Entry, EntryType, Folder, RuleTemplate, TreeResponse } from './types'

interface HomelinBrewerPageProps {
  permissions: string[]
}

type ActivePanel = 'none' | 'folder' | 'rule' | 'upload'

function FolderIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg
      className="hb-folder-icon"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </svg>
  )
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function HomelinBrewerPage({ permissions }: HomelinBrewerPageProps) {
  const canPublish = permissions.includes('homelinbrewer.publish')
  const canUpload = permissions.includes('files.upload')
  const canValidate = permissions.includes('homelinbrewer.validate')
  const canDelete = permissions.includes('files.delete')

  const [currentFolderId, setCurrentFolderId] = useState<string>('')
  const [allFolders, setAllFolders] = useState<Folder[]>([])
  const [subfolders, setSubfolders] = useState<Folder[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [templates, setTemplates] = useState<RuleTemplate[]>([])
  const [typeFilter, setTypeFilter] = useState<'all' | EntryType>('all')
  const [activePanel, setActivePanel] = useState<ActivePanel>('none')
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadFolder(folderId: string) {
    setLoading(true)
    setError(null)
    try {
      const query = folderId ? `?folder_id=${encodeURIComponent(folderId)}` : ''
      const data = await apiRequest<TreeResponse>(`/api/homelinbrewer/tree${query}`)
      setCurrentFolderId(data.current_folder_id)
      setAllFolders(data.all_folders)
      setSubfolders(data.subfolders)
      setEntries(data.entries)
      setTemplates(data.templates)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar HomelinBrewer')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadFolder(currentFolderId)
  }, [currentFolderId])

  const rootFolders = useMemo(
    () => allFolders.filter((f) => !f.parent_id),
    [allFolders]
  )

  const currentFolder = useMemo(
    () => allFolders.find((f) => f.id === currentFolderId) ?? null,
    [allFolders, currentFolderId]
  )

  const breadcrumbs = useMemo(() => {
    const chain: Folder[] = []
    let cursor = currentFolder
    const guard = new Set<string>()
    while (cursor && !guard.has(cursor.id)) {
      guard.add(cursor.id)
      chain.unshift(cursor)
      cursor = cursor.parent_id
        ? allFolders.find((f) => f.id === cursor?.parent_id) ?? null
        : null
    }
    return chain
  }, [allFolders, currentFolder])

  const mediaEntries = useMemo(
    () => entries.filter((e) => e.entry_type === 'image' || e.entry_type === 'pdf'),
    [entries]
  )

  const ruleEntries = useMemo(
    () => entries.filter((e) => e.entry_type === 'rule'),
    [entries]
  )

  const showMediaSection = typeFilter === 'all' || typeFilter === 'image' || typeFilter === 'pdf'
  const showRulesSection = typeFilter === 'all' || typeFilter === 'rule'

  const filteredMedia = useMemo(() => {
    if (typeFilter === 'image') return entries.filter((e) => e.entry_type === 'image')
    if (typeFilter === 'pdf') return entries.filter((e) => e.entry_type === 'pdf')
    return mediaEntries
  }, [entries, mediaEntries, typeFilter])

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedEntryId) ?? null,
    [entries, selectedEntryId]
  )

  async function handleDeleteCurrentFolder() {
    if (!currentFolder) return
    const parentTarget = currentFolder.parent_id ?? ''
    try {
      await apiRequest(`/api/homelinbrewer/folders/${currentFolder.id}`, {
        method: 'DELETE',
      })
      setSelectedEntryId(null)
      setCurrentFolderId(parentTarget)
      await loadFolder(parentTarget)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover pasta')
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Topo da página + ações */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.35rem' }}>HomelinBrewer</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Pastas, regras estruturadas nos 4 pilares, imagens e PDFs.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {canPublish && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActivePanel(activePanel === 'folder' ? 'none' : 'folder')}
            >
              + Nova pasta
            </button>
          )}
          {currentFolderId && canPublish && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActivePanel(activePanel === 'rule' ? 'none' : 'rule')}
            >
              + Nova regra
            </button>
          )}
          {currentFolderId && canUpload && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setActivePanel(activePanel === 'upload' ? 'none' : 'upload')}
            >
              + Enviar arquivo
            </button>
          )}
          {currentFolderId && canDelete && (
            <button
              type="button"
              className="btn-danger"
              onClick={() => void handleDeleteCurrentFolder()}
            >
              Excluir pasta
            </button>
          )}
        </div>
      </div>

      {/* Layout principal: Menu Lateral + Área de Conteúdo */}
      <div className="hb-layout">
        <aside className="hb-sidebar" aria-label="Navegação do HomelinBrewer">
          <div>
            <div className="hb-sidebar-label">Biblioteca</div>
            <div className="hb-sidebar-list" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`hb-nav-item ${currentFolderId === '' ? 'active' : ''}`}
                onClick={() => {
                  setSelectedEntryId(null)
                  setCurrentFolderId('')
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <FolderIcon filled={currentFolderId === ''} />
                  <span>Raiz</span>
                </span>
                <span className="hb-nav-count">{rootFolders.length}</span>
              </button>

              {rootFolders.map((rf) => {
                const isActive = currentFolderId === rf.id
                return (
                  <button
                    key={rf.id}
                    type="button"
                    className={`hb-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedEntryId(null)
                      setCurrentFolderId(rf.id)
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <FolderIcon filled={isActive} />
                      <span>{rf.name}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {currentFolderId && (
            <div>
              <div className="hb-sidebar-label">Filtrar na pasta</div>
              <div className="hb-sidebar-list" style={{ marginTop: 6 }}>
                {(
                  [
                    ['all', 'Tudo', entries.length],
                    ['rule', 'Regras', ruleEntries.length],
                    ['image', 'Imagens', entries.filter((e) => e.entry_type === 'image').length],
                    ['pdf', 'PDFs', entries.filter((e) => e.entry_type === 'pdf').length],
                  ] as const
                ).map(([val, label, count]) => (
                  <button
                    key={val}
                    type="button"
                    className={`hb-nav-item ${typeFilter === val ? 'active' : ''}`}
                    onClick={() => setTypeFilter(val)}
                  >
                    <span>{label}</span>
                    <span className="hb-nav-count">{count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <div className="hb-main">
          {/* Breadcrumb */}
          <nav aria-label="Caminho de pastas" className="hb-breadcrumb">
            <button
              type="button"
              className={`hb-crumb-btn ${currentFolderId === '' ? 'current' : ''}`}
              onClick={() => {
                setSelectedEntryId(null)
                setCurrentFolderId('')
              }}
            >
              Raiz
            </button>
            {breadcrumbs.map((folder) => (
              <span key={folder.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: 'var(--text-secondary)' }}>/</span>
                <button
                  type="button"
                  className={`hb-crumb-btn ${folder.id === currentFolderId ? 'current' : ''}`}
                  onClick={() => {
                    setSelectedEntryId(null)
                    setCurrentFolderId(folder.id)
                  }}
                >
                  {folder.name}
                </button>
              </span>
            ))}
          </nav>

          {error && <p className="error-text">{error}</p>}

          {activePanel === 'folder' && (
            <FolderForm
              parentId={currentFolderId || null}
              parentName={currentFolder ? currentFolder.name : 'Raiz'}
              onCancel={() => setActivePanel('none')}
              onCreated={async (newId) => {
                setActivePanel('none')
                setCurrentFolderId(newId)
                await loadFolder(newId)
              }}
            />
          )}

          {activePanel === 'rule' && currentFolderId && (
            <RuleEditorForm
              folderId={currentFolderId}
              templates={templates}
              onCancel={() => setActivePanel('none')}
              onCreated={async () => {
                setActivePanel('none')
                await loadFolder(currentFolderId)
              }}
            />
          )}

          {activePanel === 'upload' && currentFolderId && (
            <FileUploadForm
              folderId={currentFolderId}
              onCancel={() => setActivePanel('none')}
              onUploaded={async () => {
                setActivePanel('none')
                await loadFolder(currentFolderId)
              }}
            />
          )}

          {loading ? (
            <p style={{ color: 'var(--text-secondary)' }}>Carregando pastas e conteúdos...</p>
          ) : (
            <>
              {/* Seção de Pastas / Subpastas */}
              <section>
                <div className="hb-section-header">
                  <h3 className="hb-section-title">
                    {currentFolderId ? 'Subpastas' : 'Pastas'}
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {subfolders.length} {subfolders.length === 1 ? 'pasta' : 'pastas'}
                  </span>
                </div>

                {subfolders.length === 0 ? (
                  <div className="card-panel" style={{ padding: 16, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {currentFolderId
                      ? 'Nenhuma subpasta nesta pasta.'
                      : 'Nenhuma pasta criada ainda. Clique em "+ Nova pasta" para começar.'}
                  </div>
                ) : (
                  <div className="hb-folders-grid">
                    {subfolders.map((folder) => (
                      <button
                        key={folder.id}
                        type="button"
                        className="hb-folder-card"
                        onClick={() => {
                          setSelectedEntryId(null)
                          setCurrentFolderId(folder.id)
                        }}
                      >
                        <FolderIcon />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{folder.name}</div>
                          {folder.description && (
                            <div
                              style={{
                                fontSize: '0.82rem',
                                color: 'var(--text-secondary)',
                                marginTop: 4,
                                lineHeight: 1.35,
                              }}
                            >
                              {folder.description}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Seção de Fotos e PDFs na pasta selecionada */}
              {currentFolderId && showMediaSection && (
                <section>
                  <div className="hb-section-header">
                    <h3 className="hb-section-title">Fotos e PDFs</h3>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {filteredMedia.length} {filteredMedia.length === 1 ? 'arquivo' : 'arquivos'}
                    </span>
                  </div>

                  {filteredMedia.length === 0 ? (
                    <div className="card-panel" style={{ padding: 16, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      Nenhum arquivo de imagem ou PDF nesta pasta.
                    </div>
                  ) : (
                    <div className="hb-media-grid">
                      {filteredMedia.map((item) => {
                        const isSelected = item.id === selectedEntryId
                        const sizeLabel = formatBytes(item.file_size)
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`hb-media-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => setSelectedEntryId(isSelected ? null : item.id)}
                          >
                            <div className="hb-media-thumb">
                              {item.entry_type === 'image' ? (
                                <img
                                  src={`${getApiBaseUrl()}/api/homelinbrewer/files/${item.id}/raw`}
                                  alt={item.title}
                                />
                              ) : (
                                <span className="gold-value">PDF</span>
                              )}
                            </div>
                            <div style={{ display: 'grid', gap: 4 }}>
                              <strong style={{ fontSize: '0.92rem' }}>{item.title}</strong>
                              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                {item.entry_type.toUpperCase()}
                                {sizeLabel ? ` · ${sizeLabel}` : ''}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Seção de Regras na pasta selecionada */}
              {currentFolderId && showRulesSection && (
                <section>
                  <div className="hb-section-header">
                    <h3 className="hb-section-title">Regras (4 Pilares)</h3>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {ruleEntries.length} {ruleEntries.length === 1 ? 'regra' : 'regras'}
                    </span>
                  </div>

                  {ruleEntries.length === 0 ? (
                    <div className="card-panel" style={{ padding: 16, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      Nenhuma regra cadastrada nesta pasta.
                    </div>
                  ) : (
                    <div className="hb-rules-list">
                      {ruleEntries.map((item) => {
                        const isSelected = item.id === selectedEntryId
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`hb-rule-row ${isSelected ? 'selected' : ''}`}
                            onClick={() => setSelectedEntryId(isSelected ? null : item.id)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <strong>{item.title}</strong>
                              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                {item.trigger_text}
                              </span>
                            </div>
                            <span
                              className={
                                item.status === 'approved' ? 'hb-pill-approved' : 'hb-pill-pending'
                              }
                            >
                              {item.status === 'approved' ? 'Aprovado' : 'Pendente'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Visualizador embutido */}
              {selectedEntry && (
                <EntryViewerPanel
                  entry={selectedEntry}
                  canValidate={canValidate}
                  canDelete={canDelete}
                  onUpdated={async () => {
                    await loadFolder(currentFolderId)
                  }}
                  onClose={() => setSelectedEntryId(null)}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}