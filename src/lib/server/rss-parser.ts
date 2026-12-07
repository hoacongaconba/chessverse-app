export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  category: string;
  publishedAt: string;
  imageUrl: string | null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripUnsafeHtml(input: string): string {
  const decoded = decodeHtmlEntities(input);
  return decoded
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(regex);
  return m ? m[1].trim() : '';
}

function extractSafeUrl(raw: string): string | null {
  const clean = decodeHtmlEntities(raw).trim();
  if (!/^https?:\/\//i.test(clean)) return null;
  return clean;
}

function extractImageUrl(block: string): string | null {
  const mediaMatch = block.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
  if (mediaMatch) {
    const safe = extractSafeUrl(mediaMatch[1]);
    if (safe) return safe;
  }
  const decoded = decodeHtmlEntities(block);
  const imgMatch = decoded.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch) {
    const safe = extractSafeUrl(imgMatch[1]);
    if (safe) return safe;
  }
  return null;
}

function inferCategory(title: string, source: string): string {
  const lower = title.toLowerCase();
  if (/world|championship|candidates|fide|olympiad|titled tuesday|grand prix|tata steel|norway chess|tournament|giải/i.test(lower)) {
    return 'Giải đấu';
  }
  if (/update|release|feature|engine|stockfish|lichess|rating|cheat/i.test(lower)) {
    return 'Công nghệ & Cộng đồng';
  }
  if (/opening|endgame|lesson|strategy|study|puzzle|analysis/i.test(lower)) {
    return 'Chiến thuật & Học tập';
  }
  return source === 'Lichess Blog' ? 'Cộng đồng' : 'Tin nổi bật';
}

export function parseChessRssXml(xml: string, source: string): NewsArticle[] {
  const articles: NewsArticle[] = [];
  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const blocks = xml.match(isAtom ? /<entry[\s\S]*?<\/entry>/gi : /<item[\s\S]*?<\/item>/gi) ?? [];

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const title = stripUnsafeHtml(extractTag(block, 'title'));
    if (!title) continue;

    let rawLink = extractTag(block, 'link');
    if (!rawLink && isAtom) {
      const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      rawLink = hrefMatch ? hrefMatch[1] : '';
    }
    const url = extractSafeUrl(rawLink);
    if (!url) continue;

    const rawDesc =
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'content');
    const summary = stripUnsafeHtml(rawDesc).slice(0, 220);

    const rawDate =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'published') ||
      extractTag(block, 'updated');
    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    articles.push({
      id: `${source.toLowerCase().replace(/\W+/g, '-')}-${i}-${title.slice(0, 20).replace(/\W+/g, '')}`,
      title,
      summary: summary || 'Đọc bài phân tích và cập nhật mới nhất về làng cờ vua thế giới.',
      url,
      source,
      category: inferCategory(title, source),
      publishedAt,
      imageUrl: extractImageUrl(block),
    });
  }

  return articles;
}
