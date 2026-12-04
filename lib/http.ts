import { NextResponse } from "next/server";

export function requestOrigin(request: Request): string {
  const host = request.headers.get("host");
  const forwarded = request.headers.get("x-forwarded-proto");
  const proto = forwarded ?? new URL(request.url).protocol.replace(":", "");
  return host ? `${proto}://${host}` : new URL(request.url).origin;
}

export function isSecureRequest(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  const proto = forwarded ?? new URL(request.url).protocol.replace(":", "");
  return proto === "https";
}

export function redirectToPath(request: Request, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, requestOrigin(request)), 303);
}
