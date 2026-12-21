import { useEffect, useState } from "react";
import { Extension } from "@tiptap/core";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontSize } from "@tiptap/extension-text-style";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import {
  Bold,
  Italic,
  Strikethrough,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Link2,
  ImagePlus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Heading2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { useLang } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  SITE_MEDIA_BUCKET,
  SITE_MEDIA_MAX_BYTES,
  safeFileName,
  siteMediaUrl,
  type SiteMedia,
} from "@/lib/site-media";

const Weight = Extension.create({
  name: "policyWeight",
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          fontWeight: {
            default: null,
            parseHTML: (element) => element.style.fontWeight || null,
            renderHTML: (attributes) =>
              attributes["fontWeight"] ? { style: `font-weight: ${attributes["fontWeight"]}` } : {},
          },
        },
      },
    ];
  },
});
const PolicyImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      size: {
        default: "100%",
        parseHTML: (element) => element.style.width || "100%",
        renderHTML: (attributes) => ({ style: `width: ${attributes["size"]}` }),
      },
      align: {
        default: "center",
        parseHTML: (element) =>
          element.style.marginLeft === "auto"
            ? element.style.marginRight === "auto"
              ? "center"
              : "right"
            : "left",
        renderHTML: (attributes) => ({
          style: `margin-left: ${attributes["align"] === "left" ? "0" : "auto"}; margin-right: ${attributes["align"] === "right" ? "0" : "auto"}`,
        }),
      },
    };
  },
});
function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-9 w-auto min-w-24 text-xs">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function PolicyEditor({
  value,
  onChange,
  dir,
  label,
  media,
}: {
  value: string;
  onChange: (value: string) => void;
  dir: "rtl" | "ltr";
  label: string;
  media: SiteMedia[];
}) {
  const { t } = useLang();
  const cache = useQueryClient();
  const [dialog, setDialog] = useState<"link" | "image" | null>(null);
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [uploading, setUploading] = useState(false);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      TextStyle,
      Color,
      FontSize,
      Weight,
      PolicyImage,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    immediatelyRender: false,
    content: value,
    editorProps: {
      attributes: {
        dir,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        class: "policy-content prose-qurtas min-h-72 p-4 outline-none leading-8",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEditorState({
    editor,
    selector: ({ editor }) => ({
      image: editor?.isActive("image"),
      selection: editor?.state.selection.from,
      marks: editor?.state.selection.$from.marks().map((mark) => mark.type.name),
      textStyle: editor?.getAttributes("textStyle"),
      imageStyle: editor?.getAttributes("image"),
    }),
  });
  useEffect(() => {
    if (editor && editor.getHTML() !== value)
      editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);
  async function upload(file: File) {
    if (
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) ||
      file.size > SITE_MEDIA_MAX_BYTES
    ) {
      toast.error(
        t(
          "اختر صورة PNG أو JPEG أو WebP أو GIF حتى 20 ميجابايت",
          "Choose a PNG, JPEG, WebP or GIF up to 20 MB",
        ),
      );
      return;
    }
    setUploading(true);
    const id = crypto.randomUUID();
    const path = `${id}/${safeFileName(file.name)}`;
    try {
      const stored = await supabase.storage
        .from(SITE_MEDIA_BUCKET)
        .upload(path, file, { contentType: file.type });
      if (stored.error) throw stored.error;
      const row = await supabase
        .from("site_media")
        .insert({
          id,
          path,
          file_name: file.name,
          kind: "image",
          content_type: file.type,
          size: file.size,
        })
        .select("*")
        .single();
      if (row.error) {
        await supabase.storage.from(SITE_MEDIA_BUCKET).remove([path]);
        throw row.error;
      }
      setUrl(siteMediaUrl(import.meta.env["VITE_SUPABASE_URL"], row.data));
      setAlt(file.name);
      await cache.invalidateQueries({ queryKey: ["site-media"] });
    } catch {
      toast.error(t("تعذر رفع الصورة", "Image upload failed"));
    } finally {
      setUploading(false);
    }
  }
  if (!editor) return <div className="min-h-72 rounded-xl border" />;
  const tools = [
    {
      Icon: Bold,
      name: t("عريض", "Bold"),
      active: editor.isActive("bold"),
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      Icon: Italic,
      name: t("مائل", "Italic"),
      active: editor.isActive("italic"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      Icon: Strikethrough,
      name: t("شطب", "Strikethrough"),
      active: editor.isActive("strike"),
      run: () => editor.chain().focus().toggleStrike().run(),
    },
    {
      Icon: Heading2,
      name: t("عنوان فقرة", "Heading"),
      active: editor.isActive("heading"),
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      Icon: List,
      name: t("قائمة", "Bullet list"),
      active: editor.isActive("bulletList"),
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      Icon: ListOrdered,
      name: t("قائمة مرقمة", "Numbered list"),
      active: editor.isActive("orderedList"),
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      Icon: Link2,
      name: t("إضافة رابط", "Insert link"),
      active: editor.isActive("link"),
      run: () => {
        setUrl(String(editor.getAttributes("link")["href"] ?? ""));
        setDialog("link");
      },
    },
    {
      Icon: ImagePlus,
      name: t("إضافة صورة", "Insert image"),
      active: editor.isActive("image"),
      run: () => {
        setUrl("");
        setAlt("");
        setDialog("image");
      },
    },
    {
      Icon: Undo2,
      name: t("تراجع", "Undo"),
      active: false,
      run: () => editor.chain().focus().undo().run(),
    },
    {
      Icon: Redo2,
      name: t("إعادة", "Redo"),
      active: false,
      run: () => editor.chain().focus().redo().run(),
    },
  ];
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <div
        className="flex flex-wrap items-center gap-1 border-b bg-muted/40 p-2"
        aria-label={t("أدوات تنسيق النص", "Text formatting tools")}
      >
        {tools.map((tool) => (
          <Button
            key={tool.name}
            type="button"
            variant={tool.active ? "secondary" : "ghost"}
            size="icon"
            className="size-9"
            aria-label={tool.name}
            title={tool.name}
            aria-pressed={tool.active}
            onClick={tool.run}
          >
            <tool.Icon className="size-4" />
          </Button>
        ))}
        <Choice
          label={t("حجم الخط", "Font size")}
          value={String(editor.getAttributes("textStyle")["fontSize"] ?? "16px")}
          options={[12, 14, 16, 18, 20, 24, 28, 32, 36, 48].map((size) => ({
            value: `${size}px`,
            label: `${size} px`,
          }))}
          onChange={(size) => editor.chain().focus().setFontSize(size).run()}
        />
        <Choice
          label={t("سماكة الخط", "Font weight")}
          value={String(editor.getAttributes("textStyle")["fontWeight"] ?? "400")}
          options={[
            { value: "300", label: t("رفيع", "Light") },
            { value: "400", label: t("عادي", "Normal") },
            { value: "700", label: t("ثقيل", "Heavy") },
          ]}
          onChange={(fontWeight) =>
            editor.chain().focus().setMark("textStyle", { fontWeight }).run()
          }
        />
        <Choice
          label={t("لون الخط", "Text color")}
          value={String(editor.getAttributes("textStyle")["color"] ?? "default")}
          options={[
            { value: "default", label: t("لون النص", "Text default") },
            { value: "#B68A35", label: t("ذهبي", "Gold") },
            { value: "#C83E3E", label: t("أحمر", "Red") },
            { value: "#808080", label: t("رمادي", "Grey") },
            { value: "#00A071", label: t("أخضر", "Green") },
          ]}
          onChange={(color) =>
            color === "default"
              ? editor.chain().focus().unsetColor().run()
              : editor.chain().focus().setColor(color).run()
          }
        />
        {[
          { value: "right", Icon: AlignRight, name: t("محاذاة يمين", "Align right") },
          { value: "center", Icon: AlignCenter, name: t("محاذاة وسط", "Align center") },
          { value: "left", Icon: AlignLeft, name: t("محاذاة يسار", "Align left") },
        ].map((item) => (
          <Button
            key={item.value}
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={item.name}
            onClick={() =>
              editor.isActive("image")
                ? editor.chain().focus().updateAttributes("image", { align: item.value }).run()
                : editor.chain().focus().setTextAlign(item.value).run()
            }
          >
            <item.Icon className="size-4" />
          </Button>
        ))}
        {editor.isActive("image") && (
          <Choice
            label={t("حجم الصورة", "Image size")}
            value={String(editor.getAttributes("image")["size"] ?? "100%")}
            options={[25, 50, 75, 100].map((size) => ({ value: `${size}%`, label: `${size}%` }))}
            onChange={(size) => editor.chain().focus().updateAttributes("image", { size }).run()}
          />
        )}
      </div>
      <EditorContent editor={editor} />
      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {dialog === "link"
                ? t("إضافة رابط", "Insert link")
                : t("إضافة صورة توضيحية", "Insert illustration")}
            </DialogTitle>
          </DialogHeader>
          {dialog === "image" && (
            <>
              <label className="space-y-2 text-sm">
                <span>
                  {t("رفع صورة إلى المكتبة العامة", "Upload an image to the public library")}
                </span>
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  disabled={uploading}
                  aria-label={t("رفع صورة توضيحية", "Upload illustration")}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void upload(file);
                  }}
                />
              </label>
              <Select
                onValueChange={(id) => {
                  const image = media.find((row) => row.id === id);
                  if (image) {
                    setUrl(siteMediaUrl(import.meta.env["VITE_SUPABASE_URL"], image));
                    setAlt(image.file_name);
                  }
                }}
              >
                <SelectTrigger aria-label={t("اختيار صورة من المكتبة", "Choose a library image")}>
                  <SelectValue
                    placeholder={t("اختيار صورة من المكتبة", "Choose a library image")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {media
                    .filter((row) => row.kind === "image")
                    .map((row) => (
                      <SelectItem key={row.id} value={row.id}>
                        {row.file_name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Input
                aria-label={t("وصف الصورة", "Image description")}
                placeholder={t("وصف الصورة", "Image description")}
                value={alt}
                onChange={(event) => setAlt(event.target.value)}
              />
            </>
          )}
          <Input
            dir="ltr"
            aria-label={t("الرابط", "URL")}
            placeholder="https://…"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          <DialogFooter>
            {dialog === "link" && (
              <Button
                variant="outline"
                onClick={() => {
                  editor.chain().focus().unsetLink().run();
                  setDialog(null);
                }}
              >
                {t("إزالة الرابط", "Remove link")}
              </Button>
            )}
            <Button
              disabled={
                uploading ||
                !(dialog === "image" ? /^https:\/\//i : /^(https?:\/\/|mailto:|tel:)/i).test(url)
              }
              onClick={() => {
                if (dialog === "image") editor.chain().focus().setImage({ src: url, alt }).run();
                else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
                setDialog(null);
              }}
            >
              <Upload className="size-4" />
              {t("إدراج", "Insert")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
