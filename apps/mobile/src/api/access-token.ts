type AccessToken = string | null;

let accessToken: AccessToken = null;

export function getAccessToken(): AccessToken {
  return accessToken;
}

export function setAccessToken(token: AccessToken): void {
  accessToken = token;
}
