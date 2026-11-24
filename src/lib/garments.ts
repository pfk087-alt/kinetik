import type { CategoryKey, GarmentView } from "./constants";

export interface PrintArea {
  /** percentage of the garment image width */
  left: number;
  /** percentage of the garment image height */
  top: number;
  /** percentage of the garment image width */
  width: number;
}

export const PRINT_AREAS: Record<CategoryKey, Partial<Record<GarmentView, PrintArea>>> = {
  tshirt: {
    front: { left: 28.5, top: 26, width: 43 },
    back: { left: 28.5, top: 25, width: 43 },
    leftSleeve: { left: 35, top: 30, width: 30 },
    rightSleeve: { left: 35, top: 30, width: 30 },
  },
  compression: {
    front: { left: 29, top: 25, width: 42 },
    back: { left: 29, top: 24, width: 42 },
    leftSleeve: { left: 35, top: 29, width: 30 },
    rightSleeve: { left: 35, top: 29, width: 30 },
  },
  hoodie: {
    front: { left: 28, top: 29, width: 44 },
    back: { left: 28, top: 25, width: 44 },
    leftSleeve: { left: 35, top: 30, width: 30 },
    rightSleeve: { left: 35, top: 30, width: 30 },
  },
  shorts: {
    front: { left: 33, top: 38, width: 34 },
    back: { left: 33, top: 37, width: 34 },
  },
  leggings: {
    front: { left: 33, top: 33, width: 34 },
    back: { left: 33, top: 32, width: 34 },
  },
  training: {
    front: { left: 29, top: 26, width: 42 },
    back: { left: 29, top: 25, width: 42 },
    leftSleeve: { left: 35, top: 30, width: 30 },
    rightSleeve: { left: 35, top: 30, width: 30 },
  },
  kit: {
    front: { left: 28.5, top: 27, width: 43 },
    back: { left: 28.5, top: 26, width: 43 },
    leftSleeve: { left: 35, top: 30, width: 30 },
    rightSleeve: { left: 35, top: 30, width: 30 },
  },
};

export const VIEWS_BY_CATEGORY: Record<CategoryKey, GarmentView[]> = {
  tshirt: ["front", "back", "leftSleeve", "rightSleeve"],
  compression: ["front", "back", "leftSleeve", "rightSleeve"],
  hoodie: ["front", "back", "leftSleeve", "rightSleeve"],
  shorts: ["front", "back"],
  leggings: ["front", "back"],
  training: ["front", "back", "leftSleeve", "rightSleeve"],
  kit: ["front", "back", "leftSleeve", "rightSleeve"],
};

export function normalizeHex(value: string | null | undefined, fallback = "#0B0F14"): string {
  if (!value) return fallback;
  const hex = value.startsWith("#") ? value.slice(1) : value;
  if (/^[0-9a-fA-F]{6}$/.test(hex)) return `#${hex.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return `#${hex
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase()}`;
  }
  return fallback;
}

function hexToRgb(hex: string) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function toHex(value: number) {
  return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
}

export function shade(hex: string, percent: number): string {
  const { r, g, b } = hexToRgb(hex);
  const target = percent >= 0 ? 255 : 0;
  const amount = Math.abs(percent) / 100;
  return `#${toHex(r + (target - r) * amount)}${toHex(g + (target - g) * amount)}${toHex(b + (target - b) * amount)}`.toUpperCase();
}

export function garmentUrl(category: CategoryKey, color: string, view: GarmentView = "front"): string {
  const params = new URLSearchParams({ category, color: normalizeHex(color), view });
  return `/api/garment?${params.toString()}`;
}

function collarPath(category: CategoryKey): string {
  if (category === "kit") {
    return `<path d="M330 150 L370 210 Q400 235 430 210 L470 150 Q430 185 400 185 Q370 185 330 150 Z" fill="url(#inner)" stroke="url(#seam)" stroke-width="3"/>`;
  }
  if (category === "compression") {
    return `<path d="M340 148 Q400 185 460 148 Q455 205 400 212 Q345 205 340 148 Z" fill="url(#inner)" stroke="url(#seam)" stroke-width="3"/>`;
  }
  if (category === "hoodie") {
    return `<path d="M315 175 Q400 240 485 175 Q470 125 400 125 Q330 125 315 175 Z" fill="url(#inner)" stroke="url(#seam)" stroke-width="3"/>
    <path d="M330 165 Q400 225 470 165" fill="none" stroke="url(#seam)" stroke-width="4"/>`;
  }
  return `<path d="M332 150 Q400 212 468 150 Q438 190 400 192 Q362 190 332 150 Z" fill="url(#inner)" stroke="url(#seam)" stroke-width="3"/>`;
}

function torsoShape(category: CategoryKey, view: GarmentView): string {
  const isBack = view === "back";
  if (category === "hoodie") {
    return `<path d="M262 190 L326 140 Q400 190 474 140 L538 190 L652 316 L574 382 L558 870 Q470 888 400 888 Q330 888 242 870 L226 382 L148 316 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
    ${
      isBack
        ? `<path d="M300 250 Q400 300 500 250" fill="none" stroke="url(#seam)" stroke-width="4" opacity=".8"/>
           <path d="M400 300 L400 860" stroke="url(#seam)" stroke-width="2" opacity=".35"/>`
        : `<path d="M296 640 Q400 600 504 640 L504 790 Q400 825 296 790 Z" fill="url(#pocket)" stroke="url(#seam)" stroke-width="3"/>
           <path d="M366 175 L360 285" stroke="${shade("#0B0F14", 30)}" stroke-width="7" stroke-linecap="round"/>
           <path d="M434 175 L440 285" stroke="${shade("#0B0F14", 30)}" stroke-width="7" stroke-linecap="round"/>
           <circle cx="360" cy="292" r="7" fill="${shade("#0B0F14", 45)}"/>
           <circle cx="440" cy="292" r="7" fill="${shade("#0B0F14", 45)}"/>`
    }`;
  }
  if (category === "compression") {
    return `<path d="M276 190 L334 142 Q400 188 466 142 L524 190 L604 330 L620 600 L570 612 L552 470 L560 872 Q400 896 240 872 L248 470 L230 612 L180 600 L196 330 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
    <path d="M236 640 L226 850" stroke="url(#seam)" stroke-width="3" opacity=".5"/>
    <path d="M564 640 L574 850" stroke="url(#seam)" stroke-width="3" opacity=".5"/>
    ${isBack ? `<path d="M290 300 Q400 350 510 300" fill="none" stroke="url(#seam)" stroke-width="3" opacity=".6"/>` : `<path d="M300 720 Q400 750 500 720" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".4"/>`}`;
  }
  if (category === "training") {
    return `<path d="M270 195 L330 145 Q400 190 470 145 L530 195 L618 320 L602 480 L620 620 L570 632 L548 500 L556 868 Q400 892 244 868 L252 500 L230 632 L180 620 L198 480 L182 320 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
    <path d="M252 500 L230 632" stroke="url(#seam)" stroke-width="3" opacity=".55"/>
    <path d="M548 500 L570 632" stroke="url(#seam)" stroke-width="3" opacity=".55"/>
    ${isBack ? `<path d="M400 205 L400 860" stroke="url(#seam)" stroke-width="2" opacity=".35"/>` : `<path d="M300 160 Q400 220 500 160" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".6"/>`}`;
  }
  if (category === "kit") {
    return `<path d="M264 190 L328 140 Q400 188 472 140 L536 190 L650 312 L572 378 L556 868 Q400 892 244 868 L228 378 L150 312 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
    <path d="M250 420 L550 420" stroke="url(#accent)" stroke-width="0" opacity="0"/>
    <path d="M244 392 L556 392" stroke="url(#accent)" stroke-width="12" opacity=".85"/>
    <path d="M244 830 L556 830" stroke="url(#accent)" stroke-width="6" opacity=".65"/>
    ${isBack ? `<path d="M400 200 L400 860" stroke="url(#seam)" stroke-width="2" opacity=".3"/>` : ""}`;
  }
  // t-shirt
  return `<path d="M262 190 L328 138 Q400 192 472 138 L538 190 L646 306 L568 372 L556 866 Q400 890 244 866 L232 372 L154 306 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
  <path d="M232 500 L214 800" stroke="url(#seam)" stroke-width="3" opacity=".35"/>
  <path d="M568 500 L586 800" stroke="url(#seam)" stroke-width="3" opacity=".35"/>
  ${isBack ? `<path d="M300 240 Q400 292 500 240" fill="none" stroke="url(#seam)" stroke-width="4" opacity=".7"/>` : `<path d="M288 690 Q400 716 512 690" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".3"/>`}`;
}

function lowerBodyShape(category: CategoryKey, view: GarmentView): string {
  if (category === "shorts") {
    return `<path d="M258 300 L542 300 L566 788 L452 788 L400 548 L348 788 L234 788 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
    <path d="M258 300 L542 300 L542 358 L258 358 Z" fill="url(#waist)" stroke="url(#seam)" stroke-width="3"/>
    <path d="M400 358 L400 520" stroke="url(#seam)" stroke-width="3" opacity=".55"/>
    ${
      view === "back"
        ? `<path d="M300 430 Q400 462 500 430" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".4"/>`
        : `<path d="M378 358 Q394 410 400 430 Q406 410 422 358" fill="none" stroke="url(#accent)" stroke-width="6" stroke-linecap="round"/>
           <path d="M280 700 L340 700 M460 700 L520 700" stroke="url(#seam)" stroke-width="2" opacity=".3"/>`
    }`;
  }
  return `<path d="M274 300 L526 300 Q550 330 540 380 L510 890 L430 890 L408 570 L400 570 L392 570 L370 890 L290 890 L260 380 Q250 330 274 300 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
  <path d="M274 300 L526 300 Q550 330 540 380 L260 380 Q250 330 274 300 Z" fill="url(#waist)" stroke="url(#seam)" stroke-width="3"/>
  <path d="M400 380 L400 560" stroke="url(#seam)" stroke-width="2" opacity=".5"/>
  <path d="M340 500 Q330 700 300 875" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".4"/>
  <path d="M460 500 Q470 700 500 875" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".4"/>
  ${view === "back" ? `<path d="M320 400 Q400 440 480 400" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".4"/>` : ""}`;
}

function sleeveShape(color: string, view: GarmentView): string {
  return `<path d="M318 210 Q400 176 482 210 L512 690 Q475 736 400 742 Q325 736 288 690 Z" fill="url(#fabric)" stroke="url(#seam)" stroke-width="4"/>
  <path d="M312 640 L488 640" stroke="url(#seam)" stroke-width="3" opacity=".65"/>
  <path d="M300 690 Q400 754 500 690" fill="none" stroke="url(#cuff)" stroke-width="22"/>
  <path d="M288 690 Q400 760 512 690" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".6"/>
  <path d="M330 226 C330 420 320 560 312 660" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".4"/>
  <path d="M470 226 C470 420 480 560 488 660" fill="none" stroke="url(#seam)" stroke-width="2" opacity=".4"/>
  <text x="400" y="600" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="8" fill="${shade(color, 42)}" opacity=".5">KINETIK</text>`;
}

function svgDefs(color: string) {
  return `<defs>
    <linearGradient id="fabric" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="${shade(color, 16)}"/>
      <stop offset="0.48" stop-color="${color}"/>
      <stop offset="1" stop-color="${shade(color, -26)}"/>
    </linearGradient>
    <linearGradient id="waist" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(color, -8)}"/>
      <stop offset="1" stop-color="${shade(color, -32)}"/>
    </linearGradient>
    <linearGradient id="pocket" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(color, 4)}"/>
      <stop offset="1" stop-color="${shade(color, -30)}"/>
    </linearGradient>
    <linearGradient id="inner" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(color, -55)}"/>
      <stop offset="1" stop-color="${shade(color, -22)}"/>
    </linearGradient>
    <linearGradient id="cuff" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(color, -12)}"/>
      <stop offset="1" stop-color="${shade(color, -40)}"/>
    </linearGradient>
    <linearGradient id="seam" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${shade(color, -45)}"/>
      <stop offset="1" stop-color="${shade(color, -65)}"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${shade(color, 62)}"/>
      <stop offset="1" stop-color="${shade(color, 30)}"/>
    </linearGradient>
    <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="22" stdDeviation="26" flood-color="#000000" flood-opacity="0.28"/>
    </filter>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
  </defs>`;
}

export function garmentSvg(category: CategoryKey, colorInput: string, view: GarmentView): string {
  const color = normalizeHex(colorInput);
  const isSleeve = view === "leftSleeve" || view === "rightSleeve";
  const supportsSleeves = VIEWS_BY_CATEGORY[category]?.includes(view);
  const effectiveView = supportsSleeves ? view : "front";
  const body = isSleeve && supportsSleeves
    ? sleeveShape(color, view)
    : category === "shorts" || category === "leggings"
      ? lowerBodyShape(category, effectiveView === "back" ? "back" : "front")
      : torsoShape(category, effectiveView === "back" ? "back" : "front");

  const brandY = category === "shorts" || category === "leggings" ? 285 : isSleeve ? 0 : 200;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000" role="img" aria-label="Prenda KINETIK">
    ${svgDefs(color)}
    <ellipse cx="400" cy="922" rx="250" ry="34" fill="#000" opacity="0.14"/>
    <g filter="url(#softShadow)">
      ${body}
      ${isSleeve && supportsSleeves ? "" : view === "back" ? `<text x="400" y="${brandY + 620}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="9" fill="${shade(color, 38)}" opacity=".4">KINETIK</text>` : `<text x="400" y="${brandY + 620}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="9" fill="${shade(color, 38)}" opacity=".4">KINETIK</text>`}
      ${isSleeve && supportsSleeves ? "" : collarPath(category)}
    </g>
    <path d="M232 372 L234 760" stroke="#ffffff" stroke-width="10" opacity="0.035" fill="none"/>
    <rect width="800" height="1000" filter="url(#grain)" opacity="0.025" style="mix-blend-mode:overlay"/>
  </svg>`;
}
