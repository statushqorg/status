/**
 * Signup spam: a link in the name field.
 *
 * Bots register a victim's email address with a name like "Claim your bonus
 * https://bit.ly/...", and the app's own welcome email then delivers the link
 * from our domain. Three accounts like that reached this app. No one's name
 * contains a scheme, `www.`, a domain followed by a path, or a link shortener.
 *
 * Stacks ships the same check as `nameContainsLink` in `@stacksjs/forms/spam`
 * (and the `honeypot` middleware applies it) from the release after 0.75.791.
 * Switch to that import once this app is on it and delete this file.
 */
const LINK_IN_TEXT = /https?:\/\/|\bwww\.|\b[a-z0-9][a-z0-9-]*\.[a-z]{2,24}\/|\b(?:bit\.ly|t\.co|tinyurl\.com|goo\.gl|t\.me|wa\.me|cutt\.ly|is\.gd|rb\.gy|ow\.ly|shorturl\.at|rebrand\.ly)\b/i

export function nameContainsLink(value: unknown): boolean {
  return typeof value === 'string' && LINK_IN_TEXT.test(value)
}

export const LINK_IN_NAME_MESSAGE = 'A name can’t contain a link. Please enter just your name.'
