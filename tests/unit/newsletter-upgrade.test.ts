import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

test('moves legacy newsletter consent to the default list and preserves old unsubscribe tokens', () => {
  using db = new Database(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  const migrations = [
    '0000000027-create-subscribers-table.sql',
    '0000000313-create-email_lists-table.sql',
    '0000000314-create-email_list_subscribers-table.sql',
    '0000000316-migrate-legacy-newsletter-subscribers.sql',
  ]
  const apply = (name: string) => db.exec(readFileSync(new URL(`../../database/migrations/${name}`, import.meta.url), 'utf8'))
  apply(migrations[0])
  db.exec('ALTER TABLE subscribers ADD COLUMN uuid TEXT')
  const insert = db.query('INSERT INTO subscribers (email, status, source, uuid) VALUES (?, ?, ?, ?)')
  const statuses = ['subscribed', 'unsubscribed', 'pending', 'bounced', null]
  for (const [index, status] of statuses.entries())
    insert.run(`subscriber-${index}@example.invalid`, status, 'legacy', `legacy-token-${index}`)
  insert.run(null, 'subscribed', 'legacy', 'no-address-token')

  for (const migration of migrations.slice(1))
    apply(migration)

  expect(db.query('SELECT slug, double_opt_in FROM email_lists').get()).toEqual({ slug: 'default', double_opt_in: 0 })
  expect(db.query(`
    SELECT subscriber.status AS legacy_status, subscriber.uuid AS legacy_token,
           membership.status, membership.source,
           membership.subscribed_at = subscriber.created_at AS preserved_timestamp,
           length(membership.uuid) AS token_length
    FROM subscribers AS subscriber
    JOIN email_list_subscribers AS membership ON membership.subscriber_id = subscriber.id
    ORDER BY subscriber.id
  `).all()).toEqual(statuses.map((status, index) => ({
    legacy_status: status,
    legacy_token: `legacy-token-${index}`,
    status: status ?? 'pending',
    source: 'legacy',
    preserved_timestamp: status === 'subscribed' ? 1 : null,
    token_length: 32,
  })))
  expect(db.query('PRAGMA foreign_key_check').all()).toEqual([])
})
