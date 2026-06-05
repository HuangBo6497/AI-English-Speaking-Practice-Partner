// config 包负责从环境变量读取本地运行配置。
package config

import (
	"fmt"
	"os"
	"path/filepath"
	"strconv"
)

type Config struct {
	Host    string
	Port    int
	DataDir string
}

// Load 提供默认值，让应用在没有 .env 文件时也能直接运行。
func Load() Config {
	return Config{
		Host:    readEnv("APP_HOST", "127.0.0.1"),
		Port:    readIntEnv("APP_PORT", 8080),
		DataDir: readEnv("APP_DATA_DIR", "data"),
	}
}

func (c Config) Addr() string {
	return fmt.Sprintf("%s:%d", c.Host, c.Port)
}

func (c Config) ScenarioDir() string {
	return filepath.Join(c.DataDir, "scenarios")
}

func (c Config) SessionDir() string {
	return filepath.Join(c.DataDir, "sessions")
}

func readEnv(key string, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func readIntEnv(key string, fallback int) int {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}

	parsed, err := strconv.Atoi(value)
	if err != nil {
		return fallback
	}
	return parsed
}
