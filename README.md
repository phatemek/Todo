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
