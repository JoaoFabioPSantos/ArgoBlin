import { useState } from 'react'
import { apiRequest, getApiBaseUrl } from '../../core/api/client'
import type { Entry } from './types'

interface EntryViewerPanelProps {
  entry: Entry
  canValidate: boolean
  canDelete: boolean
  onUpdated: () => Promise<void>
  onClose: () => void
}

function parseExtraFields(jsonStr: string): Record<string, string> {
  try {
    const parsed = JSON.parse(jsonStr)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result: Record<string, string> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.trim() !== '') {
        result[k] = v
      }
    }
    return result
  } catch {
    return {}
  }
}

export function EntryViewerPanel({
  entry,
  canValidate,
  canDelete,
  onUpdated,
  onClose,
}: EntryViewerPanelProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const rawFileUrl = `${getApiBaseUrl()}/api/homelinbrewer/files/${entry.id}/raw`
  const extraEntries = Object.entries(parseExtraFields(entry.extra_fields_json))

  async function handleToggleStatus() {
    setBusy(true)
    setError(null)
    const nextStatus = entry.status === 'approved' ? 'pending' : 'approved'
    try {
      await apiRequest(`/api/homelinbrewer/entries/${entry.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      })
      await onUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar status')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    setError(null)
    try {
      await apiRequest(`/api/homelinbrewer/entries/${entry.id}`, {
        method: 'DELETE',
      })
      await onUpdated()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir item')
      setBusy(false)
    }
  }

  return (
    <div
      style={{
        border: '1px solid #bbb',
        borderRadius: 8,
        padding: 16,
        background: '#fff',
        display: 'grid',
        gap: 14,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          borderBottom: '1px solid #eee',
          paddingBottom: 10,
        }}
      >
        <div>
          <h3 style={{ margin: 0 }}>{entry.title}</h3>
          <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
            Tipo: <code>{entry.entry_type}</code> · Status: <code>{entry.status}</code>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {canValidate && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleToggleStatus()}
              style={{ padding: '6px 12px', cursor: 'pointer' }}
            >
              {entry.status === 'approved' ? 'Marcar pendente' : 'Aprovar'}
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDelete()}
              style={{ padding: '6px 12px', color: 'crimson', cursor: 'pointer' }}
            >
              Excluir
            </button>
          )}
          <button type="button" onClick={onClose} style={{ padding: '6px 12px', cursor: 'pointer' }}>
            Fechar
          </button>
        </div>
      </div>

      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      {entry.entry_type === 'rule' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <div>
            <strong>Gatilho (Quando acontece):</strong>
            <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{entry.trigger_text}</p>
          </div>
          <div>
            <strong>Variáveis e Modificadores (Quem tenta):</strong>
            <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{entry.variables_text}</p>
          </div>
          <div>
            <strong>Método de Resolução (Como decidir):</strong>
            <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{entry.resolution_text}</p>
          </div>
          <div>
            <strong>Consequência (O que muda):</strong>
            <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{entry.consequence_text}</p>
          </div>

          {extraEntries.length > 0 && (
            <div style={{ borderTop: '1px solid #eee', paddingTop: 10, display: 'grid', gap: 6 }}>
              <strong>Campos adicionais do modelo:</strong>
              {extraEntries.map(([k, v]) => (
                <div key={k}>
                  <code>{k}</code>: {v}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {entry.entry_type === 'image' && (
        <div style={{ display: 'grid', gap: 8 }}>
          <img
            src={rawFileUrl}
            alt={entry.title}
            style={{ maxWidth: '100%', maxHeight: 540, objectFit: 'contain', borderRadius: 6 }}
          />
          <div style={{ fontSize: 12, color: '#666' }}>
            Arquivo: {entry.original_filename} ({Math.round(entry.file_size / 1024)} KB)
          </div>
        </div>
      )}

      {entry.entry_type === 'pdf' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <a
              href={rawFileUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-block',
                padding: '8px 12px',
                border: '1px solid #999',
                borderRadius: 6,
                textDecoration: 'none',
                color: '#111',
              }}
            >
              Abrir PDF em nova aba / tela cheia
            </a>
            <span style={{ fontSize: 12, color: '#666' }}>{entry.original_filename}</span>
          </div>

          <iframe
            src={rawFileUrl}
            title={entry.title}
            style={{
              width: '100%',
              height: '70vh',
              minHeight: 420,
              border: '1px solid #ccc',
              borderRadius: 6,
            }}
          />
        </div>
      )}
    </div>
  )
}