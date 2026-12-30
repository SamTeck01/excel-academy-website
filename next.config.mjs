/** @type {import('next').NextConfig} */
export default {
  images: { unoptimized: true },
  // The files the course covers are drawn from.
  experimental: { outputFileTracingIncludes: { "/covers/[[]art[]]/name.webp": ["./public/covers/art/*.webp", "./lib/covers/*.ttf"] } },
  // Old WordPress/static addresses keep working.
  // The API is reached through this domain: Render's own address is blocked on some Nigerian networks.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: "https://excel-academy-api-deic.onrender.com/api/:path*" },
      // The phone app as a web page, for trying it on an iPhone. Built from the app's own code.
      { source: "/iphone", destination: "/iphone/index.html" },
    ];
  },
  // The app file must reach the phone as an app, not a zip.
  async headers() {
    return [
      {
        source: "/download/:file(.*\\.apk)",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: "attachment" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/:page(index|about|contact|blog|terms|privacy-policy|courses).html", destination: "/:page", permanent: true },
      { source: "/index", destination: "/", permanent: true },
      { source: "/courses/:slug*", has: [{ type: "host", value: "courses.excelacademyonline.com" }], destination: "https://excelacademyonline.com/courses", permanent: false },
    ];
  },
};
