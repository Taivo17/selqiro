import { parseFeaturedCommand, type FeaturedCommand } from "../../../entities/featured-management/model/protocol";

export type FeaturedPendingJournal = Readonly<{
  read: (userId: string, identityId: string) => FeaturedCommand | null;
  write: (command: FeaturedCommand) => void;
  clear: (command: FeaturedCommand) => void;
}>;
const key = (userId: string, identityId: string) => `selqiro.featured.pending.v1:${userId}:${identityId}`;
/** Only the exact public command is persisted, never a token or privileged key.
 * One unresolved write blocks new writes for this account/profile on this tab. */
export function browserFeaturedPendingJournal(): FeaturedPendingJournal {
  return {
    read(userId, identityId) {
      const raw = window.sessionStorage.getItem(key(userId, identityId));
      if (!raw) return null;
      const command = parseFeaturedCommand(JSON.parse(raw));
      if (command.expectedUserId !== userId || command.expectedIdentityId !== identityId) throw new Error("featured_pending_invalid");
      return command;
    },
    write(command) {
      const name = key(command.expectedUserId, command.expectedIdentityId), raw = JSON.stringify(command);
      window.sessionStorage.setItem(name, raw);
      if (window.sessionStorage.getItem(name) !== raw) throw new Error("featured_pending_not_saved");
    },
    clear(command) {
      const name = key(command.expectedUserId, command.expectedIdentityId), raw = window.sessionStorage.getItem(name);
      if (!raw) return;
      const stored = parseFeaturedCommand(JSON.parse(raw));
      if (stored.operationId === command.operationId) window.sessionStorage.removeItem(name);
    },
  };
}
