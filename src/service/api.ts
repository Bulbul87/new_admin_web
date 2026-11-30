
const BASE_URL = "https://api.senioramerica.us/api";

interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
}

class ApiService {
  private refreshPromise: Promise<string | null> | null = null;
  private sessionExpired = false;

  private getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem("adminToken");

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private shouldSkipRefresh(endpoint: string): boolean {
    const excluded = [
      "/auth/login",
      "/auth/register",
      "/auth/refresh",
      "/auth/change-password",
      "/auth/forgot-password",
      "/auth/reset-password",
      "/auth/reset-password-with-otp",
      "/auth/verify-password-reset-otp",
    ];

    return excluded.some((path) => endpoint.startsWith(path));
  }

  private async parseResponse(response: Response): Promise<any> {
    const text = await response.text();

    if (!text) return {};

    try {
      return JSON.parse(text);
    } catch {
      return { message: text };
    }
  }

  private async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const refreshToken = localStorage.getItem("adminRefreshToken");

        if (!refreshToken) {
          return null;
        }

        const response = await fetch(
          `${BASE_URL}/auth/refresh`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ refreshToken }),
          }
        );

        const result = await this.parseResponse(response);

        if (!response.ok) {
          throw new Error(
            result.message || "Session refresh failed"
          );
        }

        const tokens = result?.data || result;

        const newAccessToken = tokens?.accessToken;
        const newRefreshToken = tokens?.refreshToken;

        if (!newAccessToken) {
          throw new Error("New access token not received");
        }

        localStorage.setItem("adminToken", newAccessToken);

        if (newRefreshToken) {
          localStorage.setItem(
            "adminRefreshToken",
            newRefreshToken
          );
        }

        this.sessionExpired = false;

        return newAccessToken;

      } catch (error) {
        console.error("Token refresh failed:", error);
        return null;
      }
    })();

    try {
      return await this.refreshPromise;
    } finally {
      this.refreshPromise = null;
    }
  }

  private handleSessionExpired() {
    if (this.sessionExpired) return;

    this.sessionExpired = true;

    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminRefreshToken");
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminRole");

    if (window.location.pathname !== "/login") {
      window.location.replace("/login");
    }
  }

  private async executeRequest<T>(
    endpoint: string,
    options: RequestOptions,
    fullResponse: boolean = false
  ): Promise<T> {
    const method = options.method || "GET";

    const makeRequest = () => {
      const config: RequestInit = {
        method,
        headers: {
          ...this.getAuthHeaders(),
          ...options.headers,
        },
      };

      if (options.body !== undefined) {
        config.body = JSON.stringify(options.body);
      }

      return config;
    };

    let config = makeRequest();

    let response = await fetch(
      `${BASE_URL}${endpoint}`,
      config
    );

    let data = await this.parseResponse(response);

    if (
      response.status === 401 &&
      !this.shouldSkipRefresh(endpoint)
    ) {
      const usedToken =
        (config.headers as Record<string, string>)?.Authorization;

      const latestToken = localStorage.getItem("adminToken");

      let newToken: string | null = null;

      // Another request may already have refreshed the token.
      if (
        latestToken &&
        usedToken !== `Bearer ${latestToken}`
      ) {
        newToken = latestToken;
      } else {
        newToken = await this.refreshAccessToken();
      }

      if (newToken) {
        config = makeRequest();

        response = await fetch(
          `${BASE_URL}${endpoint}`,
          config
        );

        data = await this.parseResponse(response);
      }

      if (!newToken || response.status === 401) {
        this.handleSessionExpired();
      }
    }

    if (!response.ok) {
      throw new Error(data.message || "API Error");
    }

    if (fullResponse) {
      return data as T;
    }

    return (data?.data ?? data) as T;
  }

  async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    try {
      console.log(
        `API: ${options.method || "GET"} ${BASE_URL}${endpoint}`
      );

      return await this.executeRequest<T>(
        endpoint,
        options
      );
    } catch (error) {
      console.error("API ERROR:", error);
      throw error;
    }
  }

  get<T>(endpoint: string) {
    return this.request<T>(endpoint, {
      method: "GET",
    });
  }

  getFullResponse<T>(endpoint: string): Promise<T> {
    return this.executeRequest<T>(
      endpoint,
      { method: "GET" },
      true
    );
  }

  post<T>(endpoint: string, body: any) {
    return this.request<T>(endpoint, {
      method: "POST",
      body,
    });
  }

  put<T>(endpoint: string, body: any) {
    return this.request<T>(endpoint, {
      method: "PUT",
      body,
    });
  }

  patch<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: "PATCH",
      body: data,
    });
  }

  delete<T>(endpoint: string) {
    return this.request<T>(endpoint, {
      method: "DELETE",
    });
  }
}

export const api = new ApiService();
