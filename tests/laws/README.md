# Laws for teaching and checking the clerk

Written by a machine in the voices of many players. None was typed by a real player.

- `practice.json`: 240 Laws, each with the results to expect, the results that must not happen, and who gains and loses.
- `seen-1.json` to `seen-4.json`: 320 Laws the clerk was corrected against. They show what it has learned, not how well it reads something new.
- `unseen-5.json`, `unseen-6.json`: 160 Laws nobody has tuned the clerk on. Use one once, count the first run, then treat it as seen.

`means` says in plain words what the player wants.

The final check uses 400 other Laws, 200 real and 200 invented. They are kept out of this repository so that nobody who works on the clerk can read them.
