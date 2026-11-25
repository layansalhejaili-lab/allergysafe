const PATHS: Record<string, string> = {
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c1.5-4 4.5-6 8-6s6.5 2 8 6",
  alert: "M12 3 2 21h20L12 3Zm0 7v5m0 3v.01",
  check: "m5 12 5 5 9-10",
  x: "M6 6l12 12M18 6 6 18",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-2.5-13a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14m0 3v.01",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-11v6m0-9v.01",
  chat: "M4 5h16v11H9l-5 4V5Z",
  mail: "M3 6h18v12H3V6Zm0 0 9 7 9-7",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l3 2",
  bookmark: "M6 3h12v18l-6-4-6 4V3Z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-5-5",
  link: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1m2 5a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
  arrowLeft: "M15 18l-6-6 6-6",
  arrowRight: "M9 18l6-6-6-6",
  moon: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-15v2m0 16v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M2 12h2m16 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  leaf: "M5 19c0-9 6-14 15-15-1 9-6 15-15 15Zm0 0 7-7",
  external: "M14 4h6v6m0-6-9 9M18 14v6H4V6h6",
  trash: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13",
  send: "M4 12 20 4l-6 16-3-7-7-1Z",
  edit: "M4 20h4L19 9l-4-4L4 16v4Z",
  refresh: "M20 11a8 8 0 1 0-2 6m2-6V5m0 6h-6",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4m-4-4h12",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, className, label }: { name: IconName; size?: number; className?: string; label?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
