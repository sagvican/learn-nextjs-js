import { cloudinaryUrl } from "@/lib/images";

export function Avatar({
  name,
  color = "#2d3fe0",
  imageUrl,
  size = "md",
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const sizeClass =
    size === "sm"
      ? "h-7 w-7 text-xs"
      : size === "lg"
        ? "h-14 w-14 text-lg"
        : "h-9 w-9 text-sm";

  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cloudinaryUrl(imageUrl, { width: 128, height: 128, crop: "fill" })}
        alt=""
        loading="lazy"
        className={`${sizeClass} shrink-0 rounded-full bg-surface-muted object-cover shadow-xs ring-1 ring-border`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-xs`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {initials || "U"}
    </span>
  );
}

export function formatDate(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function EmptyState({
  title,
  description,
  action,
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
      <h3 className="font-serif text-2xl font-semibold text-foreground">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
