"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { FileIcon } from "./file-icon"
import { Download, X, ExternalLink } from "lucide-react"
import { formatFileSize } from "@/lib/utils"
import type { FileItem } from "./index"

interface FilePreviewProps {
  file: FileItem | null
  isOpen: boolean
  onClose: () => void
}

export function FilePreview({ file, isOpen, onClose }: FilePreviewProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [textContent, setTextContent] = useState<string | null>(null)

  useEffect(() => {
    if (file && isOpen) {
      setIsLoading(true)
      setError(null)
      setTextContent(null)

      // For text files, fetch the content
      if (file.type.startsWith("text/")) {
        fetch(file.url)
          .then((response) => {
            if (!response.ok) {
              throw new Error("Failed to load file content")
            }
            return response.text()
          })
          .then((content) => {
            setTextContent(content)
            setIsLoading(false)
          })
          .catch((err) => {
            setError(err.message)
            setIsLoading(false)
          })
      } else {
        // For other file types, just set loading to false
        setIsLoading(false)
      }
    }
  }, [file, isOpen])

  if (!file) return null

  const isImage = file.type.startsWith("image/")
  const isAudio = file.type.startsWith("audio/")
  const isVideo = file.type.startsWith("video/")
  const isPdf = file.type === "application/pdf"
  const isText = file.type.startsWith("text/")
  const isDoc =
    file.type === "application/msword" ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.type === "application/vnd.ms-excel" ||
    file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    file.type === "application/vnd.ms-powerpoint" ||
    file.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation"

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl min-w-fit bg-white max-h-[90vh] flex flex-col">
        <DialogHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <FileIcon fileType={file.type} size={24} />
            <DialogTitle className="truncate">{file.name}</DialogTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => window.open(file.url, "_blank")}>
              <ExternalLink className="h-4 w-4 mr-2" />
              Open
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={file.url} download={file.name}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </a>
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
              <div className="text-red-500 mb-2">Error loading preview</div>
              <div className="text-sm text-muted-foreground">{error}</div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center">
              {isImage && (
                <div className="max-h-full overflow-auto">
                  <img
                    src={file.url || "/placeholder.svg"}
                    alt={file.name}
                    className="max-w-full object-contain"
                    style={{ maxHeight: "calc(90vh - 150px)" }}
                  />
                </div>
              )}

              {isAudio && (
                <div className="w-full max-w-md">
                  <audio controls className="w-full">
                    <source src={file.url} type={file.type} />
                    Your browser does not support the audio element.
                  </audio>
                </div>
              )}

              {isVideo && (
                <div className="w-full max-w-2xl">
                  <video controls className="w-full" style={{ maxHeight: "calc(90vh - 150px)" }}>
                    <source src={file.url} type={file.type} />
                    Your browser does not support the video element.
                  </video>
                </div>
              )}

              {isPdf && (
                <iframe
                  src={`${file.url}#toolbar=0&navpanes=0`}
                  className="w-full border-0"
                  style={{ height: "calc(90vh - 150px)" }}
                  title={file.name}
                ></iframe>
              )}

              {isText && textContent && (
                <div className="w-full overflow-auto p-4 bg-muted rounded-md">
                  <pre className="text-sm whitespace-pre-wrap">{textContent}</pre>
                </div>
              )}

              {isDoc && (
                <div className="w-full h-full flex flex-col items-center justify-center">
                  <iframe
                    src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(file.url)}`}
                    className="w-full border-0"
                    style={{ height: "calc(90vh - 150px)" }}
                    title={file.name}
                  ></iframe>
                </div>
              )}

              {!isImage && !isAudio && !isVideo && !isPdf && !isText && !isDoc && (
                <div className="flex flex-col items-center justify-center text-center p-4">
                  <FileIcon fileType={file.type} size={64} />
                  <div className="mt-4 font-medium">{file.name}</div>
                  <div className="text-sm text-muted-foreground mt-1">{formatFileSize(file.size || 0)}</div>
                  <div className="mt-4 text-sm text-muted-foreground">Preview not available for this file type.</div>
                  <Button className="mt-4" asChild>
                    <a href={file.url} download={file.name}>
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </a>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

