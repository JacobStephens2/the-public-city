import { createWriteStream, lstatSync, readdirSync, readlinkSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { create } from 'tar';
import { ZipFile } from 'yazl';

/** Zips or tars `folder` so the same files always give the same bytes: sorted, one timestamp, no owner. */
export async function archive(folder, path, mtime) {
  const entries = walk(folder, basename(folder));
  if (path.endsWith('.tar.gz')) {
    await create({ cwd: dirname(folder), file: path, gzip: { level: 9 }, mtime, portable: true, noDirRecurse: true }, entries.map((entry) => entry.name));
    return;
  }
  const zip = new ZipFile();
  for (const { name, stat, full } of entries) {
    if (stat.isDirectory()) zip.addEmptyDirectory(name, { mtime, mode: 0o40755 });
    else if (stat.isSymbolicLink()) zip.addBuffer(Buffer.from(readlinkSync(full)), name, { mtime, mode: 0o120755, compress: false });
    else zip.addFile(full, name, { mtime, mode: stat.mode & 0o111 ? 0o100755 : 0o100644, compressionLevel: 9 });
  }
  zip.end();
  await pipeline(zip.outputStream, createWriteStream(path));
}

/** Every file, folder and link under `folder`, in the same order on every computer. */
export function walk(folder, name = '') {
  const stat = lstatSync(folder);
  const own = name ? [{ name, stat, full: folder }] : [];
  if (!stat.isDirectory()) return own;
  return own.concat(readdirSync(folder).sort().flatMap((child) => walk(join(folder, child), name ? `${name}/${child}` : child)));
}
