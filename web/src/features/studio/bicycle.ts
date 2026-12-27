import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Bike } from '../catalog/sample'

type Point = [number, number, number]
const tau = Math.PI * 2
const point = (p: Point) => new Vector3(...p)

export function halfWheelbase(bike: Bike) {
  return bike.id === 'ridge-x3' ? 582 : bike.id === 'city-s1' ? 550 : 510
}

// Reference dimensions in mm. The x axis goes from the rear axle to the front.
export function makeBicycle(bike: Bike) {
  const road = bike.id === 'aero-r1'
  const trail = bike.id === 'ridge-x3'
  const city = bike.id === 'city-s1'
  const gravel = bike.id === 'terra-g2'
  const frame = bike.swatch
  const rubber = '#141519'
  const dark = '#24272d'
  const alloy = '#9ca2a8'
  const graphite = '#474b51'
  const grip = city ? '#85432a' : '#181a1f'
  const radius = city ? 328 : trail ? 366 : 348
  const axle = halfWheelbase(bike)
  const crankX = -axle + (city ? 445 : trail ? 450 : 410)
  const crankY = trail ? 330 : 277
  const rear: Point = [-axle, radius, 0]
  const front: Point = [axle, radius, 0]
  const crank: Point = [crankX, crankY, 0]
  const seat: Point = [crankX - 135, trail ? 712 : 768, 0]
  const crown: Point = [axle - (trail ? 187 : 130), trail ? 799 : 719, 0]
  const head: Point = [crown[0] - 50, crown[1] + (trail ? 120 : 149), 0]
  const stem: Point = [head[0] - 15, head[1] + 45, 0]

  // Bake transforms and batch by finish so spokes, links and tread share draw calls.
  const batches = new Map<string, BufferGeometry[]>()
  function add(geo: BufferGeometry, color: string, at: Point = [0, 0, 0]) {
    geo.translate(...at)
    if (!batches.has(color)) batches.set(color, [])
    batches.get(color)!.push(geo)
  }
  function oval(at: Point, size: Point, color: string) {
    add(new SphereGeometry(1, 24, 14).scale(...size), color, at)
  }
  function tube(a: Point, b: Point, r: number, color: string, end = r, width = 1, segments = 14) {
    const y = point(b).sub(point(a))
    const length = y.length()
    y.normalize()
    const x = new Vector3(y.y, -y.x, 0)
    if (x.lengthSq() < 0.000001) x.set(1, 0, 0)
    x.normalize()
    const z = new Vector3().crossVectors(x, y)
    const geo = new CylinderGeometry(end, r, length, segments).scale(width, 1, 1)
    geo.applyMatrix4(new Matrix4().makeBasis(x, y, z).setPosition(point(a).lerp(point(b), 0.5)))
    add(geo, color)
  }
  function curve(points: Point[], r: number, color: string) {
    const path = new CatmullRomCurve3(points.map(point))
    add(new TubeGeometry(path, points.length * 6, r, 9), color)
  }
  function ring(at: Point, r: number, t: number, color: string, steps = 80) {
    add(new TorusGeometry(r, t, 12, steps), color, at)
  }
  function circle(cx: number, cy: number, r: number, angle: number, z: number): Point {
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle), z]
  }
  function cog(cx: number, cy: number, z: number, r: number, teeth: number, color: string) {
    ring([cx, cy, z], r, 3.5, color, 56)
    for (let i = 0; i < teeth; i++) {
      const t = (tau * i) / teeth
      add(new BoxGeometry(5, 4, 4).rotateZ(t), color, circle(cx, cy, r + 3, t, z))
    }
    for (let i = 0; i < 5; i++) {
      const t = (tau * i) / 5
      tube([cx, cy, z], circle(cx, cy, r, t, z), 4, color, 2, 2.5)
    }
  }

  for (const x of [-axle, axle]) {
    const wheel: Point = [x, radius, 0]
    const tire = trail ? 29 : road ? 13 : 20
    const rim = radius - tire * 1.7
    const depth = road ? 55 : trail ? 30 : 24
    ring(wheel, radius - tire, tire, rubber, 112)
    // Deep-section rim, flattened sidewalls and a rounded inner edge.
    const profile = [
      [rim, 14],
      [rim - depth + 7, 10],
      [rim - depth, 0],
      [rim - depth + 7, -10],
      [rim, -14],
      [rim, 14],
    ]
    add(
      new LatheGeometry(
        profile.map(([r, z]) => new Vector2(r, z)),
        96,
      ).rotateX(Math.PI / 2),
      city ? alloy : dark,
      wheel,
    )
    if (gravel || bike.id === 'di-hoc-01') ring(wheel, radius - 25, 20, '#b28455', 104)
    if (city) {
      const mudguard = new TorusGeometry(radius + 14, 5, 10, 72, x < 0 ? 3.18 : 2.36)
      mudguard.scale(1, 1, 5.4).rotateZ(x < 0 ? 0.14 : 1.03)
      add(mudguard, frame, wheel)
      for (const side of [-1, 1]) {
        const end = circle(x, radius, radius + 14, Math.PI + 0.12, side * 19)
        tube([x, radius, side * 59], end, 3.2, alloy)
      }
    }
    if (trail || gravel) {
      for (let i = 0; i < 76; i++) {
        const a = (tau * i) / 76
        const t = trail ? 13 : 6
        add(
          new BoxGeometry(t, t, trail ? 37 : 22).rotateZ(a).rotateY((i % 2 ? 1 : -1) * 0.12),
          rubber,
          circle(x, radius, radius - t * 0.28, a, 0),
        )
      }
    }
    tube([x, radius, -66], [x, radius, 66], 13, graphite)
    for (const side of [-1, 1]) {
      const z = side * (x < 0 ? 25 : 34)
      ring([x, radius, z], 20, 4, graphite, 32)
      const count = road ? 12 : 16
      for (let k = 0; k < count; k++) {
        const a = (tau * (k + (side > 0 ? 0.5 : 0))) / count
        tube(
          circle(x, radius, 20, a + (k % 2 ? 0.5 : -0.5), z),
          circle(x, radius, rim - depth + 2, a, 0),
          1.24,
          city ? alloy : dark,
          1.08,
          1,
          5,
        )
      }
      tube([x, radius, side * 57], [x, radius, side * 76], 9, alloy)
    }
    tube(
      [x, 2 * radius - tire * 1.7 - depth + 4, 0],
      [x, 2 * radius - tire * 1.7 - depth - 18, 0],
      2.7,
      dark,
    )
    // Brake rotor is on the opposite side to the cassette.
    ring([x, radius, -43], 77, 5, alloy, 64)
    ring([x, radius, -43], 68, 3, alloy, 64)
    for (let k = 0; k < 12; k++) {
      const a = (tau * k) / 12
      tube(circle(x, radius, 18, a, -43), circle(x, radius, 75, a + 0.22, -43), 2.2, alloy, 2.5, 1.7, 6)
    }
    oval([x - 34, radius + 66, -44], [27, 19, 13], dark)
  }

  // Main triangle and steerer.
  tube(crank, seat, road ? 28 : 20, frame, 19, road ? 1.25 : 1)
  if (city) {
    curve(
      [
        seat,
        [crankX - 92, 621, 0],
        [crankX + 4, 427, 0],
        [crankX + 120, 407, 0],
        [crown[0] - 75, 621, 0],
        crown,
      ],
      24,
      frame,
    )
    curve([[crankX - 110, 681, 0], [crankX + 7, 515, 0], [122, 534, 0], head], 12, frame)
  } else {
    tube(seat, head, trail ? 22 : 18, frame, road ? 24 : 21, 0.84)
    tube(crank, crown, road ? 32 : 25, frame, road ? 29 : 23, road ? 1.5 : 1.22)
    oval(seat, [27, 20, 20], frame)
    if (road) {
      // Small tonal bands in the downtube finish.
      for (const f of [0.68, 0.705, 0.73]) {
        const line = (t: number): Point => point(crank).lerp(point(crown), t).toArray()
        tube(line(f), line(f + 0.012), 30.8, '#90191c', 30.8, 1.5)
      }
    }
    if (trail) {
      const mount: Point = [crankX - 60, 505, 0]
      const pivot: Point = [104, 826, 0]
      const stop: Point = point(mount).lerp(point(pivot), 0.61).toArray()
      tube(mount, pivot, 15, dark)
      tube(mount, stop, 27, graphite)
      tube(stop, point(mount).lerp(point(pivot), 0.69).toArray(), 28, '#ce9641')
      for (const [x, y] of [mount, pivot]) {
        tube([x, y, -28], [x, y, 28], 22, frame)
        tube([x, y, -30], [x, y, 30], 10, graphite)
      }
    }
    if (gravel) {
      const pack = new BoxGeometry(274, 92, 67).rotateZ(0.15)
      add(pack, '#626348', [-38, 738, 0])
      for (const x of [-134, 54]) {
        add(new BoxGeometry(18, 164, 72).rotateZ(0.15), dark, [x, 757 + 0.15 * x, 0])
      }
      tube([-155, 745, 34], [81, 780, 34], 3, dark)
    }
  }
  tube(crown, head, road ? 30 : 25, frame, 25, road ? 1.3 : 1)
  tube(head, stem, 18, dark)
  const post: Point = [seat[0] - 50, seat[1] + 182, 0]
  tube(seat, post, 15, city ? alloy : dark, 14, road ? 1.8 : 1)
  oval(seat, [22, 12, 21], dark)
  for (const side of [-1, 1]) {
    const end: Point = [rear[0], rear[1], side * 63]
    const tip: Point = [front[0], front[1], side * 58]
    const upper: Point = [crown[0] + 12, crown[1] - 17, side * 43]
    tube(end, [crankX, crankY, side * 24], 11, frame, 16, 1.2)
    tube(
      end,
      point(seat)
        .lerp(point(crank), road ? 0.18 : 0.04)
        .toArray(),
      9,
      frame,
      11,
    )
    tube(crown, upper, 21, trail ? dark : frame)
    tube(tip, upper, 12, trail ? '#bb8a48' : frame, trail ? 16 : 18, road ? 1.45 : 1)
    if (trail) {
      tube(tip, point(tip).lerp(point(upper), 0.68).toArray(), 23, dark)
      curve(
        [
          point(tip).lerp(point(upper), 0.66).toArray(),
          [axle - 100, 750, side * 42],
          [axle - 100, 768, 0],
        ],
        10,
        dark,
      )
    }
    // Saddle rails, cranks and pedals.
    curve(
      [[post[0] - 65, post[1] + 20, side * 37], post, [post[0] + 80, post[1] + 21, side * 8]],
      4,
      alloy,
    )
    const pedal: Point = [crankX + side * 75, crankY - side * 147, side * 81]
    tube([crankX, crankY, side * 74], pedal, 13, dark, 9, 1.55)
    tube(pedal, [pedal[0], pedal[1], side * 164], 7, alloy)
    add(new BoxGeometry(78, 14, 68), dark, [pedal[0], pedal[1], side * 128])
    oval([pedal[0], pedal[1], side * 128], [25, 10, 30], graphite)
  }
  oval([post[0] - 31, post[1] + 32, 0], [86, city ? 27 : 15, city ? 88 : 69], grip)
  oval([post[0] + 46, post[1] + 29, 0], [93, 13, 24], grip)
  tube([crankX, crankY, -77], [crankX, crankY, 77], 28, dark)
  cog(crankX, crankY, 59, 91, 46, dark)
  cog(crankX, crankY, 49, 76, 36, graphite)
  for (let i = 0; i < 7; i++) {
    const r = 65 - 6 * i
    cog(-axle, radius, 30 + 4.8 * i, r, Math.round(r / 2.6), i % 2 ? graphite : alloy)
  }
  const pulley: Point = [-axle + 42, radius - 115, 58]
  ring(pulley, 17, 6, dark, 28)
  tube([-axle, radius, 64], pulley, 10, graphite, 9, 1.4)
  tube([-axle, radius + 35, 56], [crankX, crankY + 95, 59], 4.5, graphite)
  tube([pulley[0], pulley[1] - 17, 58], [crankX, crankY - 96, 59], 4, graphite)
  tube([-axle - 33, radius, 56], [pulley[0] - 15, pulley[1], 58], 4, graphite)

  if (city) {
    // Chain case on the drive side of the low-step frame.
    tube([-axle, radius, 67], [crankX, crankY, 67], 4, frame, 8, 12, 32)
    oval([crankX, crankY, 68], [101, 101, 7], frame)
    oval([-axle, radius, 68], [47, 47, 6], frame)
    tube([-axle, radius, 74], [crankX, crankY, 74], 3, alloy)
  }
  // Flat MTB bar, swept city bar or wrapped drops.
  const bar: Point = [stem[0] + (city ? 22 : 92), stem[1] + (city ? 100 : 10), 0]
  tube(stem, bar, 17, city ? alloy : dark)
  for (const side of [-1, 1]) {
    const at = (x: number, y: number, z: number): Point => [bar[0] + x, bar[1] + y, side * z]
    if (trail || city) {
      const reach = trail ? 363 : 297
      const sweep = trail ? -52 : -146
      curve([bar, at(0, 0, 70), at(-23, 32, 160), at(sweep, 40, reach)], 13, city ? alloy : dark)
      tube(at(sweep * 0.57, 37, reach - 117), at(sweep, 40, reach), 17, grip)
      const brake = at(sweep * 0.5, 40, reach - 137)
      tube(brake, at(11, 21, reach - 55), 6, dark)
      curve([brake, at(61, 8, 130), [head[0] + 49, head[1] - 40, 70 * side], crown], 2.8, rubber)
      if (city) {
        curve(
          [
            [-axle - 170, 760, side * 68],
            [-axle + 190, 760, side * 68],
            [seat[0], 750, side * 14],
          ],
          7,
          alloy,
        )
        for (const x of [-125, 120])
          tube([-axle + x, 760, side * 68], [-axle, radius, side * 65], 5, alloy)
        if (side > 0)
          for (const x of [-140, -70, 0, 70, 140])
            tube([-axle + x, 760, -68], [-axle + x, 760, 68], 4, alloy)
      }
    } else {
      curve(
        [
          bar,
          at(0, 0, 146),
          at(15, 0, 192),
          at(94, -12, 199),
          at(115, -52, 203),
          at(88, -112, 209),
          at(-36, -135, 224),
        ],
        15,
        grip,
      )
      tube(at(85, -12, 199), at(114, 40, 199), 21, dark, 15)
      curve([at(115, 14, 199), at(140, -26, 206), at(130, -91, 213)], 6, dark)
      tube(at(-36, -135, 224), at(-42, -136, 225), 15, graphite)
      curve(
        [at(29, -4, 196), at(56, -84, 140), [head[0] + 25, head[1] - 90, 70 * side], crown],
        2.8,
        rubber,
      )
    }
  }
  const bikeGroup = new Group()
  bikeGroup.name = bike.id
  for (const [color, parts] of batches) {
    const merged = mergeGeometries(parts)
    parts.forEach((p) => p.dispose())
    const metal = color === alloy || color === graphite
    const material = new MeshStandardMaterial({
      color: new Color(color),
      roughness: color === frame ? 0.24 : metal ? 0.32 : 0.56,
      metalness: metal ? 0.78 : color === frame ? 0.36 : 0.08,
      side: DoubleSide,
    })
    bikeGroup.add(new Mesh(merged, material))
  }
  return bikeGroup
}
