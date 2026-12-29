import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: P) {
  const { className, ...rest } = props;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ?? "h-5 w-5"}
      {...rest}
    >
      {children}
    </svg>
  );
}

export function IconSparkle(props: P) {
  return (
    <Svg {...props}>
      <path d="M12 2.8l2.1 5.1 5.1 2.1-5.1 2.1L12 17.2l-2.1-5.1L4.8 10l5.1-2.1L12 2.8z" />
      <path d="M19 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8.8-1.9z" />
    </Svg>
  );
}

export function IconWand(props: P) {
  return (
    <Svg {...props}>
      <path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9" />
      <path d="M12.6 6.6L11 5" />
    </Svg>
  );
}

export function IconUpload(props: P) {
  return (
    <Svg {...props}>
      <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
    </Svg>
  );
}

export function IconImage(props: P) {
  return (
    <Svg {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="M21 15.5l-4.5-4.5L6 20" />
    </Svg>
  );
}

export function IconCamera(props: P) {
  return (
    <Svg {...props}>
      <path d="M4 8h3l1.6-2.2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.4" r="3.2" />
    </Svg>
  );
}

export function IconCheck(props: P) {
  return (
    <Svg {...props}>
      <path d="M5 12.6l4.2 4.2L19 7.2" />
    </Svg>
  );
}

export function IconChevronDown(props: P) {
  return (
    <Svg {...props}>
      <path d="M6 9l6 6 6-6" />
    </Svg>
  );
}

export function IconChevronLeft(props: P) {
  return (
    <Svg {...props}>
      <path d="M15 6l-6 6 6 6" />
    </Svg>
  );
}

export function IconChevronRight(props: P) {
  return (
    <Svg {...props}>
      <path d="M9 6l6 6-6 6" />
    </Svg>
  );
}

export function IconSun(props: P) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
    </Svg>
  );
}

export function IconMoon(props: P) {
  return (
    <Svg {...props}>
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
    </Svg>
  );
}

export function IconMapPin(props: P) {
  return (
    <Svg {...props}>
      <path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.4" />
    </Svg>
  );
}

export function IconBolt(props: P) {
  return (
    <Svg {...props}>
      <path d="M13 2.5L4.5 13.5H10l-1 8 8.5-11H12l1-8z" />
    </Svg>
  );
}

export function IconArrowUpRight(props: P) {
  return (
    <Svg {...props}>
      <path d="M7 17L17 7M8.5 7H17v8.5" />
    </Svg>
  );
}

export function IconRefresh(props: P) {
  return (
    <Svg {...props}>
      <path d="M20 11a8 8 0 0 0-14.6-3.6M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.6 3.6M20 20v-4h-4" />
    </Svg>
  );
}

export function IconX(props: P) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
}

export function IconAlert(props: P) {
  return (
    <Svg {...props}>
      <path d="M12 3.2L21.5 20.5h-19L12 3.2z" />
      <path d="M12 9.5v4.2M12 17v.01" />
    </Svg>
  );
}

export function IconInfo(props: P) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.2M12 7.6v.01" />
    </Svg>
  );
}

export function IconScan(props: P) {
  return (
    <Svg {...props}>
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <path d="M7 12h10" />
    </Svg>
  );
}

export function IconBed(props: P) {
  return (
    <Svg {...props}>
      <path d="M3 18.5v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6" />
      <path d="M3 17h18M3 18.5V21M21 18.5V21" />
      <path d="M7 10.5V7h6a2 2 0 0 1 2 2v1.5" />
    </Svg>
  );
}

export function IconMonitor(props: P) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="4" width="19" height="12.5" rx="2" />
      <path d="M8 20.5h8M12 16.5v4" />
    </Svg>
  );
}

export function IconExpand(props: P) {
  return (
    <Svg {...props}>
      <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3" />
      <path d="M9 15l6-6M9 9h6v6" />
    </Svg>
  );
}

export function IconZoomIn(props: P) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21M8 10.5h5M10.5 8v5" />
    </Svg>
  );
}

export function IconZoomOut(props: P) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21M8 10.5h5" />
    </Svg>
  );
}

export function IconRotateCcw(props: P) {
  return (
    <Svg {...props}>
      <path d="M4 11a8 8 0 1 1 2.4 6.1M4 4v5h5" />
    </Svg>
  );
}

export function IconSpinner({ className, ...props }: P) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className ?? "h-5 w-5 animate-spin"}
      {...props}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.4"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className ?? "h-8 w-8"}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rf-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D9603A" />
          <stop offset="1" stopColor="#F2A65A" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#rf-logo-grad)" />
      <path
        d="M17 33.2 32 21l15 12.2V45a2.6 2.6 0 0 1-2.6 2.6h-7.2V37.6H26.8v10h-7.2A2.6 2.6 0 0 1 17 45z"
        fill="#fff"
      />
      <path
        d="M45 14.5l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z"
        fill="#fff"
        opacity="0.92"
      />
    </svg>
  );
}
