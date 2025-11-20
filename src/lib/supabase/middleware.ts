// import { createServerClient } from "@supabase/ssr";
// import { jwtDecode } from "jwt-decode";
// import { NextRequest, NextResponse } from "next/server";

// export async function updateSession(request: NextRequest) {
//   let supabaseResponse = NextResponse.next({
//     request,
//   });
//   const url = request.nextUrl.clone();
//   const supabase = createServerClient(
//     process.env.NEXT_PUBLIC_SUPABASE_URL!,
//     process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
//     {
//       cookies: {
//         getAll() {
//           return request.cookies.getAll();
//         },
//         setAll(cookiesToSet) {
//           cookiesToSet.forEach(({ name, value }) =>
//             request.cookies.set(name, value)
//           );
//           supabaseResponse = NextResponse.next({
//             request,
//           });
//           cookiesToSet.forEach(({ name, value, options }) =>
//             supabaseResponse.cookies.set(name, value, options)
//           );
//         },
//       },
//     }
//   );
//   // refreshing the auth token
//   const {
//     data: { session },
//     error,
//   } = await supabase.auth.getSession();

//   const pathname: string = request.nextUrl.pathname as string;
//   if (!pathname.startsWith("/admin")) {
//     return supabaseResponse;
//   }
//   if (!session || error)
//     if (pathname !== "/admin/signin") {
//       url.pathname = "/admin/signin";
//       return NextResponse.redirect(url);
//     } else if (session) {
//       const { user_role } = jwtDecode(session.access_token) as {
//         user_role: string;
//       };
//       if (pathname === "/admin/signin") {
//         url.pathname = "/admin";
//         return NextResponse.redirect(url);
//       }
//       if (
//         (pathname as string).startsWith("/admin/admin") &&
//         !["super_admin"].includes(user_role)
//       ) {
//         url.pathname = "/admin";
//         return NextResponse.redirect(url);
//       }
//     }

//   return supabaseResponse;
// }
