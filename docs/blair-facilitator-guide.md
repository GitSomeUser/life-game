# Facilitator guide

Setup, the triangle, the worksheet, Blair, then the lives. One projector. You drive. Open `room.html` and leave it open. About 55 minutes. A refresh resumes the class.

## Setup

The first screen is the setup panel. Pick the team count, 1 to 10, default 6. Pick the order: Triangle first (the default) or Blair first. Type one word per team. Spaces and punctuation drop out as you type, so a name stays one word. A blank name shows as Team 1, Team 2, and so on. The coats along the bottom wear the names as you type.

Names show everywhere a number used to: the dots on the triangle, the readout, the Blair tables, the lives, the podium, and the scorecards. Click away from the boxes, then Space to begin.

## Run of show, triangle first

**0:00 Setup.** Count, order, names. Space.

**3:00 Placement, team by team.** The coat is called. Click or drag that team’s dot. The readout is survival to 68, the savings rate, the median, and the spread, from the dot you placed. Space accepts it and calls the next team.

**11:00 Worksheet.** Every team on one screen: name, dot, survival to 68, savings rate, median, spread. It stays up while teams work. Start the timer here.

**14:00 Title.** Three cards: Insurance, Savings, Annuity. No good or bad yet. Space.

**15:00 Insurance.** Read: 90% chance you live 30 more years, 10% chance you don’t. If you don’t, the policy pays $1,000,000. At 5%, what is a fair price to pay today? Teams work on paper, on the clock. Type each team’s number and Y or N for the formula. Space shows the line. Say: “Pay less than $23,138: good deal. More: bad deal.” Space again to move on.

**23:00 Savings.** You set aside $10,000 at the end of every year for 30 years, at 5%. What does that pile become? What is it worth today? Type Later and Today. Space. Say: “A lump sum today above $153,725 beats saving $10,000 a year.” The pile later is $664,388.

**32:00 Annuity.** You pay $1,000,000 today. You receive $30,000 at the end of each year. Half are gone after year 5. No one remains after year 10. At 5%, what is that stream worth today? Space. Say: “Bad deal.” The stream is worth $180,768. The price was $1,000,000.

**41:00 Blair scoreboard.** Read the rows. Space.

**43:00 The hundred, team by team.** Type how many of the lives clear the goal, then Enter. The coats walk. The ones who die stay under the path. At 68 the ones who clear step onto the gold ledge, and the rest stand in white. Space jumps to the walk, Space again to the score, Space to the next team. Say the count, the closeness, and Blair plus that closeness.

**53:00 Podium.** First in the middle, second and third lower on the sides, the rest on the low step.

**55:00 Stop.**

## Blair first

Choose Blair first on the setup panel, or open `room.html?order=blair`. The order becomes setup, title, the three problems, the Blair scoreboard, placement, the worksheet, the lives, then the podium. The placement readout shows each team’s Blair score only when Blair has already been played.

## Timer

The timer sits small at the top right of the worksheet and of each Blair problem. Set the minutes in the corner settings, then Start. T, or a click on the digits, also starts and pauses it. Reset puts it back to the full minutes. It keeps running from screen to screen and through a refresh.

At 1:00 it beeps once, and the digits grow and flicker through the fonts, the same way a waiting choice does. At 0:30 it beeps twice. At 0:10 it beeps three times. At 0:00 it stops. The beeps are made in the browser. Click or press a key once before the first warning, because browsers stay silent until the page has been touched.

## Keys

Space or the Right arrow moves forward. The Left arrow moves back. On a problem, the first Space reveals and the next Space leaves. On a life run, Space jumps to the walk and then to the score before it leaves the team. Typing in a box does not move the show. Click the picture, then Space, once the numbers are in. Enter locks the guess. T starts or pauses the timer on the worksheet and the problems.

The corner · opens the settings: 1 to 10 teams, 100 lives each, or one enrollment split across the teams with the remainder on the first teams. The timer minutes, Start or Pause, and Reset sit there too. Print all cards builds a sheet from the dots and answers on screen. Reset class asks before it clears the room. Open this card is one team’s sheet.

Esc is the browser, not the game. It leaves full screen. Go full screen, let the “Press Esc to exit full screen” note fade, then start. Leave Esc alone during a beat.

`?demo=1` plays the old sample pictures, including Team 2’s hundred and the scripted placement. `?view=lives&team=3` opens that team’s run from its own dot. `?view=grid` opens the worksheet. `?order=blair` switches the order. `?timer=60` starts the timer at that many seconds, for a captured frame. `?still=` starts the clock at that second.

This class saves under its own key, so a class saved by the earlier version is left alone.

## The four answers

Discount at 5%. Payments at the end of the year.

Closeness is `max(0, round(100 × (1 − |guess − anchor| / |anchor|)))`. The anchor scores 100. A miss as large as the anchor scores 0.

The formula bonus is 25, and only when formula is marked yes and the number is within 5% of the anchor. Yes with a wild number pays no bonus. A close number with no formula pays closeness only. $180,767 scores as the annuity.

- Insurance. `100,000 / (1.05)^30` = **$23,138**.
- Savings, later. `10,000 × ((1.05)^30 − 1) / 0.05` = **$664,388**.
- Savings, today. `10,000 × (1 − (1.05)^(−30)) / 0.05` = **$153,725**.
- Annuity. `30,000 / (1.05)^t` for five years, then half of that for five more = **$180,768**.

A life clears when it is alive at 68 and savings are at least 10× final pay. That rule lives in one place, `src/success.mjs`, so a later version can set a different goal for each region of the triangle. Each team’s run uses its own dot and its own seed, so a rerun gives the same coats.

## If the projector dies

Print all cards before the lives, from the corner settings. The page is static. Nothing is sent to a server.

Opening the folder with `file://` often blocks the modules. Serve it: `python3 -m http.server` in the folder, then use `http://127.0.0.1:8000/room.html`.

If the projector dies, read the three questions and the three sentences from this sheet. Score closeness and the 25-point bonus on the printed cards. A refresh of `room.html` brings the same class back.
