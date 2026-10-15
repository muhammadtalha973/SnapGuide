import { useImageUpload } from '../hooks/useImageUpload'
import { UploadContext } from './uploadContext.js'

export function UploadProvider({ children }) {
  const upload = useImageUpload()
  return <UploadContext.Provider value={upload}>{children}</UploadContext.Provider>
}
