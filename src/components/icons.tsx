import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps): IconProps => ({
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  ...props,
});

export const IconHome = (props: IconProps) => (
  <svg {...base(props)}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9.5 21v-6h5v6" /></svg>
);
export const IconCompass = (props: IconProps) => (
  <svg {...base(props)}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></svg>
);
export const IconBookmark = (props: IconProps) => (
  <svg {...base(props)}><path d="M6 3h12v18l-6-4.5L6 21V3Z" /></svg>
);
export const IconUser = (props: IconProps) => (
  <svg {...base(props)}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
);
export const IconSearch = (props: IconProps) => (
  <svg {...base(props)}><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg>
);
export const IconStar = (props: IconProps) => (
  <svg {...base(props)}><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" /></svg>
);
export const IconPlay = (props: IconProps) => (
  <svg {...base(props)}><path d="M8 5.5 19 12 8 18.5v-13Z" /></svg>
);
export const IconPlus = (props: IconProps) => (
  <svg {...base(props)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconCheck = (props: IconProps) => (
  <svg {...base(props)}><path d="m4.5 12.5 5 5 10-11" /></svg>
);
export const IconShare = (props: IconProps) => (
  <svg {...base(props)}><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="m8.4 10.8 7.2-3.6M8.4 13.2l7.2 3.6" /></svg>
);
export const IconClose = (props: IconProps) => (
  <svg {...base(props)}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconChevron = (props: IconProps) => (
  <svg {...base(props)}><path d="m9 5 7 7-7 7" /></svg>
);
export const IconArrowLeft = (props: IconProps) => (
  <svg {...base(props)}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const IconSparkles = (props: IconProps) => (
  <svg {...base(props)}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /></svg>
);
export const IconFilm = (props: IconProps) => (
  <svg {...base(props)}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></svg>
);
export const IconTv = (props: IconProps) => (
  <svg {...base(props)}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="m8 3 4 3 4-3" /></svg>
);
export const IconDownload = (props: IconProps) => (
  <svg {...base(props)}><path d="M12 4v10M8 10l4 4 4-4" /><path d="M5 19h14" /></svg>
);
export const IconGlobe = (props: IconProps) => (
  <svg {...base(props)}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.4 4 5.6 4 9s-1.5 6.6-4 9c-2.5-2.4-4-5.6-4-9s1.5-6.6 4-9Z" /></svg>
);
export const IconSun = (props: IconProps) => (
  <svg {...base(props)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" /></svg>
);
export const IconMoon = (props: IconProps) => (
  <svg {...base(props)}><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" /></svg>
);
export const IconTrash = (props: IconProps) => (
  <svg {...base(props)}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
);
export const IconCopy = (props: IconProps) => (
  <svg {...base(props)}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" /></svg>
);
export const IconTrophy = (props: IconProps) => (
  <svg {...base(props)}><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3M12 13v4M9 20h6" /></svg>
);
export const IconInfo = (props: IconProps) => (
  <svg {...base(props)}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 8h.01" /></svg>
);
export const IconSpark = (props: IconProps) => (
  <svg {...base(props)}><path d="M12 2v6M12 16v6M2 12h6M16 12h6" /></svg>
);
export const IconExternal = (props: IconProps) => (
  <svg {...base(props)}><path d="M14 4h6v6M20 4l-8 8" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
);
