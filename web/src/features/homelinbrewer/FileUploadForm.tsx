import { useState } from 'react'
import { getApiBaseUrl, getStoredProfileId } from '../../core/api/client'

interface FileUploadFormProps {
  folderId: string
  onUploaded: () => Promise<void>
  onCancel: () => void
}

export function FileUploadForm({
  folderId,
  onUploaded,
  onCancel,
}: FileUploadFormProps) {
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      setError('Selecione um arquivo PDF ou imagem.')
      return
    }

    setError(null)
    setSubmitting(true)

    try {
      const formData = new FormData()
      formData.append('folder_id', folderId)
      if (title.trim()) {
        formData.append('title', title.trim())
      }
      formData.append('file', file)

      const headers: Record<string, string> = {}
      const profileId = getStoredProfileId()
      if (profileId) {
        headers['X-Profile-ID'] = profileId
      }

      const res = await fetch(`${getApiBaseUrl()}/api/homelinbrewer/entries/upload`, {
        method: 'POST',
        headers,
        body: formData,
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || `Erro HTTP ${res.status}`)
      }

      setTitle('')
      setFile(null)
      await onUploaded()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar arquivo')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card-panel" style={{ display: 'grid', gap: 12 }}>
      <strong>Enviar PDF ou Imagem</strong>

      <label className="form-field">
        Título de exibição (opcional)
        <input
          type="text"
          className="input-control"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Mapa de Argo ou Regras v1"
        />
      </label>

      <label className="form-field">
        Arquivo (PDF, PNG, JPG, WEBP, GIF — até 25 MB)
        <input
          type="file"
          className="input-control"
          accept=".pdf,image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          required
        />
      </label>

      {error && <p className="error-text">{error}</p>}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Enviando...' : 'Enviar arquivo'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  )
}