import { clsx, } from 'clsx'

export function cn(...inputs) {
  return clsx(inputs)
}

export function humanizeMarketText(value) {
  return String(value ?? '')
    .replace(/backend analysis context/gi, 'market analysis context')
    .replace(/\bbackend\b/gi, 'analysis service')
    .replace(/\bPOIs\b/g, 'places')
    .replace(/\bPOI\b/g, 'place')
    .replace(/\bHHI\b/g, 'concentration score')
}

const numberFormatter = new Intl.NumberFormat('en-IN')

export function formatNumber(value) {
  return numberFormatter.format(Math.round(value))
}

export function formatINR(value) {
  return `₹${formatNumber(value)}`
}

export function formatInputNumber(raw) {
  if (raw === '' || raw === null || raw === undefined) return ''
  const cleaned = String(raw).replace(/,/g, '')
  if (!/^\d*(\.\d*)?$/.test(cleaned)) return String(raw)
  const [intPart, decPart] = cleaned.split('.')
  const formattedInt = intPart ? numberFormatter.format(Number(intPart)) : ''
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt
}

export function parseFormattedNumberInput(text) {
  const stripped = String(text ?? '').replace(/,/g, '').replace(/[^\d.]/g, '')
  const parts = stripped.split('.')
  if (parts.length <= 1) return stripped
  return `${parts[0]}.${parts.slice(1).join('')}`
}

export function formatCompactINR(value) {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(1)} L`
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}K`
  return `${sign}₹${Math.round(abs)}`
}

export function formatCompact(value) {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 10_00_000) return `${sign}${(abs / 1_00_000).toFixed(1)}L`
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`
  return `${sign}${Math.round(abs)}`
}

export function signed(value, digits = 1) {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}%`
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function marketCap(value) {
  return value < 10 ? value.toFixed(1) : `${Math.round(value)}`
}

export function getInitials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}
