import { AdminUsersSection } from '../admin-users/AdminUsersSection'

export function Users({ edit = false }: { edit?: boolean }) {
  return <AdminUsersSection edit={edit} />
}
