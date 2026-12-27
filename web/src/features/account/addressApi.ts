import { isAxiosError } from 'axios'
import { http, withCsrf } from '../../lib/http'
import type { Address } from '../../demo'
import {
  type AddressFieldErrors,
  type AddressInput,
  type ApiAddress,
  fromApiAddress,
  mapApiFieldErrors,
  toApiAddressPayload,
} from './addressModel'

export class AddressApiError extends Error {
  status?: number
  fieldErrors: AddressFieldErrors

  constructor(message: string, status?: number, fieldErrors: AddressFieldErrors = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export function isUnauthenticatedOrOffline(error: unknown): boolean {
  if (error instanceof AddressApiError) {
    return error.status === undefined || error.status === 401 || error.status === 419
  }
  if (!isAxiosError(error)) return false
  if (!error.response) return true
  return error.response.status === 401 || error.response.status === 419
}

function toAddressApiError(error: unknown, fallback: string): AddressApiError {
  if (isAxiosError(error)) {
    const status = error.response?.status
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[] | string | undefined> }
      | undefined
    return new AddressApiError(
      data?.message || fallback,
      status,
      mapApiFieldErrors(data?.errors),
    )
  }
  return new AddressApiError(fallback)
}

export async function fetchAddresses(): Promise<Address[]> {
  try {
    const response = await http.get<{ data: ApiAddress[] }>('/api/v1/me/addresses')
    return response.data.data.map(fromApiAddress)
  } catch (error) {
    throw toAddressApiError(error, 'Không thể tải danh sách địa chỉ.')
  }
}

export async function createAddress(input: AddressInput): Promise<Address> {
  try {
    const response = await withCsrf(() => http.post<{ data: ApiAddress }>(
      '/api/v1/me/addresses',
      toApiAddressPayload(input),
    ))
    return fromApiAddress(response.data.data)
  } catch (error) {
    throw toAddressApiError(error, 'Không thể thêm địa chỉ mới.')
  }
}

export async function updateAddress(id: string, input: AddressInput): Promise<Address> {
  try {
    const response = await http.patch<{ data: ApiAddress }>(
      `/api/v1/me/addresses/${encodeURIComponent(id)}`,
      toApiAddressPayload(input),
    )
    return fromApiAddress(response.data.data)
  } catch (error) {
    throw toAddressApiError(error, 'Không thể cập nhật địa chỉ.')
  }
}

export async function setDefaultAddress(id: string): Promise<Address> {
  try {
    const response = await http.patch<{ data: ApiAddress }>(
      `/api/v1/me/addresses/${encodeURIComponent(id)}/default`,
    )
    return fromApiAddress(response.data.data)
  } catch (error) {
    throw toAddressApiError(error, 'Không thể đặt địa chỉ mặc định.')
  }
}

export async function deleteAddress(id: string): Promise<void> {
  try {
    await http.delete(`/api/v1/me/addresses/${encodeURIComponent(id)}`)
  } catch (error) {
    throw toAddressApiError(error, 'Không thể xóa địa chỉ.')
  }
}
