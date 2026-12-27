interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-10 w-10",
};

export function BrandLogo({ size = "md", className = "" }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-[#4A3426]/20 bg-[#2B1E16] shadow-sm dark:border-[#D99B38]/35 dark:bg-[#231812] ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[72%] w-[72%]"
      >
        {/* Curled parchment sheet */}
        <path
          d="M7.5 6.5C7.5 5.39543 8.39543 4.5 9.5 4.5H19.5C20.8807 4.5 22 5.61929 22 7V23.5C22 25.1569 20.6569 26.5 19 26.5H8.5C7.11929 26.5 6 25.3807 6 24V22.5H9.5V8.5C9.5 7.39543 8.60457 6.5 7.5 6.5Z"
          fill="#FAF3E3"
        />
        {/* Parchment bottom curl shadow */}
        <path
          d="M6 22.5H16.5C16.5 24.7091 17.6193 26.5 19 26.5H8.5C7.11929 26.5 6 25.3807 6 24V22.5Z"
          fill="#E4D4B4"
        />
        {/* Subtle literary text lines */}
        <path
          d="M12 10H18.5M12 13.5H17M12 17H15.5"
          stroke="#8C6D46"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Minimalist gold quill feather & nib */}
        <path
          d="M26.5 5.5C23.5 6 20.2 8.2 18.2 11.4L15.6 15.8L18.2 17.2L22.4 14.3C25.1 12.1 26.7 8.8 26.5 5.5Z"
          fill="#E6A946"
        />
        <path
          d="M15.6 15.8L13.5 20.5L18.2 17.2L15.6 15.8Z"
          fill="#B97B1E"
        />
        <path
          d="M16.8 16.5L23.5 8.5"
          stroke="#2B1E16"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
