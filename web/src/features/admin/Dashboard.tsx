import { Check } from 'lucide-react'
import { Field, Initials } from '../../components/UI'
import { ChangePasswordCard } from '../auth/ChangePasswordCard'
import { useDemo } from '../../demo'
import { Heading } from './Layout'

export function AdminProfile() {
  const { notify, profile } = useDemo()
  return (
    <>
      <Heading>Hồ sơ quản trị</Heading>
      <div className="panel">
        <div className="actions">
          <Initials name={profile.name} />
          <div>
            <h3>{profile.name}</h3>
            <small>Quản trị viên　/　@{profile.username}</small>
          </div>
        </div>
      </div>
      <div className="pair">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault()
            notify('Đã thử lưu thay đổi trên mẫu giao diện.')
          }}
        >
          <h3>Thông tin cá nhân</h3>
          <Field title="Họ và tên">
            <input defaultValue={profile.name} />
          </Field>
          <Field title="Email">
            <input defaultValue={profile.email} />
          </Field>
          <Field title="Số điện thoại">
            <input defaultValue={profile.phone} />
          </Field>
          <button className="primary">
            <Check size={17} />
            Lưu thông tin
          </button>
        </form>
        <ChangePasswordCard />
      </div>
    </>
  )
}
