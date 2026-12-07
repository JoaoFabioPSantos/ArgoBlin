export interface Folder {
  id: string
  parent_id: string | null
  name: string
  description: string
  created_by: string
  created_at: string
}

export interface RuleTemplateField {
  key: string
  label: string
}

export interface RuleTemplate {
  id: string
  slug: string
  name: string
  description: string
  fields_json: string
}

export type EntryType = 'rule' | 'pdf' | 'image'
export type EntryStatus = 'pending' | 'approved'

export interface Entry {
  id: string
  folder_id: string
  entry_type: EntryType
  title: string
  status: EntryStatus
  template_id: string | null
  trigger_text: string
  variables_text: string
  resolution_text: string
  consequence_text: string
  extra_fields_json: string
  storage_key: string
  original_filename: string
  mime_type: string
  file_size: number
  created_by: string
  created_at: string
  updated_at: string
}

export interface TreeResponse {
  current_folder_id: string
  all_folders: Folder[]
  subfolders: Folder[]
  entries: Entry[]
  templates: RuleTemplate[]
}