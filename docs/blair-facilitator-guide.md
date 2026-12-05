# Facilitator guide

Blair, then Life$pan+. One projector. You drive. Teams work on paper. About 48 minutes.

## Run of show

**0:00 Title.** Three cards: Insurance, Savings, Annuity. No good or bad yet. Say that the hour is three prices, then one life.

**2:00 Insurance, on paper.** Read: 90% chance you live 30 more years, 10% chance you don’t. If you don’t, the policy pays $1,000,000. At 5%, what is a fair price to pay today?

**8:00 Insurance, on screen.** The question plays, then the line. Say: “Pay less than $23,138: good deal. More: bad deal.”

**10:00 Savings, on paper.** You set aside $10,000 at the end of every year for 30 years, at 5%. What does that pile become? What is it worth today?

**16:00 Savings, on screen.** Say: “A lump sum today above $153,725 beats saving $10,000 a year.” The pile later is $664,388.

**19:00 Annuity, on paper.** You pay $1,000,000 today. You receive $30,000 at the end of each year. Half are gone after year 5. No one remains after year 10. At 5%, what is that stream worth today?

**25:00 Annuity, on screen.** Say: “Bad deal.” The stream is worth $180,768. The price was $1,000,000.

**28:00 Blair scoreboard.** Read the rows. Closeness is on the screen. Add 25 only when the formula was marked yes and the number is within 5%.

**30:00 Placement.** A coat walks in under the light. The readout writes survival to 68, the savings rate, the median, and the spread. Ask where the team stands, and how many of 100 clear 10× and are alive at 68.

**36:00 The hundred.** Coats walk a curve. The ones who die stay under the path at that age. At 68, the ones at or above 10× step onto the gold ledge. The rest stand in white. This picture is Team 2: guess 30, 23 clear, 5 fallen. Say: “23 of 100. Closeness is 70. Blair 471 plus 70 is 541.”

**44:00 Podium.** First in the middle, second and third lower on the sides, the rest on the low step.

**48:00 Stop.**

Open a problem URL when the paper work is done. The page starts its own clock. The question is on screen, and the verdict arrives at about 14 seconds. The annuity verdict arrives at about 22 seconds. Those seconds are the handoff, not the work time.

## Screens and keys

Serve the folder, then open:

- `room.html?view=blair&deal=title`
- `room.html?view=blair&deal=insurance`
- `room.html?view=blair&deal=savings`
- `room.html?view=blair&deal=annuity`
- `room.html?view=blair&deal=scoreboard`
- `room.html` — placement. Team 3 is called, walks in, the gold line draws, the readout writes, then Team 4.
- `room.html?carry=1` — the same placement with the Blair totals on it.
- `room.html?view=lives` — the hundred. This build plays Team 2.
- `room.html?view=lives&beat=board` — the podium.

Space or the Right arrow, on the lives run only. The podium does not skip. Once jumps to the walk. Again jumps to the score.

The corner · opens the room settings: 6 to 10 teams, 100 lives for each team, or one enrollment split across the teams with the remainder on the first teams, and the button that opens this team’s scorecard.

Esc is the browser, not the game. It leaves full screen. Chrome may show “Press Esc to exit full screen” when you first go full screen. Go full screen, let that note fade, then open the title. Leave Esc alone during a beat.

`still=` starts the clock at that second. It is for a captured frame, not for class. `play=0` lets you drag a spot instead of the scripted walk. `card=1` shows the QR. `chrome=1` opens the settings on load.

## The four answers

Discount at 5%. Payments at the end of the year.

Closeness against an anchor is `max(0, round(100 × (1 − |guess − anchor| / |anchor|)))`. The anchor scores 100. A miss as large as the anchor scores 0.

The formula bonus is 25 points, and only when formula is marked yes and the number is within 5% of the anchor. Yes with a wild number pays no bonus. A close number with no formula pays closeness only. $180,767 scores as the annuity.

- Insurance. `100,000 / (1.05)^30` = **$23,138**.
- Savings, later. `10,000 × ((1.05)^30 − 1) / 0.05` = **$664,388**.
- Savings, today. `10,000 × (1 − (1.05)^(−30)) / 0.05` = **$153,725**.
- Annuity. `30,000 / (1.05)^t` for five years, then half of that for five more = **$180,768**.

## Place and estimate

A life clears when it is alive at 68 and savings are at least 10× final pay. Before anyone guesses, read the four lines on the screen: survival to 68, savings rate, median, spread. Team 2 reads 90% to 68, savings rate 34%, median 7.0×, spread 3.6×–11.1×. The guess is how many of the 100 clear. The run scores that guess.

## If the projector dies

Print the scorecards before class. Open `scorecard.html?team=2&surv=90&save=34&med=7.0&lo=3.6&hi=11.1` and print. Change `team` for each card. The four answer lines are blank for the team to fill. The page is static. Nothing is sent to a server. The QR on the shared screen is that same card.

Opening the folder with `file://` often blocks the modules. Serve it: `python3 -m http.server` in the folder, then use `http://127.0.0.1:8000/room.html`.

If the projector dies, read the three questions and the three sentences from this sheet. Score closeness and the 25-point bonus on paper. Hand out the printed cards.
