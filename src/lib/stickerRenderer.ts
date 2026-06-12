export const CANVAS_SIZE = 1024
export const ROTATION_DEGREES = 11.25
export const ROTATION_RADIANS = (ROTATION_DEGREES * Math.PI) / 180
export const TEXT_COLOR = '#4e649a'
export const DEFAULT_MARGIN_MODE: MarginMode = 'trimmed'

export type MarginMode = 'trimmed' | 'original'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

export interface ImagePlacement {
  source: Rect
  destination: Rect
  scale: number
}

export interface TextPlacement {
  center: Point
  maxWidth: number
  maxHeight: number
  maxFontSize: number
}

export interface TextMeasurement {
  width: number
  height: number
}

const FULL_SOURCE: Rect = {
  x: 0,
  y: 0,
  width: 1667,
  height: 1250,
}

export const TRIMMED_SOURCE: Rect = {
  x: 97,
  y: 144,
  width: 1490,
  height: 1017,
}

const TEXT_SOURCE_CENTER: Point = {
  x: 1250,
  y: 455,
}

const TEXT_SOURCE_MAX_WIDTH = 540
const TEXT_SOURCE_MAX_HEIGHT = 230
const TEXT_SOURCE_MAX_FONT_SIZE = 200
const FONT_STACK = '"SN Pro", system-ui, sans-serif'

export function getImagePlacement(mode: MarginMode): ImagePlacement {
  const source = mode === 'trimmed' ? TRIMMED_SOURCE : FULL_SOURCE
  const fitScale = Math.min(
    CANVAS_SIZE / source.width,
    CANVAS_SIZE / source.height,
  )
  const scale = mode === 'original' ? Math.min(fitScale, 1) : fitScale
  const width = source.width * scale
  const height = source.height * scale

  return {
    source,
    scale,
    destination: {
      x: (CANVAS_SIZE - width) / 2,
      y: (CANVAS_SIZE - height) / 2,
      width,
      height,
    },
  }
}

export function mapSourcePoint(
  point: Point,
  placement: ImagePlacement,
): Point {
  return {
    x:
      placement.destination.x +
      (point.x - placement.source.x) * placement.scale,
    y:
      placement.destination.y +
      (point.y - placement.source.y) * placement.scale,
  }
}

export function getTextPlacement(mode: MarginMode): TextPlacement {
  const imagePlacement = getImagePlacement(mode)

  return {
    center: mapSourcePoint(TEXT_SOURCE_CENTER, imagePlacement),
    maxWidth: TEXT_SOURCE_MAX_WIDTH * imagePlacement.scale,
    maxHeight: TEXT_SOURCE_MAX_HEIGHT * imagePlacement.scale,
    maxFontSize: TEXT_SOURCE_MAX_FONT_SIZE * imagePlacement.scale,
  }
}

export function getRotatedBounds(
  measurement: TextMeasurement,
  angleRadians = ROTATION_RADIANS,
): TextMeasurement {
  const cos = Math.abs(Math.cos(angleRadians))
  const sin = Math.abs(Math.sin(angleRadians))

  return {
    width: measurement.width * cos + measurement.height * sin,
    height: measurement.width * sin + measurement.height * cos,
  }
}

export function fitFontSize(
  measure: (fontSize: number) => TextMeasurement,
  maxFontSize: number,
  maxWidth: number,
  maxHeight: number,
): number {
  const fits = (fontSize: number) => {
    const bounds = getRotatedBounds(measure(fontSize))
    return bounds.width <= maxWidth && bounds.height <= maxHeight
  }

  if (fits(maxFontSize)) {
    return maxFontSize
  }

  let lower = 0.01
  let upper = maxFontSize

  for (let index = 0; index < 24; index += 1) {
    const candidate = (lower + upper) / 2
    if (fits(candidate)) {
      lower = candidate
    } else {
      upper = candidate
    }
  }

  return lower
}

export function buildDisplayText(value: string, includeHash: boolean): string {
  if (value.length === 0) {
    return ''
  }

  return includeHash ? `#${value}` : value
}

export function createDownloadFilename(displayText: string): string {
  const printableText = Array.from(displayText)
    .filter((character) => character.charCodeAt(0) >= 32)
    .join('')
  const safeText = printableText
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.\s-]+|[.\s-]+$/g, '')
    .slice(0, 80)

  return safeText.length > 0
    ? `mafuyu-gathering-${safeText}.png`
    : 'mafuyu-gathering-sticker.png'
}

function measureCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  fontSize: number,
): TextMeasurement {
  context.font = `700 ${fontSize}px ${FONT_STACK}`
  const metrics = context.measureText(text)
  const measuredWidth =
    metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight
  const measuredHeight =
    metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent

  return {
    width: Math.max(metrics.width, measuredWidth || 0),
    height: measuredHeight || fontSize,
  }
}

export function renderSticker(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  displayText: string,
  mode: MarginMode,
): void {
  const imagePlacement = getImagePlacement(mode)

  context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    image,
    imagePlacement.source.x,
    imagePlacement.source.y,
    imagePlacement.source.width,
    imagePlacement.source.height,
    imagePlacement.destination.x,
    imagePlacement.destination.y,
    imagePlacement.destination.width,
    imagePlacement.destination.height,
  )

  if (displayText.length === 0) {
    return
  }

  const textPlacement = getTextPlacement(mode)
  const fontSize = fitFontSize(
    (candidate) => measureCanvasText(context, displayText, candidate),
    textPlacement.maxFontSize,
    textPlacement.maxWidth,
    textPlacement.maxHeight,
  )
  const metrics = (() => {
    context.font = `700 ${fontSize}px ${FONT_STACK}`
    return context.measureText(displayText)
  })()
  const baselineOffset =
    (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2

  context.save()
  context.translate(textPlacement.center.x, textPlacement.center.y)
  context.rotate(ROTATION_RADIANS)
  context.fillStyle = TEXT_COLOR
  context.font = `700 ${fontSize}px ${FONT_STACK}`
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  context.fillText(displayText, 0, baselineOffset)
  context.restore()
}
