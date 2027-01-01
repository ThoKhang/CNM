import { Link, useLocation } from 'react-router'

export function HistoryLink({ item }: { item: { ma_bien_the: string; ma_sku: string } }) {
  const { search } = useLocation()
  return <Link className="link" to={'/admin/kho/lich-su?ma_bien_the=' + encodeURIComponent(item.ma_bien_the)}
    state={{ stockSearch: search, sku: item.ma_sku }}>Xem lịch sử</Link>
}
