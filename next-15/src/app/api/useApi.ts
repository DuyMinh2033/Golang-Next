/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/fetcher.ts

import HmacSHA256 from "crypto-js/hmac-sha256";
import encHex from "crypto-js/enc-hex";
const BASE_URL = process.env.NEXT_PUBLIC_ENDPOINT || "";

type FetcherOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  headers?: Record<string, string>;
  body?: any;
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

export async function fetcher<T = any>(
  url: string,
  options: FetcherOptions = {}
): Promise<T> {
  const { method = "POST", body = {} } = options;
  const signed = body ? generateSignature(body) : null;
  const response = await fetch(`${BASE_URL}${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(signed && {
        "x-signature": signed.signature,
        "x-timestamp": signed.timestamp.toString(),
      }),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({
      message: `Fetch error: ${response.status}`,
    }));
    const error = new Error(errorData.message);
    (error as any).status = response.status;
    throw error;
  }
  return response.json();
}
