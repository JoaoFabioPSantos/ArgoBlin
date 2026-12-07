import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../core/api/client'
import { EntryViewerPanel } from './EntryViewerPanel'
import { FileUploadForm } from './FileUploadForm'
import { FolderForm } from './FolderForm'
import { RuleEditorForm } from './RuleEditorForm'
import type { Entry, EntryType, Folder, RuleTemplate, TreeResponse } from './types'

interface HomelinBrewerPageProps {
  permissions: string[]
}

type ActivePanel = 'none' | 'folder' | 'rule' | 'upload'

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

  const filteredEntries = useMemo(() => {
    if (typeFilter === 'all') return entries
    return entries.filter((e) => e.entry_type === typeFilter)
  }, [entries, typeFilter])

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
    <div style={{ display: 'grid', gap: 18 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>HomelinBrewer</h2>
          <p style={{ margin: '4px 0 0', color: '#555', fontSize: 14 }}>
            Pastas, subpastas, regras estruturadas nos 4 pilares, imagens e PDFs.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {canPublish && (
            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'folder' ? 'none' : 'folder')}
              style={{ padding: '8px 12px', cursor: 'pointer' }}
            >
              + Nova Pasta
            </button>
          )}
          {currentFolderId && canPublish && (
            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'rule' ? 'none' : 'rule')}
              style={{ padding: '8px 12px', cursor: 'pointer' }}
            >
              + Nova Regra
            </button>
          )}
          {currentFolderId && canUpload && (
            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'upload' ? 'none' : 'upload')}
              style={{ padding: '8px 12px', cursor: 'pointer' }}
            >
              + Enviar PDF / Imagem
            </button>
          )}
          {currentFolderId && canDelete && (
            <button
              type="button"
              onClick={() => void handleDeleteCurrentFolder()}
              style={{ padding: '8px 12px', color: 'crimson', cursor: 'pointer' }}
            >
              Excluir pasta atual
            </button>
          )}
        </div>
      </div>

      {/* Breadcrumb de navegação */}
      <nav
        aria-label="Caminho de pastas"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          padding: '8px 12px',
          background: '#f5f5f5',
          borderRadius: 6,
          fontSize: 14,
        }}
      >
        <button
          type="button"
          onClick={() => {
            setSelectedEntryId(null)
            setCurrentFolderId('')
          }}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            textDecoration: 'underline',
            cursor: 'pointer',
            fontWeight: currentFolderId === '' ? 'bold' : 'normal',
          }}
        >
          Raiz
        </button>
        {breadcrumbs.map((folder) => (
          <span key={folder.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>/</span>
            <button
              type="button"
              onClick={() => {
                setSelectedEntryId(null)
                setCurrentFolderId(folder.id)
              }}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                textDecoration: 'underline',
                cursor: 'pointer',
                fontWeight: folder.id === currentFolderId ? 'bold' : 'normal',
              }}
            >
              {folder.name}
            </button>
          </span>
        ))}
      </nav>

      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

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
        <p>Carregando pastas e conteúdos...</p>
      ) : (
        <>
          {/* Pastas / Subpastas */}
          <section style={{ display: 'grid', gap: 10 }}>
            <h3 style={{ margin: 0 }}>
              {currentFolderId ? 'Subpastas' : 'Pastas Principais (ex.: D&D, Misc)'}
            </h3>

            {subfolders.length === 0 ? (
              <p style={{ color: '#666', margin: 0 }}>
                {currentFolderId
                  ? 'Nenhuma subpasta aqui.'
                  : 'Nenhuma pasta criada ainda. Clique em "+ Nova Pasta" para começar.'}
              </p>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: 10,
                }}
              >
                {subfolders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => {
                      setSelectedEntryId(null)
                      setCurrentFolderId(folder.id)
                    }}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      border: '1px solid #ccc',
                      borderRadius: 6,
                      background: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 'bold' }}>[Pasta] {folder.name}</div>
                    {folder.description && (
                      <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
                        {folder.description}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Conteúdos da pasta selecionada */}
          {currentFolderId && (
            <section style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <h3 style={{ margin: 0 }}>Itens em {currentFolder?.name}</h3>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['all', 'Todos'],
                      ['rule', 'Regras'],
                      ['pdf', 'PDFs'],
                      ['image', 'Imagens'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTypeFilter(val)}
                      style={{
                        padding: '5px 10px',
                        fontWeight: typeFilter === val ? 'bold' : 'normal',
                        cursor: 'pointer',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEntries.length === 0 ? (
                <p style={{ color: '#666', margin: 0 }}>
                  Nenhum item encontrado nesta pasta para o filtro selecionado.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {filteredEntries.map((item) => {
                    const isSelected = item.id === selectedEntryId
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedEntryId(isSelected ? null : item.id)}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          padding: 12,
                          textAlign: 'left',
                          border: isSelected ? '2px solid #222' : '1px solid #ddd',
                          borderRadius: 6,
                          background: isSelected ? '#f9f9f9' : '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        <div>
                          <strong>{item.title}</strong>
                          <span style={{ marginLeft: 8, fontSize: 12, color: '#555' }}>
                            [{item.entry_type.toUpperCase()}]
                          </span>
                        </div>
                        <span style={{ fontSize: 12 }}>Status: {item.status}</span>
                      </button>
                    )
                  })}
                </div>
              )}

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
            </section>
          )}
        </>
      )}
    </div>
  )
}