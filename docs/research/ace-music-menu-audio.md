# ACE Music API for game menu audio

> **Snapshot date:** December 16, 2026

## Can we ship the recording?

Yes, subject to review. The [API Terms, §§1 and 5](https://acemusic.ai/api-terms/) permit distribution and commercial use of generated music from paid, trial, bonus or promotional API credits. Permission survives credit expiration and requires no website subscription. [Website and MCP generations follow separate rules](https://acemusic.ai/help/articles/commercial-use-and-privacy/).

Use an original text prompt. Before release, listen to the entire track, check third-party rights and follow applicable platform disclosure rules. ACE assigns its rights where legally possible but offers no guarantee of exclusivity or copyright protection. The standard agreement provides no copyright defense or indemnity. [API Terms, effective November 26, 2026](https://acemusic.ai/api-terms/).

## Generate once and bundle the reviewed file

Use a private build-time environment for the bearer key. Keep it out of the game and repository. [API Terms, §2](https://acemusic.ai/api-terms/).

Example request to `POST https://api.acemusic.ai/v1/tasks` using the [song generation guide](https://acemusic.ai/api-docs/song-generation/).

```json
{
  "capability": "song_generate",
  "params": {
    "model": "acemusic1.1-preview",
    "caption": "Quiet city at dawn, warm piano, soft strings, steady pulse, understated melody, matching opening and closing bars",
    "instrumental": true,
    "duration_sec": 90,
    "formats": ["mp3", "wav"]
  }
}
```

Save the task ID and poll `GET /v1/tasks/{task_id}` while queued or running. On success, download `result.songs[0].wav_url` for editing or `audio_url` for MP3 without sending the bearer key. Check the loop by ear since duration is approximate. [Song generation guide](https://acemusic.ai/api-docs/song-generation/).

Archive the selected master promptly with its task ID, prompt, model and generation date. ACE deletes generated audio after seven days, and repeating a request produces a different song. [API Terms](https://acemusic.ai/api-terms/) and [API FAQ](https://acemusic.ai/api-docs/faq/).
