import { createHash } from 'node:crypto';

const INLINE = /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
/** A style on an element, in a tag as React writes one. */
const STYLED_TAG = /<[a-z][^<>]*?\sstyle="([^"]*)"/gi;
const ESCAPED = { '&quot;': '"', '&#x27;': "'", '&lt;': '<', '&gt;': '>', '&amp;': '&' };

/**
 * The Content-Security-Policy for an answer. Nothing written into a page runs or is drawn unless
 * its hash is here, so each page is served with the hashes of its own scripts and styles.
 *
 * React Native Web may add one empty style in the browser, which it then fills through code. The
 * hash of nothing lets it.
 */
export function contentPolicy(page = ''): string {
  const scripts = new Set<string>();
  const styles = new Set([hashOf('')]);
  // What lies between the scripts and styles: the only text where a tag is an element's.
  const between: string[] = [];
  let read_to = 0;
  for (const found of page.matchAll(INLINE)) {
    const [whole, tag = '', attributes = '', text = ''] = found;
    if (tag.toLowerCase() === 'style') styles.add(hashOf(text));
    else if (!/\ssrc\s*=/i.test(attributes)) scripts.add(hashOf(text));
    between.push(page.slice(read_to, found.index));
    read_to = found.index + whole.length;
  }
  between.push(page.slice(read_to));
  const element_styles = new Set(
    between.flatMap((part) =>
      [...part.matchAll(STYLED_TAG)].map(([, text = '']) => hashOf(unescaped(text))),
    ),
  );
  return [
    "default-src 'self'",
    ["script-src 'self'", ...scripts].join(' '),
    ["style-src 'self'", ...styles].join(' '),
    // A style on an element is allowed by hash only with this word, which allows no other style.
    ...(element_styles.size > 0
      ? [['style-src-attr', "'unsafe-hashes'", ...element_styles].join(' ')]
      : []),
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

function hashOf(text: string): string {
  return `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
}

/** The text of an attribute as the browser reads it, which is what it takes the hash of. */
function unescaped(text: string): string {
  return Object.entries(ESCAPED).reduce((read, [code, sign]) => read.replaceAll(code, sign), text);
}
