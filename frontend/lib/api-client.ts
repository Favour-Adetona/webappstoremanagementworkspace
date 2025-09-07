// API Client for Retail Operations Backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"

interface ApiResponse<T = any> {
  success: boolean
  message: string
  data?: T
  pagination?: {
    page: number
    limit: number
    total: number
    pages: number
  }
  error?: any
}

class ApiClient {
  private baseURL: string
  private token: string | null = null

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL
    // Initialize token from localStorage if available
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("auth_token")
    }
  }

  // Set authentication token
  setToken(token: string) {
    this.token = token
    if (typeof window !== "undefined") {
      localStorage.setItem("auth_token", token)
    }
  }

  // Clear authentication token
  clearToken() {
    this.token = null
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token")
      localStorage.removeItem("currentUser")
    }
  }

  // Get authentication headers
  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    }

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }

    return headers
  }

  // Generic request method
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`

    const config: RequestInit = {
      headers: this.getHeaders(),
      ...options,
    }

    try {
      const response = await fetch(url, config)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`)
      }

      return data
    } catch (error) {
      console.error("API request failed:", error)
      throw error
    }
  }

  // HTTP Methods
  async get<T>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    const url = params ? `${endpoint}?${new URLSearchParams(params)}` : endpoint
    return this.request<T>(url, { method: "GET" })
  }

  async post<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "DELETE" })
  }

  // Authentication API
  auth = {
    register: (userData: {
      username: string
      email?: string
      name: string
      password: string
      role?: string
    }) => this.post("/auth/register", userData),

    login: async (credentials: { username: string; password: string }) => {
      const response = await this.post("/auth/login", credentials)
      if (response.success && response.data?.token) {
        this.setToken(response.data.token)
        // Store user data
        if (typeof window !== "undefined") {
          localStorage.setItem("currentUser", JSON.stringify(response.data.user))
        }
      }
      return response
    },

    logout: async () => {
      const response = await this.post("/auth/logout")
      this.clearToken()
      return response
    },

    getProfile: () => this.get("/auth/profile"),
    updateProfile: (data: { name?: string; email?: string }) => this.put("/auth/profile", data),
    changePassword: (data: { currentPassword: string; newPassword: string }) =>
      this.post("/auth/change-password", data),
  }

  // Products API
  products = {
    getAll: (params?: {
      page?: number
      limit?: number
      category?: string
      search?: string
      lowStock?: boolean
      expiring?: boolean
      sortBy?: string
      sortOrder?: "asc" | "desc"
    }) => this.get("/products", params),

    getById: (id: number) => this.get(`/products/${id}`),

    create: (productData: any) => this.post("/products", productData),

    update: (id: number, productData: any) => this.put(`/products/${id}`, productData),

    delete: (id: number) => this.delete(`/products/${id}`),

    adjustStock: (
      id: number,
      adjustment: {
        quantity: number
        reason: string
        type: "IN" | "OUT" | "ADJUSTMENT"
      },
    ) => this.post(`/products/${id}/adjust-stock`, adjustment),

    getCategories: () => this.get("/products/categories"),
    getLowStock: () => this.get("/products/low-stock"),
    getExpiring: (days?: number) => this.get("/products/expiring", days ? { days } : undefined),
  }

  // Sales API
  sales = {
    getAll: (params?: {
      page?: number
      limit?: number
      startDate?: string
      endDate?: string
      userId?: number
      sortBy?: string
      sortOrder?: "asc" | "desc"
    }) => this.get("/sales", params),

    getById: (id: number) => this.get(`/sales/${id}`),

    create: (saleData: {
      items: Array<{
        productId: number
        quantity: number
        price: number
      }>
      discount?: number
      discountAmount?: number
      total: number
    }) => this.post("/sales", saleData),

    getStats: (params?: { startDate?: string; endDate?: string }) => this.get("/sales/stats", params),

    getToday: () => this.get("/sales/today"),
  }

  // Users API (Admin only)
  users = {
    getAll: (params?: {
      page?: number
      limit?: number
      role?: string
      isActive?: boolean
      search?: string
    }) => this.get("/users", params),

    getById: (id: number) => this.get(`/users/${id}`),

    update: (id: number, userData: any) => this.put(`/users/${id}`, userData),

    deactivate: (id: number) => this.put(`/users/${id}/deactivate`),

    reactivate: (id: number) => this.put(`/users/${id}/reactivate`),

    getActivity: (id: number, params?: { page?: number; limit?: number }) => this.get(`/users/${id}/activity`, params),
  }

  // Wholesalers API
  wholesalers = {
    getAll: (params?: {
      page?: number
      limit?: number
      search?: string
      sortBy?: string
      sortOrder?: "asc" | "desc"
    }) => this.get("/wholesalers", params),

    getById: (id: number) => this.get(`/wholesalers/${id}`),

    create: (wholesalerData: any) => this.post("/wholesalers", wholesalerData),

    update: (id: number, wholesalerData: any) => this.put(`/wholesalers/${id}`, wholesalerData),

    delete: (id: number) => this.delete(`/wholesalers/${id}`),

    addProduct: (id: number, productData: any) => this.post(`/wholesalers/${id}/products`, productData),

    removeProduct: (id: number, productId: number) => this.delete(`/wholesalers/${id}/products/${productId}`),
  }

  // Audit API (Admin only)
  audit = {
    getLogs: (params?: {
      page?: number
      limit?: number
      action?: string
      userId?: number
      startDate?: string
      endDate?: string
    }) => this.get("/audit", params),

    getStats: (params?: { startDate?: string; endDate?: string }) => this.get("/audit/stats", params),

    exportLogs: (params?: { startDate?: string; endDate?: string }) => this.get("/audit/export", params),

    cleanup: (olderThanDays: number) => this.post("/audit/cleanup", { olderThanDays }),
  }
}

// Create and export a singleton instance
export const apiClient = new ApiClient()

// Helper functions for backward compatibility
export function getCurrentUser() {
  if (typeof window === "undefined") return null
  const userStr = localStorage.getItem("currentUser")
  return userStr ? JSON.parse(userStr) : null
}

export function isAdmin() {
  const user = getCurrentUser()
  return user && user.role === "ADMIN"
}

export function isAuthenticated() {
  return !!apiClient["token"] && !!getCurrentUser()
}
