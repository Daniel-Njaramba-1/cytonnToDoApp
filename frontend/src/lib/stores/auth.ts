import { browser } from "$app/environment";
import { goto } from "$app/navigation";
import { get, writable } from "svelte/store";

interface AuthState {
    token: string | null;
    isAuthenticated: boolean;
    user: UserData | null;
    isLoading: boolean;
    error: string | null;
}

interface UserData {
    id: number;
    email: string;
    name: string;
}

interface LoginResponse {
    success: boolean;
    token?: string;
    user?: UserData;
    error?: string;
}

interface RegisterResponse {
    success: boolean;
    token?: string;
    user?: UserData;
    error?: string;
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
let csrfToken: string | null = null;

async function getCsrfToken(): Promise<string> {
    if (csrfToken) return csrfToken;
 
    try {
        const response = await fetch(`${API_BASE}/sanctum/csrf-cookie`, {
            method: "GET",
            credentials: "include",
        });
 
        if (!response.ok) {
            throw new Error("Failed to fetch CSRF token");
        }
 
        // Extract CSRF token from XSRF-TOKEN cookie
        const cookie = document.cookie
            .split("; ")
            .find((row) => row.startsWith("XSRF-TOKEN="));
 
        if (cookie) {
            csrfToken = decodeURIComponent(cookie.split("=")[1]);
        }
 
        return csrfToken || "";
    } catch (error) {
        console.error("CSRF token fetch error:", error);
        return "";
    }
}

function setCookie(name: string, value: string, days: number = 365) {
    if (!browser) return;
    const expires = new Date(Date.now() + days * 86400000).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax; Secure`;
}

function getCookie(name: string): string | null {
    if (!browser) return null;
    const cookies = document.cookie.split(";");
    for (let cookie of cookies) {
        const [cookieName, cookieValue] = cookie.trim().split("=");
        if (cookieName === name) {
            return decodeURIComponent(cookieValue);
        }
    }
    return null;
}

function deleteCookie(name: string) {
    if (!browser) return;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax; Secure`;
}

// get intial values from cookie
const storedToken = browser ? getCookie("authToken") : null;
let initialUser: UserData | null = null;

if (browser && getCookie("userData")) {
    try {
        initialUser = JSON.parse(getCookie("userData") || "null");
    } catch (e) {
        console.error("Failed to parse user data, error:", e);
    }
}

export const PUBLIC_ROUTES = ["/login", "/register"];
export const PROTECTED_ROUTES = ["/"]; 

export const auth = writable<AuthState>({
    token: storedToken,
    isAuthenticated: !!storedToken,
    user: initialUser,
    isLoading: false,
    error: null,
});

export const isAuthInitialized = writable<boolean>(false);

export const authHelpers = {
    initializeAuth: async (): Promise<void> => {
        if (!browser) return;
 
        try {
            await getCsrfToken();
            
            const { token } = get(auth);
            if (token) {
                const userResponse = await fetch(`${API_BASE}/api/user`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    credentials: "include",
                });
 
                if (!userResponse.ok) {
                    authHelpers.logout();
                    isAuthInitialized.set(true);
                    return;
                }
 
                const userData = await userResponse.json();
                const user = userData.data || userData;
 
                auth.update((state) => ({
                    ...state,
                    user,
                    isAuthenticated: true,
                }));
            }
 
            isAuthInitialized.set(true);
        } catch (error) {
            console.error("Auth initialization error:", error);
            isAuthInitialized.set(true);
        }
    },
 
    
    register: async (
        name: string,
        email: string,
        password: string,
        password_confirmation: string
    ): Promise<RegisterResponse> => {
        auth.update((state) => ({ ...state, isLoading: true, error: null }));
 
        try {
            // Fetch CSRF token first
            const csrf = await getCsrfToken();
 
            const response = await fetch(`${API_BASE}/api/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-CSRF-TOKEN": csrf,
                },
                credentials: "include",
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    password_confirmation,
                }),
            });
 
            const data = await response.json();
 
            if (!response.ok) {
                const errorMessage =
                    data.message || data.error || "Failed to register";
                auth.update((state) => ({
                    ...state,
                    isLoading: false,
                    error: errorMessage,
                }));
                return {
                    success: false,
                    error: errorMessage,
                };
            }
 
            const token = data.token || data.data?.token;
            const user = data.user || data.data?.user;
 
            if (token) {
                setCookie("authToken", token);
            }
            if (user) {
                setCookie("userData", JSON.stringify(user));
            }
 
            auth.update((state) => ({
                ...state,
                token: token || null,
                isAuthenticated: !!token,
                user: user || null,
                isLoading: false,
                error: null,
            }));
 
            return {
                success: true,
                token,
                user,
            };
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Unknown error occurred";
            console.error("Registration error:", error);
            auth.update((state) => ({
                ...state,
                isLoading: false,
                error: errorMessage,
            }));
            return {
                success: false,
                error: errorMessage,
            };
        }
    },
 
    
    login: async (email: string, password: string): Promise<LoginResponse> => {
        auth.update((state) => ({ ...state, isLoading: true, error: null }));
 
        try {
            // Fetch CSRF token first
            const csrf = await getCsrfToken();
 
            const response = await fetch(`${API_BASE}/api/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-CSRF-TOKEN": csrf,
                },
                credentials: "include",
                body: JSON.stringify({ email, password }),
            });
 
            const data = await response.json();
 
            if (!response.ok) {
                const errorMessage =
                    data.message || data.error || "Failed to login";
                auth.update((state) => ({
                    ...state,
                    isLoading: false,
                    error: errorMessage,
                }));
                return {
                    success: false,
                    error: errorMessage,
                };
            }
 
            // Handle response - may have data wrapper
            const token = data.token || data.data?.token;
            const user = data.user || data.data?.user;
 
            if (token) {
                setCookie("authToken", token);
            }
            if (user) {
                setCookie("userData", JSON.stringify(user));
            }
 
            auth.update((state) => ({
                ...state,
                token: token || null,
                isAuthenticated: !!token,
                user: user || null,
                isLoading: false,
                error: null,
            }));
 
            return {
                success: true,
                token,
                user,
            };
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Unknown error occurred";
            console.error("Login error:", error);
            auth.update((state) => ({
                ...state,
                isLoading: false,
                error: errorMessage,
            }));
            return {
                success: false,
                error: errorMessage,
            };
        }
    },
 
    /**
     * Logout user and clear auth state
     */
    logout: async () => {
        auth.update((state) => ({ ...state, isLoading: true }));
 
        try {
            const { token } = get(auth);
            if (token) {
                const csrf = await getCsrfToken();
 
                await fetch(`${API_BASE}/api/logout`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                        Accept: "application/json",
                        "X-CSRF-TOKEN": csrf,
                    },
                    credentials: "include",
                });
            }
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            deleteCookie("authToken");
            deleteCookie("userData");
            csrfToken = null;
 
            auth.update((state) => ({
                ...state,
                token: null,
                isAuthenticated: false,
                user: null,
                isLoading: false,
                error: null,
            }));
 
            await goto("/login");
        }
    },
 
   
    getAuthHeader: (): Record<string, string> => {
        const { token } = get(auth);
        if (!token) return {};
        return { Authorization: `Bearer ${token}` };
    },
 
    
    fetchWithAuth: async (
        endpoint: string,
        options: RequestInit = {}
    ): Promise<Response> => {
        const { token } = get(auth);
        const csrf = await getCsrfToken();
 
        const headers = new Headers(options.headers || {});
        headers.set("Content-Type", "application/json");
        headers.set("Accept", "application/json");
 
        if (token) {
            headers.set("Authorization", `Bearer ${token}`);
        }
 
        // Add CSRF token for state-changing requests
        if (["POST", "PUT", "PATCH", "DELETE"].includes(options.method || "GET")) {
            headers.set("X-CSRF-TOKEN", csrf);
        }
 
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers,
            credentials: "include",
        });
 
        // Handle 401 - token expired
        if (response.status === 401) {
            auth.update((state) => ({
                ...state,
                token: null,
                user: null,
                isAuthenticated: false,
                error: "Session expired. Please log in again.",
            }));
            deleteCookie("authToken");
            deleteCookie("userData");
            await goto("/login");
        }
 
        return response;
    },

    refreshAuthStateFromCookies: () => {
        if (!browser) return false;
 
        const token = getCookie("authToken");
        let user = null;
 
        try {
            const userData = getCookie("userData");
            if (userData) {
                user = JSON.parse(userData);
            }
        } catch (e) {
            console.error("Failed to parse user data from cookie:", e);
        }
 
        auth.update((state) => ({
            ...state,
            token,
            isAuthenticated: !!token,
            user,
        }));
 
        return !!token;
    },
};