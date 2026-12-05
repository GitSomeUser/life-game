# Facilitator guide

Blair, then Life$pan+. One projector. You drive. Open `room.html` and leave it open. About 48 minutes. A refresh resumes the class.

## Run of show

**0:00 Title.** Three cards: Insurance, Savings, Annuity. No good or bad yet. Say that the hour is three prices, then one life. Space when you are ready.

**2:00 Insurance.** Read: 90% chance you live 30 more years, 10% chance you don’t. If you don’t, the policy pays $1,000,000. At 5%, what is a fair price to pay today? Teams work on paper. Type each team’s number and Y or N for the formula. Space shows the line. Say: “Pay less than $23,138: good deal. More: bad deal.” Space again to move on.

**10:00 Savings.** You set aside $10,000 at the end of every year for 30 years, at 5%. What does that pile become? What is it worth today? Type Later and Today. Space. Say: “A lump sum today above $153,725 beats saving $10,000 a year.” The pile later is $664,388.

**19:00 Annuity.** You pay $1,000,000 today. You receive $30,000 at the end of each year. Half are gone after year 5. No one remains after year 10. At 5%, what is that stream worth today? Space. Say: “Bad deal.” The stream is worth $180,768. The price was $1,000,000.

**28:00 Blair scoreboard.** Read the rows. Space.

**30:00 Placement, team by team.** The coat is called. Click or drag that team’s dot. The readout is survival to 68, the savings rate, the median, and the spread, from the dot you placed. Space accepts it and calls the next team.

**38:00 The hundred, team by team.** The same readout stays up. Type how many of the lives clear 10× and are alive at 68, then Enter. The coats walk. The ones who die stay under the path. At 68 the ones at or above 10× step onto the gold ledge, and the rest stand in white. Space jumps to the walk, Space again to the score, Space to the next team. Say the count, the closeness, and Blair plus that closeness.

**46:00 Podium.** First in the middle, second and third lower on the sides, the rest on the low step.

**48:00 Stop.**

## Keys

Space or the Right arrow moves forward. The Left arrow moves back. On a problem, the first Space reveals and the next Space leaves. On a life run, Space jumps to the walk and then to the score before it leaves the team. Typing in a box does not move the show. Click the picture, then Space, once the numbers are in. Enter locks the guess.

The corner · opens the settings: 6 to 10 teams, 100 lives each, or one enrollment split across the teams with the remainder on the first teams. Print all cards builds a sheet from the dots and answers on screen. Reset class asks before it clears the room. Open this card is one team’s sheet.

Esc is the browser, not the game. It leaves full screen. Go full screen, let the “Press Esc to exit full screen” note fade, then start. Leave Esc alone during a beat.

`?demo=1` plays the old sample pictures, including Team 2’s hundred and the scripted placement. `?view=lives&team=3` opens that team’s run from its own dot. `?still=` starts the clock at that second, for a captured frame.

## The four answers

Discount at 5%. Payments at the end of the year.

Closeness is `max(0, round(100 × (1 − |guess − anchor| / |anchor|)))`. The anchor scores 100. A miss as large as the anchor scores 0.

The formula bonus is 25, and only when formula is marked yes and the number is within 5% of the anchor. Yes with a wild number pays no bonus. A close number with no formula pays closeness only. $180,767 scores as the annuity.

- Insurance. `100,000 / (1.05)^30` = **$23,138**.
- Savings, later. `10,000 × ((1.05)^30 − 1) / 0.05` = **$664,388**.
- Savings, today. `10,000 × (1 − (1.05)^(−30)) / 0.05` = **$153,725**.
- Annuity. `30,000 / (1.05)^t` for five years, then half of that for five more = **$180,768**.

A life clears when it is alive at 68 and savings are at least 10× final pay. Each team’s run uses its own dot and its own seed, so a rerun gives the same coats.

## If the projector dies

Print all cards before the lives, from the corner settings. The page is static. Nothing is sent to a server.

Opening the folder with `file://` often blocks the modules. Serve it: `python3 -m http.server` in the folder, then use `http://127.0.0.1:8000/room.html`.

If the projector dies, read the three questions and the three sentences from this sheet. Score closeness and the 25-point bonus on the printed cards. A refresh of `room.html` brings the same class back.
