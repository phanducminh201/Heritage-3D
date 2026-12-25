import React from 'react';

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Phân tích định dạng inline Markdown cơ bản (bold, italic, code, link an toàn)
 * bằng React elements — tuyệt đối không dùng dangerouslySetInnerHTML.
 */
function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\((https?:\/\/[^\s)]+)\)|\*[^*\n]+\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIndex++}`;

    if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#3B2C22]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-[#F1E8D8] border border-[#DFD1B7] font-mono-tabular text-[12px] text-[#7A1E14]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (linkMatch && isSafeHttpUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#B18A4A] text-[#821813] hover:text-[#9B2821] break-words"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/**
 * Hiển thị nội dung phản hồi hỗ trợ Markdown cơ bản (đoạn văn, tiêu đề nhỏ, danh sách,
 * chữ đậm/nghiêng, code inline, liên kết an toàn).
 */
export const ChatMarkdownContent: React.FC<{ content: string }> = ({ content }) => {
  const blocks = content.replace(/\r\n/g, '\n').split(/\n{2,}/);

  return (
    <div className="space-y-2 break-words leading-relaxed">
      {blocks.map((rawBlock, blockIdx) => {
        const block = rawBlock.trim();
        if (!block) return null;

        const lines = block.split('\n');

        // Danh sách gạch đầu dòng (- hoặc *)
        if (lines.every((line) => /^\s*[-*•]\s+/.test(line))) {
          return (
            <ul key={blockIdx} className="list-disc pl-4 space-y-1">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx}>
                  {renderInlineMarkdown(line.replace(/^\s*[-*•]\s+/, ''), `ul-${blockIdx}-${lineIdx}`)}
                </li>
              ))}
            </ul>
          );
        }

        // Danh sách đánh số (1. 2. ...)
        if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
          return (
            <ol key={blockIdx} className="list-decimal pl-4 space-y-1">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx}>
                  {renderInlineMarkdown(line.replace(/^\s*\d+\.\s+/, ''), `ol-${blockIdx}-${lineIdx}`)}
                </li>
              ))}
            </ol>
          );
        }

        // Tiêu đề Markdown (# / ## / ###)
        if (lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) {
          const headingText = lines[0].replace(/^#{1,3}\s+/, '');
          return (
            <p key={blockIdx} className="font-semibold text-[#821813]">
              {renderInlineMarkdown(headingText, `h-${blockIdx}`)}
            </p>
          );
        }

        // Đoạn văn bản thông thường giữ ngắt dòng đơn
        return (
          <p key={blockIdx}>
            {lines.map((line, lineIdx) => (
              <React.Fragment key={lineIdx}>
                {renderInlineMarkdown(line, `p-${blockIdx}-${lineIdx}`)}
                {lineIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};
