import { lessons } from './course.js'
export function records() {
  const out = {}
  for (const l of lessons) {
    for (const t of l.terms) {
      out[t.sound] = t.id
      if (l.alphabet && t.sound.length === 1) out[t.tip.split(' ')[0]] = t.id + '-eg'
    }
    if (!out[l.scene.line]) out[l.scene.line] = l.id + '-scene'
    if (l.grammar && !out[l.grammar.full]) out[l.grammar.full] = l.id + '-rule'
  }
  return out
}
