import { StringOption } from "necord";

export class SnoopDto {
  @StringOption({
    name: "of",
    description: "Nick or UID of the player to snoop on.",
  })
  public of: string;
}
