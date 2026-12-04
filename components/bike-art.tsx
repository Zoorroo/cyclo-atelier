import { renderBikeSvg } from "@/lib/media/bike-svg";
import { cx } from "@/lib/cx";

export function BikeArt({
  color,
  background,
  className,
}: {
  color: string;
  background: string;
  className?: string;
}) {
  return (
    <div
      className={cx("[&>svg]:h-full [&>svg]:w-full", className)}
      dangerouslySetInnerHTML={{ __html: renderBikeSvg({ color, background }) }}
    />
  );
}
