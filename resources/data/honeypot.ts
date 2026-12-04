/**
 * The client half of the `honeypot` middleware on POST /register.
 *
 * The signup page creates one when it renders, feeds it whatever lands in its
 * off-screen input, and spreads `fields()` into what it submits. `_hp` is what
 * a bot typed into the input nobody can see, and `_renderedMs` is how long the
 * form was open; the middleware refuses a filled trap (422) and a form sent in
 * under three seconds (429).
 *
 * A local copy of the framework's `createHoneypot()`, because app code can't
 * import from storage/framework/defaults: CI and deploy builds don't resolve
 * it. Kept free of imports so a page's client script can use it.
 */
export interface HoneypotFields {
  /** The hidden input's value. Empty for a person. */
  _hp: string
  /** Milliseconds between creating the honeypot and reading these fields. */
  _renderedMs: number
}

export interface HoneypotTrap {
  set: (value: unknown) => void
  fields: () => HoneypotFields
}

export function createHoneypot(now: () => number = Date.now): HoneypotTrap {
  const openedAt = now()
  let value = ''
  return {
    set(next) {
      value = typeof next === 'string' ? next : ''
    },
    fields() {
      return { _hp: value, _renderedMs: Math.max(0, now() - openedAt) }
    },
  }
}
