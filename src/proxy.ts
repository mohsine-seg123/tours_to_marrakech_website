import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

const ALLOWED_EXT =/\.(ico|png|jpe?g|webp|avif|svg|gif|css|js|map|woff2?|ttf|xml|txt|json|webmanifest|pdf|mp4|webm)$/i;

const BLOCKED_PREFIX =/^\/(wp-|wordpress|wp$|xmlrpc|phpmyadmin|pma|cgi-bin|vendor|backups?|actuator|server-status|config|setup|install|administrator|joomla|drupal|typo3|solr|jenkins|console|owa|ecp)/i;

const gone = () =>
  new NextResponse(null, {
    status: 410,
    headers: { "Cache-Control": "public, max-age=86400" },
  });

export default function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/.well-known/traffic-advice") {
    return new NextResponse("[]", {
      status: 200,
      headers: {
        "Content-Type": "application/trafficadvice+json",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  // 2. Autres /.well-known : on laisse passer (certificats, etc.)
  if (pathname.startsWith("/.well-known/")) {
    return NextResponse.next();
  }

  // 3. Fichiers cachés (/.env, /.git, /.aws...) : rejet immédiat
  if (/(^|\/)\.[^/]/.test(pathname)) return gone();

  // 4. Fichier avec extension non autorisée (.php, .asp, .jsp, .sql, .bak...)
  const lastSegment = pathname.split("/").pop() ?? "";
  if (lastSegment.includes(".") && !ALLOWED_EXT.test(lastSegment)) {
    return gone();
  }

  // 5. Préfixes de CMS inexistants
  if (BLOCKED_PREFIX.test(pathname)) return gone();

  // 6. Pages normales : next-intl
  return intlMiddleware(req);
}

export const config = {
  matcher: [
    "/((?!api(?:/|$)|admin(?:/|$)|_next|_vercel|.*\\.(?:ico|png|jpe?g|webp|avif|svg|gif|css|js|map|woff2?|ttf|xml|txt|json|webmanifest|pdf|mp4|webm)$).*)",
  ],
};
