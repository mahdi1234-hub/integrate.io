"use client";

import React, { useState } from "react";
import { Brain, ChevronDown, ChevronRight } from "lucide-react";

interface ReasoningDisplayProps {
  reasoning: string;
}

export function ReasoningDisplay({ reasoning }: ReasoningDisplayProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-purple-500/30 bg-purple-500/5 rounded-lg my-2 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 transition-colors"
      >
        <Brain className="w-4 h-4 text-purple-400" />
        <span className="flex-1 text-sm font-medium text-purple-300">
          Reasoning Process
        </span>
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-purple-400" />
        ) : (
          <ChevronRight className="w-4 h-4 text-purple-400" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-3 border-t border-purple-500/20">
          <p className="text-sm text-gray-400 mt-2 whitespace-pre-wrap leading-relaxed">
            {reasoning}
          </p>
        </div>
      )}
    </div>
  );
}
