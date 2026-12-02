import { useEffect, useState } from "react";
import DOMPurify from "dompurify";
export function SafeArticle({ html }: { html: string }) {
  const [safe, setSafe] = useState("");
  useEffect(() => {
    setSafe(
      DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
          "p",
          "br",
          "strong",
          "em",
          "b",
          "i",
          "u",
          "h2",
          "h3",
          "ul",
          "ol",
          "li",
          "blockquote",
        ],
        ALLOWED_ATTR: [],
      }),
    );
  }, [html]);
  return <div className="prose-qurtas leading-8" dangerouslySetInnerHTML={{ __html: safe }} />;
}
