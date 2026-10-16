import { useCallback, useEffect, useState } from 'react'
import { validateImage } from '../utils/validateImage'

function revoke(url) {
  if (url) URL.revokeObjectURL(url)
}

export function useImageUpload() {
  const [partsFile, setPartsFile] = useState(null)
  const [assembledFile, setAssembledFile] = useState(null)
  const [partsPreviewUrl, setPartsPreviewUrl] = useState(null)
  const [assembledPreviewUrl, setAssembledPreviewUrl] = useState(null)
  const [partsError, setPartsError] = useState('')
  const [assembledError, setAssembledError] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => revoke(partsPreviewUrl), [partsPreviewUrl])
  useEffect(() => () => revoke(assembledPreviewUrl), [assembledPreviewUrl])

  const setErrorMessage = useCallback((message) => {
    setError(message)
  }, [])

  const selectSlot = useCallback((slot, nextFile) => {
    const result = validateImage(nextFile)
    const setSlotError = slot === 'parts' ? setPartsError : setAssembledError
    if (!result.ok) {
      setSlotError(result.error)
      return false
    }

    setSlotError('')
    setError('')
    if (slot === 'parts') {
      setPartsFile(nextFile)
      setPartsPreviewUrl(URL.createObjectURL(nextFile))
    } else {
      setAssembledFile(nextFile)
      setAssembledPreviewUrl(URL.createObjectURL(nextFile))
    }
    return true
  }, [])

  const selectFromList = useCallback(
    (slot, fileList) => {
      const files = Array.from(fileList || [])
      if (files.length === 0) return false
      if (files.length > 1) {
        const message = 'Please upload exactly one image in this slot.'
        if (slot === 'parts') setPartsError(message)
        else setAssembledError(message)
        return false
      }
      return selectSlot(slot, files[0])
    },
    [selectSlot],
  )

  const clearSlot = useCallback((slot) => {
    if (slot === 'parts') {
      setPartsFile(null)
      setPartsPreviewUrl(null)
      setPartsError('')
    } else {
      setAssembledFile(null)
      setAssembledPreviewUrl(null)
      setAssembledError('')
    }
    setError('')
  }, [])

  const clear = useCallback(() => {
    setPartsFile(null)
    setAssembledFile(null)
    setPartsPreviewUrl(null)
    setAssembledPreviewUrl(null)
    setPartsError('')
    setAssembledError('')
    setError('')
  }, [])

  return {
    partsFile,
    assembledFile,
    partsPreviewUrl,
    assembledPreviewUrl,
    partsError,
    assembledError,
    error,
    setError: setErrorMessage,
    selectFromList,
    clearSlot,
    clear,
    isValid: Boolean(partsFile && assembledFile) && !partsError && !assembledError && !error,
    file: partsFile,
    previewUrl: partsPreviewUrl,
  }
}
