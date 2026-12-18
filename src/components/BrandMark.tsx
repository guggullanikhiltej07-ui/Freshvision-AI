export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#166534" />
        {/* Minimalist viewfinder corners */}
        <path d="M7 11V8.5C7 7.67 7.67 7 8.5 7H11" stroke="#A3E635" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M21 7H23.5C24.33 7 25 7.67 25 8.5V11" stroke="#A3E635" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M25 21V23.5C25 24.33 24.33 25 23.5 25H21" stroke="#A3E635" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M11 25H8.5C7.67 25 7 24.33 7 23.5V21" stroke="#A3E635" strokeWidth="1.75" strokeLinecap="round" />
        {/* Botanical leaf center */}
        <path
          d="M11.5 20.5C11.5 14.5 15.5 11.2 21.2 11C21 16.7 17.7 20.5 11.5 20.5Z"
          fill="#22C55E"
        />
        <path d="M12.2 19.8L18 14" stroke="#F8FAF7" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[17px] font-bold tracking-tight text-[#1F2937]">
        FreshVision <span className="text-[#166534]">AI</span>
      </span>
    </span>
  );
}
