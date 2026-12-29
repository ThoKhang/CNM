import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronDown } from 'lucide-react'
import type { AddressFieldErrors } from './addressModel'

type Place = { code: string; name: string }
type Province = Place & { wards: Place[] }

const emptyPlaces: Place[] = []

function normalizeSearch(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu, '').replaceAll('đ', 'd')
    .replace(/[^a-z0-9]+/g, ' ').trim()
}

function PlaceCombobox({ name, label, options, selected, placeholder, disabled, error, onSelect }: {
  name: 'city' | 'area'
  label: string
  options: Place[]
  selected?: Place
  placeholder: string
  disabled: boolean
  error?: string
  onSelect: (option?: Place) => void
}) {
  const id = useId()
  const listId = `${id}-list`
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState<string | null>(null)
  const [active, setActive] = useState(-1)
  const expanded = open && !disabled
  const terms = normalizeSearch(keyword ?? '').split(' ').filter(Boolean)
  const matches = terms.length ? options.filter((place) => {
    const name = normalizeSearch(place.name)
    const initials = name.replace(/^(thanh pho|tinh|phuong|xa|dac khu) /, '').split(' ').map((word) => word[0]).join('')
    return terms.every((term) => name.includes(term) || term === initials || (term === 'tp' && name.startsWith('thanh pho ')))
  }) : options
  const activeOption = expanded ? matches[active] : undefined
  const activeId = activeOption ? `${listId}-${activeOption.code}` : undefined

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  function close() {
    setOpen(false)
    setKeyword(null)
    setActive(-1)
  }

  function pick(option: Place) {
    onSelect(option)
    close()
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActive(event.key === 'ArrowDown' ? Math.min(active + 1, matches.length - 1) : active <= 0 ? matches.length - 1 : active - 1)
    } else if (event.key === 'Enter' && expanded) {
      event.preventDefault()
      if (activeOption) pick(activeOption)
    } else if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  return (
    <div className="field address-place" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close() }}>
      <label htmlFor={id}>{label}</label>
      <div className="address-place-control">
        <input
          ref={input}
          id={id}
          name={name}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-required="true"
          autoComplete="off"
          value={keyword ?? selected?.name ?? ''}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            if (selected) onSelect(undefined)
            setKeyword(event.target.value)
            setOpen(true)
            setActive(0)
          }}
          onKeyDown={handleKey}
        />
        <button type="button" tabIndex={-1} aria-label={label} aria-expanded={expanded} aria-controls={listId}
          disabled={disabled} onMouseDown={(event) => event.preventDefault()} onClick={() => {
            if (expanded) close()
            else { input.current?.focus(); setOpen(true) }
          }}>
          <ChevronDown size={18} aria-hidden="true" />
        </button>
        <div className="address-place-dropdown" hidden={!expanded}>
          <ul id={listId} role="listbox" aria-label={label}>
            {expanded && matches.map((place, index) => (
              <li key={place.code} id={`${listId}-${place.code}`} role="option" aria-selected={selected?.code === place.code}
                data-active={index === active} onMouseDown={(event) => event.preventDefault()} onClick={() => pick(place)}>
                <span>{place.name}</span>
                {selected?.code === place.code && <Check size={16} aria-hidden="true" />}
              </li>
            ))}
          </ul>
          {expanded && !matches.length && <p role="status">Không tìm thấy địa danh phù hợp.</p>}
        </div>
      </div>
      {error && <small className="field-error" role="alert" id={`${id}-error`}>{error}</small>}
    </div>
  )
}

export function CheckoutAddressRegion({ change, errors, disabled }: {
  change: (city: string, area: string) => void
  errors: AddressFieldErrors
  disabled: boolean
}) {
  const [province, setProvince] = useState<Province>()
  const [ward, setWard] = useState<Place>()
  const catalog = useQuery({
    queryKey: ['vietnam-address-catalog'],
    queryFn: async () => (await import('./vietnam-addresses.json')).default,
    staleTime: Infinity,
    retry: false,
  })

  function chooseProvince(place?: Place) {
    const next = catalog.data?.provinces.find(({ code }) => code === place?.code)
    setProvince(next)
    setWard(undefined)
    change(next?.name ?? '', '')
  }

  return (
    <>
      <div className="checkout-address-fields">
        <PlaceCombobox name="city" label="Tỉnh / thành phố" options={catalog.data?.provinces ?? emptyPlaces} selected={province}
          placeholder={catalog.isPending ? 'Đang tải danh mục…' : 'Tìm hoặc chọn tỉnh/thành'}
          disabled={disabled || !catalog.data} error={errors.city} onSelect={chooseProvince} />
        <PlaceCombobox key={province?.code ?? ''} name="area" label="Phường / xã / đặc khu" options={province?.wards ?? emptyPlaces} selected={ward}
          placeholder={province ? 'Tìm hoặc chọn phường/xã' : 'Chọn tỉnh/thành trước'}
          disabled={disabled || !province} error={errors.area} onSelect={(place) => {
            setWard(place)
            change(province?.name ?? '', place?.name ?? '')
          }} />
      </div>
      {catalog.isError && <p className="form-error" role="alert">Không tải được danh mục địa chỉ.{' '}
        <button type="button" className="link" onClick={() => void catalog.refetch()}>Thử lại</button>
      </p>}
    </>
  )
}
