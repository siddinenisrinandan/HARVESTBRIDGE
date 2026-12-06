import React from "react";

interface HarvestLogoProps {
  className?: string;
  variant?: "light" | "dark" | "hero";
}

export const HarvestLogo: React.FC<HarvestLogoProps> = ({
  className = "",
  variant = "hero",
}) => {
  return (
    <div translate="no" className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Stylized wheat stalks / sprout SVG */}
      <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-700/40 p-1 border border-emerald-400/30 shadow-inner">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-6 h-6 text-amber-300 drop-shadow-sm"
        >
          {/* Wheat stalk central stem */}
          <path
            d="M12 22V2"
            stroke="#FDE047"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Wheat grains left */}
          <path
            d="M12 6C9.5 6 8 4 8 4C8 4 10 2 12 4"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="1"
          />
          <path
            d="M12 10C9.5 10 7.5 8 7.5 8C7.5 8 9.5 6 12 8"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="1"
          />
          <path
            d="M12 14C9.5 14 7.5 12 7.5 12C7.5 12 9.5 10 12 12"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="1"
          />
          {/* Wheat grains right */}
          <path
            d="M12 6C14.5 6 16 4 16 4C16 4 14 2 12 4"
            fill="#86EFAC"
            stroke="#16A34A"
            strokeWidth="1"
          />
          <path
            d="M12 10C14.5 10 16.5 8 16.5 8C16.5 8 14.5 6 12 8"
            fill="#86EFAC"
            stroke="#16A34A"
            strokeWidth="1"
          />
          <path
            d="M12 14C14.5 14 16.5 12 16.5 12C16.5 12 14.5 10 12 12"
            fill="#86EFAC"
            stroke="#16A34A"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="font-sans font-extrabold text-lg sm:text-2xl tracking-tight whitespace-nowrap">
        <span
          className={
            variant === "hero"
              ? "text-white"
              : "text-zinc-900 dark:text-zinc-100"
          }
        >
          Harvest
        </span>
        <span
          className={
            variant === "hero"
              ? "text-emerald-200"
              : "text-emerald-600 dark:text-emerald-400"
          }
        >
          Bridge
        </span>
      </div>
    </div>
  );
};
