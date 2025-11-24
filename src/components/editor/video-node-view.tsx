import { NodeViewWrapper, NodeViewProps } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, GripVertical } from "lucide-react";

const MIN_WIDTH = 200;
const MAX_WIDTH = 1000;

export const VideoNodeView = (props: NodeViewProps) => {
  const { node, updateAttributes, selected, editor } = props;
  const [isResizing, setIsResizing] = useState(false);
  const [resizingStyle, setResizingStyle] = useState<{ width: number } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const resizeStartRef = useRef<{ x: number; width: number } | null>(null);

  const width = resizingStyle?.width || node.attrs.width || "100%";
  const display = node.attrs.display || "block"; // Default to block for video usually
  const align = node.attrs.align || "center"; // Default to center for block video

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (videoRef.current) {
      const startX = e.clientX;
      const startWidth = videoRef.current.offsetWidth;
      resizeStartRef.current = { x: startX, width: startWidth };
      setIsResizing(true);
    }
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (resizeStartRef.current) {
        const currentX = e.clientX;
        const diffX = currentX - resizeStartRef.current.x;
        const newWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, resizeStartRef.current.width + diffX));
        
        setResizingStyle({ width: newWidth });
      }
    };

    const handleMouseUp = () => {
      if (resizingStyle) {
        updateAttributes({ width: resizingStyle.width });
      }
      setIsResizing(false);
      setResizingStyle(null);
      resizeStartRef.current = null;
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, resizingStyle, updateAttributes]);

  const toggleDisplay = () => {
    updateAttributes({
      display: display === "inline" ? "block" : "inline",
    });
  };

  const setAlign = (newAlign: string) => {
    updateAttributes({ align: newAlign });
  };

  const getWrapperClass = () => {
    if (display === "inline") {
      if (align === "left") return "float-left mr-4 mb-2";
      if (align === "right") return "float-right ml-4 mb-2";
      return "inline-block align-bottom mx-1";
    }
    // Block display alignment
    if (align === "center") return "flex justify-center w-full my-4";
    if (align === "right") return "flex justify-end w-full my-4";
    return "flex justify-start w-full my-4"; // Default left
  };

  return (
    <NodeViewWrapper className={cn(
      "relative leading-none transition-all",
      getWrapperClass()
    )}>
      <div className={cn(
        "relative group",
        selected ? "ring-2 ring-primary ring-offset-2 rounded-sm" : ""
      )}>
        {/* Video */}
        <video
          ref={videoRef}
          src={node.attrs.src}
          controls
          preload="metadata"
          style={{
            width: typeof width === 'number' ? `${width}px` : width,
            maxWidth: "100%",
            height: "auto",
          }}
          className="rounded-md object-cover transition-all bg-black"
        />

        {/* Resize Handle */}
        {editor.isEditable && (selected || isResizing) && (
          <div
            className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize flex items-center justify-center bg-black/20 hover:bg-black/40 transition-colors rounded-r-md"
            onMouseDown={handleMouseDown}
          >
            <GripVertical className="h-4 w-4 text-white drop-shadow-md" />
          </div>
        )}

        {/* Floating Toolbar */}
        {editor.isEditable && selected && !isResizing && (
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-background border rounded-md shadow-md p-1 flex gap-1 z-50 animate-in fade-in zoom-in-95 duration-200">
            <Button
              variant={display === "inline" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 px-2"
              onClick={toggleDisplay}
              title="Inline"
            >
              <AlignJustify className="h-4 w-4 mr-1" />
              Inline
            </Button>
            <Button
              variant={display === "block" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 px-2"
              onClick={toggleDisplay}
              title="Block"
            >
              <AlignCenter className="h-4 w-4 mr-1" />
              Block
            </Button>

            <div className="w-px h-4 bg-border mx-1 self-center" />
            
            <Button
              variant={align === "left" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 px-2"
              onClick={() => setAlign(align === "left" ? "none" : "left")}
              title={display === "block" ? "Align Left" : "Float Left"}
            >
              <AlignLeft className="h-4 w-4" />
            </Button>
            
            {display === "block" && (
              <Button
                variant={align === "center" ? "secondary" : "ghost"}
                size="sm"
                className="h-8 px-2"
                onClick={() => setAlign("center")}
                title="Align Center"
              >
                <AlignCenter className="h-4 w-4" />
              </Button>
            )}

            <Button
              variant={align === "right" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 px-2"
              onClick={() => setAlign(align === "right" ? "none" : "right")}
              title={display === "block" ? "Align Right" : "Float Right"}
            >
              <AlignRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
};
