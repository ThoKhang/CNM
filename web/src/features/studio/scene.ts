import {
  Scene,
  WebGLRenderer,
  PerspectiveCamera,
  HemisphereLight,
  DirectionalLight,
  Mesh,
  PlaneGeometry,
  MeshBasicMaterial,
  CanvasTexture,
  Vector3,
  Group,
  PMREMGenerator,
  SRGBColorSpace,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { makeBicycle, halfWheelbase } from './bicycle'
import type { Bike } from '../catalog/sample'

function floorShadow() {
  const mask = document.createElement('canvas')
  mask.width = 256
  mask.height = 128
  const c = mask.getContext('2d')!
  c.scale(1, 0.5)
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, '#13203287')
  g.addColorStop(0.55, '#13203237')
  g.addColorStop(1, '#13203200')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
  const map = new CanvasTexture(mask)
  map.colorSpace = SRGBColorSpace
  const plane = new PlaneGeometry(1, 1)
  const floor = new Group()
  const ink = new MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  for (const x of [0, -1, 1]) {
    const shade = new Mesh(plane, ink)
    shade.rotation.x = -Math.PI / 2
    shade.scale.set(x ? 470 : 2230, x ? 105 : 620, 1)
    floor.add(shade)
  }
  return {
    floor,
    dispose() {
      map.dispose()
      plane.dispose()
      ink.dispose()
    },
  }
}

function release(group?: Group) {
  group?.removeFromParent()
  group?.children.forEach((mesh) => {
    if (mesh instanceof Mesh) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  })
}

export function mountScene(canvas: HTMLCanvasElement, onDrag: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new Scene()
  const camera = new PerspectiveCamera(26, 1, 10, 50000)
  const controls = new OrbitControls(camera, canvas)
  controls.minPolarAngle = 0.035
  controls.maxPolarAngle = Math.PI - 0.035
  controls.rotateSpeed = 0.7
  controls.zoomSpeed = 0.85
  controls.maxTargetRadius = 820
  controls.autoRotateSpeed = 1.55
  const room = new RoomEnvironment()
  const light = new PMREMGenerator(renderer)
  const env = light.fromScene(room, 0.045)
  room.dispose()
  light.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = 0.67
  const key = new DirectionalLight('#fff8ed', 1.55)
  key.position.set(2, 4, 3)
  const rim = new DirectionalLight('#e4eeff', 2.2)
  rim.position.set(-2, 2, -4)
  const shadow = floorShadow()
  scene.add(new HemisphereLight('#ffffff', '#b3c2d9', 0.85), key, rim, shadow.floor)
  let model: Group | undefined
  let distance = 3200
  const center = new Vector3(0, 492, 0)
  controls.cursor.copy(center)
  function render() {
    renderer.render(scene, camera)
  }
  const initialYaw = Math.atan(0.39)
  const initialPitch = Math.atan(0.14 / Math.hypot(0.39, 1))
  let transition: { start: number; apply: (progress: number) => void } | undefined
  function stopTransition() {
    transition = undefined
  }
  function reset() {
    stopTransition()
    controls.target.copy(center)
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - initialPitch, initialYaw).add(center)
    const rotating = controls.autoRotate
    controls.autoRotate = false
    controls.update()
    controls.autoRotate = rotating
    render()
  }
  // Orbit along the shorter arc and restore the full frame even after panning or zooming.
  function setView(yaw: number, pitch: number) {
    controls.autoRotate = false
    const fromYaw = controls.getAzimuthalAngle()
    const delta = Math.atan2(Math.sin(yaw - fromYaw), Math.cos(yaw - fromYaw))
    const fromPolar = controls.getPolarAngle()
    const fromTarget = controls.target.clone()
    const ratio = camera.position.distanceTo(fromTarget) / distance
    function apply(progress: number) {
      controls.target.lerpVectors(fromTarget, center, progress)
      camera.position
        .setFromSphericalCoords(
          distance * (ratio + (1 - ratio) * progress),
          fromPolar + (Math.PI / 2 - pitch - fromPolar) * progress,
          fromYaw + delta * progress,
        )
        .add(controls.target)
      controls.update()
    }
    stopTransition()
    if (!visible || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply(1)
      return
    }
    transition = { start: performance.now(), apply }
    animate()
  }
  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const ratio = camera.position.distanceTo(controls.target) / distance
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    distance = Math.max(1370, 2080 / camera.aspect) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    controls.minDistance = distance * 0.34
    controls.maxDistance = distance * 1.55
    camera.position
      .sub(controls.target)
      .setLength(distance * ratio)
      .add(controls.target)
    controls.update()
    render()
  }
  controls.addEventListener('change', render)
  controls.addEventListener('start', stopTransition)
  controls.addEventListener('start', onDrag)
  reset()
  fit()
  const size = new ResizeObserver(fit)
  size.observe(canvas)

  let visible = false
  let frame = 0,
    last = 0
  function tick(time: number) {
    const dt = Math.min(0.05, (time - last) / 1000)
    last = time
    if (transition) {
      const progress = Math.min(1, Math.max(0, (time - transition.start) / 620))
      transition.apply(1 - (1 - progress) ** 3)
      if (progress === 1) stopTransition()
    } else if (controls.autoRotate) {
      controls.update(dt)
    }
    if (transition || controls.autoRotate) frame = requestAnimationFrame(tick)
  }
  function animate() {
    cancelAnimationFrame(frame)
    if (visible && (transition || controls.autoRotate) && !document.hidden)
      frame = requestAnimationFrame(tick)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    animate()
  })
  observer.observe(canvas)
  document.addEventListener('visibilitychange', animate)
  // Keep vertical scrolling available until the user engages an inline viewer.
  const passiveWheel = (event: WheelEvent) => {
    if (!document.fullscreenElement && document.activeElement !== canvas) event.stopImmediatePropagation()
  }
  canvas.addEventListener('wheel', passiveWheel, { capture: true, passive: true })
  return {
    select(bike: Bike) {
      const switching = Boolean(model)
      release(model)
      model = makeBicycle(bike)
      scene.add(model)
      const x = halfWheelbase(bike)
      shadow.floor.children[1].position.x = -x
      shadow.floor.children[2].position.x = x
      reset()
      // Reuse the render loop. Any manual input takes over at the current angle.
      if (
        switching &&
        visible &&
        !controls.autoRotate &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        controls.rotateLeft(-0.36)
        setView(initialYaw, initialPitch)
      }
    },
    spin(on: boolean) {
      if (on) stopTransition()
      controls.autoRotate = on
      animate()
    },
    zoom(closer: boolean) {
      stopTransition()
      if (closer) controls.dollyIn(0.82)
      else controls.dollyOut(0.82)
    },
    turn(dx: number, dy: number) {
      stopTransition()
      controls.rotateLeft(dx)
      controls.rotateUp(dy)
    },
    reset,
    setView,
    dispose() {
      document.removeEventListener('visibilitychange', animate)
      canvas.removeEventListener('wheel', passiveWheel, true)
      cancelAnimationFrame(frame)
      size.disconnect()
      observer.disconnect()
      controls.removeEventListener('start', stopTransition)
      controls.removeEventListener('start', onDrag)
      controls.removeEventListener('change', render)
      controls.dispose()
      release(model)
      shadow.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}
