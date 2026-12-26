import type { AuthSchema } from '@tinya-code/gas-admin-ui';

export const authSchema: AuthSchema = {
  providers: ['google'],
  loginFields: [],
  firebase: {
    exchangeEndpoint: '/auth/firebase',
  },
  redirectAfterLogin: '/dashboard',
  rememberMe: false,
};
