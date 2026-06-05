type StatusMessageProps = {
  title: string;
  detail?: string;
};

// 空状态、加载态和错误态共用的信息块，保持间距和语义一致。
export function StatusMessage({ title, detail }: StatusMessageProps) {
  return (
    <div className="status-message" role="status">
      <strong>{title}</strong>
      {detail ? <span>{detail}</span> : null}
    </div>
  );
}
