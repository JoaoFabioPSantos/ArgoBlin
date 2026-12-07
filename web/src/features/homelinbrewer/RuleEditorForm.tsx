import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../core/api/client'
import type { RuleTemplate, RuleTemplateField } from './types'

interface RuleEditorFormProps {
  folderId: string
  templates: RuleTemplate[]
  onCreated: () => Promise<void>
  onCancel: () => void
}

function parseTemplateFields(fieldsJson: string): RuleTemplateField[] {
  try {
    const parsed = JSON.parse(fieldsJson)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is RuleTemplateField =>
        item && typeof item.key === 'string' && typeof item.label === 'string'
    )
  } catch {
    return []
  }
}

export function RuleEditorForm({
  folderId,
  templates,
  onCreated,
  onCancel,
}: RuleEditorFormProps) {
  const defaultTemplateId = templates[0]?.id ?? ''
  const [templateId, setTemplateId] = useState<string>(defaultTemplateId)
  const [title, setTitle] = useState('')
  const [triggerText, setTriggerText] = useState('')
  const [variablesText, setVariablesText] = useState('')
  const [resolutionText, setResolutionText] = useState('')
  const [consequenceText, setConsequenceText] = useState('')
  const [extraValues, setExtraValues] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!templateId && templates.length > 0) {
      setTemplateId(templates[0].id)
    }
  }, [templateId, templates])

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === templateId) ?? null,
    [templates, templateId]
  )

  const templateFields = useMemo(
    () => (selectedTemplate ? parseTemplateFields(selectedTemplate.fields_json) : []),
    [selectedTemplate]
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiRequest('/api/homelinbrewer/entries/rule', {
        method: 'POST',
        body: JSON.stringify({
          folder_id: folderId,
          title,
          template_id: templateId || null,
          trigger_text: triggerText,
          variables_text: variablesText,
          resolution_text: resolutionText,
          consequence_text: consequenceText,
          extra_fields: extraValues,
        }),
      })
      setTitle('')
      setTriggerText('')
      setVariablesText('')
      setResolutionText('')
      setConsequenceText('')
      setExtraValues({})
      await onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar regra')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card-panel" style={{ display: 'grid', gap: 12 }}>
      <strong>Nova Regra Homebrew</strong>

      {templates.length > 0 && (
        <label className="form-field">
          Modelo de Regra (Template)
          <select
            className="input-control"
            value={templateId}
            onChange={(e) => {
              setTemplateId(e.target.value)
              setExtraValues({})
            }}
          >
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
          </select>
          {selectedTemplate?.description && (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {selectedTemplate.description}
            </span>
          )}
        </label>
      )}

      <label className="form-field">
        Título da Regra
        <input
          type="text"
          className="input-control"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Golpe Preciso com Arma Leve"
          required
        />
      </label>

      <label className="form-field">
        1. Gatilho (Quando acontece)
        <textarea
          rows={2}
          className="input-control"
          value={triggerText}
          onChange={(e) => setTriggerText(e.target.value)}
          placeholder="Ex.: Ao realizar um ataque corpo a corpo sem estar em desvantagem..."
          required
        />
      </label>

      <label className="form-field">
        2. Variáveis e Modificadores (Quem tenta)
        <textarea
          rows={2}
          className="input-control"
          value={variablesText}
          onChange={(e) => setVariablesText(e.target.value)}
          placeholder="Ex.: Modificador de Destreza ou Força, bônus de proficiência..."
          required
        />
      </label>

      <label className="form-field">
        3. Método de Resolução (Como decidir)
        <textarea
          rows={2}
          className="input-control"
          value={resolutionText}
          onChange={(e) => setResolutionText(e.target.value)}
          placeholder="Ex.: Role 1d20 + modificador e compare contra a Defesa ou CD do alvo..."
          required
        />
      </label>

      <label className="form-field">
        4. Consequência (O que muda)
        <textarea
          rows={2}
          className="input-control"
          value={consequenceText}
          onChange={(e) => setConsequenceText(e.target.value)}
          placeholder="Ex.: Sucesso causa dano normal + efeito extra; falha expõe o atacante..."
          required
        />
      </label>

      {templateFields.length > 0 && (
        <div className="sub-panel" style={{ display: 'grid', gap: 10 }}>
          <strong style={{ fontSize: '0.86rem', color: 'var(--gold)' }}>
            Campos do Modelo: {selectedTemplate?.name}
          </strong>
          {templateFields.map((field) => (
            <label key={field.key} className="form-field">
              {field.label}
              <input
                type="text"
                className="input-control"
                value={extraValues[field.key] ?? ''}
                onChange={(e) =>
                  setExtraValues((prev) => ({
                    ...prev,
                    [field.key]: e.target.value,
                  }))
                }
              />
            </label>
          ))}
        </div>
      )}

      {error && <p className="error-text">{error}</p>}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Salvando...' : 'Salvar regra'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  )
}