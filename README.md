# ShiftZen

Write down a house move once, watch a truck pack itself with your things, send the same request to every packer and mover, and compare what their quotes really cost.

**[Open the page](https://shiftzen.vercel.app)**

![A chair and a sofa fly out of a window into an open painted truck, above the list of things](docs/screenshot.jpg)

ShiftZen is a demo project, not a moving company. It lists no movers and takes no bookings.

## What it does

**A truck that packs itself**

- Press + on a wardrobe, and it flies out of the window of your floor and finds its place in the truck
- Calculates the volume, the length of truck you need, and how many trucks if one is not enough
- Scrolling folds the list down like the side wall of the truck, closes the truck and drives it through the night to the new home, where the things fly in
- Ends with six questions to ask before you pay, which light up one after the other while the truck drives off into the night
- Shows your cities as big letters over the roofs, and houses as high as the floors you enter

**One request for every mover**

- Takes both places with floor and lift, the day, 14 kinds of household things from beds to cars, and a note
- Writes the message while you type and asks for transport, packing, loading, insurance and GST one by one
- Copies the message, or opens it in WhatsApp or your e-mail program, where you choose who gets it
- Says what is missing and puts the cursor there if the request isn't complete

**Quotes that can be compared**

- Adds up to six quotes, each with all extra costs and GST
- Lists the costs that a mover did not name, so that you can ask about them
- Draws each price as a bar. Point to a part, tap it or go to its field, and every quote says what it takes for that part
- Marks the lowest total, but only among complete quotes
- Reads amounts with Indian commas, such as 1,18,450, and marks what is not a number

**The page itself**

- Starts with an example that is marked as made up, and empties all fields with one button
- Keeps your entries in the browser after a reload
- Works on a phone and with the keyboard, also its own calendar
- Loads nothing from other servers
- Stands still with reduced motion, and has a button that stops the picture
- Shows the loaded truck as a drawing if the browser has no fast WebGL 2

## Why a complete quote matters

| | Mover A | Mover B |
| :--- | ---: | ---: |
| Transport | ₹22,000 | ₹28,000 |
| Packing | ₹3,500 | included |
| Loading and unloading | ₹2,000 | included |
| Insurance | ₹660 | included |
| GST | 18% | 5% |
| **Total** | **₹33,229** | **₹29,400** |

Mover A looks ₹6,000 cheaper and costs ₹3,829 more. The amounts are made up. The page starts with this example, and the tests check both totals.

## Run it

You need Node.js 22.12 or newer.

```sh
git clone https://github.com/Krrish41/Shiftzen.git
cd Shiftzen
npm ci
npm run dev
```

Then open http://localhost:5322.

## Test it

```sh
npm test            # the packing, the message, the sums and the calendar
npm run test:page   # builds the site and uses it in a browser
```

The second command needs Edge on Windows or Chrome on other systems. It also checks the page at 360, 768 and 1440 px, with and without the 3D picture, for overflow and, with axe, for accessibility faults. On a computer without a graphics chip, the tests of the 3D picture are skipped. GitHub Actions runs both on every push. Vercel builds and serves the site, `vercel.json` holds the security headers, and the tests run under the same ones.

## How it is built

React, three.js and Vite, without a server. Truck, houses and furniture are built from simple shapes in code, there are no model or picture files.

| File | Content |
| :--- | :--- |
| `src/request.js` | The list of things, the message and the check for gaps |
| `src/packing.js` | The size of each thing and where it goes in the truck |
| `src/quotes.js` | Reading amounts, totals and the comparison |
| `src/film/` | The 3D picture: shapes, truck, streets, light and camera |
| `src/useFilm.js` | Connects the form to the picture |
| `src/useFold.js` | Folds the list away while the page scrolls past it |
| `src/useStep.js` | Says which question is on while the page scrolls |
| `src/calendar.js` | Counting days and the weeks of a month |
| `src/components/` | The list of things, the places, the day, the message and the quotes |
| `src/useSaved.js` | State that survives a reload |

### How the truck is packed

Large things go first. Each one is tried at every corner that the things before it have left, along the truck and across it, and takes the free place nearest to the cab. Things may only stand on beds, tables, desks, washing machines and cartons, and at least three quarters of their base must be carried. `tests/packing.test.js` packs 60 random loads and checks that nothing overlaps, floats or sticks out.

## Limits

- Volume and length come from one typical size for each kind of thing, written in `src/packing.js`. Your things will differ, so take the result as a first idea and not as the size of truck to book.
- The packing is a simple method. A mover may well fit the same things into less space.
- The page can't check a mover or a price. It only compares what you enter.
- It has no connection to companies with a similar name.
- It is in English and counts in rupees.
- Entries stay in one browser and don't move to another device.

## License

[MIT](LICENSE). three.js and React are under the MIT license as well, the fonts Baloo 2 and Mukta by Ek Type under the SIL Open Font License. The texts are in [`public/licenses.txt`](public/licenses.txt).
