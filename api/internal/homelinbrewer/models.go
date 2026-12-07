package homelinbrewer

type Folder struct {
	ID          string  `json:"id"`
	ParentID    *string `json:"parent_id"`
	Name        string  `json:"name"`
	Description string  `json:"description"`
	CreatedBy   string  `json:"created_by"`
	CreatedAt   string  `json:"created_at"`
}

type RuleTemplate struct {
	ID          string `json:"id"`
	Slug        string `json:"slug"`
	Name        string `json:"name"`
	Description string `json:"description"`
	FieldsJSON  string `json:"fields_json"`
}

type Entry struct {
	ID               string  `json:"id"`
	FolderID         string  `json:"folder_id"`
	EntryType        string  `json:"entry_type"` // "rule" | "pdf" | "image"
	Title            string  `json:"title"`
	Status           string  `json:"status"` // "pending" | "approved"
	TemplateID       *string `json:"template_id"`
	TriggerText      string  `json:"trigger_text"`
	VariablesText    string  `json:"variables_text"`
	ResolutionText   string  `json:"resolution_text"`
	ConsequenceText  string  `json:"consequence_text"`
	ExtraFieldsJSON  string  `json:"extra_fields_json"`
	StorageKey       string  `json:"storage_key"`
	OriginalFilename string  `json:"original_filename"`
	MimeType         string  `json:"mime_type"`
	FileSize         int64   `json:"file_size"`
	CreatedBy        string  `json:"created_by"`
	CreatedAt        string  `json:"created_at"`
	UpdatedAt        string  `json:"updated_at"`
}

type CreateFolderRequest struct {
	ParentID    *string `json:"parent_id"`
	Name        string  `json:"name"`
	Description string  `json:"description"`
}

type CreateRuleEntryRequest struct {
	FolderID        string            `json:"folder_id"`
	Title           string            `json:"title"`
	TemplateID      *string           `json:"template_id"`
	TriggerText     string            `json:"trigger_text"`
	VariablesText   string            `json:"variables_text"`
	ResolutionText  string            `json:"resolution_text"`
	ConsequenceText string            `json:"consequence_text"`
	ExtraFields     map[string]string `json:"extra_fields"`
}

type UpdateEntryStatusRequest struct {
	Status string `json:"status"` // "pending" | "approved"
}
