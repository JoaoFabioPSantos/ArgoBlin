import { useState } from 'react'
import { apiRequest, getApiBaseUrl } from '../../core/api/client'
import type { ArgoItem, PlayerNote } from './types'

interface InventoryAndNotesTabProps {
  characterId: string
  characterName: string
  inventory: ArgoItem[]
  notes: PlayerNote[]
  onRefresh: () => Promise<void>
}

export function InventoryAndNotesTab({
  characterId,
  characterName,
  inventory,
  notes,
  onRefresh,
}: InventoryAndNotesTabProps) {
  const [noteTitle, setNoteTitle] = useState('')
  const [noteContent, setNoteContent] = useState('')
  const [linkedItemId, setLinkedItemId] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreateNote(e: React.FormEvent) {
    e.preventDefault()
    if (!characterId) return
    setSavingNote(true)
    setError(null)
    try {
      await apiRequest('/api/argo/notes', {
        method: 'POST',
        body: JSON.stringify({
          character_id: characterId,
          item_id: linkedItemId || null,
          title: noteTitle,
          content: noteContent,
        }),
      })
      setNoteTitle('')
      setNoteContent('')
      setLinkedItemId('')
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar anotação')
    } finally {
      setSavingNote(false)
    }
  }

  async function handleDeleteNote(noteId: string) {
    setError(null)
    try {
      await apiRequest(`/api/argo/notes/${noteId}`, { method: 'DELETE' })
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir anotação')
    }
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {error && <p className="error-text">{error}</p>}

      <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Inventário de {characterName || 'Personagem'}</h3>

        {inventory.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Nenhum item no inventário deste personagem.
          </p>
        ) : (
          <div className="argo-item-grid">
            {inventory.map((item) => (
              <div key={item.id} className="argo-item-card">
                {item.has_image && (
                  <img
                    src={`${getApiBaseUrl()}/api/argo/items/${item.id}/image`}
                    alt={item.name}
                    style={{
                      width: '100%',
                      height: 140,
                      objectFit: 'cover',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  />
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{item.name}</strong>
                  <span className="gold-value">x{item.quantity}</span>
                </div>
                {item.physical_desc && (
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Física:</strong> {item.physical_desc}
                  </div>
                )}
                {item.game_desc && (
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                    <strong>Jogo:</strong> {item.game_desc}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card-panel" style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Minhas Anotações Pessoais</h3>

        <form onSubmit={handleCreateNote} className="sub-panel" style={{ display: 'grid', gap: 10 }}>
          <label className="form-field">
            Título da anotação
            <input
              type="text"
              className="input-control"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Ex.: Segredo da adaga / Plano para a próxima sessão"
              required
            />
          </label>

          <label className="form-field">
            Vincular a um item (opcional)
            <select
              className="input-control"
              value={linkedItemId}
              onChange={(e) => setLinkedItemId(e.target.value)}
            >
              <option value="">Anotação geral do personagem</option>
              {inventory.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            Conteúdo
            <textarea
              rows={3}
              className="input-control"
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
            />
          </label>

          <button
            type="submit"
            className="btn-primary"
            disabled={savingNote || !characterId}
            style={{ justifySelf: 'start' }}
          >
            {savingNote ? 'Salvando...' : 'Salvar anotação'}
          </button>
        </form>

        {notes.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Nenhuma anotação criada para este personagem.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {notes.map((n) => (
              <div key={n.id} className="sub-panel" style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{n.title}</strong>
                  <button
                    type="button"
                    className="btn-danger"
                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                    onClick={() => void handleDeleteNote(n.id)}
                  >
                    Excluir
                  </button>
                </div>
                {n.content && (
                  <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-wrap', color: 'var(--text-secondary)' }}>
                    {n.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}