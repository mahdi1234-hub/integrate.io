"use client";

import React from "react";
import { ShieldAlert, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HumanApprovalProps {
  action: string;
  details: string;
  status: "pending" | "approved" | "rejected";
  onApprove: () => void;
  onReject: () => void;
}

export function HumanApproval({ action, details, status, onApprove, onReject }: HumanApprovalProps) {
  return (
    <div className={`border rounded-xl p-4 my-3 ${
      status === "approved" 
        ? "border-green-500/30 bg-green-500/5" 
        : status === "rejected" 
        ? "border-red-500/30 bg-red-500/5" 
        : "border-amber-500/30 bg-amber-500/5"
    }`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${
          status === "approved" 
            ? "bg-green-500/20 text-green-400" 
            : status === "rejected" 
            ? "bg-red-500/20 text-red-400" 
            : "bg-amber-500/20 text-amber-400"
        }`}>
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-white mb-1">
            {status === "pending" ? "Action Requires Approval" : status === "approved" ? "Action Approved" : "Action Rejected"}
          </h4>
          <p className="text-sm text-gray-300 mb-1 font-medium">{action}</p>
          <p className="text-xs text-gray-400 mb-3">{details}</p>
          
          {status === "pending" && (
            <div className="flex gap-2">
              <Button size="sm" variant="success" onClick={onApprove} className="gap-1.5">
                <Check className="w-3.5 h-3.5" />
                Approve
              </Button>
              <Button size="sm" variant="destructive" onClick={onReject} className="gap-1.5">
                <X className="w-3.5 h-3.5" />
                Reject
              </Button>
            </div>
          )}
          
          {status === "approved" && (
            <span className="inline-flex items-center gap-1 text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded-full">
              <Check className="w-3 h-3" /> Approved
            </span>
          )}
          
          {status === "rejected" && (
            <span className="inline-flex items-center gap-1 text-xs text-red-400 bg-red-500/10 px-2 py-1 rounded-full">
              <X className="w-3 h-3" /> Rejected
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
