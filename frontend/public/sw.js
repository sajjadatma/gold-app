const CACHE_PREFIX = "zarnegar-public-"
const CACHE_NAME = `${CACHE_PREFIX}v2`
const OFFLINE_URL = "/offline.html"
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/pwa/icon-192.png",
  "/pwa/icon-512.png",
  "/pwa/icon-maskable-512.png",
  "/pwa/apple-touch-icon.png",
]
const NETWORK_ONLY_PATHS = [
  "/api",
  "/admin",
  "/login",
  "/signup",
  "/reset-password",
  "/recover-password",
]

function isNetworkOnly(pathname) {
  return NETWORK_ONLY_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  )
}

async function handleNavigation(request) {
  try {
    return await fetch(request, { cache: "no-store" })
  } catch {
    const cache = await caches.open(CACHE_NAME)
    const offline = await cache.match(OFFLINE_URL)
    if (offline) return offline
    return new Response("زرنگار در حال حاضر در دسترس نیست.", {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    })
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return
  if (request.mode !== "navigate") return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isNetworkOnly(url.pathname)) return

  event.respondWith(handleNavigation(request))
})
