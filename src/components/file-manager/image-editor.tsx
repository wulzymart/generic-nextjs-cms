"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import type { FileItem } from "@/types/file-manager/file-manager-types"
import ReactCrop, { type Crop, PixelCrop, centerCrop, makeAspectCrop } from "react-image-crop"
import "react-image-crop/dist/ReactCrop.css"
import { Loader2, Crop as CropIcon, Move, Save } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ImageEditorProps {
  file: FileItem | File
  onSave?: (operations: any[], saveOptions: any) => Promise<void>
  onClientSave?: (file: File) => void
  onCancel: () => void
}

function centerAspectCrop(
  mediaWidth: number,
  mediaHeight: number,
  aspect: number,
) {
  return centerCrop(
    makeAspectCrop(
      {
        unit: '%',
        width: 90,
      },
      aspect,
      mediaWidth,
      mediaHeight,
    ),
    mediaWidth,
    mediaHeight,
  )
}

export function ImageEditor({ file, onSave, onClientSave, onCancel }: ImageEditorProps) {
  const [imgSrc, setImgSrc] = useState<string | null>(null)
  const [crop, setCrop] = useState<Crop>()
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>()
  const [originalDimensions, setOriginalDimensions] = useState<{ width: number; height: number } | null>(null)
  const [width, setWidth] = useState<number>(0)
  const [height, setHeight] = useState<number>(0)
  const [quality, setQuality] = useState<number>(90)
  const [maintainAspectRatio, setMaintainAspectRatio] = useState<boolean>(true)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false)
  const [saveMode, setSaveMode] = useState<"overwrite" | "new">("new")
  const [newFilename, setNewFilename] = useState<string>("")
  const imgRef = useRef<HTMLImageElement>(null)
  const [activeTab, setActiveTab] = useState<"resize" | "crop">("resize")
  const isClientSide = file instanceof File

  useEffect(() => {
    if (file instanceof File) {
      const url = URL.createObjectURL(file)
      setImgSrc(url)
      const img = new Image()
      img.onload = () => {
        setOriginalDimensions({ width: img.width, height: img.height })
        setWidth(img.width)
        setHeight(img.height)
      }
      img.src = url
      
      // Set default new filename
      const ext = file.name.split('.').pop()
      const name = file.name.replace(`.${ext}`, '')
      setNewFilename(`${name}-edited.${ext}`)

      return () => URL.revokeObjectURL(url)
    } else if (file.url) {
      setImgSrc(file.url)
      const img = new Image()
      img.onload = () => {
        setOriginalDimensions({ width: img.width, height: img.height })
        setWidth(img.width)
        setHeight(img.height)
      }
      img.src = file.url
    }
    
    // Set default new filename
    const ext = file.name.split('.').pop()
    const name = file.name.replace(`.${ext}`, '')
    setNewFilename(`${name}-edited.${ext}`)
  }, [file])

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget
    setOriginalDimensions({ width, height })
    // Center crop by default if we were to crop
    // setCrop(centerAspectCrop(width, height, 16 / 9))
  }

  const handleWidthChange = (newWidth: number) => {
    setWidth(newWidth)
    if (maintainAspectRatio && originalDimensions) {
      const aspectRatio = originalDimensions.width / originalDimensions.height
      setHeight(Math.round(newWidth / aspectRatio))
    }
  }

  const handleHeightChange = (newHeight: number) => {
    setHeight(newHeight)
    if (maintainAspectRatio && originalDimensions) {
      const aspectRatio = originalDimensions.width / originalDimensions.height
      setWidth(Math.round(newHeight * aspectRatio))
    }
  }

  const handleSaveClick = () => {
    if (isClientSide) {
      handleConfirmSave()
    } else {
      setShowSaveDialog(true)
    }
  }

  const handleConfirmSave = async () => {
    setIsSaving(true)
    try {
      if (isClientSide && onClientSave && imgRef.current) {
        // Client-side processing using Canvas
        const image = imgRef.current
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        
        if (!ctx) {
          throw new Error('No 2d context')
        }

        // Determine output dimensions
        let outputWidth = width
        let outputHeight = height
        
        // If cropping, we need to handle that
        let sourceX = 0
        let sourceY = 0
        let sourceWidth = image.naturalWidth
        let sourceHeight = image.naturalHeight

        if (completedCrop && activeTab === "crop") {
          const scaleX = image.naturalWidth / image.width
          const scaleY = image.naturalHeight / image.height
          
          sourceX = completedCrop.x * scaleX
          sourceY = completedCrop.y * scaleY
          sourceWidth = completedCrop.width * scaleX
          sourceHeight = completedCrop.height * scaleY
          
          outputWidth = sourceWidth
          outputHeight = sourceHeight
        } else if (activeTab === "resize") {
            // Use the slider values
            outputWidth = width
            outputHeight = height
        }

        canvas.width = outputWidth
        canvas.height = outputHeight

        // Draw to canvas
        // We might want better quality resizing (pica or similar), but canvas is basic start
        ctx.drawImage(
          image,
          sourceX,
          sourceY,
          sourceWidth,
          sourceHeight,
          0,
          0,
          outputWidth,
          outputHeight
        )

        // Convert to blob/file
        canvas.toBlob((blob) => {
          if (!blob) {
            console.error('Canvas is empty')
            return
          }
          
          const newFile = new File([blob], newFilename || file.name, {
            type: file.type,
            lastModified: Date.now(),
          })
          
          onClientSave(newFile)
        }, file.type, quality / 100)
        
        return
      }

      // Server-side processing
      if (!onSave) return

      const operations = []
      
      // If we have a crop, add it first
      if (completedCrop && activeTab === "crop") {
        const image = imgRef.current
        if (image) {
          const scaleX = image.naturalWidth / image.width
          const scaleY = image.naturalHeight / image.height
          
          operations.push({
            type: "crop",
            x: completedCrop.x * scaleX,
            y: completedCrop.y * scaleY,
            width: completedCrop.width * scaleX,
            height: completedCrop.height * scaleY,
          })
        }
      }

      // If dimensions changed, add resize
      if (originalDimensions && (width !== originalDimensions.width || height !== originalDimensions.height) && activeTab === "resize") {
        operations.push({
          type: "resize",
          width,
          height,
          maintainAspectRatio
        })
      }

      if (operations.length === 0 && quality === 90) {
        // No changes
        onCancel()
        return
      }

      await onSave(operations, {
        overwrite: saveMode === "overwrite",
        newFilename: saveMode === "new" ? newFilename : undefined,
        quality
      })
      
      setShowSaveDialog(false)
    } catch (error) {
      console.error("Failed to save image", error)
    } finally {
      setIsSaving(false)
    }
  }

  if (!file) return null

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between border-b pb-2">
        <h3 className="font-semibold text-lg">Edit Image</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button size="sm" onClick={handleSaveClick}>Save</Button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex gap-4">
        {/* Main Preview Area */}
        <div className="flex-1 bg-muted/30 rounded-lg border flex items-center justify-center overflow-hidden p-4 relative">
          {activeTab === "crop" ? (
            imgSrc && (
              <ReactCrop
                crop={crop}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={undefined}
              >
                <img
                  ref={imgRef}
                  alt="Crop me"
                  src={imgSrc}
                  onLoad={onImageLoad}
                  className="max-h-[60vh] object-contain"
                />
              </ReactCrop>
            )
          ) : (
            <div className="relative" style={{ width: width > 0 ? 'auto' : '100%', height: '100%' }}>
               {/* We just show the original image, but maybe scaled to fit? 
                   For resize preview, it's hard to show "real" resize without canvas.
                   Let's just show the image and indicators. */}
               {imgSrc && (
                 <img
                  src={imgSrc}
                  alt="Preview"
                  className="max-h-[60vh] object-contain"
                  style={{ 
                    // simple visual feedback
                    aspectRatio: maintainAspectRatio ? `${width}/${height}` : 'auto'
                  }}
                />
               )}
            </div>
          )}
        </div>

        {/* Sidebar Controls */}
        <div className="w-80 border-l pl-4 flex flex-col gap-6 overflow-y-auto">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="resize">Resize</TabsTrigger>
              <TabsTrigger value="crop">Crop</TabsTrigger>
            </TabsList>
            
            <TabsContent value="resize" className="space-y-6 mt-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Width</Label>
                  <span className="text-xs text-muted-foreground">{width}px</span>
                </div>
                <Slider
                  value={[width]}
                  min={1}
                  max={originalDimensions?.width ? originalDimensions.width * 2 : 2000}
                  step={1}
                  onValueChange={(v) => handleWidthChange(v[0])}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Height</Label>
                  <span className="text-xs text-muted-foreground">{height}px</span>
                </div>
                <Slider
                  value={[height]}
                  min={1}
                  max={originalDimensions?.height ? originalDimensions.height * 2 : 2000}
                  step={1}
                  onValueChange={(v) => handleHeightChange(v[0])}
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="aspect"
                  checked={maintainAspectRatio}
                  onChange={(e) => setMaintainAspectRatio(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="aspect">Maintain aspect ratio</Label>
              </div>
            </TabsContent>

            <TabsContent value="crop" className="space-y-4 mt-4">
              <p className="text-sm text-muted-foreground">
                Drag on the image to create a crop area.
              </p>
              {completedCrop && (
                <div className="text-sm">
                  Selected: {Math.round(completedCrop.width)} x {Math.round(completedCrop.height)}
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label>Quality</Label>
              <span className="text-xs text-muted-foreground">{quality}%</span>
            </div>
            <Slider
              value={[quality]}
              min={10}
              max={100}
              step={5}
              onValueChange={(v) => setQuality(v[0])}
            />
          </div>
        </div>
      </div>

      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Image</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="flex flex-col gap-2">
              <Label>Save Mode</Label>
              <div className="flex gap-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="new"
                    name="saveMode"
                    checked={saveMode === "new"}
                    onChange={() => setSaveMode("new")}
                  />
                  <Label htmlFor="new">Save as new file</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="overwrite"
                    name="saveMode"
                    checked={saveMode === "overwrite"}
                    onChange={() => setSaveMode("overwrite")}
                  />
                  <Label htmlFor="overwrite">Overwrite original</Label>
                </div>
              </div>
            </div>

            {saveMode === "new" && (
              <div className="space-y-2">
                <Label htmlFor="filename">New Filename</Label>
                <Input
                  id="filename"
                  value={newFilename}
                  onChange={(e) => setNewFilename(e.target.value)}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>Cancel</Button>
            <Button onClick={handleConfirmSave} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
