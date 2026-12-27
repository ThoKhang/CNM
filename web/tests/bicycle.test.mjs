import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Vector3 } from 'three'
import { featuredBikes, previewBike } from '../src/features/catalog/sample.ts'
import { makeBicycle } from '../src/features/studio/bicycle.ts'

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
