# iSchool-inspired Quarto presentation

## Start here

Extract the entire ZIP. Open **Start Here.html** for the slide deck, seven theme
previews and screenshot gallery. You can read the pre-rendered slides in a
browser immediately. Use the arrow keys to navigate. The knowledge check on
slide 8 reveals its answer on the next keypress.

### Make your own presentation

Edit `index.qmd`. Use `quarto preview` to iterate and `quarto render` to refresh
the files under `deck/`. The seven designs share the styles in `theme.scss`.
The classroom projector follows the presenter remote when opened without a
theme parameter. For a fixed palette append `?theme=hacker` or another theme
name to the presentation URL.

#### Try the online poll

The [hosted poll demo](https://tommyjohnsen.github.io/ischool-reveal-kit/poll.html) creates a fresh room for each host. Share the room link with others. The demo sends voting choices and random session identifiers through [ntfy.sh](https://docs.ntfy.sh/publish/#public-topics). Keep the host tab open until you reveal the tally. The included Node server supports the coordinated projector and presenter remotes for your own live sessions.

## Run a classroom session

The bundled deck is pre-rendered. Run `node server.mjs` from the extracted kit
to start the live session. Node.js runs the shared presenter and polling
service. The optional `qrencode` command generates the audience QR code.
Edit the sample poll choices in `server.mjs` and the corresponding choices
on slide 9 in `index.qmd`, then rerender and restart the server. This starter
supports one poll per session. Open a new poll to clear previous votes. One
browser profile gets one editable vote.

Open the projector link on the shared
display and share the private presenter link only with co-presenters. Each remote
can advance, jump to a slide, change the palette, and open, close, or reveal the poll.
For phones and other laptops, connect them to the same reachable network and use
the presenter's LAN address. For example, replace 192.168.1.20 below:

    PRESENTATION_BIND=0.0.0.0 node server.mjs http://192.168.1.20:8787

Use a trusted network or put the service behind HTTPS for remote use. Use the exact
advertised address. The audience QR points there. Controls and votes are stored in
memory and reset on restart. Opening a poll uses a new tally. The projector follows
the remotes, with simultaneous changes rejected if the remote's state is outdated.
Slide navigation advances by whole slides.

## Publishing

The deck folder can be published by itself as a static deck, with palettes selected
by URL. To present interactively, run and open the Node service's projector URL.
GitHub Pages alone can't run that service. Use HTTPS and a reachable host if
presenting across networks. No deployment is required for a local run.

## Copy-ready layouts

The sample deck uses one example topic so you can see how the layouts work together.
Copy a slide from index.qmd and keep its class names. Use a two-hash heading to add
a slide. Use a standard Markdown blockquote inside a .quote-slide. Use .card-grid
around three .card blocks. Add .metrics for big-number cards or replace the card
headings with numbered steps. Use .note for callouts, .section for a centered
divider, and .fragment .note to reveal an answer on the next keypress. The local
projector browser can use the keyboard for that reveal. Shared remotes navigate
whole slides. The audience poll is on slide 9.

## Workshop design

The cover uses [Mary Gates Hall, April 2008](https://commons.wikimedia.org/wiki/File:Mary_Gates_Hall,_April_2008.jpg) by Wonderlane, licensed under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The image is resized, cropped in the deck, and color-treated by some themes. The policy excerpts are fictional. Copy the evidence-pair and finding blocks on slide 2 for a side-by-side source inspection with a click-to-reveal discrepancy.

The presenter remote also offers Hacker (phosphor mint and amber), ASCII
(ink on paper with a text-drawn mountain), and UW Synthwave (purple horizon
and striped gold sun). For a fixed palette, append ?theme=hacker,
?theme=ascii, or ?theme=synthwave to the deck URL. Open /deck/ without a
theme parameter to follow the remote's changes.
