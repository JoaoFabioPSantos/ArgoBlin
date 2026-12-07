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
    <form
      onSubmit={handleSubmit}
      style={{
        border: '1px solid #ccc',
        borderRadius: 6,
        padding: 14,
        background: '#fafafa',
        display: 'grid',
        gap: 12,
      }}
    >
      <strong>Nova Regra Homebrew</strong>

      {templates.length > 0 && (
        <label style={{ display: 'grid', gap: 4 }}>
          Modelo de Regra (Template)
          <select
            value={templateId}
            onChange={(e) => {
              setTemplateId(e.target.value)
              setExtraValues({})
            }}
            style={{ padding: 8 }}
          >
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
          </select>
          {selectedTemplate?.description && (
            <span style={{ fontSize: 12, color: '#555' }}>{selectedTemplate.description}</span>
          )}
        </label>
      )}

      <label style={{ display: 'grid', gap: 4 }}>
        Título da Regra
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Golpe Preciso com Arma Leve"
          required
          style={{ padding: 8 }}
        />
      </label>

      <label style={{ display: 'grid', gap: 4 }}>
        1. Gatilho (Quando acontece)
        <textarea
          rows={2}
          value={triggerText}
          onChange={(e) => setTriggerText(e.target.value)}
          placeholder="Ex.: Ao realizar um ataque corpo a corpo sem estar em desvantagem..."
          required
          style={{ padding: 8 }}
        />
      </label>

      <label style={{ display: 'grid', gap: 4 }}>
        2. Variáveis e Modificadores (Quem tenta)
        <textarea
          rows={2}
          value={variablesText}
          onChange={(e) => setVariablesText(e.target.value)}
          placeholder="Ex.: Modificador de Destreza ou Força, bônus de proficiência e penalidade por ferimento..."
          required
          style={{ padding: 8 }}
        />
      </label>

      <label style={{ display: 'grid', gap: 4 }}>
        3. Método de Resolução (Como decidir)
        <textarea
          rows={2}
          value={resolutionText}
          onChange={(e) => setResolutionText(e.target.value)}
          placeholder="Ex.: Role 1d20 + modificador e compare contra a Defesa ou CD do alvo..."
          required
          style={{ padding: 8 }}
        />
      </label>

      <label style={{ display: 'grid', gap: 4 }}>
        4. Consequência (O que muda)
        <textarea
          rows={2}
          value={consequenceText}
          onChange={(e) => setConsequenceText(e.target.value)}
          placeholder="Ex.: Sucesso causa dano normal + efeito extra; falha expõe o atacante ou gasta recurso..."
          required
          style={{ padding: 8 }}
        />
      </label>

      {templateFields.length > 0 && (
        <div
          style={{
            borderTop: '1px dashed #ccc',
            paddingTop: 10,
            display: 'grid',
            gap: 10,
          }}
        >
          <strong style={{ fontSize: 13 }}>Campos do Modelo: {selectedTemplate?.name}</strong>
          {templateFields.map((field) => (
            <label key={field.key} style={{ display: 'grid', gap: 4 }}>
              {field.label}
              <input
                type="text"
                value={extraValues[field.key] ?? ''}
                onChange={(e) =>
                  setExtraValues((prev) => ({
                    ...prev,
                    [field.key]: e.target.value,
                  }))
                }
                style={{ padding: 8 }}
              />
            </label>
          ))}
        </div>
      )}

      {error && <p style={{ color: 'crimson', margin: 0 }}>{error}</p>}

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" disabled={submitting} style={{ padding: '8px 14px' }}>
          {submitting ? 'Salvando...' : 'Salvar regra'}
        </button>
        <button type="button" onClick={onCancel} style={{ padding: '8px 14px' }}>
          Cancelar
        </button>
      </div>
    </form>
  )
}