import Medusa from '@medusajs/js-sdk';

export const MEDUSA_BACKEND_URL =
  import.meta.env.PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000';

export const MEDUSA_PUBLISHABLE_KEY =
  import.meta.env.PUBLIC_MEDUSA_PUBLISHABLE_KEY || '';

export const GOOGLE_CLIENT_ID =
  import.meta.env.PUBLIC_GOOGLE_CLIENT_ID || '';

export const medusa = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL,
  publishableKey: MEDUSA_PUBLISHABLE_KEY,
  auth: {
    type: 'jwt',
  },
});
