import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import {
  getServerClerkPublishableKey,
  getServerClerkSecretKey,
} from "@/lib/clerkConfig";

const isProtectedRoute = createRouteMatcher([
  "/datasets(.*)",
  "/audit(.*)",
  "/quality(.*)",
  "/studio(.*)",
]);

export default function proxy(
  request: NextRequest,
  event: NextFetchEvent
) {
  const publishableKey = getServerClerkPublishableKey();
  const secretKey = getServerClerkSecretKey();

  if (!publishableKey || !secretKey) {
    return NextResponse.next();
  }

  const clerkHandler = clerkMiddleware(
    async (auth, req) => {
      if (isProtectedRoute(req)) {
        await auth.protect();
      }
    },
    {
      publishableKey,
      secretKey,
      signInUrl: "/sign-in",
      signUpUrl: "/sign-up",
    }
  );

  return clerkHandler(request, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
