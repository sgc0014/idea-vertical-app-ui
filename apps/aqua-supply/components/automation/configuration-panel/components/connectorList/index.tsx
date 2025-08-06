interface ConnectorListProps {
  label: string;
  className?: string;
  paths: any[];
}

export function ConnectorList({ paths, label, className }: ConnectorListProps) {
  return (
    <div className={className}>
      {paths.length > 0 && (
        <div
          className={
            'flex-col gap-2 max-h-56 border border-sidebar-border overflow-auto rounded-md rounded-t-none rounded-tr-none border-t-0  '
          }
        >
          {paths.map((path, index) => (
            <div key={path.id} className="flex items-center gap-24 p-2 rounded-md">
              <span className="text-gray-500 text-sm">
                {label} {String.fromCharCode(65 + index)}
              </span>
              <span className="text-sm text-text">{path.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
