import { Module } from "@nestjs/common";

import { ProfileModule } from "#profile/profile.module.ts";
import { WwmModule } from "#wwm/wwm.module.ts";

import { LLMCommands } from "./llm.commands";
import { LLMListener } from "./llm.listener";
import { LLMService } from "./llm.service";

@Module({
  imports: [WwmModule, ProfileModule],
  providers: [LLMService, LLMListener, LLMCommands],
  exports: [LLMService],
})
export class LLMModule {}
