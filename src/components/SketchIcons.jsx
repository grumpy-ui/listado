// Hand-drawn SVG icons. All use currentColor so they follow the parent's ink.

function SketchIcon({ size = 24, children, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconClose = (p) => (
  <SketchIcon {...p}>
    <path d="M6.2 5.8c3.9 3.7 7.6 8.2 11.6 12.6" />
    <path d="M17.9 6.1C13.8 9.6 9.8 14 6.3 18.2" />
  </SketchIcon>
);

export const IconDelete = IconClose;

export const IconMenu = (p) => (
  <SketchIcon {...p}>
    <path d="M4.2 6.6c5.1-.7 10.6-.3 15.7.2" />
    <path d="M4.6 12.2c4.6.5 10.2.6 14.9-.2" />
    <path d="M4.1 17.7c5.4-.6 9.6-.4 13.8.3" />
  </SketchIcon>
);

export const IconCheckbox = ({ checked = false, ...p }) => (
  <SketchIcon {...p}>
    <path d="M5.4 4.6c4.2-.5 9.3-.3 13.4.1.4 4.6.5 9.4.1 14.6-4.6.4-9.2.5-13.6.1-.3-4.8-.4-9.8.1-14.8z" />
    {checked && (
      <path d="M8 12.4c1.2 1.1 2.1 2.2 3 3.6 1.5-3.4 3.2-6.1 5.4-8.3" />
    )}
  </SketchIcon>
);

export const IconShare = (p) => (
  <SketchIcon {...p}>
    <path d="M8.2 10.3c-1.6 0-2.6.1-3.4.2-.2 3.1-.2 6.4 0 9.3 4.7.4 9.6.4 14.4 0 .2-2.9.2-6 0-9.1-.8-.2-1.9-.3-3.4-.4" />
    <path d="M12.1 15.2c.1-3.3 0-7.6-.1-11.2" />
    <path d="M8.3 7.4c1.2-1.2 2.5-2.4 3.7-3.4 1.2 1 2.5 2.1 3.7 3.5" />
  </SketchIcon>
);

export const IconNewList = (p) => (
  <SketchIcon {...p}>
    <path d="M13.2 3.6c-2.7-.2-5.4-.2-7.9.1-.3 5.1-.3 10.5 0 16.6 3.8.3 8 .3 11.6 0 .3-2.4.4-4.5.3-6.6" />
    <path d="M16.9 3.1c.1 1.6.1 3 0 4.5" />
    <path d="M14.5 5.4c1.4-.1 2.8-.1 4.6.1" />
    <path d="M8.5 11.4c1.2.1 2.4.1 3.5-.1" />
    <path d="M8.4 15.6c1.4.2 2.6.2 4.1 0" />
  </SketchIcon>
);

export const IconSun = (p) => (
  <SketchIcon {...p}>
    <path d="M12.1 8c2.4-.1 4 1.7 3.9 4.1-.1 2.3-1.8 3.9-4.1 3.9-2.3-.1-4-1.8-3.9-4.2.1-2.2 1.8-3.9 4.1-3.8z" />
    <path d="M12 2.9c.1.9.1 1.8 0 2.6" />
    <path d="M12.1 18.5c-.1.9 0 1.8-.1 2.7" />
    <path d="M2.8 12.1c.9-.1 1.8 0 2.7-.1" />
    <path d="M18.6 11.9c.9.1 1.8.1 2.6.1" />
    <path d="M5.6 5.7c.6.6 1.3 1.2 1.9 1.9" />
    <path d="M16.6 16.5c.7.6 1.3 1.3 1.9 2" />
    <path d="M18.4 5.5c-.6.7-1.3 1.3-1.9 2" />
    <path d="M7.4 16.6c-.6.6-1.2 1.3-1.9 1.9" />
  </SketchIcon>
);

export const IconMoon = (p) => (
  <SketchIcon {...p}>
    <path d="M19.8 14.6c-1 .4-2.1.6-3.2.5-3.7-.3-6.4-3.3-6.2-6.9.1-1.2.4-2.2 1-3.1-4.1.8-6.8 4.4-6.4 8.5.4 4.2 4 7.3 8.3 7 3.2-.3 5.7-2.2 6.5-5.9z" />
  </SketchIcon>
);

export const IconMail = (p) => (
  <SketchIcon {...p}>
    <path d="M3.9 5.9c5.3-.4 10.6-.4 16.2 0 .3 4 .3 8.2-.1 12.2-5.3.4-10.6.4-15.9 0-.4-4-.4-8.1-.2-12.2z" />
    <path d="M4.3 6.9c2.5 2.3 5 4.3 7.7 6.1 2.7-1.8 5.2-3.9 7.7-6.2" />
  </SketchIcon>
);

export const IconInstall = (p) => (
  <SketchIcon {...p}>
    <path d="M12.1 3.8c-.2 4.1-.1 7.9.1 11.4" />
    <path d="M8.1 11.6c1.4 1.3 2.7 2.6 4 3.9 1.3-1.4 2.5-2.6 3.8-3.8" />
    <path d="M4.6 14.9c-.2 1.6-.1 3.3.3 4.9 4.8.4 9.5.4 14.2-.1.3-1.6.4-3.2.2-4.8" />
  </SketchIcon>
);
export const IconBarcode = (p) => (
  <SketchIcon {...p}>
    <path d="M3.8 7.6c-.1-1.3 0-2.6.2-3.7 1.2-.2 2.4-.2 3.6-.1" />
    <path d="M16.5 3.9c1.2-.1 2.5 0 3.6.2.2 1.2.2 2.4.1 3.6" />
    <path d="M20.2 16.4c.1 1.2 0 2.5-.2 3.6-1.2.2-2.4.3-3.6.2" />
    <path d="M7.5 20.1c-1.2.1-2.5 0-3.6-.2-.2-1.2-.3-2.4-.2-3.6" />
    <path d="M7.2 8.1c-.1 2.7 0 5.3.1 7.9" />
    <path d="M10.1 8.2c.1 2.6.1 5.2-.1 7.8" />
    <path d="M12.6 8c-.1 2.7 0 5.4.2 8" />
    <path d="M14.4 8.1c.1 2.6.1 5.3 0 7.9" />
    <path d="M16.9 8.2c-.1 2.6-.1 5.2.1 7.7" />
  </SketchIcon>
);
export const IconPlus = (p) => (
  <SketchIcon {...p}>
    <path d="M12.2 5.1c-.3 4.7-.2 9.3.1 13.9" />
    <path d="M5.2 12.3c4.6-.4 9.2-.3 13.7.1" />
  </SketchIcon>
);
export const IconMinus = (p) => (
  <SketchIcon {...p}>
    <path d="M5.2 12.3c4.6-.4 9.2-.3 13.7.1" />
  </SketchIcon>
);
export const IconEdit = (p) => (
  <SketchIcon {...p}>
    <path d="M15.6 4.6c1.3 1.1 2.6 2.4 3.7 3.7-3.4 3.6-7 7.1-10.7 10.6l-4.4 1.1 1-4.5c3.4-3.7 6.9-7.3 10.4-10.9z" />
    <path d="M13.4 6.9c1.3 1.1 2.5 2.3 3.6 3.6" />
  </SketchIcon>
);
// A list sheet with an arrow coming in: "move to the shopping list".
export const IconToList = (p) => (
  <SketchIcon {...p}>
    <path d="M10.7 4.2c2.9-.3 5.8-.3 8.7.1.4 5.2.4 10.4 0 15.5-2.9.4-5.8.4-8.7.1" />
    <path d="M13.6 9c1.6-.1 3.1-.1 4.6.1" />
    <path d="M13.7 15.1c1.5-.2 3-.1 4.4.1" />
    <path d="M3.6 12.2c2.9-.2 5.8-.1 8.7.1" />
    <path d="M9.4 9.1c1 1 2 2 2.9 3.1-.9 1-1.9 2-2.9 2.9" />
  </SketchIcon>
);
export const IconCalendar = (p) => (
  <SketchIcon {...p}>
    <path d="M4.3 6.2c5.2-.4 10.3-.4 15.4.1.3 4.6.3 9.1-.1 13.6-5.1.4-10.2.4-15.3 0-.3-4.6-.3-9.2 0-13.7z" />
    <path d="M4.5 10.3c5-.3 10-.3 15 .1" />
    <path d="M8.3 3.9c0 1.2.1 2.3.1 3.4" />
    <path d="M15.7 3.8c.1 1.2.1 2.4 0 3.5" />
    <path d="M8.1 14.1h.1M12 14.2h.1M15.9 14h.1M8.2 17.1h.1M12.1 17h.1" />
  </SketchIcon>
);
export const IconTorch = (p) => (
  <SketchIcon {...p}>
    <path d="M7.2 3.8c3.2-.3 6.4-.2 9.6.1-.4 2.2-1.4 4.1-2.8 5.6.1 3.4.1 6.8-.1 10.3-1.2.3-2.5.3-3.8 0-.2-3.5-.2-6.9-.1-10.3C8.6 8 7.6 6 7.2 3.8z" />
    <path d="M11.9 12.6c.1.8.1 1.6 0 2.4" />
  </SketchIcon>
);
export function SketchUnderline({ className, ...rest }) {
  return (
    <svg
      className={className}
      width="100%"
      height="8"
      viewBox="0 0 120 8"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path d="M2 4.6C12 2 19 6.4 30 4s17-2.6 28 .1 18 2.2 29-.2 19-1.8 31 .2" />
    </svg>
  );
}
