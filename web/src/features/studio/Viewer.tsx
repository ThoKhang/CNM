import { useEffect, useRef, useState } from 'react'
import { Box, Minus, Plus, RotateCcw, Rotate3D, Pause, Maximize, Minimize, Mouse } from 'lucide-react'
import type { Bike } from '../catalog/sample'
import type { mountScene } from './scene'

const angles = [
  { label: 'Nhìn ngang', yaw: 0, pitch: 0 },
  { label: 'Góc chéo', yaw: Math.PI / 4, pitch: 0.16 },
  { label: 'Chính diện', yaw: Math.PI / 2, pitch: 0.09 },
]

type ViewMode = 'manual' | 'scroll' | 'spin' | (typeof angles)[number]

type ViewerProps = {
  bike: Bike
  presets?: boolean
  scrollMotion?: boolean
}

export function Viewer({ bike, presets = false, scrollMotion = false }: ViewerProps) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [scene, setScene] = useState<ReturnType<typeof mountScene>>()
  const [error, setError] = useState(false)
  const [mode, setMode] = useState<ViewMode>(scrollMotion ? 'scroll' : 'manual')
  const [allowMotion, setAllowMotion] = useState(false)
  const [wide, setWide] = useState(false)
  const [retry, setRetry] = useState(0)
  const canFollow = scrollMotion && allowMotion && !wide
  const following = canFollow && mode === 'scroll'
  const spin = mode === 'spin'
  const angle = typeof mode === 'object' ? mode : null
  useEffect(() => {
    if (!scrollMotion) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setAllowMotion(!reduced.matches)
    sync()
    reduced.addEventListener('change', sync)
    return () => reduced.removeEventListener('change', sync)
  }, [scrollMotion])
  useEffect(() => {
    const surface = canvas.current!
    let active = true
    let view: ReturnType<typeof mountScene> | undefined
    const fail = () => {
      if (!active) return
      setMode((current) => current === 'spin' ? 'manual' : current)
      setScene(undefined)
      setError(true)
      view?.dispose()
      view = undefined
    }
    surface.addEventListener('webglcontextlost', fail)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || !active) return
        observer.disconnect()
        import('./scene')
          .then(({ mountScene }) => {
            if (!active) return
            view = mountScene(surface, () => setMode('manual'))
            setScene(view)
          })
          .catch(fail)
      },
      { rootMargin: '240px' },
    )
    observer.observe(surface)
    return () => {
      active = false
      surface.removeEventListener('webglcontextlost', fail)
      observer.disconnect()
      view?.dispose()
    }
  }, [retry])
  useEffect(() => {
    scene?.select(bike)
  }, [scene, bike])
  useEffect(() => {
    scene?.followScroll(following)
  }, [scene, following])
  useEffect(() => {
    scene?.spin(spin)
  }, [scene, spin])
  // Keep the selected angle when comparing models in the showroom.
  useEffect(() => {
    if (angle) scene?.setView(angle.yaw, angle.pitch)
  }, [scene, bike, angle])
  useEffect(() => {
    const element = host.current!
    const sync = () => setWide(document.fullscreenElement === element)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  async function toggleFullscreen() {
    try {
      if (wide) await document.exitFullscreen()
      else await host.current?.requestFullscreen()
    } catch {
      // Embedded browsers may reject the request. Keep the inline controls usable.
      setWide(document.fullscreenElement === host.current)
    }
  }
  function zoom(closer: boolean) {
    if (!spin) setMode('manual')
    scene?.zoom(closer)
  }
  function reset() {
    setMode('manual')
    scene?.reset()
  }
  return (
    <div className="bike-view" ref={host}>
      {presets && scene && !error && (
        <div className="viewer-angles" role="group" aria-label="Góc nhìn xe">
          {canFollow && (
            <button
              className="viewer-scroll"
              aria-label="Xoay theo cuộn"
              aria-pressed={following}
              title={following ? 'Dừng xoay theo cuộn' : 'Bật xoay theo cuộn'}
              onClick={() => setMode(following ? 'manual' : 'scroll')}
            >
              <Mouse size={16} aria-hidden="true" />
              Theo cuộn
            </button>
          )}
          {angles.map((view) => (
            <button
              key={view.label}
              aria-pressed={angle === view}
              onClick={() => setMode(view)}
            >
              {view.label}
            </button>
          ))}
        </div>
      )}
      <canvas
        key={retry}
        ref={canvas}
        aria-label={'Mô hình 3D ' + bike.name + '. Dùng phím mũi tên để xoay, cộng và trừ để thu phóng.'}
        tabIndex={scene && !error ? 0 : -1}
        hidden={error}
        onPointerDown={(e) => e.currentTarget.focus({ preventScroll: true })}
        onKeyDown={(e) => {
          const key = e.key
          if (key.startsWith('Arrow')) {
            setMode('manual')
            scene?.turn(
              key === 'ArrowLeft' ? -0.23 : key === 'ArrowRight' ? 0.23 : 0,
              key === 'ArrowDown' ? -0.16 : key === 'ArrowUp' ? 0.16 : 0,
            )
          } else if (['-', '+', '='].includes(key)) zoom(key !== '-')
          else if (key === 'Home') reset()
          else return
          e.preventDefault()
        }}
      />
      {!scene && !error && (
        <span className="viewer-loading" role="status">
          <Box />
          Đang dựng mô hình…
        </span>
      )}
      {error ? (
        <div className="viewer-fallback">
          <img alt={bike.name} src={'/images/' + bike.image + '.jpg'} />
          <p role="status">Chưa mở được 3D. Kiểm tra WebGL trên trình duyệt.</p>
          <button
            className="link"
            onClick={() => {
              setError(false)
              setRetry((i) => i + 1)
            }}
          >
            Thử lại
          </button>
        </div>
      ) : (
        scene && (
          <div className="viewer-tools" role="group" aria-label="Điều khiển mô hình">
            <button title="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => zoom(false)}>
              <Minus />
            </button>
            <button title="Phóng to" aria-label="Phóng to" onClick={() => zoom(true)}>
              <Plus />
            </button>
            <button
              title={spin ? 'Dừng xoay' : 'Tự xoay'}
              aria-label="Tự xoay"
              aria-pressed={spin}
              onClick={() => setMode(spin ? 'manual' : 'spin')}
            >
              {spin ? <Pause /> : <Rotate3D />}
            </button>
            <button title="Góc nhìn ban đầu" aria-label="Góc nhìn ban đầu" onClick={reset}>
              <RotateCcw />
            </button>
            {document.fullscreenEnabled && (
              <button
                title={wide ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
                aria-label="Toàn màn hình"
                aria-pressed={wide}
                onClick={toggleFullscreen}
              >
                {wide ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
        )
      )}
    </div>
  )
}
