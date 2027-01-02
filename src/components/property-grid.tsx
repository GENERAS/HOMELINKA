import type { ReactNode } from "react";

import type { PropertyView } from "@/components/property-view-toggle";

export function PropertyGrid({
  children,
  className = "",
  rail = false,
  view = "grid",
}: {
  children: ReactNode;
  className?: string;
  rail?: boolean;
  view?: PropertyView;
}) {
  const layout = rail
    ? [
        "flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        "[&>*]:w-[78vw] [&>*]:shrink-0 [&>*]:snap-start snap-x snap-mandatory",
        "2xs:grid 2xs:grid-cols-2 2xs:gap-4 2xs:overflow-visible 2xs:pb-0",
        "2xs:[&>*]:w-auto 2xs:[&>*]:shrink md:grid-cols-3 lg:grid-cols-4",
      ].join(" ")
    : view === "list"
      ? "grid gap-3"
      : "grid gap-4 2xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4";

  return <div className={`${layout} ${className}`}>{children}</div>;
}
