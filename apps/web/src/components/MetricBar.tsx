type MetricBarProps = {
  label: string;
  value: number;
  tone?: "green" | "amber" | "red" | "blue";
};

// 练习房间和总结页共用的紧凑评分可视化组件。
export function MetricBar({ label, value, tone = "green" }: MetricBarProps) {
  const width = `${Math.max(0, Math.min(value, 100))}%`;

  return (
    <div className="metric-bar">
      <div className="metric-bar__label">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <div className="metric-bar__track" aria-hidden="true">
        <div className={`metric-bar__fill metric-bar__fill--${tone}`} style={{ width }} />
      </div>
    </div>
  );
}
