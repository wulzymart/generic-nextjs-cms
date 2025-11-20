import { FileText, Image, FileMusic, FileVideo, FileIcon as FilePdf, FileArchive, FileCode, File } from "lucide-react"

interface FileIconProps {
  fileType: string
  size?: number
}

export function FileIcon({ fileType, size = 20 }: FileIconProps) {
  const iconProps = {
    size,
    className: "text-muted-foreground",
  }

  // Determine icon based on file type
  if (fileType.match(/^image\//)) {
    return <Image {...iconProps} className="text-green-500" />
  } else if (fileType.match(/^audio\//)) {
    return <FileMusic {...iconProps} className="text-purple-500" />
  } else if (fileType.match(/^video\//)) {
    return <FileVideo {...iconProps} className="text-red-500" />
  } else if (fileType === "application/pdf") {
    return <FilePdf {...iconProps} className="text-orange-500" />
  } else if (fileType.match(/zip|tar|gz|rar|7z/)) {
    return <FileArchive {...iconProps} className="text-yellow-500" />
  } else if (fileType.match(/javascript|json|html|css|typescript|jsx|tsx/)) {
    return <FileCode {...iconProps} className="text-blue-500" />
  } else if (fileType.match(/text\//)) {
    return <FileText {...iconProps} className="text-gray-500" />
  } else {
    return <File {...iconProps} />
  }
}

