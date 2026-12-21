import Image from "next/image";
import Link from "next/link";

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
      className={`group inline-flex items-center gap-2.5 font-semibold tracking-tight text-[#102420] dark:text-[#eef3f1] cursor-pointer hover:opacity-85 active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] rounded-md ${className}`}
    >
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white ring-1 ring-[#d5dcd8] dark:ring-[#253330] overflow-hidden shrink-0 shadow-xs group-hover:ring-blue-600/40 dark:group-hover:ring-blue-400/40 transition-all duration-200">
        <Image
          src="/logo.png"
          alt="GroupProof logo"
          width={32}
          height={32}
          unoptimized
          className="w-7 h-7 object-contain"
        />
      </span>
      {!compact && <span className="text-base leading-none">GroupProof</span>}
    </Link>
  );
}
