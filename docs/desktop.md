# The desktop game

The same game as the website, in a window of its own, for Windows, Mac and Linux (including Steam Deck). It starts without a network and without a server. Everything lives in [`desktop/`](../desktop), with its own `package.json`, so the web app's dependencies do not change.

## Build it

On Linux x64 or a Mac, with Node 22.12 or later and `curl`:

```bash
npm install
npm run desktop:install
npm run desktop:build               # every platform
npm run desktop:build -- --demo     # the demo, every platform
npm run desktop:build -- --targets=linux --keep-web
```

Packages and `SHA256SUMS.txt` go to `desktop/out/packages`, or to `--out=<folder>`. Targets are `windows`, `linux`, `mac-arm64`, `mac-x64` and `mac-universal`. The last one runs on both kinds of Mac and is the one Steam needs.

Electron comes from its official GitHub release. Each zip must match two lists: that release's `SHASUMS256.txt`, and the list inside the `electron` npm package, which `package-lock.json` pins. The same commit gives the same bytes every time. To move to a newer Electron, change `electron` in `desktop/package.json` and build again.

Nothing is signed with a real certificate. Mac apps get an "ad-hoc" signature, because Apple silicon will not run a program without one.

## Test it

```bash
npm run desktop:test
npm run desktop:smoke -- "desktop/out/the-public-city/linux/The Public City" pictures/
```

`desktop:smoke` plays the packaged Linux game: three turns, quit, start again, carry on. It then plays with a pretend controller, and reads Chromium's own network log to check that the game asked for nothing. Point it at the demo and it checks the ending instead. It needs a display, so on a server put `xvfb-run -s "-screen 0 1280x800x24"` in front. To take the network away as well, run it under `unshare -n` with the loopback interface up.

## What the web code can use

`window.publicCityDesktop` is there in the desktop game and missing in a browser. Its types are in [`desktop/src/bridge.ts`](../desktop/src/bridge.ts), which adds nothing to the web bundle:

```ts
import type {} from '../../desktop/src/bridge';

const desktop = window.publicCityDesktop;
if (desktop) {
  // Show Quit, and a full-screen switch, on the title screen and in Settings.
  await desktop.setFullscreen(false);
  await desktop.quit();
}
```

`desktop.demo?.lastYear` is set in the demo, for hiding the later Eras on the title screen.

### Saves

The game needs no changes to save to files. A preload script fills `localStorage` from the save files before any game code runs, and copies every change back within a second and again when the page closes. The files are the only copy that lasts: the browser's own storage is thrown away when the game quits.

The mirror knows two storage keys by name, in [`storageMirror.ts`](../desktop/src/storageMirror.ts): the autosave and the list of named saves. All other keys go to `settings/game.json`. **If either key is renamed, change it there too**, or cities will be saved as settings and not reach Steam Cloud. If the web code moves to `publicCityDesktop.saves`, delete the mirror.

| | Folder |
|---|---|
| Windows | `%APPDATA%\The Public City` |
| Mac | `~/Library/Application Support/The Public City` |
| Linux | `$XDG_DATA_HOME/The Public City`, usually `~/.local/share/The Public City` |

Inside: `saves/` has one file per slot (`autosave.json`, `slot-….json`). A file is written in full elsewhere, then moved into place, so `saves/` never holds half a file. `backups/` has the last good copy of each slot and is used if a save turns out to be damaged. `settings/` is for this computer only, and `runtime/` is Chromium's own.

The demo uses `The Public City Demo`. The first time the full game starts, it copies the demo's saves.

## Controls

F11 or Alt+Enter switches between full screen and a window. Ctrl (Cmd on a Mac) with `+`, `-` and `0` changes the text size. F10 opens a small menu: keep playing, window or full screen, text size, quit. The game opens full screen the first time, and after that the way it was left. `--windowed` starts it in a window.

| Controller | |
|---|---|
| D-pad or left stick | Move to the button in that direction |
| A | Press it. On a text box, ask Steam for its keyboard |
| B | Back (Escape) |
| LB, RB | Previous and next button, in reading order |
| Right stick | Scroll |
| Menu or View | The same small menu as F10 |

On a Steam Deck the text starts at 120%, which fits 1280×800.

## Security

- The page runs in Chromium's sandbox with context isolation and no Node. It gets the functions in `bridge.ts` and nothing else, and only from `app://game`.
- The game is served from inside the package by a custom `app://` protocol. Its content policy allows scripts, pictures and sound from the package only.
- All network requests from the page are blocked, and Chromium's spelling checker, which downloads a dictionary, is off. Calls to `/api/` get a 404, so the game uses its built-in clerk, voices and dispatches.
- The window cannot leave the game. `https:` links open in the player's browser. All other kinds are ignored.
- Electron's fuses stop the program being used to run other scripts. On Windows and Mac it also checks that its files were not changed.
- Some Linux systems, such as Ubuntu 24.04 and later, forbid the sandbox to programs that were not installed with a special profile. There, and only there, the launcher starts the game without the sandbox. The other protections stay. SteamOS allows it.

## Steam

[`steam.ts`](../desktop/src/steam.ts) is the whole connection: unlock achievements, show the on-screen keyboard. Steam sets `SteamAppId` for games it starts. Without it, no Steam code is loaded. If Steam does not answer, the game plays on without it.

### Upload

Put the real numbers in [`desktop/steam/ids.json`](../desktop/steam/ids.json), build, then:

```bash
npm run desktop:steam              # or: -- --demo
```

This fills in the `.vdf` files, writes them to `desktop/out/steam`, and prints the `steamcmd` line to run. It uploads nothing, and a finished upload is not live until someone sets it live on the Steamworks site.

Settings to make on the Steamworks site:

- **Launch options.** Windows: `The Public City.exe`. macOS: `The Public City.app`. Linux: `the-public-city`. The demo's programs are `The Public City Demo.exe` and `.app`.
- **macOS.** 64-bit, Apple silicon, and "App Bundles Are Notarized" once they are.
- **Linux.** Do not turn on Proton. The Linux build is native.
- **Cloud (Auto-Cloud).** Root `WinAppDataRoaming`, folder `The Public City/saves`, pattern `*.json`. Add overrides for macOS (`MacAppSupport`) and Linux (`LinuxXdgDataHome`) with the same folder. Valve's page gives the [root names](https://partner.steamgames.com/doc/features/cloud). An autosave is about 35 KB today and will grow with laws and families, so allow at least 20 MB and 100 files.
- **Achievements.** Enter the 24 below. Leave them out of the demo, as [Valve suggests](https://partner.steamgames.com/doc/store/application/demos): the full game gives them out from the saves it copies.

### Proposed achievements

The list and the rule for each are in [`achievements.ts`](../desktop/src/achievements.ts). The game checks them after every autosave.

| API name | Name | How |
|---|---|---|
| `FIRST_LAW` | In your own words | Write a law and sign it. |
| `TEN_LAWS` | The law book | Sign ten laws in one city. |
| `STRANGE_LAW` | Let it be known | Sign a law the city has no way to carry out. |
| `WELL_OBEYED` | No need to ask twice | Have a law that nearly everyone obeys ten years after you signed it. |
| `SIGNED_ANYWAY` | Signed anyway | Keep a law going for ten years while most of the city is against it. |
| `MET_HALFWAY` | Meet them halfway | Soften a law, then see it still standing twenty years after it was signed. |
| `CHANGED_MIND` | Second thoughts | Repeal one of your own laws. |
| `STRUCK_DOWN` | Overruled | Have a law struck down. *(hidden)* |
| `DEAD_LETTER` | Nobody remembers it | Have a law that people simply stop obeying. *(hidden)* |
| `CENTURY_LAW` | Older than anyone alive | Keep a law standing for a hundred years. |
| `NO_ONE_OWNED` | No one is owned | Have a law that forbids slavery in force before 1780. |
| `EVERY_VOTE` | Every voice | Bring the vote to at least nine in ten adults in every community. |
| `FLOOR_50` | No one left behind | Ten turns in, raise the Equity Floor to 50. |
| `COMMONWEALTH` | The public city | Become a Pluralist Commonwealth. |
| `FIVE_PROMISES` | A promise is a promise | Meet five petitions. |
| `AFTER_THE_FEVER` | After the fever | Bring the city through the yellow fever of 1793 with most people still behind you. |
| `ERA_1` | One city | Reach 1854. |
| `ERA_2` | Workshop of the world | Finish the second Era. |
| `ERA_3` | Neighbors | Finish the third Era. |
| `ERA_4` | Good morning, 2050 | Reach 2050. |
| `VOTED_OUT` | The people have spoken | Lose the trust of the city. *(hidden)* |
| `STILL_HERE` | Still on the block | See a family that came before 1700 still at home in 1900. |
| `REMEMBERED` | They still talk about it | Have three families remember the same law. |
| `NOBODY_LEFT` | Everyone stayed | Reach 1854 with every family still in the city. |

Each one also needs two pictures, earned and not yet earned.

## What only the owner can do

Looked up on 31 December 2026. Valve's and Microsoft's sites were blocked where this was written, so those facts come from search results that quote the linked pages. **Read each page before paying.**

### To sell on Steam

1. **Open a [Steamworks partner account](https://partner.steamgames.com/doc/gettingstarted/onboarding)**: sign the agreements and give bank, tax and identity details. The name must match the bank and tax papers. Identity checks were [reported](https://www.invenglobal.com/articles/30494/got-me-verified-in-5-minutes-steam-developers-say-new-sumsub-checks-end-long-waits) to have moved to a faster service in December 2026.
2. **Pay the [Steam Direct fee](https://partner.steamgames.com/doc/gettingstarted/appfee)**, US$100 for each game. It is not refundable. It comes back once the game has earned $1,000.
3. **Wait at least [21 days](https://partner.steamgames.com/doc/gettingstarted/onboarding)** after paying before release. Older guides say 30.
4. **Put up a [Coming Soon page](https://partner.steamgames.com/doc/store/coming_soon)** for at least two weeks before release. Send it for review at least 7 business days before it should appear. The build is reviewed too, after the page.
5. **Answer the content survey honestly about AI.** Valve asks about AI-made content that [players see](https://www.pcgamer.com/software/ai/steam-updates-ai-disclosure-form-to-specify-that-its-focused-on-ai-generated-content-that-is-consumed-by-players-not-efficiency-tools-used-behind-the-scenes/), and shows the answer on the store page. This repository's own notes say its pictures and narration were made with AI tools.
6. **Settle the rights.** [`LICENSE-ASSETS`](../LICENSE-ASSETS) lets nobody use the art, sound and prose commercially. The copyright holder is not bound by it, but anyone else who added to them would have to agree. Check the terms of the tools that made them.
7. Create the app, the demo app and their depots, and fill in `ids.json`. Make a separate Steam account that can only upload builds.
8. Ask for a [Steam Deck review](https://partner.steamgames.com/doc/steamhardware/compat).

### To sign the Mac app

Without this, a downloaded copy is stopped by Gatekeeper. Valve has asked for [64-bit, notarized apps](https://partner.steamgames.com/doc/store/application/platforms) since October 2019.

1. **Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/)**: US$99 a year, with two-factor sign-in and a legal name.
2. Make a [Developer ID Application certificate](https://developer.apple.com/developer-id) and an App Store Connect API key.
3. Sign and [notarize](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution) the universal app. This works on Linux with the `rcodesign` that the build already downloads. It has not been tried here, for want of a certificate:

   ```bash
   rcodesign sign --p12-file cert.p12 --p12-password-file pw.txt --code-signature-flags runtime \
     --entitlements-xml-file desktop/static/mac-entitlements.plist "The Public City.app"
   rcodesign notary-submit --api-key-file key.json --staple "The Public City.app"
   ```

### To sign the Windows program

Optional for Steam, which installs the game itself. A copy downloaded any other way will show a SmartScreen warning until it is signed and known.

- **[Artifact Signing](https://azure.microsoft.com/en-us/pricing/details/artifact-signing/)** (once called Trusted Signing): US$9.99 a month. Microsoft's [quickstart](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart) says individuals must be in the USA or Canada. Some [forum answers](https://learn.microsoft.com/en-us/answers/questions/6095619/artifact-signing-public-trust-for-an-individual-de) say sign-ups by individuals are paused. Check before relying on it.
- Or a code-signing certificate from a certificate company.

### To check by hand

Only the Linux build has been run. Someone needs to start it on a real Windows PC, an Apple silicon Mac, an Intel Mac and a Steam Deck.
