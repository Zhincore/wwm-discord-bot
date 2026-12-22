import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import ms from "ms";

import { MultiparamFetchCache } from "#common/utils/fetch-cache.ts";

import type {
  GuildPart,
  GuildParts,
  GuildWarPart,
  GuildWarParts,
  NoGuild,
  PlayerInclude,
  Status,
} from "./proxy/wwm-api";
import {
  WwmEvents,
  type WwmEventListener,
  type WwmEventName as AllWwmEventName,
} from "./proxy/wwm-events";
import { WwmProxy } from "./proxy/wwm-proxy";

const WWM_API = process.env["WWM_API"]?.trim() || "";
const WWM_API_TOKEN = process.env["WWM_API_TOKEN"]?.trim() || "";

const EVENTS = [
  "bridge_connected",
  "bridge_disconnected",
  "enter_game",
  "chat",
  "guild_log",
  "guild_event_soon",
  "guild_play_state",
  "guildwar_opponent",
  "guildwar_match",
  "guild_member_joined",
  "guild_member_left",
  "player_appeared",
  "player_left",
] satisfies [AllWwmEventName, ...AllWwmEventName[]];

export type WwmEventName = (typeof EVENTS)[number];

export interface WwmStatus extends Status {
  last_update: Date;
}

@Injectable()
export class WwmService implements OnApplicationBootstrap, OnModuleDestroy {
  readonly #logger = new Logger(WwmService.name);
  readonly #wwm = new WwmProxy(WWM_API, WWM_API_TOKEN);
  readonly #events = new WwmEvents<WwmEventName>(WWM_API, WWM_API_TOKEN, this.#logger, {
    ev: EVENTS,
    channel: ["club_chat"],
    own_guild: ["false"],
  });
  readonly #statusListeners = new Set<(status?: WwmStatus) => void>();
  readonly #players = new MultiparamFetchCache(
    (uid: string, include?: PlayerInclude[]) => this.#fetchPlayer(uid, include),
    { maxSize: 1024, ttl: ms("2h") },
  );

  private lastStatus?: WwmStatus;

  constructor() {
    const updateStatus = this.updateStatus.bind(this);
    this.onAny(updateStatus);
    this.#events.onStatusUpdate = updateStatus;
  }

  get status(): Readonly<WwmStatus> | undefined {
    return this.lastStatus;
  }

  onApplicationBootstrap() {
    if (WWM_API) this.#events.start();
  }

  onModuleDestroy() {
    return this.#events.stop();
  }

  onStatusChange(listener: (status?: WwmStatus) => void) {
    this.#statusListeners.add(listener);
    return () => this.#statusListeners.delete(listener);
  }

  /** Subscribe to one game event type; returns the unsubscribe function. */
  on<E extends WwmEventName>(ev: E, listener: WwmEventListener<E>) {
    return this.#events.on(ev, listener);
  }
  onAny(listener: WwmEventListener<WwmEventName>) {
    return this.#events.onAny(listener);
  }

  /** Call a REST endpoint of the game API. */
  private get fetch(): WwmProxy["fetch"] | undefined {
    if (!WWM_API) return;
    return this.#wwm.fetch.bind(this.#wwm);
  }

  public async updateStatus() {
    let success = false;
    try {
      const result = await this.fetch?.("GET /status", {});
      if (result) {
        this.lastStatus = { ...result, last_update: new Date() };
        success = true;
      }
    } catch {}

    if (!success) this.lastStatus = undefined;

    for (const listener of this.#statusListeners) {
      try {
        listener(this.lastStatus);
      } catch {}
    }
  }

  /** Player card; `include` adds the optional groups. */
  async #fetchPlayer(who: string, include: PlayerInclude[] = []) {
    return await this.fetch?.("GET /player/{who}", {
      params: { who },
      query: include.length ? { include: include.join() } : {},
    });
  }

  /** Player card; `include` adds the optional groups. Cached. */
  public async fetchPlayer(who: string, include: PlayerInclude[] = []) {
    return this.#players.get(who, include);
  }

  /** Players around the in-game bot, closest first; `radius` in metres. */
  public async fetchNearby(radius?: number) {
    return await this.fetch?.("GET /nearby", {
      query: radius ? { radius } : {},
    });
  }

  public async fetchPlayerCohort(who: string) {
    return await this.fetch?.("GET /player/{who}/cohort", {
      params: { who },
      query: {},
    });
  }

  public fetchGuild(which?: string) {
    return this.fetchGuildPart("base", which);
  }

  /** One part of our own guild, or of the guild with the numeric ID `which`. */
  public async fetchGuildPart<K extends keyof GuildParts>(part: K, which?: string) {
    const response = which
      ? await this.fetch?.("GET /guilds/{guild}/{part}", {
          params: { guild: which, part },
          query: {},
        })
      : await this.fetch?.(`GET /guild/${part as "base"}`, {});
    return response as GuildPart<K> | NoGuild | undefined;
  }

  /** Guilds whose name contains the whole word `name`, largest first. */
  public async searchGuilds(name: string, limit?: number) {
    const response = await this.fetch?.("GET /guilds", {
      query: limit ? { name, limit } : { name },
    });
    return response?.results;
  }

  /** One part of our own guild's Guild War data. */
  public async fetchGuildWarPart<K extends keyof GuildWarParts>(part: K) {
    const response = await this.fetch?.(`GET /guildwar/${part as "league"}`, {});
    return response as GuildWarPart<K> | undefined;
  }
}
