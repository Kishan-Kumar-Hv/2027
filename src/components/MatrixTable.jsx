import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function MatrixTable({ categories, matrix, yearRow, onOpenMonth }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line text-[11px] font-extrabold uppercase tracking-wider text-ink">
              <th className="bg-[#DCEEF2] px-3.5 py-2.5 text-left">Month</th>
              {categories.map((cat) => (
                <th
                  key={cat._id}
                  className="px-2.5 py-2.5 text-center text-white"
                  style={{ backgroundColor: cat.color }}
                >
                  {cat.name}
                </th>
              ))}
              <th className="bg-[#DCEEF2] px-3 py-2.5 text-center">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/80 text-sm">
            {matrix.map((row) => (
              <tr
                key={row.month}
                onClick={() => onOpenMonth(row.month)}
                className="group cursor-pointer transition hover:bg-canvas"
              >
                <td className="whitespace-nowrap px-3.5 py-2 font-semibold text-ink">
                  <span className="inline-flex items-center gap-1.5">
                    {row.name}
                    <ArrowRight className="h-3 w-3 text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />
                  </span>
                </td>
                {categories.map((cat) => {
                  const val = row.byCategory[cat.key] ?? 0;
                  return (
                    <td
                      key={cat._id}
                      className="tabular-nums px-2.5 py-2 text-center text-[13px] font-medium"
                      style={{
                        color: val > 0 ? '#1F2421' : '#8C918E',
                        backgroundColor:
                          val >= 100 ? cat.bgTint : undefined,
                      }}
                    >
                      {val}%
                    </td>
                  );
                })}
                <td className="tabular-nums px-3 py-2 text-center text-[13px] font-bold text-ink">
                  {row.total}%
                </td>
              </tr>
            ))}

            {/* Bold YEAR Summary Row */}
            <tr className="border-t-2 border-[#C7E0EC] bg-[#E8F4FA]">
              <td className="px-3.5 py-2.5 font-display text-sm font-extrabold tracking-wide text-ink">
                YEAR
              </td>
              {categories.map((cat) => (
                <td
                  key={cat._id}
                  className="tabular-nums px-2.5 py-2.5 text-center text-sm font-extrabold text-ink"
                >
                  {yearRow.byCategory[cat.key] ?? 0}%
                </td>
              ))}
              <td className="tabular-nums px-3 py-2.5 text-center text-sm font-extrabold text-ink">
                {yearRow.total}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
