"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import type { FileItem } from "./index"

interface ImageResizerProps {
  file: FileItem
  onResize: (width: number, height: number, quality: number) => void
  onCancel: () => void
}

export function ImageResizer({ file, onResize, onCancel }: ImageResizerProps) {
  const [originalDimensions, setOriginalDimensions] = useState<{ width: number; height: number } | null>(null)
  const [width, setWidth] = useState<number>(0)
  const [height, setHeight] = useState<number>(0)
  const [quality, setQuality] = useState<number>(90)
  const [maintainAspectRatio, setMaintainAspectRatio] = useState<boolean>(true)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    if (file.url) {
      const img = new Image()
      img.onload = () => {
        setOriginalDimensions({ width: img.width, height: img.height })
        setWidth(img.width)
        setHeight(img.height)
        setIsLoading(false)
      }
      img.onerror = () => {
        setIsLoading(false)
      }
      img.src = file.url
    }
  }, [file])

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

  if (isLoading) {
    return <div>Loading image dimensions...</div>
  }

  if (!originalDimensions) {
    return <div>Failed to load image dimensions</div>
  }

  return (
    <div className="grid gap-4">
      <div className="aspect-video relative overflow-hidden rounded-md border">
        {file.url && (
          <img src={file.url || "/placeholder.svg"} alt={file.name} className="object-contain w-full h-full" />
        )}
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor="width" className="text-sm font-medium">
            Width: {width}px
          </label>
          <span className="text-sm text-muted-foreground">Original: {originalDimensions.width}px</span>
        </div>
        <Slider
          id="width"
          min={10}
          max={originalDimensions.width * 2}
          step={1}
          value={[width]}
          onValueChange={(value) => handleWidthChange(value[0])}
        />
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor="height" className="text-sm font-medium">
            Height: {height}px
          </label>
          <span className="text-sm text-muted-foreground">Original: {originalDimensions.height}px</span>
        </div>
        <Slider
          id="height"
          min={10}
          max={originalDimensions.height * 2}
          step={1}
          value={[height]}
          onValueChange={(value) => handleHeightChange(value[0])}
        />
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor="quality" className="text-sm font-medium">
            Quality: {quality}%
          </label>
        </div>
        <Slider
          id="quality"
          min={10}
          max={100}
          step={1}
          value={[quality]}
          onValueChange={(value) => setQuality(value[0])}
        />
      </div>

      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="aspect-ratio"
          checked={maintainAspectRatio}
          onChange={(e) => setMaintainAspectRatio(e.target.checked)}
          className="rounded border-gray-300"
        />
        <label htmlFor="aspect-ratio" className="text-sm font-medium">
          Maintain aspect ratio
        </label>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={() => onResize(width, height, quality)}>Resize</Button>
      </div>
    </div>
  )
}

