# Linox's page

A guns.lol-style link page with a Itsuki Nakano theme. Plain HTML, CSS and JavaScript, no build step.

**Live:** https://linox-idk.github.io/Linox-page/

![Screenshot of the page](screenshot.webp)

## What it does

- Click-to-enter screen, then the card fades into view
- Live Discord name, avatar, decoration, status, custom status, game and Spotify (through [Lanyard](https://github.com/Phineas/lanyard))
- Card border and glow follow the Discord status, with Discord-style status icons
- GitHub card: total stars, repos, followers, latest project
- 3D tilt and parallax (mouse only), falling confetti with a burst on enter, animated tab title
- Card scales with the window; portrait and phone screens stack it under the art

## Change things

Everything personal is in `config.js`:

| Setting | What it is |
| --- | --- |
| `discordId` | Discord user ID whose status is shown |
| `bio` | Line under the name, also used in the tab title |
| `github` | Username for the GitHub card, empty to hide it |
| `links` | Buttons: `label`, `icon` (a [Simple Icons](https://simpleicons.org) name), `url` |
| `music` | File name of an mp3 next to `index.html`, empty for none |

The background is `bg.webp`. Colors are at the top of `style.css`.

## Files

| File | Job |
| --- | --- |
| `index.html` | Structure and link-preview tags |
| `style.css` | Look, layouts and status colors |
| `app.js` | Discord, GitHub, effects |
| `config.js` | Your settings |
| `screenshot.webp` | Preview image for this README |

## Run it locally

```
python -m http.server 8765
```

Then open http://localhost:8765.

## Host it

GitHub Pages serves the `main` branch root (repo Settings > Pages). A push updates the site after a minute or so. If you rename the repo, update the `og:url` and `og:image` addresses in `index.html`.

## Troubleshooting

- **"Discord profile not found":** the account has to stay in the [Lanyard server](https://discord.gg/UrXF2cfJ7F).
- **No "Playing" box:** in Discord, allow activity sharing (Settings > Activity Privacy), including for the Lanyard server.
- **GitHub numbers look old:** they are cached in the browser for an hour.
- **No tilt on a phone:** that's on purpose. Motion is also off when "reduce motion" is enabled.

## Privacy

The Discord ID in `config.js` is public, and anyone can read that account's live status through Lanyard. Leave the Lanyard server to stop sharing it.

## License

The code is under the [MIT license](LICENSE). The artwork in `bg.webp` and `screenshot.webp` is **not** covered: Itsuki Nakano and *The Quintessential Quintuplets* belong to their respective owners. This is an unofficial fan page. Replace the image if you reuse the code.
