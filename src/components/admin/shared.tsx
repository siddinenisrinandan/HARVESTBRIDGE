import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CropCategory } from "@/types/dashboard";

export const CARD =
  "rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs";

export const CROP_CATEGORIES: CropCategory[] = [
  "rice",
  "wheat",
  "fruits",
  "seafood",
  "vegetables",
  "pulses",
  "cereals",
  "spices",
];

export const formatINR = (amount: number) =>
  "₹ " + Math.round(amount).toLocaleString("en-IN");

export const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, hint, icon }) => (
  <div className={`${CARD} p-4 sm:p-5 space-y-1`}>
    <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
      <span>{label}</span>
      {icon}
    </div>
    <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">{value}</div>
    {hint && <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold">{hint}</div>}
  </div>
);

interface ConfirmDeleteProps {
  title: string;
  description: string;
  onConfirm: () => void;
  children: React.ReactNode; // trigger
}

export const ConfirmDelete: React.FC<ConfirmDeleteProps> = ({
  title,
  description,
  onConfirm,
  children,
}) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
    <AlertDialogContent className="w-[calc(100vw-1.5rem)] max-h-[90dvh] overflow-y-auto [&>*]:min-w-0 rounded-2xl max-w-md p-5 sm:p-6">
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
        <AlertDialogAction
          onClick={onConfirm}
          className="rounded-xl bg-red-600 hover:bg-red-700 text-white"
        >
          Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  in_negotiation: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  sold: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  suspended: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
};

export const StatusPill: React.FC<{ status: string }> = ({ status }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold capitalize whitespace-nowrap ${
      STATUS_STYLES[status] ?? STATUS_STYLES.sold
    }`}
  >
    {status.replace("_", " ")}
  </span>
);
