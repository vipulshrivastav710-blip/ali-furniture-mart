import React from "react";

interface LogoProps {
  variant?: "dark" | "light";
  compact?: boolean;
  creditText?: string;
}

export function BrandLogo({
  variant = "dark",
  compact = false,
  creditText = "BY AZHAR ALI",
}: LogoProps) {
  const isLight = variant === "light";
  const textColor = isLight ? "text-[#FAF6F0]" : "text-[#2D1B12]";
  const subColor = isLight ? "text-[#E5CEA0]" : "text-[#A67F43]";
  const strokePrimary = isLight ? "#FAF6F0" : "#3D2519";
  const strokeAccent = isLight ? "#E5CEA0" : "#C19A5B";

  return (
    <div className="inline-flex items-center gap-3 select-none">
      {/* Refined Architectural Monogram Mark */}
      <svg
        width={compact ? "30" : "36"}
        height={compact ? "30" : "36"}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="1"
          stroke={strokeAccent}
          strokeWidth="1.2"
        />
        <path
          d="M11 29L20 10L29 29"
          stroke={strokePrimary}
          strokeWidth="1.4"
          strokeLinecap="square"
        />
        <path
          d="M14.5 22.5H25.5"
          stroke={strokeAccent}
          strokeWidth="1.3"
        />
        <path
          d="M18.2 29L20 25L21.8 29"
          stroke={strokeAccent}
          strokeWidth="1.1"
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-serif font-medium tracking-[0.14em] ${
            compact ? "text-[15px]" : "text-[17px] sm:text-[19px]"
          } ${textColor}`}
        >
          ALI FURNITURE MART
        </span>
        <span
          className={`mt-1 text-[9px] font-medium tracking-[0.3em] uppercase ${subColor}`}
        >
          {creditText}
        </span>
      </div>
    </div>
  );
}
