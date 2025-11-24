import { renderToReactElement } from "@tiptap/static-renderer";
import { extensions } from "./editor";

export function SafeRenderer({ content }: { content: any }) {
  try {
    if (!content || typeof content !== 'object' || content.type !== 'doc' || !Array.isArray(content.content)) {
      return <div className="text-muted-foreground italic">Invalid content for preview</div>;
    }
    return renderToReactElement({
                content: content,
                extensions,
              })
  } catch (e) {
    console.error("Preview rendering error:", e);
    return <div className="text-destructive">Error rendering preview</div>;
  }
}