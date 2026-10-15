import { useContext } from 'react'
import { UploadContext } from '../context/uploadContext.js'

export function useUpload() {
  const value = useContext(UploadContext)
  if (!value) {
    throw new Error('useUpload must be used within UploadProvider')
  }
  return value
}
