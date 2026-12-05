# Facilitator guide

Setup, the triangle, the worksheet, Blair, then the lives. One projector. You drive. Open `room.html` and leave it open. About 55 minutes. A refresh resumes the class.

## Setup

The first screen asks how many groups, in the lower left. Type a number from 1 to 10. The default is 6. That many coats appear on the right and fuss over an umbrella and a bill. Then type Group 1 through Group N. The fields start empty. A name is one word: spaces and punctuation drop out as you type. A blank name shows as Team 1, Team 2, and so on.

Names show everywhere a number used to: the dots on the triangle, the readout, the Blair tables, the lives, the podium, and the scorecards. Click away from the boxes, then Space to begin. The order, Triangle first or Blair first, is in the corner settings. Triangle first is the default.

The corner of every screen has Start, Back, Forward, and End. End jumps to the podium. Play Again is on that last screen, and it asks before it clears the class.

## Run of show, triangle first

**0:00 Setup.** Count, order, names. Space.

**3:00 Placement, one screen.** The same triangle stays up. Group 1 clicks once, and that dot locks. Space calls Group 2 on the same screen, then the rest, in order. Nobody sits in the middle: the dot joins the nearest corner. A dot in the exact center is given a corner by the class seed. The readout is survival to 68, the savings rate, and income. The corner’s goal stays off this screen.

**11:00 The chart.** Columns are the teams. Rows are survival to 68, the savings rate, the spending rate, income, how many cleared, the three practice answers, the guess, the guess point, and the total. Spending is 1 minus the savings rate. It fills in as the class goes on. Start the timer here. Space.

**14:00 Title.** Three cards: Insurance, Savings, Annuity. No good or bad yet. Space.

**15:00 Insurance.** Read: 90% chance you live 30 more years, 10% chance you don’t. If you don’t, the policy pays $1,000,000 at the end of the 30 years. What is the fair price to pay today? The chart is the 90% who are still living, and the 10% who are not. Teams work on paper, on the clock. Type each fair price. Good or bad is on the screen and is not scored, because no premium is quoted. Space shows the fair price, what the team scored this round, and the total score. The fair price is $23,138. A number within ±5% scores 1. Anything else scores 0. The ±5% is not written on the screen.

**23:00 Savings.** Set aside $10,000 at the end of every year for 10 years, at 5%. There is a 50% chance that in year 5 you lose $50,000. What does that pile become? What is it worth today? The screen is a 10-row table plus the year-5 loss row. Students add a column. Nothing on the screen is a formula. Type the pile and today. Each one scores 1 if it is within 5%, so this round can be 2. The pile is $93,872. Worth today is $57,628.

**32:00 Annuity.** The company offers a $1,000,000 annuity. You receive $100,000 at the end of each year. A 50% chance you survive year 5, a 50% chance you survive year 10, and no one survives year 11. The chart is that step. Ask only: good deal or bad deal? Teams do not type a dollar. Space shows “Bad deal.” Bad scores 1. Good scores 0. The stream is worth about $602,561, which is not shown.

**41:00 Blair scoreboard.** The table sits in the middle of the screen. Read each team’s insurance price, the two savings numbers, and good or bad. The practice-round column is that practice total. The total column matches it until the lives add a point. The annuity column is the word, not a dollar. Space.

**43:00 The hundred, team by team.** The goal is on screen now. Type how many of the 100 meet it, then Enter. A guess within 5 scores 1. Anything else scores 0. The coats walk. Health: the ones who reach 68 jump in the gold box, and a flower grows where someone falls. Frugality: a money bag marks a life that saved enough, and a pebble marks one that did not. Prestige: they throw money as they walk, and a medal appears only if they spent enough. Space jumps to the walk, Space again to the score, Space to the next team. Say how many cleared, the point for this round, and the total.

**53:00 Podium.** First in the middle, second and third lower on the sides, the rest on the low step.

**55:00 Stop.**

## Blair first

Choose Blair first in the corner settings, or open `room.html?order=blair`. The order becomes setup, title, the three problems, the Blair scoreboard, placement, the chart, the lives, then the podium. The placement readout shows each team’s Blair score only when Blair has already been played.

## Timer

The timer sits small at the top right of the chart and of each Blair problem. Set the minutes in the corner settings, then Start. T, or a click on the digits, also starts and pauses it. Reset puts it back to the full minutes. It keeps running from screen to screen and through a refresh.

At 1:00 it beeps once, and the digits grow and flicker through the fonts, the same way a waiting choice does. At 0:30 it beeps twice. At 0:10 it beeps three times. At 0:00 it stops. The beeps are made in the browser. Click or press a key once before the first warning, because browsers stay silent until the page has been touched.

## Keys

Space or the Right arrow moves forward. The Left arrow moves back. On a problem, the first Space reveals and the next Space leaves. On a life run, Space jumps to the walk and then to the score before it leaves the team. Typing in a box does not move the show. Click the picture, then Space, once the numbers are in. Enter locks the guess. T starts or pauses the timer on the chart and the problems.

The corner · opens the settings: 1 to 10 teams, Triangle first or Blair first, 100 lives each, or one enrollment split across the teams with the remainder on the first teams. The timer minutes, Start or Pause, and Reset sit there too. Print all cards builds a sheet from the dots and answers on screen. Reset class asks before it clears the room. Open this card is one team’s sheet. Start, Back, Forward, End, and Play Again are always at the bottom right in class.

Esc is the browser, not the game. It leaves full screen. Go full screen, let the “Press Esc to exit full screen” note fade, then start. Leave Esc alone during a beat.

`?demo=1` plays the old sample pictures, including Team 2’s hundred and the scripted placement. `?view=lives&team=3` opens that team’s run from its own dot. `?view=chart` opens the chart. `?order=blair` switches the order. `?timer=60` starts the timer at that many seconds, for a captured frame. `?still=` starts the clock at that second.

This class saves under its own key, so a class saved by the earlier version is left alone.

## The practice answers

These stay off the student screens. The reveal screens show the reference answer, “scored this round,” and “total score.” They do not show the tolerance. Discount at 5%. Payments at the end of the year. A dollar scores 1 when it is within ±5% of the answer below, and 0 otherwise. Good or bad scores 1 on an exact match. The most a team can score in the practice is 4. The lives guess is a different rule: 1 when the guess is within 5 of the count, not within 5%.

- Insurance. `1,000,000 × 10% / (1.05)^30` = **$23,138**. The good or bad button is not scored.
- Savings, the pile. Ten deposits of $10,000, grown to year 10, minus half of $50,000 grown from year 5 = **$93,872**. The on-screen column sums to this.
- Savings, today. The same rows discounted to today = **$57,628**.
- Annuity. $100,000 at the end of each year for years 1–5, and $50,000 for years 6–10 = **$602,561**. That is less than $1,000,000, so the deal is **bad**.

A life saves its savings rate of that year’s pay, every year from 18 until death or 68. Spending is the rest. Income does not change. At a corner the targets are exact. Between the center and a corner, the stats move toward that corner.

- Health. 90% reach 68. Savings rate 20%. Income $80,000. A life clears only when it is alive at 68 and years from 18 times the savings rate is at least 10. In this sector the savings rate stays 20%, so 50 years is exactly 10.0×. Every survivor clears, and a death never does, so cleared matches the number still alive. About 90 of 100 do.
- Frugality. 75% reach 68. Savings rate 30%. Income $80,000. A life clears when years from 18 times the savings rate is at least 3, whether it is alive or dead. At the corner that is 10 years, age 28. About 94 of 100 do.
- Prestige. 60% reach 68. Savings rate 10%, so they spend 90%. Income $120,000. A life clears when years from 18 times the spending rate is at least 20, at death or at 68. At the corner that is just over 22 years, age 41. About 79 of 100 do.

Each life draws one chance of death per year and nothing else. The age of death is the only per-life randomness. Savings, spending, and income follow from that age and the team’s dot. The same dot and the same team seed replay the same coats.

The guess scores 1 when it is within 5 of that count. The practice is at most 4, and the lives add at most 1. Each team’s run uses its own dot and its own seed, so a rerun gives the same coats.

## If the projector dies

Print all cards before the lives, from the corner settings. The page is static. Nothing is sent to a server.

Opening the folder with `file://` often blocks the modules. Serve it: `python3 -m http.server` in the folder, then use `http://127.0.0.1:8000/room.html`.

If the projector dies, read the three questions from this sheet. Score 1 or 0 against the practice answers above. A refresh of `room.html` brings the same class back.
