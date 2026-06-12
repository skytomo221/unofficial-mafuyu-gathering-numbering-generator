import { describe, expect, it } from 'vitest'
import {
  CANVAS_SIZE,
  DEFAULT_MARGIN_MODE,
  ROTATION_DEGREES,
  buildDisplayText,
  createDownloadFilename,
  fitFontSize,
  getImagePlacement,
  getRotatedBounds,
  getTextPlacement,
} from './stickerRenderer'

describe('image placement', () => {
  it('uses the trimmed image as the default mode', () => {
    expect(DEFAULT_MARGIN_MODE).toBe('trimmed')

    const placement = getImagePlacement(DEFAULT_MARGIN_MODE)
    expect(placement.source).toEqual({
      x: 97,
      y: 144,
      width: 1490,
      height: 1017,
    })
    expect(placement.destination.x).toBeCloseTo(0)
    expect(placement.destination.width).toBeCloseTo(CANVAS_SIZE)
    expect(placement.destination.y).toBeGreaterThan(0)
  })

  it('fits the complete source image inside the canvas with transparent space', () => {
    const placement = getImagePlacement('original')

    expect(placement.source).toEqual({
      x: 0,
      y: 0,
      width: 1667,
      height: 1250,
    })
    expect(placement.destination.width).toBeCloseTo(CANVAS_SIZE)
    expect(placement.destination.height).toBeCloseTo(767.85, 1)
    expect(placement.destination.y).toBeCloseTo(128.08, 1)
  })

  it('maps the text center through each image transformation', () => {
    const trimmedText = getTextPlacement('trimmed')
    const originalText = getTextPlacement('original')

    expect(trimmedText.center.x).toBeCloseTo(792.4, 1)
    expect(trimmedText.center.y).toBeCloseTo(376.27, 1)
    expect(originalText.center.x).toBeCloseTo(767.85, 1)
    expect(originalText.center.y).toBeCloseTo(407.57, 1)
  })
})

describe('numbering text', () => {
  it('adds the hash only when enabled and the input is not empty', () => {
    expect(buildDisplayText('12', true)).toBe('#12')
    expect(buildDisplayText('12', false)).toBe('12')
    expect(buildDisplayText('', true)).toBe('')
  })

  it('uses a clockwise 11.25 degree rotation', () => {
    expect(ROTATION_DEGREES).toBe(11.25)

    const bounds = getRotatedBounds({ width: 200, height: 100 })
    expect(bounds.width).toBeGreaterThan(200)
    expect(bounds.height).toBeGreaterThan(100)
  })

  it('shrinks long text until its rotated bounds fit', () => {
    const fontSize = fitFontSize(
      (size) => ({ width: size * 8, height: size }),
      200,
      540,
      230,
    )
    const bounds = getRotatedBounds({
      width: fontSize * 8,
      height: fontSize,
    })

    expect(fontSize).toBeLessThan(200)
    expect(bounds.width).toBeLessThanOrEqual(540.001)
    expect(bounds.height).toBeLessThanOrEqual(230.001)
  })
})

describe('download filename', () => {
  it('sanitizes characters that are not valid in common file systems', () => {
    expect(createDownloadFilename('#12 / test')).toBe(
      'mafuyu-gathering-#12-test.png',
    )
  })

  it('uses a stable fallback for empty text', () => {
    expect(createDownloadFilename('')).toBe('mafuyu-gathering-sticker.png')
  })
})
