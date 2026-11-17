import React from 'react';

interface TableVisualProps {
  headers?: string[];
  rows: string[][];
}

export const TableVisual: React.FC<TableVisualProps> = ({ headers, rows = [] }) => {
  const displayHeaders = headers && headers.length > 0 ? headers : ['Type', 'Holds', 'Example'];

  const isCodeColumn = (colIndex: number, headerName?: string): boolean => {
    const h = (headerName || '').toLowerCase();
    if (h.includes('command') || h.includes('code') || h.includes('example') || h.includes('type') || h.includes('technology') || h.includes('concept')) {
      return true;
    }
    // First or last column check
    return colIndex === 0 || colIndex === displayHeaders.length - 1;
  };

  return (
    <div
      className="w-full my-3 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)]"
      role="region"
      aria-label="Informational table"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-raised)]">
              {displayHeaders.map((header, idx) => (
                <th
                  key={idx}
                  scope="col"
                  className="py-2.5 px-4 text-xs font-mono font-medium tracking-wider text-[var(--color-text-muted)] uppercase"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)] text-xs sm:text-sm">
            {rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="h-10 hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                {row.map((cell, cIdx) => {
                  const headerName = displayHeaders[cIdx];
                  const codeCol = isCodeColumn(cIdx, headerName);

                  return (
                    <td
                      key={cIdx}
                      className={`py-2 px-4 leading-relaxed ${
                        codeCol
                          ? 'font-mono text-[var(--color-syntax-type)] font-medium'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {cell}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
