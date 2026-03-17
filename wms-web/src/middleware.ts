import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Admin protected routes — require Supabase auth
const PROTECTED_PATHS = ["/", "/inventory", "/items", "/customers", "/orders", "/picking", "/receiving", "/map", "/users", "/settings", "/locations", "/warehouses"];
// Admin auth routes — redirect to dashboard if already logged in
const AUTH_PATHS = ["/login", "/forgot-password", "/reset-password", "/setup", "/first-login"];
// Client portal routes
const CLIENT_PROTECTED_PATHS = ["/client/dashboard"];
const CLIENT_AUTH_PATHS = ["/client/login"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // --- Client Portal Routes (JWT-based, no Supabase) ---
  const isClientProtected = CLIENT_PROTECTED_PATHS.some(p => pathname.startsWith(p));
  const isClientAuth = CLIENT_AUTH_PATHS.some(p => pathname.startsWith(p));

  if (isClientProtected || isClientAuth) {
    // Client auth is handled client-side via localStorage + ClientAuthProvider.
    // The dashboard page itself checks isAuthenticated and redirects.
    // Middleware just lets client routes pass through.
    return response;
  }

  // --- Admin Routes (Supabase-based) ---
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();

    const isProtectedPath = PROTECTED_PATHS.some(
      (p) => p === pathname || (p !== "/" && pathname.startsWith(p))
    );
    const isAuthPath = AUTH_PATHS.some((p) => pathname.startsWith(p));

    if (isProtectedPath && !user) {
      // Not logged in — redirect to login
      const loginUrl = new URL("/login", request.url);
      return NextResponse.redirect(loginUrl);
    }

    if (isAuthPath && user && pathname !== "/first-login" && pathname !== "/reset-password") {
      // Already logged in — redirect to dashboard
      return NextResponse.redirect(new URL("/", request.url));
    }
  } catch {
    // If Supabase is misconfigured — let the request through
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
