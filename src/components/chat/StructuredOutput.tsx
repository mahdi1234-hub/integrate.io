"use client";

import React from "react";
import { Table, BarChart3, FileJson } from "lucide-react";

interface StructuredOutputProps {
  data: Record<string, unknown>;
  type?: "table" | "json" | "chart";
}

function renderValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined) return <span className="text-gray-500">-</span>;
  if (typeof value === "boolean") return <span className={value ? "text-green-400" : "text-red-400"}>{String(value)}</span>;
  if (typeof value === "number") return <span className="text-blue-400">{value}</span>;
  if (typeof value === "string") return <span className="text-gray-300">{value}</span>;
  if (Array.isArray(value)) return <span className="text-gray-400">[{value.length} items]</span>;
  if (typeof value === "object") return <span className="text-gray-400">{JSON.stringify(value)}</span>;
  return <span>{String(value)}</span>;
}

export function StructuredOutput({ data, type = "json" }: StructuredOutputProps) {
  if (type === "table" && Array.isArray(data.rows)) {
    const headers = (data.headers as string[]) || Object.keys((data.rows as Record<string, unknown>[])[0] || {});
    return (
      <div className="my-3 overflow-x-auto rounded-lg border border-gray-700">
        <div className="flex items-center gap-2 px-4 py-2 bg-gray-800 border-b border-gray-700">
          <Table className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-300">{(data.title as string) || "Structured Data"}</span>
        </div>
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-800/50">
            <tr>
              {headers.map((h: string, i: number) => (
                <th key={i} className="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700/50">
            {(data.rows as Record<string, unknown>[]).map((row, i) => (
              <tr key={i} className="hover:bg-gray-800/30">
                {headers.map((h: string, j: number) => (
                  <td key={j} className="px-4 py-2 text-sm">{renderValue(row[h])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (type === "chart") {
    return (
      <div className="my-3 p-4 rounded-lg border border-gray-700 bg-gray-800/30">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-300">{(data.title as string) || "Chart Data"}</span>
        </div>
        <pre className="text-xs font-mono text-gray-400">{JSON.stringify(data, null, 2)}</pre>
      </div>
    );
  }

  return (
    <div className="my-3 rounded-lg border border-gray-700 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-800 border-b border-gray-700">
        <FileJson className="w-4 h-4 text-gray-400" />
        <span className="text-sm font-medium text-gray-300">Structured Output</span>
      </div>
      <pre className="p-4 text-xs font-mono text-gray-400 overflow-x-auto max-h-60 overflow-y-auto">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}
