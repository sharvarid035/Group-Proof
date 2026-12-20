import Link from "next/link";
import { Layers } from "lucide-react";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Single unified GroupProof brand mark used across homepage, login, register,
 * navbar, and all dashboards. Always routes to the public homepage ("/") without
 * clearing the user's session.
 */
export function BrandLogo({ compact = false, className = "" }: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label="GroupProof home"
      className={`inline-flex items-center gap-2 font-semibold tracking-tight text-[#102420] dark:text-[#eef3f1] hover:opacity-80 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded-sm ${className}`}
    >
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-[4px] bg-[#0f766e] text-white shrink-0">
        <Layers className="w-4 h-4" strokeWidth={2.3} />
      </span>
      {!compact && <span className="text-base leading-none">GroupProof</span>}
    </Link>
  );
}
