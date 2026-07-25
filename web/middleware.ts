import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isCustomerRole, isStaffRole } from "@/lib/auth/roles";

async function getProfileRole(
  supabase: ReturnType<typeof createServerClient>,
  userId: string
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  return profile?.role ?? "customer";
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookies: Array<{
            name: string;
            value: string;
            options?: CookieOptions;
          }>
        ) {
          cookies.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({
            request,
          });

          cookies.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isStaffArea =
    path.startsWith("/dashboard") ||
    path.startsWith("/admin") ||
    path.startsWith("/pos");
  const isAuthPage = path === "/login" || path === "/signup" || path === "/register";

  if (isStaffArea && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", path);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isStaffArea) {
    const role = await getProfileRole(supabase, user.id);
    if (isCustomerRole(role)) {
      return NextResponse.redirect(new URL("/welcome", request.url));
    }
  }

  if (user && path.startsWith("/admin")) {
    const role = await getProfileRole(supabase, user.id);
    if (role !== "admin" && role !== "super_admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  if (user && isAuthPage) {
    const role = await getProfileRole(supabase, user.id);
    if (isStaffRole(role) && !isCustomerRole(role)) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (isCustomerRole(role)) {
      return NextResponse.redirect(new URL("/welcome", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/pos/:path*",
    "/login",
    "/signup",
    "/register",
  ],
};
