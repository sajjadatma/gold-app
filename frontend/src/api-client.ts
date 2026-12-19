import { client } from "./client/client.gen"

/**
 * The API client talks to the FastAPI backend with same-origin cookies.
 * In development Vite proxies `/api` to the backend, so requests stay
 * same-origin and the browser attaches the HttpOnly session cookie
 * automatically. No bearer token is stored or sent.
 */
client.setConfig({
  baseURL: import.meta.env.VITE_API_URL ?? "",
  withCredentials: true,
})
