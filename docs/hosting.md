# Hosting

newsleditor is one Node process. Settings come from environment variables, which a `.env` file next to `package.json` can set:

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `4321` | The port it listens on |
| `HOST` | `localhost` | `0.0.0.0` to accept connections from other computers |
| `DATA_DIR` | `./data` | Where the database, images and live edits go |
| `SITE_URL` | | The address people reach it at, like `https://newsletter.example.org` |
| `DATABASE_URL` | | A `postgres://` connection string, to use Postgres instead of SQLite |
| `S3_BUCKET` | | Store images in an S3-compatible bucket instead of `data/media` |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | | The bucket's details. `S3_PUBLIC_URL` is the public address its images are read from |
| `OIDC_*` | | Sign-in with your organization, [below](#sign-in-with-your-organization) |

Changing these takes a restart. The database, storage and sign-in settings are built into the site, so after you change `.env`, `npm start` rebuilds before starting. If you set them some other way (in the shell, a container), run `npm run build` after changing them.

## People and sign-in

The first person through EmDash's setup is the Admin. Invite others from the admin (the **Admin** link at the top of every page, then **Users**). Without an email provider plugin for EmDash, the invite gives you a link to send them yourself, and everyone signs in with their own passkey.

Editors and Admins can write editions and change the theme and settings. Anyone with an account can read the archive. Only Admins can connect Claude.

Passkeys need a secure address. `http://localhost` works, and so does any `https://` address. A server reached over plain `http://` from another computer won't let anyone sign in, so put it [behind HTTPS](#on-a-server).

### Sign in with your organization

newsleditor can add a "Sign in with …" button for any OpenID Connect provider: your organization's Microsoft Entra, Google, or a sign-in service in front of one. It works alongside passkeys and stays invite-only: a valid sign-in from someone without an account here is turned away. An Admin invites each writer under **Users > Invite**, and they accept with the button. An Admin can also let in everyone from a domain under **Users > Allowed domains**. Nobody gets in that way unless an Admin sets it.

Make an app (a "client") with the provider, with the redirect URL `https://<your address>/_emdash/api/auth/oidc/callback`, then set:

| Variable | What it is |
|---|---|
| `OIDC_ISSUER` | The provider's issuer. Microsoft Entra: `https://login.microsoftonline.com/<tenant id>/v2.0`. Google: `https://accounts.google.com` |
| `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | The app's id and secret |
| `OIDC_LABEL` | The name on the button: `Acme` makes "Sign in with Acme". Default: "your organisation" |
| `OIDC_FIRST_ADMIN` | The email that may make the first account, the Admin. Without it, whoever signs in first does |
| `OIDC_TRUST_EMAIL` | `1` to accept addresses the provider doesn't mark as verified. Microsoft Entra doesn't mark them, so set it for an Entra app that only your organization can sign in to (single tenant) |

## Images in sent emails

A pasted email keeps links to its images, and each reader's mail app loads them when the email is opened. That includes the banner, the colored rules and the logo, which newsleditor draws or serves itself. So the images have to be at an address the readers' mail apps can reach:

- On a laptop (`http://localhost:4321`) they aren't. That setup is for drafting and previewing. Some mail apps copy pasted images into the message itself, which would get around this, but we haven't confirmed which Outlook versions do. Send yourself a test, and open it on a phone off your network, before relying on it.
- On a server with a public address ([below](#on-a-server)) they are, as long as the images at `/email/art/` and `/_emdash/api/media/file/` load without signing in, which is how newsleditor serves them. The server has to stay up for as long as anyone might open an old email.
- With an S3-compatible bucket that has a public address ([below](#postgres-and-buckets)), everything the copied email shows loads from the bucket: uploaded and pasted images, the logo, and the banner and rules, which newsleditor puts in the bucket (under `email-art/`) when an edition is opened in the studio. The site itself can then be anywhere, a laptop included, and switched off.

## Setup codes

An organization that hosts newsletters for its teams can hand each one a single setup code instead of a list of settings. The Windows and Mac installers take it. A code is `setup1.` followed by base64url-encoded JSON:

```json
{
  "app": "newsleditor",
  "url": "https://news.example.org",
  "env": { "SITE_URL": "https://news.example.org", "OIDC_ISSUER": "…", "S3_BUCKET": "…" },
  "tunnelToken": "…"
}
```

- `env`: the settings above, written to the installed newsleditor's `.env`. The installer adds `DATA_DIR`, `PORT` and `HOST` itself.
- `tunnelToken` (optional): a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) token. The installer installs `cloudflared` and connects it, so `url` reaches newsleditor on that computer with no inbound ports.

The code holds keys, so send it to the person setting up the computer, never to a channel.

On a Mac, the installer puts Node.js, newsleditor, cloudflared and the data in `~/Library/Application Support/newsleditor`, with no admin password. newsleditor and the tunnel run as LaunchAgents, which start at login and restart if they stop, so keep that Mac logged in and set it not to sleep while your team writes. Back up its `data/` folder.

On Windows, it puts newsleditor in `C:\Program Files\newsleditor` and its settings and data in `C:\ProgramData\newsleditor`, where only administrators can read them. Back up `C:\ProgramData\newsleditor\data`. It runs as a scheduled task, `newsleditor`, at startup, and restarts if it stops. The installer's log is `C:\ProgramData\newsleditor\install.log`.

## On a server

Run `npm start` under a process manager (systemd, pm2, a container), behind a reverse proxy that gives it HTTPS. The proxy must pass WebSocket upgrades through, for live editing. [Caddy](https://caddyserver.com) does both with no extra settings:

```
newsletter.example.org {
    reverse_proxy localhost:4321
}
```

With nginx, add the upgrade headers to the `location` block:

```
proxy_pass http://localhost:4321;
proxy_http_version 1.1;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Host $host;
```

Set `SITE_URL` to the public address.

## Postgres and buckets

SQLite and the local `data/media` folder are fine for a team. To keep the data elsewhere, set `DATABASE_URL` for Postgres and the `S3_*` variables for any S3-compatible storage (AWS S3, Cloudflare R2, MinIO, Backblaze B2). For its images to show in emails, the bucket needs public read access, with `S3_PUBLIC_URL` set to the address it's read at. The access key needs to read and write objects in that bucket only (on Cloudflare R2, an API token with Object Read & Write, limited to the one bucket).
