export type LegalBlock =
  | { kind: "h"; text: string }
  | { kind: "h3"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] };

/**
 * Turns the CMS's simple text into blocks: "## " a heading, "### " a
 * sub-heading, "- " a bullet,
 * a blank line ends a paragraph. Plain text only (no HTML), so nothing an
 * admin types can run as code.
 */
export function parseLegalBody(body: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  let para: string[] = [];
  let list: string[] | null = null;
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    if (list) blocks.push({ kind: "ul", items: list });
    para = [];
    list = null;
  };
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("### ")) {
      flush();
      blocks.push({ kind: "h3", text: line.replace(/^#+\s*/, "") });
    } else if (line.startsWith("## ") || line.startsWith("# ")) {
      flush();
      blocks.push({ kind: "h", text: line.replace(/^#+\s*/, "") });
    } else if (/^[-*•]\s+/.test(line)) {
      if (para.length) {
        blocks.push({ kind: "p", text: para.join(" ") });
        para = [];
      }
      (list ??= []).push(line.replace(/^[-*•]\s+/, ""));
    } else {
      if (list) {
        blocks.push({ kind: "ul", items: list });
        list = null;
      }
      para.push(line);
    }
  }
  flush();
  return blocks;
}
