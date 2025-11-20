'use client'
import { FileManager } from '@/components/file-manager'
import { fileStorageAdapter } from '@/lib/filemanager'
import React from 'react'

const FileMan = () => {
  return (
     <FileManager
      storageAdapter={fileStorageAdapter}
            rootFolder="/"
            className="h-[600px]"
    />
  )
}

export default FileMan