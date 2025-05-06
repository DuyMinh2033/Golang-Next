/* eslint-disable @typescript-eslint/no-explicit-any */ // lib/fetcher.ts
"use server";
import HmacSHA256 from "crypto-js/hmac-sha256";
import encHex from "crypto-js/enc-hex";
import { cookies } from "next/headers";

const BASE_URL = process.env.NEXT_PUBLIC_ENDPOINT || "";

type FetcherOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  headers?: Record<string, string>;
  body?: any;
};

type Cookie = {
  name: string;
  value: string;
  path?: string;
  maxAge?: number;
};

const generateSignature = (
  data: any
): { signature: string; timestamp: number } => {
  const timestamp = Date.now();
  const payload = JSON.stringify({ data, timestamp });
  const hash = HmacSHA256(
    payload,
    process.env.NEXT_PUBLIC_SECRET_KEY_SIGNATURE || ""
  );
  return {
    signature: hash.toString(encHex),
    timestamp,
  };
};

/**
 * Extracts all cookies from Set-Cookie header
 */
function extractCookies(cookieHeader: string): Cookie[] {
  if (!cookieHeader) return [];

  // Split the cookie string by comma, but not commas inside quoted strings (for potential future values)
  const cookieParts = cookieHeader.split(/,(?![^"]*"(?:(?:[^"]*"){2})*[^"]*$)/);

  return cookieParts.map((cookiePart) => {
    const parts = cookiePart.split(";").map((p) => p.trim());
    const [nameValue, ...options] = parts;
    const [name, value] = nameValue.split("=");

    const cookie: Cookie = {
      name,
      value,
    };

    options.forEach((option) => {
      const [key, val] = option.split("=").map((p) => p.trim());
      if (key === "Path") {
        cookie.path = val;
      } else if (key === "Max-Age") {
        cookie.maxAge = parseInt(val, 10);
      }
      // Add other attributes as needed (Domain, Secure, HttpOnly, etc.)
    });

    return cookie;
  });
}

export async function fetcher<T = any>(
  url: string,
  options: FetcherOptions = {}
): Promise<T> {
  const { method = "POST", body = {} } = options;
  const signed = generateSignature(body);
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const refreshToken = cookieStore.get("refresh_token")?.value;
  const response = await fetch(`${BASE_URL}${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(signed && {
        "x-signature": signed.signature,
        "x-timestamp": signed.timestamp.toString(),
      }),
      Cookie: accessToken
        ? `access_token=${accessToken}; refresh_token=${refreshToken}`
        : "",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    //credentials: "include",
  });

  const setCookieHeader = response.headers.get("set-cookie");

  if (setCookieHeader) {
    const extractedCookies = extractCookies(setCookieHeader);
    extractedCookies.forEach((cookie) => {
      cookieStore.set(cookie.name, cookie.value, {
        path: cookie.path || "/",
        maxAge: cookie.maxAge,
        httpOnly: true,
        sameSite: "strict",
      });
    });
  }

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData?.message);
  }
  return response.json();
}
