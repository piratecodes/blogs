import { jwtVerify, SignJWT } from "jose";

export const ACCESS_COOKIE = "sb_access";
export const REFRESH_COOKIE = "sb_refresh";

const JWT_ISSUER = "serviceblog";
const JWT_AUDIENCE = "serviceblog-desk";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CRITICAL: JWT_SECRET must be configured in production.");
    }
    return new TextEncoder().encode("dev_only_service_blog_secret_key");
  }
  return new TextEncoder().encode(secret);
}

export async function signJwtToken(payload, expiresIn) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setExpirationTime(expiresIn)
    .sign(getJwtSecret());
}

export async function verifyJwtSafe(token, expectedType = null) {
  if (!token || typeof token !== "string" || token.split(".").length !== 3) {
    return null;
  }
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (expectedType && payload?.type !== expectedType) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
