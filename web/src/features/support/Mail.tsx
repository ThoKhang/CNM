import { Link, useParams } from 'react-router'
import {
  MailCheck,
  KeyRound,
  CreditCard,
  PackageCheck,
  Truck,
  CircleCheck,
  CircleX,
  Undo2,
  Bike,
  ShieldCheck,
} from 'lucide-react'
import { Logo, Status } from '../../components/UI'
import { emails } from './mailData'
import './support.css'

export function Mail() {
  const { slug } = useParams()
  const mail = emails.find((m) => m.slug === slug) || emails[0]
  const i = emails.indexOf(mail),
    account = i < 2,
    Icon = [MailCheck, KeyRound, CreditCard, PackageCheck, Truck, CircleCheck, CircleX, Undo2][i]
  return (
    <main className="mail-space">
      <nav className="stack">
        <Link className="link" to="/admin/email">
          ← Lịch sử gửi
        </Link>
        <h3>Mẫu email</h3>
        {emails.map((m) => (
          <Link key={m.slug} className={mail === m ? 'link' : ''} to={'/email/' + m.slug}>
            {m.title}
          </Link>
        ))}
      </nav>
      <article className="letter">
        <div className="row">
          <Logo />
          <h4>{account ? 'Tài khoản' : 'Đơn hàng'}</h4>
        </div>
        <hr />
        <Icon size={34} color={i === 6 ? 'var(--danger)' : 'var(--accent)'} />
        <h1 className="display">{mail.title}</h1>
        <strong>Chào Minh An,</strong>
        <p>{mail.body}</p>
        {account ? (
          <p className="notice">
            <ShieldCheck size={22} />
            Chỉ bạn mới nên sử dụng liên kết trong email này.
          </p>
        ) : (
          <div className="panel">
            <div className="row">
              <strong>
                {i >= 6 ? 'XD-20261203-0002' : i === 5 ? 'XD-20261212-0008' : 'XD-20261226-0001'}
              </strong>
              <Status>{mail.status}</Status>
            </div>
            <hr />
            <div className="list-item">
              <img className="bike-image" src="/images/xe3.jpg" alt="Đi Học 01" />
              <span>
                <strong>Đi Học 01</strong>Đen　/　M　/　27.5″　× 1
              </span>
            </div>
            <hr />
            <div className="row">
              {i === 7 ? 'Số tiền hoàn' : 'Tổng gồm phí giao hàng'}
              <h3>6.430.000 ₫</h3>
            </div>
          </div>
        )}
        <Link className="primary" to={mail.to}>
          {mail.cta}
        </Link>
        <small>{account ? mail.status : 'Cần hỗ trợ? Mở mục tư vấn trong tài khoản VELO7.'}</small>
        <hr />
        <div className="row muted">
          VELO7　/　Xe đạp & phụ kiện
          <Bike />
        </div>
      </article>
    </main>
  )
}
