# ShiftZen

Write down a house move once, send the same request to every packer and mover, and compare what their quotes really cost.

**[Open the page](https://krrish41.github.io/Shiftzen/)**

![The form with a move from Bangalore to Pune and the message it writes](docs/screenshot.png)

ShiftZen is a demo project, not a moving company. It lists no movers and takes no bookings.

## What it does

**One request for every mover**

- Takes both places with floor and lift, the day, 14 kinds of household things from beds to cars, and a note
- Writes the message while you type and asks for transport, packing, loading, insurance and GST one by one
- Copies the message, or opens it in WhatsApp or your e-mail program, where you choose who gets it
- Says what is missing and puts the cursor there if the request isn't complete

**Quotes that can be compared**

- Adds up to six quotes, each with all extra costs and GST
- Lists the costs that a mover did not name, so that you can ask about them
- Marks the lowest total, but only among complete quotes
- Reads amounts with Indian commas, such as 1,18,450, and marks what is not a number

**The page itself**

- Starts with an example that is marked as made up, and empties all fields with one button
- Keeps your entries in the browser after a reload
- Works on a phone and with the keyboard
- Loads nothing from other servers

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

Then open http://localhost:5322/Shiftzen/.

## Test it

```sh
npm test            # the message and the sums
npm run test:page   # builds the site and uses it in a browser
```

The second command needs Edge on Windows or Chrome on other systems. It also checks the page at 360, 768 and 1440 px for overflow and, with axe, for accessibility faults. GitHub Actions runs both before it publishes the site.

## How it is built

React, Vite and Tailwind CSS, without a server.

| File | Content |
| :--- | :--- |
| `src/request.js` | The list of things, the message and the check for gaps |
| `src/quotes.js` | Reading amounts, totals and the comparison |
| `src/components/` | The form, the message and the quotes |
| `src/useSaved.js` | State that survives a reload |

## Limits

- The page can't check a mover or a price. It only compares what you enter.
- It has no connection to companies with a similar name.
- It is in English and counts in rupees.
- Entries stay in one browser and don't move to another device.

## License

[MIT](LICENSE)
