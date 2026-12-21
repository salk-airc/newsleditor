# Writing an edition

**Drafts** lists the editions being written and starts the next one, dated for your next edition day, with your starter text and subject line. Open one to edit it.

The left side is markdown. The right side shows it as the email, the Slack post, the archive page, and the **Inbox**: the links and notes collected for this edition. Edits save by themselves.

## Markdown the email understands

| Write | You get |
|---|---|
| `### 1. A section title 🎉` | A section heading with a colored rule under it (the number is dropped) |
| `- **Bold start.** One or two sentences.` | A bullet |
| `![Caption](image.png "w=320")` | An image 320px wide, framed, with the caption under it. Paste an image to upload it |
| Two image lines in a row | Images side by side |
| `![Caption](image.png "w=240 frame=accent2")` | A frame in the second accent color (`accent`, `accent2`, `grey`, `none`, or any color as `#c0392b`) |
| `[these words]{accent mark big}` | Styled words: a color (`accent`, `accent2`, `muted`, `#c0392b`), a highlight (`mark`, `mark-accent`, `mark-accent2`), a size (`big`, `small`), `underline`. Select words to get the text bar |
| `> Something to notice` | A tinted callout |
| `[Sign up](https://… "button")` | A button (the first in a row is filled) |
| `<!-- contents -->` | An "In this edition" list of the sections under the name |
| `<!-- bare -->` | No banner, header, masthead or heading lines in this edition, for a special issue that draws its own look with HTML boxes. For a look on every edition, use the Theme page's header and footer instead |
| A ` ```html ` block | An HTML box: your own HTML, for a colored box, columns or an event card. It's cleaned first: no scripts, forms or embeds, links only to http(s) and mailto, images only from the site's uploads. Write it for Outlook, with tables for layout and inline styles. The **HTML box** button in the text bar starts one, and Claude can write them |
| `[ZOOM LINK]` | A placeholder, highlighted until you replace it |

Put the cursor on an image's line to size, caption, frame, crop or rotate it. Select words to make them bold, italic, underlined, colored, highlighted, bigger or smaller. Inside an HTML box the bar says **HTML** and writes tags instead (`<b>`, `<i>`, `<u>`, and a `<span>` in the theme's colors for colors, highlights and sizes), since markdown doesn't work there.

Claude can put images into the newsletter itself, ones it made or you gave it, with its `upload_image` tool, and then use them in an edition or the theme. You can drag the bottom edge of a glow banner in the preview to change its height.

## Sending

Click **Copy for Outlook**, paste into a new message, add recipients and send. Then publish the edition in the admin to put it in the archive. For Slack, write the short version in the **Slack post** tab and use **Copy for Slack**. Before the first send, read [Images in sent emails](hosting.md#images-in-sent-emails).

## Counting opens

The copy for Outlook ends with an invisible 1x1 image from this site, `/email/o/<edition>.gif`, and the **Opens** page counts its loads: per edition, then each edition's opens over time and where they came from.

It counts opens and never records who opened. Every reader gets the same image, and an open keeps only a keyed hash of the device's address and mail app, so roughly the same device counts once. Apple Mail's privacy prefetching and mail scanners that name themselves are left out. Test sends are left out too: once at least 8 devices load the image within one minute (a send to a list), opens before that minute don't count.

The count is rough. Mail apps that block images aren't counted, and neither are opens while the newsletter's computer is off. Links aren't tracked. Turn counting off under **Settings > Counting opens**.

## Why the email looks the way it does

Each choice in the designed email answers something a real inbox did to an earlier version:

- Art is drawn as images. Outlook on the web drops CSS gradients and empty `<div>`s from a pasted email, so the glow banner and the colored rules are PNGs that newsleditor draws from the theme's colors.
- Text is near-black, and bullets are text. Phone dark modes turn near-black text near-white but never change images, so anything that has to flip with the text is text. The banner is a transparent PNG, so it sits on whatever background dark mode picks.
- Image frames are padded table cells. Outlook drops borders on a pasted `<img>` but keeps a cell's background.
- The page color is a clear stone instead of near-white, so the email reads as a page in every client.
- Slack gets markdown as its plain text. Slack sometimes pastes the plain-text version, and its composer formats markdown as it's pasted.
- Pasted images are uploaded, never kept as data in the text.
- Logos from other sites are refused. An image loaded from someone else's site tells that site who opened the email.
- No SVG logos. Gmail and Outlook don't show SVG images.
