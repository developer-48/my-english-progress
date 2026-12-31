import { lessons } from './course.js'
export function records() {
  const out = {}
  // Allocate the original filenames first. Identical lines share one recording.
  for (const l of [...lessons].sort((a, b) => Number(!!a.sample) - Number(!!b.sample))) {
    for (const t of l.terms) {
      out[t.sound] ??= t.id
      if (l.alphabet && t.sound.length === 1) out[t.tip.split(' ')[0]] ??= t.id + '-eg'
    }
    out[l.scene.line] ??= l.id + '-scene'
    if (l.grammar) out[l.grammar.full] ??= l.id + '-rule'
    if (l.model) {
      out[l.model.en] ??= l.id + '-model'
      out[l.transfer.full] ??= l.id + '-apply'
      out[l.story.text] ??= l.id + '-text'
    }
  }
  return out
}
