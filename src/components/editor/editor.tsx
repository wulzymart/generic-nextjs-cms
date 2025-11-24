"use client";

import { useEditor, EditorContent, JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Heading } from "@tiptap/extension-heading";
import { ImageExtension } from "./image-extension";
import Youtube from "@tiptap/extension-youtube";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { Toolbar } from "./toolbar";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileSelector } from "@/components/file-manager/file-selector";
import { FileUploader } from "@/components/file-manager/file-uploader";
import { localAdapter } from "@/adapters/local-adapter";
import { FileItem } from "@/types/file-manager/file-manager-types";
import { toast } from "sonner";
import { Video } from "./video-extension";

interface EditorProps {
  value: JSONContent | string;
  onChange: (value: JSONContent) => void;
  placeholder?: string;
  editable?: boolean;
}
export const extensions = [
      StarterKit.configure({
        heading: false,
      }),
      Heading.configure({
        levels: [1, 2, 3, 4, 5, 6],
      }),
      ImageExtension.configure({
        inline: true,
        allowBase64: true,
      }),
      Video,
      Youtube.configure({
        controls: false,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Link.configure({
        openOnClick: false,
      }),
      Placeholder.configure({
        placeholder: "Write something...",
      }),
      Underline,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ];
export function Editor({ value, onChange, placeholder, editable = true }: EditorProps) {
  const [isImageSelectorOpen, setIsImageSelectorOpen] = useState(false);
  const [isImageUploaderOpen, setIsImageUploaderOpen] = useState(false);
  const [isVideoSelectorOpen, setIsVideoSelectorOpen] = useState(false);
  const [isVideoUploaderOpen, setIsVideoUploaderOpen] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<FileItem[]>([]);
  const [updateTrigger, forceUpdate] = useState(0);
  
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value,
    editable,
    onUpdate: ({ editor }) => {
      onChange(editor.getJSON());
    },
    onTransaction: () => {
      forceUpdate((n) => n + 1);
    },
    editorProps: {
      attributes: {
        class: "prose prose-sm sm:prose lg:prose-lg mx-auto focus:outline-none min-h-[300px] p-4 max-w-full break-words prose-h4:text-xl prose-h4:font-bold prose-h5:text-lg prose-h5:font-bold prose-h6:text-base prose-h6:font-bold",
      },
    },
  });

  // Update editor content if value changes externally
  useEffect(() => {
    if (editor && value) {
      // Simple check to avoid infinite loops, though deep comparison would be better for JSON
      // For now, relying on TipTap's setContent which handles diffing reasonably well
      // But we need to be careful not to reset cursor position if it's the same content
      // Since we are moving to JSON, direct comparison is harder. 
      // Often with TipTap controlled inputs, we might skip this if we trust onChange is the only source of truth
      // But for initial load or external resets, we need it.
      // Let's try to only set if editor is empty or if we really need to.
      // Actually, standard pattern is:
      // if (editor.isEmpty && value) editor.commands.setContent(value)
      // But that doesn't handle external updates.
      // Let's just set it for now, user can refine if cursor jumps.
      // editor.commands.setContent(value);
      
      // Better approach:
      // const currentContent = editor.getJSON();
      // if (JSON.stringify(currentContent) !== JSON.stringify(value)) {
      //   editor.commands.setContent(value);
      // }
      // But value can be string (HTML) or JSON.
      
      // For now, let's comment out the auto-update to avoid loops until we have a stable diff
      // or just rely on initial content.
      // If the user needs to programmatically change content after mount, we'll need a better solution.
    }
  }, [value, editor]);

  const handleImageSelect = (files: string[]) => {
    if (files.length > 0 && editor) {
      editor.chain().focus().setImage({ src: files[0] }).run();
      setIsImageSelectorOpen(false);
    }
  };

  const handleImageUploadComplete = (files?: FileItem[]) => {
    if (files && files.length > 0 && editor) {
      editor.chain().focus().setImage({ src: files[0].url }).run();
      setIsImageUploaderOpen(false);
      toast.success("Image uploaded and inserted");
    }
  };

  const handleVideoSelect = (files: string[]) => {
    if (files.length > 0 && editor) {
      const videoUrl = files[0];
      editor.chain().focus().setVideo({ src: videoUrl }).run();
      setIsVideoSelectorOpen(false);
    }
  };

  const handleVideoUploadComplete = (files?: FileItem[]) => {
    if (files && files.length > 0 && editor) {
      const videoUrl = files[0].url;
      editor.chain().focus().setVideo({ src: videoUrl }).run();
      setIsVideoUploaderOpen(false);
      toast.success("Video uploaded and inserted");
    }
  };

  const handleImageUrl = () => {
    if (editor) {
      const url = window.prompt("Image URL");
      if (url) {
        editor.chain().focus().setImage({ src: url }).run();
      }
    }
  };

  const handleVideoUrl = () => {
    if (editor) {
      const url = window.prompt("Video URL");
      if (url) {
        editor.chain().focus().setVideo({ src: url }).run();
      }
    }
  };

  const handleYoutubeUrl = () => {
    if (editor) {
      const url = window.prompt("YouTube URL");
      if (url) {
        editor.chain().focus().setYoutubeVideo({ src: url }).run();
      }
    }
  };

  return (
    <div className="border rounded-md bg-background flex flex-col w-full">
      <Toolbar 
        editor={editor} 
        onImageSelect={() => setIsImageSelectorOpen(true)}
        onImageUpload={() => setIsImageUploaderOpen(true)}
        onImageUrl={handleImageUrl}
        onVideoSelect={() => setIsVideoSelectorOpen(true)}
        onVideoUpload={() => setIsVideoUploaderOpen(true)}
        onVideoUrl={handleVideoUrl}
        onYoutubeUrl={handleYoutubeUrl}
        updateTrigger={updateTrigger}
      />
      <div className="flex-1 w-full  relative">
        <EditorContent editor={editor} className="min-h-[300px] max-h-[600px] w-full overflow-auto" />
      </div>

      {/* Image Selector Dialog */}
      <Dialog open={isImageSelectorOpen} onOpenChange={setIsImageSelectorOpen}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Image</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-hidden">
            <FileSelector
              storageAdapter={localAdapter}
              onSelect={handleImageSelect}
              fileTypes={["image/jpeg", "image/png", "image/webp", "image/gif"]}
              rootFolder="/"
              className="h-full"
            />
          </div>
          <div className="p-2 border-t flex justify-end">
             <button onClick={() => { setIsImageSelectorOpen(false); setIsImageUploaderOpen(true); }} className="text-sm text-blue-500 hover:underline">
                Upload new image
             </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Uploader Dialog */}
      <Dialog open={isImageUploaderOpen} onOpenChange={setIsImageUploaderOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Image</DialogTitle>
          </DialogHeader>
          <FileUploader
            storageAdapter={localAdapter}
            onUploadComplete={handleImageUploadComplete}
            allowedFileTypes={["image/jpeg", "image/png", "image/webp", "image/gif"]}
            uploadedFiles={uploadedFiles}
          />
        </DialogContent>
      </Dialog>

      {/* Video Selector Dialog */}
      <Dialog open={isVideoSelectorOpen} onOpenChange={setIsVideoSelectorOpen}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Video</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-hidden">
            <FileSelector
              storageAdapter={localAdapter}
              onSelect={handleVideoSelect}
              fileTypes={["video/mp4", "video/webm", "video/ogg"]}
              rootFolder="/"
              className="h-full"
            />
          </div>
          <div className="p-2 border-t flex justify-end">
             <button onClick={() => { setIsVideoSelectorOpen(false); setIsVideoUploaderOpen(true); }} className="text-sm text-blue-500 hover:underline">
                Upload new video
             </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Video Uploader Dialog */}
      <Dialog open={isVideoUploaderOpen} onOpenChange={setIsVideoUploaderOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Video</DialogTitle>
          </DialogHeader>
          <FileUploader
            storageAdapter={localAdapter}
            onUploadComplete={handleVideoUploadComplete}
            allowedFileTypes={["video/mp4", "video/webm", "video/ogg"]}
            uploadedFiles={uploadedFiles}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
