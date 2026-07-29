// Azure AD (Entra ID) app registration config for MSAL.
// Set these via build-time env vars injected by CI/CD.
export const msalConfig = {
  auth: {
    clientId: import.meta.env.VITE_AZURE_CLIENT_ID,
    authority: `https://login.microsoftonline.com/${import.meta.env.VITE_AZURE_TENANT_ID}`,
    redirectUri: window.location.origin
  },
  cache: {
    cacheLocation: 'sessionStorage'
  }
};

export const apiScopes = [`api://${import.meta.env.VITE_AZURE_CLIENT_ID}/access_as_user`];
