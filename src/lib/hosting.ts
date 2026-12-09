import "server-only";
import { isIP } from "node:net";

export function isNetlify() {
  return (
    process.env.AURAKICKS_NETLIFY_BUILD === "true" ||
    process.env.NETLIFY === "true" ||
    Boolean(process.env.SITE_ID && process.env.URL)
  );
}

export function isServerless() {
  return isNetlify() || Boolean(process.env.VERCEL);
}

export function clientIp(headers: Pick<Headers, "get">) {
  const address = isNetlify()
    ? headers.get("x-nf-client-connection-ip")
    : process.env.VERCEL
      ? headers.get("x-vercel-forwarded-for")
      : null;
  return address && isIP(address) ? address : null;
}
