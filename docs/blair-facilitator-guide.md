# Facilitator guide

Names, one corner each, a summary of the picks, three practice problems, then 100 lives. One projector. You drive. Open `room.html` and leave it open. A refresh resumes the class. Up to three rounds. Round 2 and round 3 skip the practice and open on the triangle, then the summary.

## Setup

The first screen asks how many groups, in the lower left. Type a number from 1 to 10. The default is 6. Then type Group 1 through Group N. The fields start empty. A name is one word: spaces and punctuation drop out as you type. Tab moves to the next name. A blank name shows as Group 1, Group 2, and so on. Forward when the names are in.

## The triangle

Groups pick in order. The active group is the one in gold. Each group picks exactly one corner: Health, Frugality, or Prestige. The center does nothing. Click the corner again before Forward and the pick moves. Forward locks it. Back to that group reopens it. Back to the name screen clears the picks and the answers. The icons keep cycling until every group has chosen. Health is a heart. Frugality is a bank with money going in. Prestige is an award. A corner already used in an earlier round is marked used and will not take a click.

## Practice

After the picks, one summary: average income, average savings, the percent who survive to 68, average retirement in years, the group's compound interest rate, then Current score and Total score. Nothing else.

The first view of each problem is the question and the timer, with the minutes you can set beside the digits. Forward, or Enter on the last box, shows the work. The scoreboard after the three problems lists the group and the total only. The schoolhouse has no school name. A school name is only the name the host types for a saved game.

Insurance. A walker with an umbrella and a money bag. 90% live 30 more years, 10% do not. The policy pays $1,000,000 at the end of the 30 years. Interest is 5%. Fair price today. There is no good-deal question. The work starts at $1,000,000, divides by 1.05 to the 30th, then times 10%. The chart is that payout, high on the right. Within 1% of $23,138 scores 1.

Savings. $10,000 at the end of each year for 10 years. A 30% chance of losing half the year-5 balance. Deposits in years 6 through 10 are untouched. One number: accumulated savings, $115,201. Within 3% scores 1.

Annuity. $100,000 at the end of each year, price $1,000,000, 5%, no fees. Half survive year 5, half survive year 10, nobody after year 11. Good or bad, plus the fair price. Bad scores 1. The fair price, about $602,561, scores 1 more when it is within 1%. Forward steps through the years. The table is labeled Year, Paid to, Expected payment, Present value so far. The question shows a money bag.

## Into the lives

Scoreboard, then three cards: warmed up, 100 lives, this is the game. The corners on that last card are the questions. Health: how many were able to retire? Frugality: how many saved enough? Prestige: how many earned recognition? The closest count out of 100 scores 1. A tie shares it.

Type the count and Enter. The question sits in the box once. Then one life, then ten, then the hundred, on the group's average savings: up while they work, down after 68. A miss goes into the ground and a blade of grass comes up. A success leaves a flower on the line and joins the box at the upper right, for every corner. Then the averages of the choices, then the count the students should do, then one line comparing the successes with the others. More detail, in the lower left, opens the decision log and a chart over age. After every group, the screen is the total score. Play another round returns to the triangle and skips practice. The used corner is blocked. End the game opens the podium. Three rounds is the last.

## Timer and keys

Start, Back, Forward, and To the End sit on every screen. Start begins the countdown and does not return to the names. Back, then Forward, resets the timer to the full minutes. The timer, with a minutes field beside the digits, is on the summary after the picks and on each practice question. T, or a click on the digits, pauses it. Reset is in the corner settings.

Space or the Right arrow moves forward when a box is not focused. The Left arrow moves back. Enter in a practice box moves to the next box, and Enter on the last box shows the work. Enter on the lives count starts the walk. Boxes are plain text, so a decimal can be deleted and retyped until Enter.

To the End jumps to the podium. A tie on the podium shares the rank and the step, and every group tied for first pulses.

`?demo=1` plays the old sample pictures. `?view=lives&team=3` opens that group’s run. `?timer=60` starts the timer at that many seconds. `?still=` starts the clock at that second.

This class saves under its own key.

## The practice answers

Discount at 5%. Payments at the end of the year. The tolerance is not written on the screen. Practice can be 4: insurance 1, savings 1, annuity deal 1, annuity price 1.

- Insurance. `$1,000,000 × 10% / (1.05)^30` = **$23,138**. Within 1%.
- Savings. Ten deposits of $10,000 grown for 10 years at 5% is **$125,779**. The year-5 balance is **$55,256**. Half of that is **$27,628**, and five more years of growth make **$35,261**. Thirty percent of that is **$10,578**. Likely accumulated savings: **$115,201**. Within 3%. The insurance work also shows the value after dividing by 1.05 to the 30th, **$231,377**, before the 10%.
- Annuity. $100,000 at the end of years 1–5 for everyone, and $50,000 for years 6–10 = **$602,561**. That is less than $1,000,000, so the deal is **bad**. The price scores within 1%.

Each of the 100 lives plays a Life$pan+ game: the spinner, the events, insurance, the stock and loan stops, own or rent, study or work, and the mortality table. The board stays off this screen. The team’s dot picks the choices. An interior dot blends the corner probabilities.

- Health buys health insurance and house-and-car insurance, and rents. Study is a coin flip. The course, the cards, and the operation are likely. The stock stake is modest.
- Frugality buys no insurance, rents, takes the course, pays the cards, and lends a small slice. Study is about 30%. The stock stake is small.
- Prestige buys no insurance, owns, skips the course, and stakes more of whatever cash is there. Study is about 70%. The cards and the operation are usually declined.

The house down payment, the course, and the cards stay in the spending share. They are not taken out of accumulated savings a second time. The work stake, the stock, and the loan still move the cash. Medical and property bills are separate, and only a life without that cover pays them.

Each year of a life draws death from the game’s tables, scaled so Health reaches 68 about 92% of the time, Frugality about 85%, and Prestige about 78%. Deaths fall across ages, later for Health and earlier for Prestige. Retirement runs from 68 to 100.

Each year accumulated savings keep a share of that year’s pay, then compound at a real rate drawn for that corner. The draws sit a little under the research means minus about 3 points of inflation: Health 3.6% with a 10% swing, Frugality 2% with a 6% swing, Prestige 5.5% with a 15% swing. A year cannot lose more than half. Pay rises 2% a year, from raises, the pace Fidelity’s 10× rule uses. Saving starts at 25, after school. The board’s paycheck is scaled so a starting year is about $40,000 and a full career ends a little over $100,000. Prestige’s gut checks put that corner higher. The multiple is of final pay. The summary’s interest rate is the geometric mean of the rates that life actually drew. The questions on the practice cards stay at 5%.

The savings shares, once saving has started, are 19% for Health, 26% for Frugality, and 12% for Prestige. Over a whole life, because the years before 25 are spent, that lands near 18%, 24%, and 11%. Prestige spends about 89% of pay, the most of the three. Frugality spends the least. Only half of each year’s spending counts toward Prestige’s 13×. At level pay, half of 88% over 50 years is about 9.5 times average pay, under 13. A life clears when a market win is spent, pay comes early, or the life is long. About 90% of Prestige lives place one heavy bet near age 42: 1.65 times that year’s pay, or 1.65 times accumulated savings if that is larger. The chance runs from 10% to 80%, the same draw as the board. A win pays 2.7 times the stake and is spent. A loss comes out of accumulated savings. Pay still comes from the 1-through-10 spin, with 0.65 of the income axis, so Prestige earns about 1.5 times the others.

After 68, accumulated savings are spent down: about 13% a year for Health, 6.3% for Frugality, and 18% for Prestige, each above that corner’s typical return, so the average line falls. Prestige’s wider swing makes the line bumpier. The hundred view draws ten lives faintly behind that line, scaled so the tallest of the ten fits, and labels the dollar value at 68. The 13× score counts half of work spending, half of retirement spending up to one year of pay, and the market win in full. Late-life care can still take what is left.

A life clears on its corner. Health: alive at 68 with accumulated savings at least 10 times that year’s pay. Frugality: accumulated savings at death at least 3 times pay. Prestige: the present value, at age 18, of counted spending, discounted at 4% a year, at least 13 times average yearly pay. The count on screen is the median, so one lucky life does not make the bar look easy. The questions on the card stay “How many were able to retire?”, “How many saved enough?”, and “How many earned recognition?”

Over 80 seeds of 100 lives. Health reaches 68 about 92% of the time and clears about 63% (seeds 49% to 76%). The survivors’ median at 68 is about 12.3 times pay, about $1.3 million, against final pay of about $105,000. Starting pay is about $44,000 and average yearly pay about $70,000. Frugality reaches 68 about 84% and clears about 55% (44% to 65%). The median at death is about 3.5 times pay. Starting pay is about $43,000, average yearly pay about $68,000, and final pay about $102,000. Prestige reaches 68 about 78% and clears about 24% (15% to 36%). The median spending present value is about 8.6 times pay. Starting pay is about $59,000, average yearly pay about $108,000, and final pay about $190,000. Spending is about 82% for Health, 76% for Frugality, and 89% for Prestige.

The same dot and the same team seed replay the same coats.

The closest guess scores 1. A tie shares it. Practice is at most 4, and the lives add at most 1. Each team’s run uses its own dot and its own seed, so a rerun gives the same coats.

## If the projector dies

Print all cards before the lives, from the corner settings. The page is static. Nothing is sent to a server.

Opening the folder with `file://` often blocks the modules. Serve it: `python3 -m http.server` in the folder, then use `http://127.0.0.1:8000/room.html`.

If the projector dies, read the three questions from this sheet. Score 1 or 0 against the practice answers above. A refresh of `room.html` brings the same class back.
