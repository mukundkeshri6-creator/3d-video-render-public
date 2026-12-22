# Visual bible: How Amazon Will Win the AI Race?

## 0. Look
- House look (look/style-guide.md): glossy lacquered world, dark ink outlines on everything in focus, visible light
  sources, slightly blurred backgrounds, dense dressing. Characters are flat 2D cartoon people in that 3D world
  (the Afterhour Theory treatment: one meme-style face, identity from hair, outfit and props).
- Palette: AWS orange #ff9a1f as the accent for every joke prop, deep blue #1f5fae walls, server black #151a24,
  LED green #33e07a / blue #3fb6ff.
- No real company logos: names appear as plain text on signs and screens.

## 1. Characters
| Role | cast.json | Build | Head / hair | Outfit | Read at small size |
|---|---|---|---|---|---|
| Jeff Bezos (lead, "you") | bezos | average | bald, shiny head, wide grin | navy vest over light-blue shirt, dark trousers | bald head + vest |
| OpenAI racer | openai | slim | messy brown hair | grey hoodie | hoodie |
| Google racer | google | short | short dark buzz | blue sweater | sweater |
| Elon | elon | tall | brown swept hair | black tee | black tee |
Bezos faces: smug (default, "you"), grin ("Now you have won"), shock (power runs out), worried (losing the race).
Later: cowboy hat for the satellites scene.

## 2. Environments
### AWS server hall (built: `awsHall()` in sets.js) · lines 3–5
- **Layout:** a long aisle down the middle, six glowing server racks on each side, back wall at the end.
- **Surfaces:** blue wall #1f5fae, orange band, grey wainscot; perforated grey raised-floor tiles; tiled ceiling;
  yellow cable trays.
- **Light:** white strip lights down the aisle, two orange pendant lamps, glowing rack LEDs.
- **Dressing / text gags:** hanging row signs NETFLIX, BANKS, CIA, AI TRAINING; rack labels (NETFLIX-01, BANK-07,
  CIA-SECURE…); back wall: "AWS · THE CLOUD" sign, screen with a globe and "1/3 OF THE WORLD'S CLOUD", poster
  "THE MASTER PLAN" (1. Sell books ✓ 2. Sell everything ✓ 3. Rent the internet ✓ 4. Win AI ☐), a door marked
  AUTHORIZED ONLY, a clock, a fire alarm; floor emblem "AWS".
- **Foreground:** an engineer's cart with a laptop and an orange crate labelled TRAINIUM (pays off on the chips line).

### Still to build (after you approve this look)
Race track (hook), shopping-website "split open" reveal, NVIDIA waiting line, Anthropic office + Project Rainier data
centre, nuclear plant, data-montage rooms (kitchen with Alexa, front door with Ring, Kindle page, Whole Foods bag),
Twitch screen + 007 poster, robot warehouse, Zoox robotaxi street, satellites over Earth, glowing river flythrough,
front door with package (ending).

## 3. Asset plan
| Asset | Mark | Built in | Cost |
|---|---|---|---|
| AWS server hall | new | sets.js `awsHall()` | high (done) |
| Bezos + 3 rivals | library + params | cast.json → makeChar | low (done) |
| Race track | new | sets.js | medium |
| Other sets above | new / library rooms | sets.js, addRoom | medium each |
