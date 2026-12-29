# Todo

A minimal, offline todo list with nested subtasks, in a single HTML file.

No account, no server, no install.

**[Open Todo →](https://phatemek.github.io/Todo/)**

Or download `index.html` and open it in your browser to use it fully offline.

## Features

- Tasks with nested subtasks
- **Work** and **Personal** tabs
- "Waiting on" tags (a person, a release, a merge…)
- Link attachments with short labels for Jira, GitHub and GitLab links
- Drag-and-drop reordering, and finished cards move to the bottom on their own
- Right-to-left and left-to-right text, with an RTL/LTR toggle
- Dark theme

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Enter` | New item |
| `Tab` / `Shift+Tab` | Make subtask / move out |
| `⌘ Enter` | Mark done |
| `⌘ J` | Waiting on… |
| `⌘ K` | Add link (or paste a URL) |
| `⌥ ↑` / `⌥ ↓` | Move up / down |
| `Backspace` on an empty item | Delete it |

## Where your data lives

Tasks are saved in your browser's local storage on your own computer. Nothing is sent anywhere.

- Each browser, and each Chrome profile, keeps its own separate copy. Always open the page in the same one.
- Private or incognito windows forget everything when closed.
- Clearing your browser's site data deletes your tasks.

## Backups

- **Export** downloads a JSON copy of all your tasks.
- **Import** merges a JSON copy into your current tasks without creating duplicates.
- In Chrome or Edge, **Set backup file** picks a file that the page overwrites once a day while it's open after 18:00. Other browsers download a new file each day instead.

## Voice dictation

Serve the app over localhost or HTTPS. For local use, run
`python3 -m http.server 8765 --bind 127.0.0.1` and open
`http://127.0.0.1:8765/`.

Set the app direction to RTL for Persian or LTR for English. Click the round
record button inside the task field and grant microphone access. The transcript
appears as you speak. Click the square stop button inside the field
to finish, then edit the text or press Enter to save it.

The runtime and both language models are bundled in `tinyasr-assets/`
(about 68 MiB total). The browser loads them from the same server as the app,
so local dictation works without internet access. Audio stays in the browser.

Bundled assets and upstream sources:

- `tinyasr.wasm` comes from the
  [TinyASR source revision](https://github.com/dkaraush/tinyasr/tree/8bdecc4d2bdd3eb53f3c7961372f8b102ea86dd0).
- The Persian and English language packs and the voice activity detector come
  from the [Telegram TinyASR model revision](https://huggingface.co/TelegramMessenger/TinyASR/tree/fd84d0d9d53869464859e521b7e783ddae89f056/models).
  See [LICENSE](tinyasr-assets/LICENSE).
