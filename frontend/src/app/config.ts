// src/app/config.ts
export const APP_CONFIG = {
  APP_NAME: 'Roast Arena',
  APP_TAGLINE: 'Words Only. No Consequences.',
  API_URL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  WS_URL: import.meta.env.VITE_WS_URL || 'ws://localhost:3000',
  MAX_ROUNDS: 5,
  ROUND_DURATION: 60,
  MAX_MESSAGE_LENGTH: 280,
} as const;