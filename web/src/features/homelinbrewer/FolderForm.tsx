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
    <form onSubmit={handleSubmit} className="card-panel" style={{ display: 'grid', gap: 12 }}>
      <strong>Nova pasta em: {parentName}</strong>

      <label className="form-field">
        Nome da pasta (ex.: Combate, Magia, Bestiário)
        <input
          type="text"
          className="input-control"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </label>

      <label className="form-field">
        Descrição (opcional)
        <input
          type="text"
          className="input-control"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      {error && <p className="error-text">{error}</p>}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Criando...' : 'Criar pasta'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  )
}