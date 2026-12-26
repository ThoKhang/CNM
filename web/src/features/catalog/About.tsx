import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import alpine from '../../assets/alpine.webp'

export function Story({ full = false }: { full?: boolean }) {
  const Heading = full ? 'h1' : 'h2'
  return (
    <section className="story">
      <img src={alpine} alt="Xe đạp đường trường trên đỉnh đèo" />
      <div className="container">
        <p className="kicker">Về VELO7</p>
        <Heading>
          Mỗi người một
          <br />
          cung đường.
        </Heading>
        <p>
          Từ chuyến đi làm mỗi sáng đến những con đèo cuối tuần, VELO7 giúp bạn tìm chiếc xe vừa với vóc
          dáng, ngân sách và cách bạn đạp.
        </p>
        <Link className="cta" to={full ? '/tu-van' : '/gioi-thieu'}>
          {full ? 'Tư vấn chọn xe' : 'Tìm hiểu VELO7'} <ArrowUpRight size={20} />
        </Link>
      </div>
    </section>
  )
}
export function About() {
  return (
    <main>
      <Story full />
      <section className="container collection about">
        <h2>Bắt đầu từ đâu?</h2>
        <div>
          {[
            [
              'Chọn theo địa hình',
              'Đường phố, đường trường, đường mòn hay đường sỏi? Lọc xe theo loại đường bạn đi nhiều nhất, rồi so sánh giá và cỡ khung.',
              '/xe-dap',
            ],
            [
              'Nhìn xe từ mọi phía',
              'Xoay xe để xem dáng khung, ghi đông và khoảng cách giữa các bộ phận. Dùng thông số ở trang sản phẩm để kiểm tra kích thước.',
              '/xe-3d',
            ],
            [
              'Tìm chiếc xe vừa vặn',
              'Chia sẻ chiều cao, tầm giá và quãng đường hằng ngày để bắt đầu cuộc trò chuyện với trợ lý VELO7.',
              '/tu-van',
            ],
          ].map(([title, text, url]) => (
            <Link key={url} to={url}>
              <h3>
                {title} <ArrowUpRight />
              </h3>
              <p>{text}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
