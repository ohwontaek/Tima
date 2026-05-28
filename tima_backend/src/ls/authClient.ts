import { env } from "../config/env.js";

interface TokenResponse {
  access_token: string;
  expires_in?: number;
  token_type?: string;
}

export class LSAuthClient {
  private accessToken: string | null = null;
  private expiresAt = 0;
  private pendingToken: Promise<string> | null = null;

  async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.accessToken && now < this.expiresAt - 60_000) {
      return this.accessToken;
    }

    this.pendingToken ??= this.issueToken().finally(() => {
      this.pendingToken = null;
    });

    return this.pendingToken;
  }

  invalidate(): void {
    this.accessToken = null;
    this.expiresAt = 0;
  }

  private async issueToken(): Promise<string> {
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      appkey: env.lsAppKey,
      appsecretkey: env.lsAppSecret,
      scope: "oob",
    });

    const response = await fetch(`${env.lsBaseUrl}/oauth2/token`, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`LS OAuth token request failed: ${response.status} ${text}`);
    }

    const json = (await response.json()) as Partial<TokenResponse>;
    if (!json.access_token) {
      throw new Error("LS OAuth token response did not include access_token");
    }

    const expiresInSeconds = typeof json.expires_in === "number" ? json.expires_in : 86_400;
    this.accessToken = json.access_token;
    this.expiresAt = Date.now() + expiresInSeconds * 1000;

    return this.accessToken;
  }
}
