# newsleditor

A studio where a team writes an email newsletter together, run on your own computer or server. Several people edit the same edition live in markdown and see it as the email, the Slack post and the archive page. "Copy for Outlook" and "Copy for Slack" put the finished edition on the clipboard, ready to paste and send. Claude Code can connect to collect links, draft editions and change the theme.

It's built on [Astro](https://astro.build) and [EmDash](https://emdashcms.com) and keeps everything in a SQLite file and a folder of images by default, with no outside service to sign up for.

## Install

With a setup code from whoever hosts newsletters for your organization:

- Windows: download [`installer/windows/Install newsleditor.cmd`](installer/windows/), double-click it, choose Yes, and paste the code. It installs Node.js and newsleditor, connects the address in the code, starts newsleditor with the computer, and opens it. Run it again with the code box empty to update.
- Mac: double-click [`installer/mac/Install newsleditor.command`](installer/mac/) (if macOS calls it from an unidentified developer, right-click it and choose Open), or paste this into Terminal, then paste the code into the window that appears. It needs no admin password. Run it again to update; `installer/mac/uninstall.sh` removes it.

  ```bash
  curl -fsSL https://raw.githubusercontent.com/salk-airc/newsleditor/main/installer/mac/install.sh | bash
  ```

Without a setup code, on a Mac or Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/salk-airc/newsleditor/main/install.sh | bash
```

It checks for git and Node.js 22.18 or newer (installing Node with Homebrew if you have it), puts newsleditor in `~/newsleditor`, starts it and opens http://localhost:4321. Run it again to update. `NEWSLEDITOR_DIR` installs somewhere else, `PORT` picks another port, and `NO_START=1` installs without starting.

Or by hand, with Node.js 22.18 or newer:

```bash
git clone https://github.com/salk-airc/newsleditor.git
cd newsleditor
npm install
npm start
```

Then open http://localhost:4321. The first start builds the site, which takes a minute.

## First run

The first visit walks you through two setups:

1. EmDash's setup: a site title and your account. You sign in with a [passkey](https://passkeys.dev), and the first person to do this becomes the Admin.
2. The newsletter's setup: its name, sender, schedule, signature, a look taken from your logo's colors, how it sounds (for Claude), and where images live.

Then go to **Drafts** and start the first edition. To invite other writers, open **Admin**, then **Users**.

Everything you make lives in `data/`: the database, uploaded images, and live copies of the editions being edited. Back that folder up.

To have Claude Code set this up for you, open it in this folder and say "help me set up newsleditor". It follows [`.claude/skills/newsleditor`](.claude/skills/newsleditor/SKILL.md).

## Docs

- [Writing an edition](docs/writing.md): the markdown the email understands, sending, counting opens, and why the email is built the way it is.
- [Hosting](docs/hosting.md): settings, sign-in and roles, sign-in with your organization (OpenID Connect), images in sent emails, setup codes, running on a server, Postgres and S3 buckets.

## Connect Claude

Claude Code works on the newsletter through this site's MCP server. You can say "add this to the newsletter: https://…" to file a link in the next edition's inbox, "start the next edition" to draft it from the inbox in your newsletter's voice, or "make the accent color darker" to change the theme.

An Admin connects it under **Settings > Connect Claude** and runs the command shown there. From a terminal on the server, `npm run connect-claude` does the same (set `ADMIN_TOKEN` to an admin API token, unless you're on `npm run dev`).

The key it makes can read and change all of the site's content and media, as an Admin can. Making a new connection replaces the previous one. When an update changes the newsletter's tools, EmDash hides them from Claude until an Admin approves them again. The installers re-approve them after an update if an Admin had approved them before. If you updated some other way (a `git pull`), connect again.

The [skill](.claude/skills/newsleditor/SKILL.md) tells Claude how this newsletter works. Claude Code picks it up in this folder; to use it elsewhere, copy the folder to `~/.claude/skills/`.

## Development

```bash
npm run dev
```

This runs the dev server with live reload at http://localhost:4321. On a fresh database, http://localhost:4321/_emdash/api/setup/dev-bypass?redirect=/newsletter signs you in as a dev Admin without a passkey. `npm run typecheck` checks types, and `npm run check:neutral` checks that no organization's names have crept in (newsleditor began as one organization's newsletter studio).

| Path | What |
|---|---|
| `src/plugins/newsletter/` | The EmDash plugin (inbox, settings, theme, Claude's tools) and the email, Slack and web renderers |
| `src/pages/newsletter/` | The archive, the studio (`edit/`), the Theme page and setup |
| `src/scripts/` | The browser side of the studio, Theme page and setup |
| `src/rooms/` | The live-editing server ([Yjs](https://yjs.dev) over WebSockets) |
| `src/auth/` | Sign-in with an OpenID Connect provider |
| `server.mjs` | The production server: the site plus the live-editing rooms |
| `.emdash/seed.json` | The editions collection, created on first run |

## License

[MIT](LICENSE)
