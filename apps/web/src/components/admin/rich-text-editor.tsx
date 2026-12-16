"use client";

import { useRef, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageExtension from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import { mergeAttributes, Node } from "@tiptap/core";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Music,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
  Video as VideoIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/components/language-provider";
import { localizeApiError } from "@/lib/api-errors";

const VideoNode = Node.create({
  name: "video",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      src: { default: null },
      poster: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "video[src]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "video",
      mergeAttributes(HTMLAttributes, { controls: "controls", class: "rich-media" }),
    ];
  },
});

const AudioNode = Node.create({
  name: "audio",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return { src: { default: null } };
  },
  parseHTML() {
    return [{ tag: "audio[src]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "audio",
      mergeAttributes(HTMLAttributes, { controls: "controls", class: "rich-media" }),
    ];
  },
});

function ToolbarButton({
  onClick,
  active,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={cn(
        "grid size-8 place-items-center rounded-lg transition-colors disabled:opacity-40",
        active
          ? "bg-brand-50 text-brand-800"
          : "text-ink-soft hover:bg-stone-100 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({
  value,
  onChange,
  dir,
}: {
  value: string;
  onChange: (value: string) => void;
  dir: "ltr" | "rtl";
}) {
  const { t } = useLang();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      ImageExtension.configure({ allowBase64: false }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      VideoNode,
      AudioNode,
    ],
    content: value || "",
    editorProps: {
      attributes: {
        dir,
        class:
          "rich-content ProseMirror min-h-48 rounded-xl border border-line bg-white px-4 py-3 focus:outline-none",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  });

  function setLink() {
    if (!editor) return;
    const previous = (editor.getAttributes("link").href as string | undefined) ?? "https://";
    const url = window.prompt(t("admin.linkUrlPrompt"), previous);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  async function upload(file: File) {
    if (!editor) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body: form });
      const data = (await response.json()) as {
        url?: string;
        kind?: "image" | "video" | "audio";
        error?: string;
      };
      if (!response.ok || !data.url) {
        throw new Error(localizeApiError(data.error, t) || t("admin.uploadFailed"));
      }

      if (data.kind === "image") {
        editor.chain().focus().setImage({ src: data.url, alt: "" }).run();
      } else if (data.kind === "video") {
        editor.chain().focus().insertContent({ type: "video", attrs: { src: data.url } }).run();
      } else {
        editor.chain().focus().insertContent({ type: "audio", attrs: { src: data.url } }).run();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.uploadFailed"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-0.5 rounded-xl border border-line bg-white p-1.5">
        {editor ? (
          <>
            <ToolbarButton
              title={t("editor.bold")}
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("editor.italic")}
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("editor.strike")}
              active={editor.isActive("strike")}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            >
              <Strikethrough className="size-4" />
            </ToolbarButton>

            <Separator />

            <ToolbarButton
              title={t("editor.heading")}
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <Heading2 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("editor.subheading")}
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            >
              <Heading3 className="size-4" />
            </ToolbarButton>

            <Separator />

            <ToolbarButton
              title={t("editor.bulletList")}
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("editor.orderedList")}
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("editor.quote")}
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("editor.code")}
              active={editor.isActive("codeBlock")}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <Code2 className="size-4" />
            </ToolbarButton>

            <Separator />

            <ToolbarButton title={t("editor.link")} active={editor.isActive("link")} onClick={setLink}>
              <Link2 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("media.image")}
              onClick={() => {
                uploadPrompt(fileRef);
              }}
            >
              <ImagePlus className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("media.video")}
              onClick={() => {
                uploadPrompt(fileRef);
              }}
            >
              <VideoIcon className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("media.audio")}
              onClick={() => {
                uploadPrompt(fileRef);
              }}
            >
              <Music className="size-4" />
            </ToolbarButton>

            <Separator />

            <ToolbarButton
              title={t("editor.undo")}
              disabled={!editor.can().chain().focus().undo().run()}
              onClick={() => editor.chain().focus().undo().run()}
            >
              <Undo2 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("editor.redo")}
              disabled={!editor.can().chain().focus().redo().run()}
              onClick={() => editor.chain().focus().redo().run()}
            >
              <Redo2 className="size-4" />
            </ToolbarButton>

            {uploading ? (
              <span className="ml-2 inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
                <Loader2 className="size-3.5 animate-spin" />
                {t("admin.uploading")}
              </span>
            ) : null}
          </>
        ) : (
          <span className="px-2 py-1 text-xs font-semibold text-muted">{t("common.loading")}</span>
        )}
      </div>

      <EditorContent editor={editor} dir={dir} />

      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*,audio/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />

      {error ? <p className="text-xs font-medium text-bad-700">{error}</p> : null}
    </div>
  );
}

function Separator() {
  return <span className="mx-1 h-5 w-px bg-line" />;
}

function uploadPrompt(inputRef: React.RefObject<HTMLInputElement | null>) {
  inputRef.current?.click();
}
