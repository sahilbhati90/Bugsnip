import React from 'react';

interface BoxItem {
  type: string;
  name: string;
  value: string;
}

interface BoxesVisualProps {
  boxes: BoxItem[];
}

export const BoxesVisual: React.FC<BoxesVisualProps> = ({ boxes }) => {
  return (
    <div className="w-full my-3 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)]">
      <div className="text-[11px] font-mono text-[var(--color-text-muted)] mb-3">
        memory slots:
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {boxes.map((box, idx) => (
          <div
            key={idx}
            className="flex flex-col p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-raised)] border border-[var(--color-border)]"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--color-text-muted)] border-b border-[var(--color-border)] pb-1 mb-2">
              <span className="text-[var(--color-syntax-type)] font-semibold">{box.type}</span>
              <span className="text-[var(--color-text)] font-medium">{box.name}</span>
            </div>
            <div className="flex items-center justify-center py-2">
              <span className={`font-mono text-base font-semibold break-all ${
                box.value.startsWith('"') ? 'text-[var(--color-syntax-string)]' : 'text-[var(--color-syntax-number)]'
              }`}>
                {box.value}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
