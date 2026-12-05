# Facilitator guide

Setup, the triangle, the worksheet, Blair, then the lives. One projector. You drive. Open `room.html` and leave it open. About 55 minutes. A refresh resumes the class.

## Setup

The first screen asks how many groups, in the lower left. Type a number from 1 to 10. The default is 6. That many coats appear on the right and fuss over an umbrella and a bill. Then type Group 1 through Group N. The fields start empty. A name is one word: spaces and punctuation drop out as you type. A blank name shows as Team 1, Team 2, and so on.

Names show everywhere a number used to: the dots on the triangle, the readout, the Blair tables, the lives, the podium, and the scorecards. Click away from the boxes, then Space to begin. The order, Triangle first or Blair first, is in the corner settings. Triangle first is the default.

The corner of every screen has Start, Back, Forward, and End. End jumps to the podium. Play Again is on that last screen, and it asks before it clears the class.

## Run of show, triangle first

**0:00 Setup.** Count, order, names. Space.

**3:00 Placement, team by team.** The coat is called. Click or drag that team’s dot. The readout is survival to 68, the savings rate, the median, and the spread, from the dot you placed. Space accepts it and calls the next team.

**11:00 Worksheet.** Every team on one screen: name, dot, survival to 68, savings rate, median, spread. It stays up while teams work. Start the timer here.

**14:00 Title.** Three cards: Insurance, Savings, Annuity. No good or bad yet. Space.

**15:00 Insurance.** Read: 90% chance you live 30 more years, 10% chance you don’t. If you don’t, the policy pays $1,000,000 at the end of the 30 years. What is the fair price to pay today? The chart is the 90% who are still living, and the 10% who are not. Teams work on paper, on the clock. Type each fair price. Good or bad is on the screen and is not scored, because no premium is quoted. Space shows the fair price, what the team scored this round, and the total score. The fair price is $23,138. A number within 5% scores 1. Anything else scores 0.

**23:00 Savings.** Set aside $10,000 at the end of every year for 10 years, at 5%. There is a 50% chance that in year 5 you lose $50,000. What does that pile become? What is it worth today? The screen is a 10-row table plus the year-5 loss row. Students add a column. Nothing on the screen is a formula. Type the pile and today. Each one scores 1 if it is within 5%, so this round can be 2. The pile is $93,872. Worth today is $57,628.

**32:00 Annuity.** The company offers a $1,000,000 annuity. You receive $100,000 at the end of each year. A 50% chance you survive year 5, a 50% chance you survive year 10, and no one survives year 11. The chart is that step. Ask only: good deal or bad deal? Teams do not type a dollar. Space shows “Bad deal.” Bad scores 1. Good scores 0. The stream is worth about $602,561, which is not shown.

**41:00 Blair scoreboard.** Read each team’s insurance price, the two savings numbers, good or bad, what they scored, and the total. The annuity column is the word, not a dollar. Space.

**43:00 The hundred, team by team.** Type how many of the lives clear the goal, then Enter. The coats walk. The ones who die stay under the path. At 68 the ones who clear step onto the gold ledge, and the rest stand in white. Space jumps to the walk, Space again to the score, Space to the next team. Say the count, the closeness, and Blair plus that closeness.

**53:00 Podium.** First in the middle, second and third lower on the sides, the rest on the low step.

**55:00 Stop.**

## Blair first

Choose Blair first in the corner settings, or open `room.html?order=blair`. The order becomes setup, title, the three problems, the Blair scoreboard, placement, the worksheet, the lives, then the podium. The placement readout shows each team’s Blair score only when Blair has already been played.

## Timer

The timer sits small at the top right of the worksheet and of each Blair problem. Set the minutes in the corner settings, then Start. T, or a click on the digits, also starts and pauses it. Reset puts it back to the full minutes. It keeps running from screen to screen and through a refresh.

At 1:00 it beeps once, and the digits grow and flicker through the fonts, the same way a waiting choice does. At 0:30 it beeps twice. At 0:10 it beeps three times. At 0:00 it stops. The beeps are made in the browser. Click or press a key once before the first warning, because browsers stay silent until the page has been touched.

## Keys

Space or the Right arrow moves forward. The Left arrow moves back. On a problem, the first Space reveals and the next Space leaves. On a life run, Space jumps to the walk and then to the score before it leaves the team. Typing in a box does not move the show. Click the picture, then Space, once the numbers are in. Enter locks the guess. T starts or pauses the timer on the worksheet and the problems.

The corner · opens the settings: 1 to 10 teams, Triangle first or Blair first, 100 lives each, or one enrollment split across the teams with the remainder on the first teams. The timer minutes, Start or Pause, and Reset sit there too. Print all cards builds a sheet from the dots and answers on screen. Reset class asks before it clears the room. Open this card is one team’s sheet. Start, Back, Forward, End, and Play Again are always at the bottom right in class.

Esc is the browser, not the game. It leaves full screen. Go full screen, let the “Press Esc to exit full screen” note fade, then start. Leave Esc alone during a beat.

`?demo=1` plays the old sample pictures, including Team 2’s hundred and the scripted placement. `?view=lives&team=3` opens that team’s run from its own dot. `?view=grid` opens the worksheet. `?order=blair` switches the order. `?timer=60` starts the timer at that many seconds, for a captured frame. `?still=` starts the clock at that second.

This class saves under its own key, so a class saved by the earlier version is left alone.

## The practice answers

These stay off the student screens. Discount at 5%. Payments at the end of the year. A dollar scores 1 when it is within 5% of the answer, and 0 otherwise. Good or bad scores 1 on an exact match. The most a team can score in the practice is 4.

- Insurance. `1,000,000 × 10% / (1.05)^30` = **$23,138**. The good or bad button is not scored.
- Savings, the pile. Ten deposits of $10,000, grown to year 10, minus half of $50,000 grown from year 5 = **$93,872**. The on-screen column sums to this.
- Savings, today. The same rows discounted to today = **$57,628**.
- Annuity. $100,000 at the end of each year for years 1–5, and $50,000 for years 6–10 = **$602,561**. That is less than $1,000,000, so the deal is **bad**.

A life still clears when it is alive at 68 and savings are at least 10× final pay. That rule lives in one place, `src/success.mjs`. The pillar goals are not on the screen yet. Each team’s run uses its own dot and its own seed, so a rerun gives the same coats.

## If the projector dies

Print all cards before the lives, from the corner settings. The page is static. Nothing is sent to a server.

Opening the folder with `file://` often blocks the modules. Serve it: `python3 -m http.server` in the folder, then use `http://127.0.0.1:8000/room.html`.

If the projector dies, read the three questions from this sheet. Score 1 or 0 against the practice answers above. A refresh of `room.html` brings the same class back.
