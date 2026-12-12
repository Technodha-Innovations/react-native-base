// created by Lakshit Desai
import config from '../../config/runtimeConfig';

// Public credentials for local UI previews; never create an authenticated session.
export const demoCredentials = {
  email: 'demo@xtensoft.com',
  password: 'Demo@123',
};

export function isDemoLoginEnabled(settings = config) {
  return settings.environment === 'development' && !settings.features.auth;
}

export function matchesDemoCredentials({ email, password }) {
  return (
    email.trim().toLowerCase() === demoCredentials.email &&
    password === demoCredentials.password
  );
}
