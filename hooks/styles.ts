import type { Style } from '../types'
import { clamp } from './format'

/** `gap`: starts a new readout, drawn with a margin before it (the desktop drops leading spaces). */
export type Seg = { text: string; color?: string; bg?: string; dim?: boolean; bold?: boolean; gap?: boolean }

export const STYLES: readonly Style[] = ['bars', 'pacman', 'beer', 'tank', 'battery', 'hourglass']

/** The whole line in one mid grey (was green #3fb950 · yellow #d29922 · red #f85149). */
export const GREY = '#8b949e'
export const GREEN = GREY
export const YELLOW = GREY
export const RED = GREY
const MARK = GREY
/** The bar's used part. */
/** A bar cell: the black square (U+25A0); U+25FC drew smaller on the desktop. */
export const SQUARE = '\u25A0'
export const BAR_USED = GREY
/** The bar's unused part: a light warm grey, close to the app's sidebar. */
export const BAR_LEFT = '#dddbd4'
const TICK = '#ffffff'
const TRACK = '#30363d'
/** The pace mark drawn through a filled cell: a thin line on the fill colour. */
const tick = (fill: string): Seg => ({ text: '│', color: TICK, bg: fill })

/** One colour along the whole bar (a theme key can't be mixed like hex). */
export function gradient(_pos: number): string {
  return GREY
}

/** Joins neighbours that look alike, so a bar is a handful of Texts. */
export function merge(segs: readonly Seg[]): Seg[] {
  const out: Seg[] = []
  for (const s of segs) {
    const last = out[out.length - 1]
    if (last && !s.gap && last.color === s.color && last.bg === s.bg && last.dim === s.dim && last.bold === s.bold) {
      out[out.length - 1] = { ...last, text: last.text + s.text }
    } else out.push({ ...s })
  }
  return out
}

export type StyleCtx = {
  /** Even-pace position, 0..1 of the window gone; undefined hides the mark. */
  pace?: number
  /** True on alternating frames while the bar moves (Pac-Man's mouth). */
  chomp: boolean
  /** Changes every second: idle wiggle. */
  second: number
}


/** Cells (fractional) a value covers. */
const cover = (p: number, width: number) => (clamp(p, 0, 100) / 100) * width
const markCell = (pace: number | undefined, width: number) =>
  pace === undefined ? -1 : clamp(Math.round(pace * width - 0.5), 0, width - 1)

function bars(p: number, width: number, ctx: StyleCtx): Seg[] {
  const c = cover(p, width)
  // Whole cells only, every cell the same square, so used and unused are one even row of squares
  // with a small gap between each, which reads like text.
  const used = Math.round(c)
  const segs: Seg[] = []
  for (let i = 0; i < width; i++) segs.push({ text: SQUARE, color: i < used ? BAR_USED : BAR_LEFT })
  return merge(segs)
}

function pacman(p: number, width: number, ctx: StyleCtx): Seg[] {
  const pos = clamp(Math.floor(cover(p, width)), 0, width - 1)
  const mark = markCell(ctx.pace, width)
  const segs: Seg[] = []
  for (let i = 0; i < width; i++) {
    // from 90 % a ghost chases Pac-Man two cells behind
    if (p >= 90 && i === pos - 2) segs.push({ text: 'ᗣ', color: RED, bold: true })
    else if (i < pos) segs.push({ text: '─', color: TRACK })
    else if (i === pos) segs.push({ text: ctx.chomp ? '●' : 'ᗧ', color: '#f2cc60', bold: true })
    else if (i === mark) segs.push({ text: '┊', color: MARK })
    else segs.push({ text: (i - pos) % 4 === 0 ? '•' : '·', color: (i - pos) % 4 === 0 ? '#f0b6a8' : undefined, dim: (i - pos) % 4 !== 0 })
  }
  return merge(segs)
}

/** Beer, battery, tank and hourglass show what is LEFT. */
function beer(p: number, width: number, ctx: StyleCtx): Seg[] {
  const left = Math.round(cover(100 - p, width))
  const mark = markCell(ctx.pace === undefined ? undefined : 1 - ctx.pace, width)
  const segs: Seg[] = [{ text: '🍺' }, { text: '▕', dim: true }]
  for (let i = 0; i < width; i++) {
    if (i < left - 1) segs.push(i === mark ? tick('#e3a008') : { text: '█', color: '#e3a008' })
    else if (i === left - 1) segs.push({ text: '▓', color: '#f5f0e1' })
    else if (i === mark) segs.push({ text: '│', color: MARK })
    else segs.push({ text: '░', dim: true })
  }
  segs.push({ text: '▏', dim: true })
  return merge(segs)
}

function battery(p: number, width: number, ctx: StyleCtx): Seg[] {
  const left = 100 - clamp(p, 0, 100)
  const n = Math.round(cover(left, width))
  const col = left <= 20 ? RED : left <= 50 ? YELLOW : GREEN
  const mark = markCell(ctx.pace === undefined ? undefined : 1 - ctx.pace, width)
  const segs: Seg[] = [{ text: '▕', dim: true }]
  for (let i = 0; i < width; i++) {
    if (i < n) segs.push(i === mark ? tick(col) : { text: '█', color: col })
    else if (i === mark) segs.push({ text: '│', color: MARK })
    else segs.push({ text: '░', dim: true })
  }
  segs.push({ text: '▏', dim: true }, { text: '▌', dim: true })
  if (left <= 10 && ctx.second % 2 === 0) segs.push({ text: '⚡', color: YELLOW })
  return merge(segs)
}

function tank(p: number, width: number, ctx: StyleCtx): Seg[] {
  const cells = Math.max(4, Math.floor(width / 2))
  const left = 100 - clamp(p, 0, 100)
  const n = Math.round((left / 100) * cells)
  const col = left <= 20 ? RED : left <= 50 ? YELLOW : GREEN
  const mark = markCell(ctx.pace === undefined ? undefined : 1 - ctx.pace, cells)
  const segs: Seg[] = [{ text: '⛽E ', dim: true }]
  for (let i = 0; i < cells; i++) {
    const glyph = i < n ? '▮' : '▯'
    segs.push(i === mark ? { text: glyph, color: TICK, bold: true } : i < n ? { text: glyph, color: col } : { text: glyph, dim: true })
  }
  segs.push({ text: ' F', dim: true })
  return merge(segs)
}

function hourglass(p: number, width: number, ctx: StyleCtx): Seg[] {
  const left = Math.round(cover(100 - p, width))
  const mark = markCell(ctx.pace === undefined ? undefined : 1 - ctx.pace, width)
  const segs: Seg[] = [{ text: ctx.second % 2 === 0 ? '⏳' : '⌛' }]
  for (let i = 0; i < width; i++) {
    if (i === mark) segs.push({ text: '│', color: MARK })
    else if (i < left) segs.push({ text: '⣿', color: '#d4a373' })
    else segs.push({ text: '⣀', dim: true })
  }
  return merge(segs)
}

const DRAW: Record<Style, (p: number, w: number, c: StyleCtx) => Seg[]> = {
  bars,
  pacman,
  beer,
  tank,
  battery,
  hourglass,
}

export function drawStyle(style: Style, p: number, width: number, ctx: StyleCtx): Seg[] {
  return (DRAW[style] ?? bars)(p, width, ctx)
}

/** A short sparkle line for the reset party, moving with `frame`. */
export function sparkle(width: number, frame: number): Seg[] {
  const glyphs = ['✦', '✧', '·', '⋆', '✶', ' ']
  const colors = [GREY]
  const segs: Seg[] = []
  for (let i = 0; i < width; i++) {
    const k = (i * 7 + frame * 3) % 11
    segs.push(k < glyphs.length ? { text: glyphs[k]!, color: colors[(i + frame) % colors.length] } : { text: ' ' })
  }
  return merge(segs)
}
