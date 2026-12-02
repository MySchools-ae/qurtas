import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, List, ListOrdered, Undo2, Heading2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
export function RichEditor({
  value,
  onChange,
  dir,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  dir: "rtl" | "ltr";
  label: string;
}) {
  const { t } = useLang();
  const editor = useEditor({
    extensions: [StarterKit],
    immediatelyRender: false,
    content: value,
    editorProps: {
      attributes: { dir, "aria-label": label, class: "min-h-48 p-3 outline-none prose-qurtas" },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEffect(() => {
    if (editor && editor.getHTML() !== value)
      editor.commands.setContent(value, { emitUpdate: false });
  }, [value, editor]);
  if (!editor) return <div className="min-h-48 border" />;
  return (
    <div className="min-w-0 rounded-md border">
      <div className="flex flex-wrap gap-1 border-b p-1">
        {[
          {
            icon: Bold,
            label: t("عريض", "Bold"),
            active: editor.isActive("bold"),
            action: () => editor.chain().focus().toggleBold().run(),
          },
          {
            icon: Italic,
            label: t("مائل", "Italic"),
            active: editor.isActive("italic"),
            action: () => editor.chain().focus().toggleItalic().run(),
          },
          {
            icon: Heading2,
            label: t("عنوان", "Heading"),
            active: editor.isActive("heading"),
            action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
          },
          {
            icon: List,
            label: t("قائمة", "Bullet list"),
            active: editor.isActive("bulletList"),
            action: () => editor.chain().focus().toggleBulletList().run(),
          },
          {
            icon: ListOrdered,
            label: t("قائمة مرقمة", "Numbered list"),
            active: editor.isActive("orderedList"),
            action: () => editor.chain().focus().toggleOrderedList().run(),
          },
          {
            icon: Undo2,
            label: t("تراجع عن النص", "Undo text"),
            active: false,
            action: () => editor.chain().focus().undo().run(),
          },
        ].map((tool) => (
          <Button
            key={tool.label}
            type="button"
            size="icon"
            variant={tool.active ? "secondary" : "ghost"}
            title={tool.label}
            aria-label={tool.label}
            onClick={tool.action}
          >
            <tool.icon />
          </Button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
