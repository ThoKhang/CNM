import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { featuredBikes, previewBike } from '../src/features/catalog/sample.ts'
import { makeBicycle } from '../src/features/studio/bicycle.ts'
import { centerHeight, followYaw, frameDistance, scrollPitch, scrollYaw, viewFov } from '../src/features/studio/viewMotion.ts'

test('Cuộn qua xe 3D đi qua góc nhìn ngang, đảo chiều và giới hạn góc ở hai đầu', () => {
  for (const [viewport, height] of [[844, 416], [844, 219], [375, 308]]) {
    const profile = viewport * 0.55 - height / 2
    const samples = Array.from({ length: 41 }, (_, i) =>
      scrollYaw(profile + (20 - i) * viewport / 20, height, viewport))
    assert.equal(samples[20], 0)
    assert(samples[0] < -1 && samples[0] > -Math.PI / 2)
    assert.equal(samples[0], samples[1])
    for (let i = 1; i < samples.length; i++) {
      assert(samples[i] >= samples[i - 1])
      assert(Math.abs(samples[i] + samples[40 - i]) < 1e-9)
    }
  }
  assert.equal(scrollYaw(0, 0, 850), 0)
  assert.equal(scrollYaw(0, 350, 0), 0)
})

test('Xe xoay mượt theo thời gian, đổi hướng ngay và dừng hẳn khi tới góc đích', () => {
  const atRate = (fps, seconds) => {
    let yaw = -1
    for (let i = 0; i < fps * seconds; i++) yaw = followYaw(yaw, 1, 1 / fps)
    return yaw
  }
  const partial = atRate(30, 0.1)
  assert(partial > -1 && partial < 1)
  assert(Math.abs(partial - atRate(120, 0.1)) < 1e-9)
  assert(followYaw(partial, -1, 1 / 60) < partial)
  assert.equal(atRate(60, 1), 1)
})

test('Bộ xe 3D khớp với các đường dẫn sản phẩm và loại trừ phụ kiện', () => {
  assert.equal(new Set(featuredBikes.map((bike) => bike.id)).size, 5)
  assert.equal(previewBike('xe-mau-di-hoc-01'), previewBike('di-hoc-01'))
  assert.equal(previewBike('khong-ton-tai'), undefined)
  assert(!featuredBikes.includes(previewBike('mu-v1')))
  for (const bike of featuredBikes) {
    assert.equal(previewBike(bike.id), bike)
    assert(bike.wheel)
  }
})

function checkScrollFraming(model) {
  const center = new Vector3(0, centerHeight, 0)
  const camera = new PerspectiveCamera(viewFov, 1.52, 10, 50000)
  const point = new Vector3()
  const projection = new Matrix4()
  for (let step = -6; step <= 6; step++) {
    const yaw = scrollYaw(260 - step * 70, 360, 800)
    camera.position.setFromSphericalCoords(frameDistance(camera.aspect), Math.PI / 2 - scrollPitch, yaw).add(center)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    let edge = 0
    for (const mesh of model.children) {
      const vertices = mesh.geometry.attributes.position
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(projection)
        edge = Math.max(edge, Math.abs(point.x), Math.abs(point.y))
      }
    }
    assert(edge < 1, `Mô hình bị cắt ở góc ${yaw} rad`)
  }
}

for (const bike of featuredBikes) {
  test(bike.name + ' có hình học 3D hợp lệ, nằm trên mặt đất và vừa khung nhìn', () => {
    const model = makeBicycle(bike)
    try {
      const bounds = new Box3().setFromObject(model, true)
      const size = bounds.getSize(new Vector3())
      assert(size.x > 1600 && size.x < 2000)
      assert(size.y > 900 && size.y < 1200)
      assert(size.z > 360 && size.z < 800)
      assert(Math.abs(bounds.min.y) < 8, 'Hai lốp phải chạm mặt đất')
      checkScrollFraming(model)
      assert(model.children.some((mesh) => '#' + mesh.material.color.getHexString() === bike.swatch))
      assert(model.children.length < 20, 'Gộp các chi tiết cùng vật liệu để giảm số lần vẽ')
      for (const mesh of model.children) {
        assert(mesh.geometry.attributes.position.array.every(Number.isFinite))
        assert(mesh.geometry.attributes.normal.array.every(Number.isFinite))
      }
    } finally {
      for (const mesh of model.children) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  })
}
