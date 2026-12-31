import type { Key } from './controller';
import type { MirrorFiles } from './storageMirror';
import type { Box } from './spatial';
import type { PublicCityDesktop, SaveFile } from './bridge';

/** What the page is told once, before any game code runs. */
export interface Boot extends Pick<PublicCityDesktop, 'version' | 'platform' | 'demo'> {
  files: MirrorFiles;
  steam: boolean;
}

/** Requests that must finish before the page carries on, or closes. */
export interface SyncCalls {
  boot(): Boot;
  save(slot: string, json: string): void;
  remove(slot: string): void;
  settings(values: Record<string, string>): void;
}

export interface AsyncCalls {
  'saves:list'(): SaveFile[];
  'saves:read'(slot: string): string | null;
  'saves:write'(slot: string, json: string): void;
  'saves:remove'(slot: string): void;
  quit(): void;
  setFullscreen(on: boolean): boolean;
  isFullscreen(): boolean;
  /** Text size, 1 being normal. With `next`, changes it to the next step first. */
  textSize(next: boolean): number;
  unlock(id: string): void;
  press(key: Key): void;
  showKeyboard(box: Box): void;
}
