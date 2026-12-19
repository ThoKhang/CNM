import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Link } from 'react-router'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { http } from '../../lib/http'

const path = '/api/v1/health'

export function HealthPage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: async ({ signal }) => {
      const { data } = await http.get(path, { signal })
      if (data?.status !== 'ok') throw new Error('Phản hồi không hợp lệ')
      return data.status
    },
    retry: false,
  })

  let message = 'Đã kết nối Laravel và MySQL.'
  if (health.isFetching) {
    message = 'Đang kiểm tra kết nối…'
  } else if (health.isError) {
    message = isAxiosError(health.error) && health.error.response?.status === 503
      ? 'Laravel đang chạy nhưng chưa truy cập được dữ liệu. Kiểm tra MySQL và các bảng của dự án.'
      : 'Chưa xác nhận được kết nối. Kiểm tra Docker, địa chỉ API và cấu hình CORS.'
  }

  return (
    <main className="status-page">
      <Link to="/"><ArrowLeft size={18} /> Về trang chủ</Link>
      <h1>Kiểm tra kết nối</h1>
      <code>GET {http.getUri({ url: path })}</code>
      <p role="status">{message}</p>
      <button className="primary" disabled={health.isFetching} onClick={() => health.refetch()}>
        <RefreshCw size={18} /> Kiểm tra lại
      </button>
    </main>
  )
}
