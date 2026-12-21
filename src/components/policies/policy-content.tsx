import { sanitizePolicy } from "@/lib/site-policies";
export function PolicyContent({ html }: { html: string }) {
  return (
    <div
      className="policy-content prose-qurtas break-words leading-8"
      dangerouslySetInnerHTML={{ __html: sanitizePolicy(html) }}
    />
  );
}
