import { BooleanOption, StringOption } from 'necord';

export class ViewProfileDto {
  @StringOption({
    name: 'uid',
    description:
      'Optional UID of the player you want to view. Yours by default.',
  })
  public uid?: string | null;

  @BooleanOption({
    name: 'public',
    description: 'Send the profile as a public message instead of privately.',
  })
  public asPublic?: boolean;
}
