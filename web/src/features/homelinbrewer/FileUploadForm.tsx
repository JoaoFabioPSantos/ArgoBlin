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
      <strong>Enviar PDF ou Imagem</strong>

      <label style={{ display: 'grid', gap: 4 }}>
        Título de exibição (opcional)
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Livro de Regras da Casa v1"
          style={{ padding: 8 }}
        />
      </label>

      <label style={{ display: 'grid', gap: 4 }}>
        Arquivo (PDF, PNG, JPG, WEBP, GIF — até 25 MB)
        <input
          type="file"
          accept=".pdf,image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          required
        />
      </label>

      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" disabled={submitting} style={{ padding: '8px 14px' }}>
          {submitting ? 'Enviando...' : 'Enviar arquivo'}
        </button>
        <button type="button" onClick={onCancel} style={{ padding: '8px 14px' }}>
          Cancelar
        </button>
      </div>
    </form>
  )
}