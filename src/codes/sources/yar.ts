import { fetchJSON } from "#common/utils/index.js";
import { CODES_YAR_API } from "#consts.js";

import type { CodesSource } from "./source.js";

const API_URL_RE = /const publicCodesUrl = "([^"]+)";/;
async function findYarApiBecauseTheyKeepSwitchingTheURL() {
  const html = await fetch("https://codes.yar.gg").then((r) => r.text());

  API_URL_RE.lastIndex = 0;
  const result = API_URL_RE.exec(html);
  if (!result) return;
  return result[1];
}

export const fetchYarCodes: CodesSource = async (lastCursor) => {
  let url: string | undefined;
  try {
    url = await findYarApiBecauseTheyKeepSwitchingTheURL();
  } catch {}
  url ??= CODES_YAR_API!;

  const data = await fetchJSON<CodesResponse>(url);

  const codes = data.active.filter((c) => c.verifiedAt);
  const latestCursor = codes[0]?.addedAt ?? lastCursor ?? "";

  // Skip first fetch
  if (!lastCursor) return { latestCursor, codes: [] };

  return {
    latestCursor,
    codes: codes.filter((c) => c.addedAt > lastCursor).map((c) => c.code),
  };
};

interface CodeEntry {
  code: string;
  addedAt: string;
  tags: string[];
  expiresAt: string | null;
  expiredAt?: string;
  verifiedAt: string | null;
}

interface CodesResponse {
  updatedAt: string;
  active: CodeEntry[];
  expired: CodeEntry[];
  announcement: object | null;
  maintenance: { active: boolean; notice: string | null };
}
