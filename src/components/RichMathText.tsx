import { useMemo } from 'react';
import { MathFormula } from './MathText';

interface RichMathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { type: 'text'; content: string }
  | { type: 'inline'; content: string }
  | { type: 'display'; content: string };

function parseMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;

  while (i < input.length) {
    // Check display math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        segments.push({ type: 'display', content: input.slice(i + 2, end).trim() });
        i = end + 2;
        continue;
      }
    }

    // Check inline math $...$
    if (input[i] === '$') {
      const end = input.indexOf('$', i + 1);
      if (end !== -1) {
        segments.push({ type: 'inline', content: input.slice(i + 1, end).trim() });
        i = end + 1;
        continue;
      }
    }

    // Plain text until next $
    const nextDollar = input.indexOf('$', i);
    if (nextDollar === -1) {
      segments.push({ type: 'text', content: input.slice(i) });
      break;
    } else {
      segments.push({ type: 'text', content: input.slice(i, nextDollar) });
      i = nextDollar;
    }
  }

  return segments;
}

export function RichMathText({ text, className = '' }: RichMathTextProps) {
  const paragraphs = useMemo(() => text.split(/\n{2,}/).filter((p) => p.trim().length > 0), [text]);

  return (
    <div className={`space-y-2.5 leading-relaxed min-w-0 break-words ${className}`}>
      {paragraphs.map((paragraph, pIdx) => {
        const segments = parseMathSegments(paragraph);
        return (
          <div key={pIdx} className="whitespace-pre-line min-w-0">
            {segments.map((seg, sIdx) => {
              if (seg.type === 'display') {
                return (
                  <div
                    key={sIdx}
                    className="my-2.5 py-2.5 px-3 rounded-lg bg-[#F8FAFC] border border-[#E6EAF0] overflow-x-auto"
                  >
                    <MathFormula latex={seg.content} displayMode />
                  </div>
                );
              }
              if (seg.type === 'inline') {
                return <MathFormula key={sIdx} latex={seg.content} />;
              }
              const prevIsDisplay = sIdx > 0 && segments[sIdx - 1].type === 'display';
              const nextIsDisplay = sIdx < segments.length - 1 && segments[sIdx + 1].type === 'display';
              let content = seg.content;
              if (prevIsDisplay) content = content.replace(/^\s+/, '');
              if (nextIsDisplay) content = content.replace(/\s+$/, '');
              if (!content) return null;
              return <span key={sIdx}>{content}</span>;
            })}
          </div>
        );
      })}
    </div>
  );
}
