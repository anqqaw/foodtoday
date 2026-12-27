import axios from "axios";
import { clearToken, getToken } from "./auth";

const ENDPOINT = import.meta.env.VITE_ENDPOINT || 'http://localhost:9000';

const client = axios.create({ baseURL: `${ENDPOINT}/api` });

client.interceptors.request.use((config) => {
  const token = getToken();
  if (!token) throw new Error("No authentication token found");
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Clear stale token and redirect to login on any 401
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearToken();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export interface IngredientDetail {
  name: string;
  unit?: string;
  qty?: number;
}

export interface Dinner {
  id: number;
  title: string;
  description: string | null;
  serves: number;
  preparationTime: number;
  totalTime: number;
  images: string[] | null;
  ingredients: IngredientDetail[] | null;
  steps: string[] | null;
}

export interface DinnerSearchFilters {
  maxPrepTime?: number;
}

export interface ShoppingListItem {
  id: number;
  title: string;
  completed: boolean;
}

export interface ShoppingListResponse {
  shoppingList: ShoppingListItem[];
}

// Email login goes past the shared client: a 401 there means a wrong password, not a stale token.
export const authenticate = async (
  path: 'login' | 'register',
  email: string,
  password: string
): Promise<string> => {
  const response = await axios.post<{ token: string }>(`${ENDPOINT}/api/${path}`, { email, password });
  return response.data.token;
};

export const fetchDinnerDetails = async (id: string): Promise<Dinner> =>
  (await client.get<Dinner>(`/dinners/${id}`)).data;

export const fetchRandomDinner = async (excludeIds: number[] = []): Promise<Dinner> =>
  (await client.get<{ dinner: Dinner }>('/dinners/random', {
    params: { exclude: excludeIds.join(',') || undefined },
  })).data.dinner;

export const searchDinners = async (
  query: string,
  filters: DinnerSearchFilters = {}
): Promise<Dinner[]> =>
  (await client.get<{ dinners: Dinner[] }>('/dinners', { params: { query, ...filters } })).data.dinners;

export const addToShoppingList = async (id: number, serves: number): Promise<{ added: number }> =>
  (await client.get<{ added: number }>(`/dinners/${id}/addtoshoppinglist`, { params: { serves } })).data;

export const fetchShoppingList = async (): Promise<ShoppingListResponse> =>
  (await client.get<ShoppingListResponse>('/users/shoppinglist')).data;

export const clearShoppingList = async (onlyCompleted = false): Promise<ShoppingListResponse> =>
  (await client.get<ShoppingListResponse>('/users/clearshoppinglist', {
    params: { completed: onlyCompleted || undefined },
  })).data;

export const deleteFromShoppingList = async (id: number): Promise<ShoppingListResponse> =>
  (await client.delete<ShoppingListResponse>(`/users/shoppinglist/${id}`)).data;

export const toggleItemCompleted = async (id: number): Promise<ShoppingListResponse> =>
  (await client.get<ShoppingListResponse>(`/users/shoppinglist/${id}/toggle`)).data;

export const createShoppingListItem = async (title: string): Promise<ShoppingListItem> =>
  (await client.get<ShoppingListItem>('/users/createShoppingListItem', { params: { title } })).data;

export const fetchBookmarks = async (): Promise<number[]> =>
  (await client.get<{ dinnerIds: number[] }>('/users/bookmarks')).data.dinnerIds;

export const addBookmark = async (dinnerId: number): Promise<number[]> =>
  (await client.put<{ dinnerIds: number[] }>(`/users/bookmarks/${dinnerId}`)).data.dinnerIds;

export const removeBookmark = async (dinnerId: number): Promise<number[]> =>
  (await client.delete<{ dinnerIds: number[] }>(`/users/bookmarks/${dinnerId}`)).data.dinnerIds;

export const fetchSettings = async (): Promise<Record<string, unknown>> =>
  (await client.get<{ settings: Record<string, unknown> }>('/users/settings')).data.settings;

export const updateSettings = async (
  patch: Record<string, unknown>
): Promise<Record<string, unknown>> =>
  (await client.put<{ settings: Record<string, unknown> }>('/users/settings', patch)).data.settings;
