// storage 包负责把练习会话持久化到本地 JSON 文件。
package storage

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"sync"

	"ai-english-speaking-practice-partner/server/internal/session"
)

var ErrSessionNotFound = errors.New("session not found")

// SessionStore 是轻量文件仓库，后续可以替换为 SQLite。
type SessionStore struct {
	mu   sync.Mutex
	path string
}

// NewSessionStore 创建会话目录，并初始化 JSON 存储文件。
func NewSessionStore(dir string) (*SessionStore, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, fmt.Errorf("create session directory: %w", err)
	}

	path := filepath.Join(dir, "sessions.json")
	if _, err := os.Stat(path); errors.Is(err, os.ErrNotExist) {
		if err := os.WriteFile(path, []byte("[]\n"), 0o644); err != nil {
			return nil, fmt.Errorf("initialize session file: %w", err)
		}
	}

	return &SessionStore{path: path}, nil
}

func (s *SessionStore) List(ctx context.Context) ([]session.PracticeSession, error) {
	select {
	case <-ctx.Done():
		return nil, ctx.Err()
	default:
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	items, err := s.readAll()
	if err != nil {
		return nil, err
	}

	sort.SliceStable(items, func(i, j int) bool {
		return items[i].StartedAt.After(items[j].StartedAt)
	})

	return items, nil
}

func (s *SessionStore) Get(ctx context.Context, id string) (session.PracticeSession, error) {
	items, err := s.List(ctx)
	if err != nil {
		return session.PracticeSession{}, err
	}

	for _, item := range items {
		if item.ID == id {
			return item, nil
		}
	}

	return session.PracticeSession{}, ErrSessionNotFound
}

func (s *SessionStore) Save(ctx context.Context, item session.PracticeSession) error {
	select {
	case <-ctx.Done():
		return ctx.Err()
	default:
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	items, err := s.readAll()
	if err != nil {
		return err
	}

	replaced := false
	// Save 按 upsert 方式工作，便于 API 保存进行中或已完成的会话。
	for index, existing := range items {
		if existing.ID == item.ID {
			items[index] = item
			replaced = true
			break
		}
	}

	if !replaced {
		items = append(items, item)
	}

	return s.writeAll(items)
}

func (s *SessionStore) readAll() ([]session.PracticeSession, error) {
	data, err := os.ReadFile(s.path)
	if err != nil {
		return nil, fmt.Errorf("read session file: %w", err)
	}

	if len(data) == 0 {
		return []session.PracticeSession{}, nil
	}

	var items []session.PracticeSession
	if err := json.Unmarshal(data, &items); err != nil {
		return nil, fmt.Errorf("decode session file: %w", err)
	}

	return items, nil
}

func (s *SessionStore) writeAll(items []session.PracticeSession) error {
	data, err := json.MarshalIndent(items, "", "  ")
	if err != nil {
		return fmt.Errorf("encode session file: %w", err)
	}

	if err := os.WriteFile(s.path, append(data, '\n'), 0o644); err != nil {
		return fmt.Errorf("write session file: %w", err)
	}

	return nil
}
