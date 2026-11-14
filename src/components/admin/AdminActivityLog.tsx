import React from "react";
import { History } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { CARD, formatDateTime } from "./shared";

export const AdminActivityLog: React.FC = () => {
  const { adminActivity } = useAuth();

  return (
    <div className={`${CARD} p-4 sm:p-5`}>
      {adminActivity.length === 0 ? (
        <div className="py-16 text-center space-y-2">
          <History className="w-8 h-8 mx-auto text-zinc-300" />
          <p className="text-sm font-bold text-zinc-600 dark:text-zinc-300">No activity yet</p>
          <p className="text-xs text-zinc-500">Changes you make in the admin console are recorded here.</p>
        </div>
      ) : (
        <ol className="relative border-l border-zinc-200 dark:border-zinc-800 ml-2 space-y-4">
          {adminActivity.map((a) => (
            <li key={a.id} className="ml-4">
              <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-[#1E5E3A] ring-4 ring-white dark:ring-zinc-900" />
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{a.action}</p>
                <time className="text-[11px] text-zinc-400">{formatDateTime(a.at)}</time>
              </div>
              <p className="text-xs text-zinc-500">{a.detail}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};
