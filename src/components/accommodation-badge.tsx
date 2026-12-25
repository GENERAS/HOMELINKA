import {
  accommodationBadgeTone,
  shortStayLabel,
} from "@/lib/short-stay";

const TONES: Record<string, string> = {
  brand: "bg-brand-50 text-brand-700 border-brand-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

export function AccommodationBadge({
  mode,
  className = "",
}: {
  mode: unknown;
  className?: string;
}) {
  const tone = accommodationBadgeTone(mode);
  return (
    <span
      className={
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold tracking-wide " +
        TONES[tone] +
        (className ? ` ${className}` : "")
      }
    >
      {shortStayLabel(mode)}
    </span>
  );
}
