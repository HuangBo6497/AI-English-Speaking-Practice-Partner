package scenario

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

var ErrNotFound = errors.New("scenario not found")

// Repository 从磁盘读取 JSON 场景文件。
type Repository struct {
	dir string
}

func NewRepository(dir string) *Repository {
	return &Repository{dir: dir}
}

// List 读取全部场景文件，并按展示顺序返回。
func (r *Repository) List(ctx context.Context) ([]Scenario, error) {
	select {
	case <-ctx.Done():
		return nil, ctx.Err()
	default:
	}

	entries, err := os.ReadDir(r.dir)
	if err != nil {
		return nil, fmt.Errorf("read scenario directory: %w", err)
	}

	scenarios := make([]Scenario, 0, len(entries))
	for _, entry := range entries {
		if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".json") {
			continue
		}

		item, err := r.load(filepath.Join(r.dir, entry.Name()))
		if err != nil {
			return nil, err
		}
		scenarios = append(scenarios, item)
	}

	sort.SliceStable(scenarios, func(i, j int) bool {
		return scenarios[i].Order < scenarios[j].Order
	})

	return scenarios, nil
}

func (r *Repository) Get(ctx context.Context, id string) (Scenario, error) {
	scenarios, err := r.List(ctx)
	if err != nil {
		return Scenario{}, err
	}

	for _, item := range scenarios {
		if item.ID == id {
			return item, nil
		}
	}

	return Scenario{}, ErrNotFound
}

func (r *Repository) load(path string) (Scenario, error) {
	// 使用 JSON 解码而不是字符串解析，保持场景文件结构化。
	file, err := os.Open(path)
	if err != nil {
		return Scenario{}, fmt.Errorf("open scenario %s: %w", path, err)
	}
	defer file.Close()

	var item Scenario
	if err := json.NewDecoder(file).Decode(&item); err != nil {
		return Scenario{}, fmt.Errorf("decode scenario %s: %w", path, err)
	}

	if item.ID == "" {
		return Scenario{}, fmt.Errorf("scenario %s missing id", path)
	}

	return item, nil
}
