"use client";

import katex from "katex";
import { useMemo } from "react";

interface MathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { type: "text"; value: string }
  | { type: "inline"; value: string }
  | { type: "display"; value: string }
  | { type: "diagram"; value: string };

function splitMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  // Match [Diagram: ...], $$...$$, or $...$
  const pattern = /(\[Diagram:\s*[^\]]+\]|\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: input.slice(lastIndex, match.index),
      });
    }
    const token = match[0];
    if (token.startsWith("[Diagram:")) {
      segments.push({
        type: "diagram",
        value: token.slice(1, -1).trim(),
      });
    } else if (token.startsWith("$$") && token.endsWith("$$")) {
      segments.push({
        type: "display",
        value: token.slice(2, -2).trim(),
      });
    } else {
      segments.push({
        type: "inline",
        value: token.slice(1, -1).trim(),
      });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: "text",
      value: input.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Renders prose with inline ($...$) and display ($$...$$) KaTeX math,
 * preserving line breaks and formatting [Diagram: ...] notes cleanly.
 * Unsafe KaTeX commands (\href, \url, \htmlClass, \htmlStyle, etc.) are disabled via trust: false.
 */
export function MathText({ text, className }: MathTextProps) {
  const segments = useMemo(() => splitMathSegments(text), [text]);

  return (
    <span className={`whitespace-pre-line break-words ${className ?? ""}`}>
      {segments.map((seg, idx) => {
        if (seg.type === "text") {
          return <span key={idx}>{seg.value}</span>;
        }
        if (seg.type === "diagram") {
          return (
            <span
              key={idx}
              className="my-2 block rounded-xl border border-[var(--border-rule)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]"
            >
              {seg.value}
            </span>
          );
        }
        const html = katex.renderToString(seg.value, {
          displayMode: seg.type === "display",
          throwOnError: false,
          strict: false,
          trust: false,
          maxExpand: 100,
        });
        if (seg.type === "display") {
          return (
            <span
              key={idx}
              className="my-2 block overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={idx}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
