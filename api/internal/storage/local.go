package storage

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
)

type LocalDriver struct {
	baseDir string
}

func NewLocalDriver(baseDir string) (*LocalDriver, error) {
	absBase, err := filepath.Abs(baseDir)
	if err != nil {
		return nil, fmt.Errorf("resolver diretório de storage: %w", err)
	}
	if err := os.MkdirAll(absBase, 0o755); err != nil {
		return nil, fmt.Errorf("criar diretório de storage: %w", err)
	}
	return &LocalDriver{baseDir: absBase}, nil
}

func (d *LocalDriver) resolveSafePath(storageKey string) (string, error) {
	cleanKey := filepath.ToSlash(filepath.Clean("/" + strings.TrimSpace(storageKey)))
	cleanKey = strings.TrimPrefix(cleanKey, "/")
	if cleanKey == "" || cleanKey == "." {
		return "", fmt.Errorf("chave de arquivo inválida")
	}

	fullPath := filepath.Join(d.baseDir, filepath.FromSlash(cleanKey))
	absFull, err := filepath.Abs(fullPath)
	if err != nil {
		return "", fmt.Errorf("resolver caminho do arquivo: %w", err)
	}

	prefix := d.baseDir + string(os.PathSeparator)
	if absFull != d.baseDir && !strings.HasPrefix(absFull, prefix) {
		return "", fmt.Errorf("acesso fora do diretório de storage bloqueado")
	}
	return absFull, nil
}

func (d *LocalDriver) Save(storageKey string, src io.Reader) (int64, error) {
	fullPath, err := d.resolveSafePath(storageKey)
	if err != nil {
		return 0, err
	}

	if err := os.MkdirAll(filepath.Dir(fullPath), 0o755); err != nil {
		return 0, fmt.Errorf("criar subpasta de storage: %w", err)
	}

	dst, err := os.Create(fullPath)
	if err != nil {
		return 0, fmt.Errorf("criar arquivo no storage: %w", err)
	}
	defer dst.Close()

	written, err := io.Copy(dst, src)
	if err != nil {
		_ = os.Remove(fullPath)
		return 0, fmt.Errorf("gravar conteúdo do arquivo: %w", err)
	}
	return written, nil
}

func (d *LocalDriver) Open(storageKey string) (*os.File, error) {
	fullPath, err := d.resolveSafePath(storageKey)
	if err != nil {
		return nil, err
	}
	file, err := os.Open(fullPath)
	if err != nil {
		return nil, fmt.Errorf("abrir arquivo do storage: %w", err)
	}
	return file, nil
}

func (d *LocalDriver) Delete(storageKey string) error {
	if strings.TrimSpace(storageKey) == "" {
		return nil
	}
	fullPath, err := d.resolveSafePath(storageKey)
	if err != nil {
		return err
	}
	if err := os.Remove(fullPath); err != nil && !os.IsNotExist(err) {
		return fmt.Errorf("remover arquivo do storage: %w", err)
	}
	return nil
}
