// Keep the old build command as an alias for the single offline player.
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
await import('../build.mjs');
