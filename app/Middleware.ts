export interface Middleware {
  [key: string]: string
}

/**
 * The application's middleware aliases.
 *
 * Aliases may be used instead of class names to conveniently assign middleware to routes and groups.
 */
export default {
  'maintenance': 'Maintenance',
  'cors': 'Cors',
  'auth': 'Auth',
  'guest': 'Guest',
  'api': 'Api',
  'team': 'Team',
  'logger': 'Logger',
  'abilities': 'Abilities',
  'can': 'Can',
  'throttle': 'Throttle',
  'env': 'Env',
  'env:local': 'EnvLocal',
  'env:development': 'EnvDevelopment',
  'env:dev': 'EnvDevelopment',
  'env:staging': 'EnvStaging',
  'env:production': 'EnvProduction',
  'env:prod': 'EnvProduction',
  'role': 'Role',
  'permission': 'Permission',
  'verified': 'EnsureEmailIsVerified',
  'csrf': 'Csrf',
  'compress': 'Compress',
  // Hidden-field trap and time-on-form checks for public forms
  // (storage/framework/defaults/app/Middleware/Honeypot.ts). On POST /register
  // and POST /api/register.
  'honeypot': 'Honeypot',
  // Add more middleware aliases here
  // Note: Use ! prefix for negation (e.g., '!auth', '!env:development')
} satisfies Middleware
