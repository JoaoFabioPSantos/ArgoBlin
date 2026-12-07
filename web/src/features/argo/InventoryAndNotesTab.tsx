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
    <div style={{ display: 'grid', gap: 22 }}>
      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      {/* Inventário do Personagem */}
      <section style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ margin: 0 }}>Inventário de {characterName || 'Personagem'}</h3>

        {inventory.length === 0 ? (
          <p style={{ color: '#666', margin: 0 }}>Nenhum item no inventário deste personagem.</p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: 12,
            }}
          >
            {inventory.map((item) => (
              <div
                key={item.id}
                style={{
                  border: '1px solid #ccc',
                  borderRadius: 8,
                  padding: 12,
                  background: '#fff',
                  display: 'grid',
                  gap: 8,
                }}
              >
                {item.has_image && (
                  <img
                    src={`${getApiBaseUrl()}/api/argo/items/${item.id}/image`}
                    alt={item.name}
                    style={{
                      width: '100%',
                      height: 140,
                      objectFit: 'cover',
                      borderRadius: 6,
                    }}
                  />
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{item.name}</strong>
                  <span>Qtd: <strong>{item.quantity}</strong></span>
                </div>
                {item.physical_desc && (
                  <div style={{ fontSize: 13, color: '#444' }}>
                    <strong>Descrição física:</strong> {item.physical_desc}
                  </div>
                )}
                {item.game_desc && (
                  <div style={{ fontSize: 13, color: '#222' }}>
                    <strong>Descrição de jogo:</strong> {item.game_desc}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Anotações Pessoais do Jogador */}
      <section style={{ display: 'grid', gap: 12, borderTop: '1px solid #ddd', paddingTop: 16 }}>
        <h3 style={{ margin: 0 }}>Minhas Anotações Pessoais</h3>

        <form
          onSubmit={handleCreateNote}
          style={{
            border: '1px solid #ccc',
            borderRadius: 8,
            padding: 14,
            background: '#fafafa',
            display: 'grid',
            gap: 10,
          }}
        >
          <label style={{ display: 'grid', gap: 4 }}>
            Título da anotação
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Ex.: Segredo da adaga / Plano para a próxima sessão"
              required
              style={{ padding: 8 }}
            />
          </label>

          <label style={{ display: 'grid', gap: 4 }}>
            Vincular a um item (opcional)
            <select
              value={linkedItemId}
              onChange={(e) => setLinkedItemId(e.target.value)}
              style={{ padding: 8 }}
            >
              <option value="">Anotação geral do personagem</option>
              {inventory.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'grid', gap: 4 }}>
            Conteúdo
            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              style={{ padding: 8 }}
            />
          </label>

          <button
            type="submit"
            disabled={savingNote || !characterId}
            style={{ padding: '8px 14px', justifySelf: 'start', cursor: 'pointer' }}
          >
            {savingNote ? 'Salvando...' : 'Salvar anotação'}
          </button>
        </form>

        {notes.length === 0 ? (
          <p style={{ color: '#666', margin: 0 }}>Nenhuma anotação criada para este personagem.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {notes.map((n) => (
              <div
                key={n.id}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: 8,
                  padding: 12,
                  background: '#fff',
                  display: 'grid',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{n.title}</strong>
                  <button
                    type="button"
                    onClick={() => void handleDeleteNote(n.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'crimson',
                      cursor: 'pointer',
                    }}
                  >
                    Excluir
                  </button>
                </div>
                {n.content && (
                  <p style={{ margin: 0, fontSize: 14, whiteSpace: 'pre-wrap' }}>{n.content}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}