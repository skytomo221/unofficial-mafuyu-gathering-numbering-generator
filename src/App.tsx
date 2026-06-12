import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded'
import ImageRoundedIcon from '@mui/icons-material/ImageRounded'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import stickerUrl from './assets/sticker.png'
import {
  CANVAS_SIZE,
  DEFAULT_MARGIN_MODE,
  buildDisplayText,
  createDownloadFilename,
  renderSticker,
  type MarginMode,
} from './lib/stickerRenderer'
import './App.css'

type ResourceStatus = 'loading' | 'ready' | 'error'

const FONT_LOAD_SPEC = '700 160px "SN Pro"'
const FONT_SAMPLE = '#0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('ステッカー画像を読み込めませんでした。'))
    image.src = source
  })
}

function createPngBlob(dataUrl: string): Blob {
  const encodedData = dataUrl.slice(dataUrl.indexOf(',') + 1)
  const binaryData = window.atob(encodedData)
  const bytes = new Uint8Array(binaryData.length)

  for (let index = 0; index < binaryData.length; index += 1) {
    bytes[index] = binaryData.charCodeAt(index)
  }

  return new Blob([bytes], { type: 'image/png' })
}

function createPngFile(dataUrl: string, filename: string): File {
  return new File([createPngBlob(dataUrl)], filename, { type: 'image/png' })
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [value, setValue] = useState('12')
  const [includeHash, setIncludeHash] = useState(true)
  const [marginMode, setMarginMode] =
    useState<MarginMode>(DEFAULT_MARGIN_MODE)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [resourceStatus, setResourceStatus] =
    useState<ResourceStatus>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null)
  const [copySucceeded, setCopySucceeded] = useState(false)

  const displayText = useMemo(
    () => buildDisplayText(value, includeHash),
    [includeHash, value],
  )

  useEffect(() => {
    let isActive = true

    const prepareResources = async () => {
      try {
        const [loadedImage, loadedFonts] = await Promise.all([
          loadImage(stickerUrl),
          document.fonts.load(FONT_LOAD_SPEC, FONT_SAMPLE),
        ])
        await document.fonts.ready

        if (loadedFonts.length === 0) {
          throw new Error(
            'SN Proを読み込めませんでした。インターネット接続を確認してください。',
          )
        }

        if (isActive) {
          setImage(loadedImage)
          setResourceStatus('ready')
          setErrorMessage(null)
        }
      } catch (error) {
        if (isActive) {
          setResourceStatus('error')
          setErrorMessage(
            error instanceof Error
              ? error.message
              : '画像生成の準備中にエラーが発生しました。',
          )
        }
      }
    }

    void prepareResources()

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    if (resourceStatus !== 'ready' || image === null) {
      return
    }

    const frameId = window.requestAnimationFrame(() => {
      const context = canvasRef.current?.getContext('2d')
      if (!context) {
        setErrorMessage('Canvasを利用できないブラウザです。')
        return
      }

      try {
        renderSticker(context, image, displayText, marginMode)
        setPreviewDataUrl(canvasRef.current?.toDataURL('image/png') ?? null)
        setErrorMessage(null)
      } catch {
        setPreviewDataUrl(null)
        setErrorMessage('プレビューの生成に失敗しました。')
      }
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [displayText, image, marginMode, resourceStatus])

  const handleDownload = () => {
    const canvas = canvasRef.current
    if (!canvas || !image || resourceStatus !== 'ready') {
      return
    }

    const context = canvas.getContext('2d')
    if (!context) {
      setErrorMessage('Canvasを利用できないブラウザです。')
      return
    }

    renderSticker(context, image, displayText, marginMode)
    canvas.toBlob((blob) => {
      if (!blob) {
        setErrorMessage('PNG画像の生成に失敗しました。')
        return
      }

      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = createDownloadFilename(displayText)
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
    }, 'image/png')
  }

  const handleCopy = async () => {
    if (!previewDataUrl) {
      return
    }

    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      setErrorMessage(
        'このブラウザでは画像コピーを利用できません。PNGをダウンロードしてください。',
      )
      return
    }

    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': createPngBlob(previewDataUrl),
        }),
      ])
      setCopySucceeded(true)
      setErrorMessage(null)
      window.setTimeout(() => setCopySucceeded(false), 1600)
    } catch {
      setErrorMessage(
        '画像をコピーできませんでした。ブラウザのクリップボード権限を確認してください。',
      )
    }
  }

  const handlePreviewDragStart = (event: DragEvent<HTMLImageElement>) => {
    if (!previewDataUrl) {
      event.preventDefault()
      return
    }

    try {
      const filename = createDownloadFilename(displayText)
      const file = createPngFile(previewDataUrl, filename)
      const { dataTransfer } = event

      dataTransfer.effectAllowed = 'copy'
      dataTransfer.setData(
        'DownloadURL',
        `image/png:${filename}:${previewDataUrl}`,
      )

      try {
        dataTransfer.items.add(file)
      } catch {
        // The native image drag data remains available if File items are rejected.
      }
    } catch {
      event.preventDefault()
      setErrorMessage('ドラッグ用PNG画像の生成に失敗しました。')
    }
  }

  return (
    <Box component="main" className="app-shell">
      <Container maxWidth="lg">
        <Stack className="page-heading" spacing={1.5}>
          <Typography component="h1" variant="h3">
            非公式真冬ちゃん集会
            <Box component="span" className="heading-break">
              ナンバリング画像ジェネレーター
            </Box>
          </Typography>
          <Typography color="text.secondary">
            回数や好きな文字を入力して、ステッカー画像を作成できます。
            画像処理はすべてブラウザ内で行われます。
          </Typography>
        </Stack>

        <Box className="generator-layout">
          <Paper className="settings-panel">
            <Stack spacing={3}>
              <Box>
                <Typography component="h2" variant="h5" gutterBottom>
                  ナンバリング設定
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  入力内容は右上の白い帯に表示されます。
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="表示する文字"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="12"
                helperText={`プレビュー: ${displayText || '文字なし'}`}
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={includeHash}
                    onChange={(event) => setIncludeHash(event.target.checked)}
                  />
                }
                label="先頭に # を付ける"
              />

              <Box>
                <Typography
                  id="margin-mode-label"
                  variant="subtitle2"
                  gutterBottom
                >
                  画像の余白
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  fullWidth
                  color="primary"
                  value={marginMode}
                  aria-labelledby="margin-mode-label"
                  onChange={(_, nextMode: MarginMode | null) => {
                    if (nextMode) {
                      setMarginMode(nextMode)
                    }
                  }}
                >
                  <ToggleButton value="trimmed">余白なし</ToggleButton>
                  <ToggleButton value="original">余白あり</ToggleButton>
                </ToggleButtonGroup>
                <Typography
                  className="mode-description"
                  variant="caption"
                  color="text.secondary"
                >
                  {marginMode === 'trimmed'
                    ? '透明部分を除き、ステッカーを枠内へ大きく表示します。'
                    : '元画像の透明部分を含めて、全体を枠内へ収めます。'}
                </Typography>
              </Box>

              <Alert severity="info" icon={<ImageRoundedIcon />}>
                出力画像は背景が透明な1024 × 1024 PNGです。
              </Alert>

              {errorMessage && <Alert severity="error">{errorMessage}</Alert>}

              <Button
                size="large"
                variant="outlined"
                startIcon={<ContentCopyRoundedIcon />}
                disabled={!previewDataUrl}
                onClick={() => void handleCopy()}
              >
                {copySucceeded ? 'コピーしました' : '画像をコピー'}
              </Button>

              <Button
                size="large"
                variant="contained"
                startIcon={<DownloadRoundedIcon />}
                disabled={resourceStatus !== 'ready'}
                onClick={handleDownload}
              >
                PNGをダウンロード
              </Button>
            </Stack>
          </Paper>

          <Paper className="preview-panel">
            <Stack
              direction="row"
              spacing={2}
              sx={{ alignItems: 'center', justifyContent: 'space-between' }}
            >
              <Box>
                <Typography component="h2" variant="h5">
                  プレビュー
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ダウンロード画像と同じ比率で表示しています。
                </Typography>
              </Box>
              <Chip label="1024 × 1024" variant="outlined" />
            </Stack>

            <Box className="canvas-frame">
              <canvas
                ref={canvasRef}
                className="render-canvas"
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                aria-hidden="true"
              />
              {previewDataUrl && (
                <img
                  className="preview-image"
                  src={previewDataUrl}
                  alt={`${displayText || '文字なし'}のステッカープレビュー`}
                  draggable
                  onDragStart={handlePreviewDragStart}
                  aria-describedby="preview-drag-hint"
                />
              )}
              {resourceStatus === 'loading' && (
                <Stack
                  className="preview-loading"
                  spacing={1.5}
                  sx={{ alignItems: 'center', justifyContent: 'center' }}
                >
                  <CircularProgress size={32} />
                  <Typography variant="body2" color="text.secondary">
                    画像とフォントを読み込んでいます
                  </Typography>
                </Stack>
              )}
            </Box>
            <Typography
              id="preview-drag-hint"
              className="drag-hint"
              variant="caption"
              color="text.secondary"
            >
              画像をドラッグ＆ドロップできます。貼り付ける場合は「画像をコピー」を使用してください。
            </Typography>
          </Paper>
        </Box>

        <Typography
          component="footer"
          className="page-footer"
          variant="caption"
          color="text.secondary"
        >
          このサイトはVRChatグループ「非公式真冬ちゃん集会」のための非公式ツールです。
        </Typography>
      </Container>
    </Box>
  )
}

export default App
