'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PhotoAttachment } from '../types'

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_PHOTOS_PER_ITEM = 5

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `"${file.name}" is not a supported image. Use JPG, PNG, WebP, GIF or HEIC.`
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" is larger than 5 MB.`
  }
  return null
}

export function usePhotoAttachments() {
  const [photos, setPhotos] = useState<Record<string, PhotoAttachment[]>>({})
  const photosRef = useRef(photos)
  const counter = useRef(0)

  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  useEffect(
    () => () => {
      Object.values(photosRef.current)
        .flat()
        .forEach((photo) => URL.revokeObjectURL(photo.url))
    },
    [],
  )

  const addPhotos = useCallback((itemId: string, files: File[]): string | null => {
    const current = photosRef.current[itemId] ?? []
    const errors: string[] = []
    const accepted: PhotoAttachment[] = []

    for (const file of files) {
      if (current.length + accepted.length >= MAX_PHOTOS_PER_ITEM) {
        errors.push(`You can add up to ${MAX_PHOTOS_PER_ITEM} photos per item.`)
        break
      }
      const error = validateImageFile(file)
      if (error) {
        errors.push(error)
        continue
      }
      counter.current += 1
      accepted.push({ id: `photo-${counter.current}`, name: file.name, size: file.size, url: URL.createObjectURL(file) })
    }

    if (accepted.length) {
      const next = { ...photosRef.current, [itemId]: [...current, ...accepted] }
      photosRef.current = next
      setPhotos(next)
    }
    return errors.length ? errors.join(' ') : null
  }, [])

  const removePhoto = useCallback((itemId: string, photoId: string) => {
    const current = photosRef.current[itemId] ?? []
    const target = current.find((p) => p.id === photoId)
    if (target) URL.revokeObjectURL(target.url)
    const next = { ...photosRef.current, [itemId]: current.filter((p) => p.id !== photoId) }
    photosRef.current = next
    setPhotos(next)
  }, [])

  const clearAll = useCallback(() => {
    Object.values(photosRef.current)
      .flat()
      .forEach((photo) => URL.revokeObjectURL(photo.url))
    photosRef.current = {}
    setPhotos({})
  }, [])

  return { photos, addPhotos, removePhoto, clearAll }
}
