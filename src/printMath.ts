export type PrinterProfile = {
  label: string;
  x: number;
  y: number;
  z: number;
};

export const standardPrinter: PrinterProfile = {
  label: "Standard · 220 × 220 × 250 mm",
  x: 220,
  y: 250,
  z: 220,
};

export const printers: Record<string, PrinterProfile> = {
  standard: standardPrinter,
  compact: { label: "Compact · 180 × 180 × 180 mm", x: 180, y: 180, z: 180 },
  large: { label: "Large · 300 × 300 × 400 mm", x: 300, y: 400, z: 300 },
};

export function formatDimension(value: number): string {
  return Math.max(0, value).toFixed(1);
}

export function fitsInPrinter(
  size: { x: number; y: number; z: number },
  profile: PrinterProfile,
): boolean {
  return size.x <= profile.x && size.y <= profile.y && size.z <= profile.z;
}
