import { useMemo, type ReactNode } from 'react';
import { MathFormula } from './MathText';

interface RichMathTextProps {
  text: string;
  className?: string;
}

function renderInlineWithMath(input: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < input.length) {
    // Inline math $...$
    if (input[i] === '$') {
      const end = input.indexOf('$', i + 1);
      if (end !== -1) {
        nodes.push(<MathFormula key={`${keyPrefix}-m-${k++}`} latex={input.slice(i + 1, end).trim()} />);
        i = end + 1;
        continue;
      }
    }

    // Bold **...** (may wrap inline math $...$)
    if (input[i] === '*' && input[i + 1] === '*') {
      const end = input.indexOf('**', i + 2);
      if (end !== -1 && end > i + 2) {
        nodes.push(
          <strong key={`${keyPrefix}-b-${k++}`} className="font-semibold text-[#141923]">
            {renderInlineWithMath(input.slice(i + 2, end), `${keyPrefix}-bi-${k}`)}
          </strong>
        );
        i = end + 2;
        continue;
      }
    }

    // Italic *...* (only when opening * is not followed by space and not part of **)
    if (input[i] === '*' && input[i + 1] !== ' ' && input[i + 1] !== '\n' && input[i + 1] !== undefined) {
      let end = -1;
      for (let j = i + 1; j < input.length; j += 1) {
        if (input[j] === '\n') break;
        if (input[j] === '$') {
          const mEnd = input.indexOf('$', j + 1);
          if (mEnd !== -1) {
            j = mEnd;
            continue;
          }
        }
        if (input[j] === '*') {
          end = j;
          break;
        }
      }
      if (end !== -1 && input[end - 1] !== ' ') {
        nodes.push(
          <em key={`${keyPrefix}-i-${k++}`} className="italic text-[#374151]">
            {renderInlineWithMath(input.slice(i + 1, end), `${keyPrefix}-ii-${k}`)}
          </em>
        );
        i = end + 1;
        continue;
      }
    }

    // Plain text up to next special delimiter ($ or *)
    let next = i + 1;
    while (next < input.length && input[next] !== '$' && input[next] !== '*') {
      next += 1;
    }
    nodes.push(<span key={`${keyPrefix}-t-${k++}`}>{input.slice(i, next)}</span>);
    i = next;
  }

  return nodes;
}

export function RichMathText({ text, className = '' }: RichMathTextProps) {
  const paragraphs = useMemo(() => text.split(/\n{2,}/).filter((p) => p.trim().length > 0), [text]);

  return (
    <div className={`space-y-2.5 leading-relaxed min-w-0 break-words ${className}`}>
      {paragraphs.map((paragraph, pIdx) => {
        const displayParts = paragraph.split(/(\$\$[\s\S]*?\$\$)/g);
        return (
          <div key={pIdx} className="whitespace-pre-line min-w-0">
            {displayParts.map((part, sIdx) => {
              if (part.startsWith('$$') && part.endsWith('$$')) {
                return (
                  <div
                    key={sIdx}
                    className="my-2.5 py-2.5 px-3 rounded-lg bg-[#F8FAFC] border border-[#E6EAF0] overflow-x-auto"
                  >
                    <MathFormula latex={part.slice(2, -2).trim()} displayMode />
                  </div>
                );
              }
              const prevIsDisplay = sIdx > 0 && displayParts[sIdx - 1].startsWith('$$');
              const nextIsDisplay = sIdx < displayParts.length - 1 && displayParts[sIdx + 1].startsWith('$$');
              let content = part;
              if (prevIsDisplay) content = content.replace(/^\s+/, '');
              if (nextIsDisplay) content = content.replace(/\s+$/, '');
              if (!content) return null;
              return <span key={sIdx}>{renderInlineWithMath(content, `${pIdx}-${sIdx}`)}</span>;
            })}
          </div>
        );
      })}
    </div>
  );
}
