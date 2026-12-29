import React from 'react';
import { GRADE_LEGEND } from '../scoring.js';

export default function GradeLegend() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line bg-[#DCEEF2] text-[11px] font-extrabold uppercase tracking-wider text-ink">
            <th className="px-3.5 py-2.5 text-center">Grade</th>
            <th className="px-3.5 py-2.5 text-center">Score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/80 text-xs">
          {GRADE_LEGEND.map((item) => (
            <tr key={item.label}>
              <td
                className="px-3 py-2 text-center font-extrabold tracking-wide"
                style={{ backgroundColor: item.badgeBg, color: item.text }}
              >
                {item.label}
              </td>
              <td className="bg-white px-3 py-2 text-center font-medium text-ink/80">
                {item.range}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
