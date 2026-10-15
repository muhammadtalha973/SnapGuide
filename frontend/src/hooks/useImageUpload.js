import { useCallback, useEffect, useState } from 'react'
import { validateImage } from '../utils/validateImage'

export function useImageUpload() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const setErrorMessage = useCallback((message) => {
    setError(message)
  }, [])

  const selectFile = useCallback((nextFile) => {
    const result = validateImage(nextFile)
    if (!result.ok) {
      setError(result.error)
      return false
    }

    setError('')
    setFile(nextFile)
    setPreviewUrl(URL.createObjectURL(nextFile))
    return true
  }, [])

  const selectFromList = useCallback(
    (fileList) => {
      const files = Array.from(fileList || [])
      if (files.length === 0) return false
      if (files.length > 1) {
        setError('Please upload exactly one image.')
        return false
      }
      return selectFile(files[0])
    },
    [selectFile],
  )

  const clear = useCallback(() => {
    setFile(null)
    setPreviewUrl(null)
    setError('')
  }, [])

  return {
    file,
    previewUrl,
    error,
    setError: setErrorMessage,
    selectFile,
    selectFromList,
    clear,
    isValid: Boolean(file) && !error,
  }
}
