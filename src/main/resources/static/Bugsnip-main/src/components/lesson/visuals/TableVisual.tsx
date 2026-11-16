import React from 'react';

interface TableVisualProps {
  rows: [string, string, string][];
}

export const TableVisual: React.FC<TableVisualProps> = ({ rows }) => {
  return (
    <div className="w-full my-3 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-raised)]">
              <th
                scope="col"
                className="py-2.5 px-4 text-xs font-mono font-medium tracking-wider text-[var(--color-text-muted)] uppercase"
              >
                Type
              </th>
              <th
                scope="col"
                className="py-2.5 px-4 text-xs font-mono font-medium tracking-wider text-[var(--color-text-muted)] uppercase"
              >
                Holds
              </th>
              <th
                scope="col"
                className="py-2.5 px-4 text-xs font-mono font-medium tracking-wider text-[var(--color-text-muted)] uppercase"
              >
                Example
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)] text-xs sm:text-sm">
            {rows.map(([type, holds, example], idx) => (
              <tr
                key={idx}
                className="h-11 hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                <td className="py-2 px-4 font-mono font-semibold text-[var(--color-info)]">
                  {type}
                </td>
                <td className="py-2 px-4 text-[var(--color-text-muted)]">{holds}</td>
                <td className="py-2 px-4 font-mono text-[var(--color-accent)]">{example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
