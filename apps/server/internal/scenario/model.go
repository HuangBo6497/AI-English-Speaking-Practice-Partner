// scenario 包负责管理从 data/scenarios 加载的口语场景配置。
package scenario

// Scenario 描述一个角色扮演场景，以及展示给用户的练习目标。
type Scenario struct {
	ID               string           `json:"id"`
	Order            int              `json:"order"`
	Title            string           `json:"title"`
	Description      string           `json:"description"`
	Level            string           `json:"level"`
	CoachRole        string           `json:"coachRole"`
	UserRole         string           `json:"userRole"`
	OpeningLine      string           `json:"openingLine"`
	Goals            []string         `json:"goals"`
	SuggestedPhrases []string         `json:"suggestedPhrases"`
	ScoreDimensions  []ScoreDimension `json:"scoreDimensions"`
}

// ScoreDimension 描述一个场景中需要评估的能力维度。
type ScoreDimension struct {
	ID          string `json:"id"`
	Label       string `json:"label"`
	Description string `json:"description"`
}
