import type { Client } from "discord.js";

export * from "./cache-map";
export * from "./fetch-cache";

type DeepMerge<T, U> = [T, U] extends [Record<string, any>, Record<string, any>]
  ? {
      [K in keyof T | keyof U]: K extends keyof U
        ? K extends keyof T
          ? DeepMerge<T[K], U[K]>
          : U[K]
        : K extends keyof T
          ? T[K]
          : never;
    }
  : U;

const isObject = (item: unknown): item is Record<string, any> =>
  Boolean(item && typeof item === "object" && !Array.isArray(item));

export function arrayToChoices<A extends readonly string[]>(array: A) {
  return array.map((t) => ({
    name: t.toLowerCase() as Lowercase<typeof t>,
    value: t,
  })) as { -readonly [I in keyof A]: { value: A[I]; name: Lowercase<A[I]> } };
}

export function deepMerge<T extends Record<string, any>, U extends Record<string, any>>(
  target: T,
  source: U,
): DeepMerge<T, U>;
export function deepMerge<
  T extends Record<string, any>,
  U extends Record<string, any>,
  V extends Record<string, any>,
>(target: T, source1: U, source2: V): DeepMerge<DeepMerge<T, U>, V>;
export function deepMerge(
  target: Record<string, any>,
  ...sources: Record<string, any>[]
): Record<string, any>;
export function deepMerge(
  target: Record<string, any>,
  ...sources: Record<string, any>[]
): Record<string, any> {
  if (!sources.length) {
    return target;
  }
  const source = sources.shift();

  if (isObject(target) && isObject(source)) {
    for (const key in source) {
      if (["__proto__", "constructor", "prototype"].includes(key)) {
        continue;
      }

      if (isObject(source[key])) {
        if (!target[key]) {
          target[key] = {};
        }
        deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
  }
  return deepMerge(target, ...sources);
}

export async function fetchJSON<T>(input: string | URL | Request, init?: BunFetchRequestInit) {
  const response = await fetch(input, init);
  if (!response.ok) {
    // oxlint-disable-next-line typescript/no-base-to-string
    throw new Error(`${response.status} ${response.statusText} -- (${input})`);
  }

  return response.json() as Promise<T>;
}

export async function onceReady(client: Client) {
  if (client.isReady()) {
    return client;
  }

  return new Promise<Client<true>>((resolve, reject) => {
    client.once("error", reject);
    client.once("clientReady", (c) => {
      client.off("error", reject);
      resolve(c);
    });
  });
}

export function cap<T extends string>(str: T): Capitalize<T> {
  return (str.slice(0, 1) + str.slice(1)) as Capitalize<T>;
}

/** Return inline field JSON */
export const field = <T>(
  name: string,
  v: T | undefined | null,
  f: (v: T) => string = (n) => `${n}`,
) => (v ? { inline: true, name, value: f(v) } : undefined);

/** Return unicode for flag emoji of given two-letter country code */
export function getFlagEmoji(countryCode: string) {
  if (!/^[a-zA-Z]{2}$/.test(countryCode)) {
    return "";
  }

  // oxlint-disable-next-line typescript/no-misused-spread
  const codePoints = [...countryCode.toUpperCase()].map(
    (char) => 0x1f1e6 + char.charCodeAt(0) - 65, // 0x1F1E6 is '🇦' (127462), 'A' is 65
  );

  return String.fromCodePoint(...codePoints);
}
