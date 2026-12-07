import { useState } from 'react'
import { apiRequest } from '../../core/api/client'

interface FolderFormProps {
  parentId: string | null
  parentName: string
  onCreated: (createdId: string) => Promise<void>
  onCancel: () => void
}

export function FolderForm({
  parentId,
  parentName,
  onCreated,
  onCancel,
}: FolderFormProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const created = await apiRequest<{ id: string }>('/api/homelinbrewer/folders', {
        method: 'POST',
        body: JSON.stringify({
          parent_id: parentId,
          name,
          description,
        }),
      })
      setName('')
      setDescription('')
      await onCreated(created.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar pasta')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        border: '1px solid #ccc',
        borderRadius: 6,
        padding: 14,
        background: '#fafafa',
        display: 'grid',
        gap: 10,
      }}
    >
      <strong>Nova pasta em: {parentName}</strong>

      <label style={{ display: 'grid', gap: 4 }}>
        Nome da pasta (ex.: D&amp;D, Misc, Combate)
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ padding: 8 }}
        />
      </label>

      <label style={{ display: 'grid', gap: 4 }}>
        Descrição (opcional)
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ padding: 8 }}
        />
      </label>

      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" disabled={submitting} style={{ padding: '8px 14px' }}>
          {submitting ? 'Criando...' : 'Criar pasta'}
        </button>
        <button type="button" onClick={onCancel} style={{ padding: '8px 14px' }}>
          Cancelar
        </button>
      </div>
    </form>
  )
}