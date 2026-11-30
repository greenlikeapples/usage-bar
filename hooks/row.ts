import type { Delta, History, Lang, Limit, Motion, Prefs } from '../types'
import {
  DELTA_MS,
  PARTY_MS,
  SLIDE_MS,
  WINDOWS,
  clockTime,
  elapsed,
  face,
  glide,
  paceRatio,
  peaks,
  percentText,
  quip,
  rate,
  runsDryAt,
  spark,
  tone,
  untilReset,
} from './format'
import { T, num1 } from './i18n'
import { GREEN, GREY, YELLOW, drawStyle, sparkle } from './styles'
import type { Seg } from './styles'

export type RowInput = {
  limit: Limit
  prefs: Prefs
  now: number
  width: number
  compact: boolean
  motion?: Motion
  delta?: Delta
  partyAt?: number
  history?: History
  /** Show the "5h"/"7d" label (only needed when more than one window is on the line). */
  showLabel?: boolean
}

/** Space between readouts: two en spaces, which the desktop keeps (it squashes runs of plain spaces). */
export const GAP = '\u2002\u2002'

export const label = (kind: string) => WINDOWS.find(w => w.kind === kind)?.label ?? kind

/**
 * One window's segment of the line under the prompt, as plain styled text:
 * `5h ██████▌░░│░░ 42% +3% 😎 ↻ 2h13m ⚠ empty ~16:40`.
 */
export function rowSegs(i: RowInput): Seg[] {
  const { limit: l, prefs, now, width, compact } = i
  const lang = prefs.lang
  const kind = l.kind
  const real = l.percentUsed
  const m = i.motion
  const isMoving = prefs.animation && !!m && now - m.at < SLIDE_MS && now >= m.at
  const p = prefs.animation ? (m && now < m.at ? m.from : glide(m, now) ?? real) : real
  const frac = elapsed(kind, l.resetsAt, now)
  const until = untilReset(l.resetsAt, now, lang)
  const r = rate(i.history?.[kind], kind, l.resetsAt, real, now)
  const dry = runsDryAt(r, l.resetsAt)
  const partyAge = now - (i.partyAt ?? -Infinity)
  const isParty = prefs.animation && partyAge >= 0 && partyAge < PARTY_MS
  const d = i.delta
  const dAge = d ? now - d.at : Infinity
  const frame = Math.floor(now / 90)

  const out: Seg[] = i.showLabel === false ? [] : [{ text: `${label(kind)} `, color: GREY }]
  if (isParty) {
    out.push(...sparkle(compact ? 6 : width, frame), { text: ` ${T[lang].refuelled}`, color: GREEN, bold: true })
    return out
  }
  if (real >= 100 && !compact) {
    out.push({ text: quip(l.resetsAt, lang), color: YELLOW, bold: true }, { text: until ? T[lang].backIn(until) : '', dim: true })
    return out
  }
  if (!compact) {
    out.push(...drawStyle(prefs.style, p, width, { pace: undefined, chomp: isMoving && frame % 2 === 0, second: Math.floor(now / 1000) }))
    out.push({ text: GAP })
  }
  const t = tone(real)
  out.push({ text: percentText(p).trimStart(), color: t === 'red' ? GREY : t === 'yellow' ? YELLOW : GREEN })
  if (d && dAge < DELTA_MS) {
    const delta = ` +${Math.round(d.value)}%`
    out.push(
      !prefs.animation || dAge < 1200
        ? { text: delta, color: GREY }
        : dAge < 2500
          ? { text: delta, color: GREY }
          : { text: delta, color: GREY },
    )
  }
  if (prefs.face) out.push({ text: ` ${face(real, paceRatio(real, frac))}` })
  // percent, then run-out time, use per hour, and reset countdown, with room between them
  if (dry) out.push(compact ? { text: ' ⊘', color: GREY } : { text: `${GAP}${T[lang].dry(clockTime(dry, now, lang))}`, color: GREY })
  if (r && !compact) out.push({ text: `${GAP}↗ ${num1(r.perHour, lang)}%/h`, color: GREY })
  if (until) out.push({ text: compact ? ` ↻${until}` : `${GAP}↻ ${until}`, color: GREY })
  return out
}

/** The hover card: reset time, burn rate and a sparkline per window. */
export function detailText(limits: readonly Limit[], history: History, now: number, lang: Lang = 'en'): string {
  return limits
    .map(l => {
      const r = rate(history[l.kind], l.kind, l.resetsAt, l.percentUsed, now)
      const at = l.resetsAt ? Date.parse(l.resetsAt) : NaN
      const sp =
        l.kind === 'five_hour'
          ? `24h ${spark(peaks(history.five_hour, now, 3600_000, 24))}`
          : `7${T[lang].day} ${spark(peaks(history.five_hour, now, 86400_000, 7))}`
      const reset = Number.isNaN(at) ? T[lang].resetOpen : T[lang].resetAt(clockTime(at, now, lang))
      return `${label(l.kind)}: ${reset}${r ? ` · ${num1(r.perHour, lang)} %/h` : ''} · ${sp}`
    })
    .join('   ')
}
