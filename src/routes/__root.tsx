import { createRootRoute, HeadContent, Link, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { GoogleAnalytics } from "@/components/google-analytics";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { SiteShell } from "@/components/site-shell";
import { loadPublicSchedule } from "@/lib/schedule-overrides.functions";
import appCss from "../styles.css?url";

const APP_NAME = "SpaceBat";

function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="burst mx-auto w-fit">404</p>
      <h1 className="mt-6 font-display text-5xl tracking-wide">Lost after the tower</h1>
      <p className="mt-3 text-muted">That page isn’t on this pad.</p>
      <Link to="/" className="mt-8 inline-block font-display text-xl text-crimson hover:underline">
        Back to the splash
      </Link>
    </div>
  );
}

export const Route = createRootRoute({
  loader: async () => ({
    scheduleNowMs: Date.now(),
    scheduleExceptions: await loadPublicSchedule(),
  }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: APP_NAME },
      {
        name: "description",
        content:
          "SpaceBat — John and Dan’s podcast, started from their phone calls and named for a bat who rode Discovery into space. That ride is the origin of a new superhero. The comic is separate. Stay tuned.",
      },
      { name: "theme-color", content: "#f6e7c1" },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Bangers&display=swap",
      },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  notFoundComponent: NotFound,
  component: () => (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="bg-paper text-ink">
        <PreviewHostBridge />
        <GoogleAnalytics />
        <AuthProvider>
          <SiteShell>
            <Outlet />
          </SiteShell>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});
