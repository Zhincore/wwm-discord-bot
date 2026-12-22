import { Global, Module } from "@nestjs/common";

import { WwmModule } from "#wwm/wwm.module.js";

import { DatabaseService } from "./database/database.service.js";
import { KvStore } from "./database/kv-store.service.js";
import { DiscordService } from "./discord.service.js";

@Global()
@Module({
  providers: [DatabaseService.forRoot(), KvStore, DiscordService],
  exports: [DatabaseService, KvStore, DiscordService],
  imports: [WwmModule],
})
export class CommonModule {}
