import { useEffect, useRef, useState } from 'react'
import { Box, Minus, Plus, RotateCcw, Rotate3D, Pause, Maximize, Minimize } from 'lucide-react'
import type { Bike } from '../catalog/sample'
import type { mountScene } from './scene'

export function Viewer({ bike }: { bike: Bike }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [scene, setScene] = useState<ReturnType<typeof mountScene>>()
  const [error, setError] = useState(false)
  const [spin, setSpin] = useState(false)
  const [wide, setWide] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const surface = canvas.current!
    let active = true
    let view: ReturnType<typeof mountScene> | undefined
    const fail = () => {
      if (!active) return
      setSpin(false)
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
            view = mountScene(surface, () => setSpin(false))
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
    scene?.spin(spin)
  }, [scene, spin])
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
  function reset() {
    setSpin(false)
    scene?.reset()
  }
  return (
    <div className="bike-view" ref={host}>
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
            setSpin(false)
            scene?.turn(
              key === 'ArrowLeft' ? -0.23 : key === 'ArrowRight' ? 0.23 : 0,
              key === 'ArrowDown' ? -0.16 : key === 'ArrowUp' ? 0.16 : 0,
            )
          } else if (['-', '+', '='].includes(key)) scene?.zoom(key !== '-')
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
            <button title="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => scene?.zoom(false)}>
              <Minus />
            </button>
            <button title="Phóng to" aria-label="Phóng to" onClick={() => scene?.zoom(true)}>
              <Plus />
            </button>
            <button
              title={spin ? 'Dừng xoay' : 'Tự xoay'}
              aria-label="Tự xoay"
              aria-pressed={spin}
              onClick={() => setSpin(!spin)}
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
