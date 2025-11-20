"use client"

import { ChevronRight, Home } from "lucide-react"

interface BreadcrumbProps {
  path: string
  onNavigate: (path: string) => void
}

export function Breadcrumb({ path, onNavigate }: BreadcrumbProps) {
  const segments = path.split("/").filter(Boolean)

  return (
    <div className="flex items-center space-x-1 text-sm">
      <button onClick={() => onNavigate("/")} className="flex items-center hover:text-primary">
        <Home className="h-4 w-4" />
      </button>

      {segments.length > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}

      {segments.map((segment, index) => {
        const segmentPath = "/" + segments.slice(0, index + 1).join("/")
        const isLast = index === segments.length - 1

        return (
          <div key={index} className="flex items-center">
            <button
              onClick={() => onNavigate(segmentPath)}
              className={`hover:text-primary ${isLast ? "font-medium" : ""}`}
            >
              {segment}
            </button>

            {!isLast && <ChevronRight className="h-4 w-4 text-muted-foreground mx-1" />}
          </div>
        )
      })}
    </div>
  )
}

