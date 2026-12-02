import { cloudinaryUrl, safeImageSrc } from "@/lib/images";

function renderInline(text) {
  const parts = [];
  const pattern =
    /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[0.875em] text-accent"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        // Same rule as images: http(s) or a single-slash path, never "//host".
        const safeHref = safeImageSrc(href) ?? "#";
        parts.push(
          <a
            key={key++}
            href={safeHref}
            target={safeHref.startsWith("http") ? "_blank" : undefined}
            rel={
              safeHref.startsWith("http") ? "noopener noreferrer" : undefined
            }
            className="font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
          >
            {label}
          </a>,
        );
      } else {
        parts.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function MarkdownRenderer({ content }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.trimStart().startsWith("```")) {
      const lang = line.trimStart().slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          key={key++}
          className="my-5 overflow-x-auto rounded-lg border border-(color:--code-border) bg-code p-4 font-mono text-sm leading-relaxed text-zinc-100"
        >
          {lang ? (
            <div className="mb-2 text-xs text-zinc-400">
              {lang}
            </div>
          ) : null}
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const imageMatch = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/.exec(
      line.trim(),
    );
    if (imageMatch) {
      const [, alt, rawSrc, title] = imageMatch;
      const src = safeImageSrc(rawSrc);
      if (src) {
        blocks.push(
          <figure key={key++} className="my-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cloudinaryUrl(src, { width: 1400 })}
              alt={alt}
              title={title || undefined}
              loading="lazy"
              className="max-h-[36rem] w-full rounded-lg border border-border bg-surface-muted object-contain"
            />
            {alt ? (
              <figcaption className="mt-2 text-center text-sm text-zinc-500">
                {alt}
              </figcaption>
            ) : null}
          </figure>,
        );
      }
      i += 1;
      continue;
    }

    if (line.trim() === "---" || line.trim() === "***") {
      blocks.push(<hr key={key++} className="my-8 border-border" />);
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      if (level === 1) {
        blocks.push(
          <h2
            key={key++}
            className="mt-8 mb-3 font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            {renderInline(text)}
          </h2>,
        );
      } else if (level === 2) {
        blocks.push(
          <h2
            key={key++}
            className="mt-8 mb-3 font-serif text-2xl font-bold tracking-tight text-foreground"
          >
            {renderInline(text)}
          </h2>,
        );
      } else {
        blocks.push(
          <h3
            key={key++}
            className="mt-6 mb-2 text-lg font-semibold text-foreground"
          >
            {renderInline(text)}
          </h3>,
        );
      }
      i += 1;
      continue;
    }

    if (line.trimStart().startsWith("> ")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trimStart().startsWith("> ")) {
        quoteLines.push(lines[i].trimStart().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={key++}
          className="my-5 border-l-2 border-accent py-1 pl-6 font-serif text-xl italic leading-relaxed text-zinc-700 dark:text-zinc-300"
        >
          {renderInline(quoteLines.join(" "))}
        </blockquote>,
      );
      continue;
    }

    if (/^[-*]\s+/.test(line.trimStart())) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trimStart())) {
        items.push(lines[i].trimStart().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul
          key={key++}
          className="my-4 list-disc space-y-2 pl-6 text-zinc-700 dark:text-zinc-300"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line.trimStart())) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trimStart())) {
        items.push(lines[i].trimStart().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol
          key={key++}
          className="my-4 list-decimal space-y-2 pl-6 text-zinc-700 dark:text-zinc-300"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paragraphLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trimStart().startsWith("```") &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !lines[i].trimStart().startsWith("> ") &&
      !/^[-*]\s+/.test(lines[i].trimStart()) &&
      !/^\d+\.\s+/.test(lines[i].trimStart()) &&
      !/^!\[[^\]]*\]\([^)]*\)$/.test(lines[i].trim()) &&
      lines[i].trim() !== "---"
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p
        key={key++}
        className="my-5 text-zinc-800 dark:text-zinc-200"
      >
        {renderInline(paragraphLines.join(" "))}
      </p>,
    );
  }

  return <div className="prose-editorial">{blocks}</div>;
}
