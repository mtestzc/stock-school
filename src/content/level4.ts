import type { Level } from './types';

export const level4: Level = {
  id: 'trading',
  num: 4,
  title: 'Trading',
  tagline: 'Charts, indicators, risk per trade, stops, and the hard limits of technical analysis.',
  color: '#f59e0b',
  lessons: [
    {
      id: 't1',
      title: 'Candlesticks and volume',
      minutes: 12,
      summary: 'Each candle packs four prices into one shape. Volume shows how many shares stood behind the move.',
      terms: [
        { term: 'OHLC', def: 'Open, High, Low, Close: the four key prices of a period.' },
        { term: 'Candlestick', def: 'A chart shape: the thick body spans open to close; thin wicks reach the high and low.' },
        { term: 'Bullish / bearish candle', def: 'Close above open (usually green) / close below open (usually red).' },
        { term: 'Wick (shadow)', def: 'The thin lines above and below the body, showing the high and low.' },
        { term: 'Volume bar', def: 'Bar under the chart showing shares traded in that period.' },
        { term: 'Timeframe', def: 'How much time each candle covers: 1 minute, 1 day, 1 week…' },
      ],
      body: `
<p>A line chart shows one price per day. A <b>candlestick</b> shows four: <b>open, high, low, close</b>.</p>
<ul><li><b>Body:</b> from open to close. Green (or hollow) if the close is higher than the open, red if lower.</li><li><b>Wicks:</b> thin lines up to the high and down to the low.</li></ul>
<p>A long lower wick means sellers pushed the price down during the period but buyers pushed it back up by the close. A tiny body with long wicks (a "doji") means open and close were about equal: indecision.</p>
<h3>Volume</h3>
<p><b>Volume</b> is how many shares traded. A price move on heavy volume involved many participants; a move on light volume involved few. Traders often treat high-volume moves as more meaningful, though that is a tendency, not a law.</p>
<h3>Timeframes</h3>
<p>The same stock can look like an uptrend on a daily chart and a downtrend on a 5-minute chart. Pick the timeframe that matches how long you plan to hold.</p>
<div class="callout warn">Candlestick "patterns" with dramatic names (hammer, engulfing, evening star) are popular, but careful studies find their predictive power is weak or vanishes after costs. Learn to read candles as information, not as signals.</div>`,
      lab: { id: 'candleLab', title: 'Build a candle', intro: 'Set open, high, low and close and see the candle drawn. Then explore a simulated chart with volume and a crosshair.' },
      quiz: [
        { q: 'A green (bullish) candle means…', choices: ['Close > open', 'Close < open', 'High = low', 'Volume was high'], answer: 0, explain: 'Bullish: finished higher than it started.' },
        { q: 'What does the top of the upper wick show?', choices: ['The open', 'The close', 'The high', 'The volume'], answer: 2, explain: 'Wicks extend to the high and low.' },
        { q: 'O=50, H=55, L=45, C=50. What candle is this?', choices: ['Big green body', 'Big red body', 'Doji (tiny body, long wicks)', 'No candle'], answer: 2, explain: 'Open = close with a wide range.' },
        { q: 'Volume measures…', choices: ['Price change', 'Shares traded', 'Market cap', 'Volatility'], answer: 1, explain: 'Number of shares changing hands.' },
        { q: 'What does research generally say about classic candlestick patterns?', choices: ['They reliably predict prices', 'Their edge is weak or disappears after costs', 'They are illegal', 'They only work on Mondays'], answer: 1, explain: 'Be skeptical of pattern-based certainty.' },
      ],
      challenge: {
        kind: 'choice',
        prompt: 'A daily candle has open $20.00, high $20.10, low $18.00, close $19.90. What happened during the day?',
        choices: ['Price rose steadily all day', 'Sellers pushed it down hard, buyers pushed it nearly all the way back', 'Nothing traded', 'It closed at its high'],
        answer: 1,
        hint: 'Look at the long lower wick and where the close is.',
        solution: 'A long lower wick with a close near the open: a sharp drop that was bought back. Interesting, but not a guaranteed signal.',
      },
    },
    {
      id: 't2',
      title: 'Trends and moving averages',
      minutes: 14,
      summary: 'Moving averages smooth out noise to show a trend. They always lag, by design.',
      terms: [
        { term: 'Trend', def: 'A general direction of prices over time: up, down or sideways.' },
        { term: 'SMA (simple moving average)', def: 'The average closing price of the last N periods.' },
        { term: 'EMA (exponential moving average)', def: 'A moving average that weights recent prices more.' },
        { term: 'Crossover', def: 'When a fast average crosses a slow one. Often read as a trend change.' },
        { term: 'Support / resistance', def: 'Price areas where buying (support) or selling (resistance) has appeared before.' },
        { term: 'Lag', def: 'The delay between a price move and an indicator reacting to it.' },
      ],
      body: `
<p>A <b>simple moving average</b> of 50 days is the average of the last 50 closes, recalculated each day. It smooths out daily noise so you can see the underlying direction.</p>
<p class="math center">SMA<sub>N</sub>(t) = (P<sub>t</sub> + P<sub>t−1</sub> + … + P<sub>t−N+1</sub>) / N</p>
<p>An <b>EMA</b> uses <span class="math">EMA<sub>t</sub> = αP<sub>t</sub> + (1−α)EMA<sub>t−1</sub></span> with <span class="math">α = 2/(N+1)</span>, so it reacts faster.</p>
<h3>Crossovers</h3>
<p>A common trend rule: be invested when a fast average (say 50-day) is above a slow one (200-day). The famous names are "golden cross" (fast crosses above) and "death cross" (fast crosses below).</p>
<h3>The trade-off: smoothness vs. lag</h3>
<p>Longer averages are smoother but react later. Shorter ones react quickly but give many false signals ("whipsaws") in sideways markets, and each signal costs you the spread.</p>
<h3>Support and resistance</h3>
<p>Traders watch price levels where buyers or sellers showed up before. These levels can matter because many people watch them, but they break often.</p>
<div class="callout">In the lab, try the same moving-average rule on several simulated stocks. Even on pure random walks (where the future is unpredictable by construction) you will see crossovers that "worked". Level 5 shows how to test whether a rule has any real edge.</div>`,
      lab: { id: 'maLab', title: 'Moving averages on a chart', intro: 'Pick a simulated stock and two moving-average lengths. Crossovers are marked on the chart.' },
      quiz: [
        { q: 'A 20-day SMA is…', choices: ['The highest price in 20 days', 'The average close of the last 20 days', 'The price 20 days ago', 'A 20% move'], answer: 1, explain: 'Average of the last 20 closes.' },
        { q: 'Compared to a 20-day SMA, a 200-day SMA is…', choices: ['Faster and noisier', 'Slower and smoother', 'Identical', 'Always higher'], answer: 1, explain: 'More data = smoother and more lag.' },
        { q: 'An EMA differs from an SMA because it…', choices: ['Ignores recent prices', 'Weights recent prices more', 'Uses volume', 'Looks into the future'], answer: 1, explain: 'α = 2/(N+1) weighting.' },
        { q: 'Whipsaws are most common in…', choices: ['Strong trends', 'Sideways, choppy markets', 'Markets that are closed', 'Index funds only'], answer: 1, explain: 'Averages keep crossing back and forth.' },
        { q: 'Why can\'t a moving average predict the exact top?', choices: ['It uses only past prices, so it lags', 'It is too fast', 'It is random', 'It needs options data'], answer: 0, explain: 'It is built from past data and reacts after the turn.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Closing prices for the last 5 days: 10, 11, 12, 13, 14. Tomorrow closes at 20. What is the new 5-day SMA?',
        answer: 14,
        tolerance: 0.001,
        hint: 'Drop the oldest price (10), add the new one (20).',
        solution: 'Old SMA = 60 / 5 = 12. New window: 11, 12, 13, 14, 20, which sums to 70, so the new SMA is 70 / 5 = 14. A 43% jump in one day only moved the average by 2: that is lag.',
      },
    },
    {
      id: 't3',
      title: 'Momentum indicators: RSI, MACD, Bollinger Bands',
      minutes: 16,
      summary: 'Popular indicators are just formulas on past prices. Know the formula and you know what they can and cannot tell you.',
      terms: [
        { term: 'Indicator', def: 'A number calculated from past prices and/or volume, shown on a chart.' },
        { term: 'RSI', def: 'Relative Strength Index, 0 to 100: average gains vs. average losses over N periods.' },
        { term: 'Overbought / oversold', def: 'RSI above ~70 / below ~30. Means the price moved fast, not that it must reverse.' },
        { term: 'MACD', def: 'Fast EMA minus slow EMA (usually 12 and 26), with a 9-period signal line.' },
        { term: 'Bollinger Bands', def: 'A moving average with bands 2 standard deviations above and below.' },
        { term: 'Mean reversion', def: 'The idea that prices tend to return toward an average after big moves.' },
        { term: 'Momentum', def: 'The idea that recent winners keep winning for a while.' },
      ],
      body: `
<h3>RSI</h3>
<p class="math center">RSI = 100 − 100 / (1 + avg gain / avg loss)</p>
<p>Over the last 14 periods (by default), if gains dominate, RSI approaches 100; if losses dominate, it approaches 0. Above 70 is called "overbought", below 30 "oversold". In a strong trend, RSI can stay "overbought" for a long time while the price keeps rising.</p>
<h3>MACD</h3>
<p>MACD line = EMA(12) − EMA(26). Signal line = EMA(9) of the MACD line. The histogram is their difference. Crossings are read as momentum shifts. It is a trend-following tool and lags, like the averages it is built from.</p>
<h3>Bollinger Bands</h3>
<p>A 20-period SMA with bands at ±2 standard deviations. Bands widen when the market is volatile and narrow when it is calm. A touch of the upper band can mean "stretched" (mean reversion view) or "strong" (momentum view). Both camps use the same tool with opposite rules, which tells you something.</p>
<h3>Momentum vs. mean reversion</h3>
<p>Academic research has found some evidence of medium-term momentum (months) across many markets, and short-term reversal effects, but these effects are noisy, can disappear for years, and are partly eaten by costs. Indicators are tools for describing price behavior, not crystal balls.</p>`,
      lab: { id: 'indicatorLab', title: 'Indicator workbench', intro: 'Toggle RSI, MACD and Bollinger Bands on a simulated chart. Hover to read values.' },
      quiz: [
        { q: 'RSI is calculated from…', choices: ['Volume only', 'Average gains vs. average losses', 'Company earnings', 'Analyst ratings'], answer: 1, explain: 'RS = avg gain / avg loss.' },
        { q: 'RSI is 82. What can you conclude for sure?', choices: ['Price will fall', 'Recent gains have strongly outweighed losses', 'The stock is a bad company', 'Buy now'], answer: 1, explain: 'It describes the past, not the future.' },
        { q: 'MACD line is…', choices: ['EMA(12) − EMA(26)', 'SMA(50) − SMA(200)', 'RSI − 50', 'Volume × price'], answer: 0, explain: 'Standard settings.' },
        { q: 'Bollinger Bands widen when…', choices: ['Volatility rises', 'Volume falls', 'Price is flat and calm', 'The market is closed'], answer: 0, explain: 'Bands are ±2 standard deviations.' },
        { q: 'Two traders see the price touch the upper Bollinger Band. One buys, one sells. This shows…', choices: ['One of them is cheating', 'Indicators can be interpreted in opposite ways; they are not signals by themselves', 'Bands are broken', 'The market is closed'], answer: 1, explain: 'Rules must be tested, not assumed.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Over 14 days the average gain is 1.2 and the average loss is 0.4. What is the RSI? (1 decimal)',
        answer: 75,
        tolerance: 0.05,
        hint: 'RS = 1.2 / 0.4. RSI = 100 − 100/(1+RS).',
        solution: 'RS = 3. RSI = 100 − 100/4 = 75.',
      },
    },
    {
      id: 't4',
      title: 'Position sizing: how much to buy',
      minutes: 15,
      summary: 'Decide how much you are willing to lose on a trade first, then compute the share count. Survival comes first.',
      terms: [
        { term: 'Position size', def: 'How many shares (or dollars) you put into one trade.' },
        { term: 'Risk per trade', def: 'How much of your account you lose if the stop is hit. Often 0.5% to 2%.' },
        { term: 'R', def: 'One unit of risk: the dollars you lose if your stop is hit. A gain of 2R = twice what you risked.' },
        { term: 'ATR', def: 'Average True Range: the typical daily price range. Used to set stops that fit a stock\'s normal noise.' },
        { term: 'Concentration', def: 'Having a large share of your account in one position.' },
      ],
      body: `
<p>Most beginners ask "what should I buy?" Professionals first ask "how much can I lose?"</p>
<h3>The fixed-fractional formula</h3>
<p class="math center">shares = (account × risk %) / (entry − stop)</p>
<p>Example: $10,000 account, risk 1% ($100), buy at $50 with a stop at $46. Risk per share is $4, so buy 100 / 4 = <b>25 shares</b> ($1,250). If the stop is hit, you lose about $100, which is 1% of the account.</p>
<h3>Why small risk per trade?</h3>
<p>Losing streaks happen even with a real edge. With 1% risk, 10 losses in a row costs about 10%. With 10% risk, it costs about 65%, and you need +186% to get back to even. Recovering from losses gets harder very quickly:</p>
<table class="t"><tr><th>Loss</th><th>Gain needed to recover</th></tr><tr><td>10%</td><td>11%</td></tr><tr><td>25%</td><td>33%</td></tr><tr><td>50%</td><td>100%</td></tr><tr><td>75%</td><td>300%</td></tr></table>
<h3>Volatility-aware stops</h3>
<p>A stop closer than the stock's normal daily wiggle will get hit by noise. Many traders place stops 1.5 to 3 × <b>ATR</b> away and let the position size shrink to keep the dollar risk fixed.</p>
<div class="callout warn">Gaps can blow through a stop. Your real worst case is bigger than your planned risk, so keep positions small enough that a gap does not ruin you.</div>`,
      lab: { id: 'sizingLab', title: 'Position size calculator', intro: 'Enter account size, risk %, entry and stop. Get the share count, dollar risk, and what a gap would cost.' },
      quiz: [
        { q: '$20,000 account, risk 1%, entry $40, stop $38. How many shares?', choices: ['50', '100', '200', '500'], answer: 1, explain: '$200 / $2 = 100 shares.' },
        { q: 'You lost 50%. What gain gets you back to even?', choices: ['50%', '75%', '100%', '150%'], answer: 2, explain: 'Half your money needs to double.' },
        { q: 'Why might you use ATR to set a stop?', choices: ['To match the stock\'s normal volatility', 'ATR predicts direction', 'It removes all risk', 'Brokers require it'], answer: 0, explain: 'Stops inside normal noise get hit randomly.' },
        { q: 'If you move the stop farther away but keep risk % the same, the share count…', choices: ['Increases', 'Decreases', 'Stays the same', 'Becomes zero'], answer: 1, explain: 'Bigger risk per share → fewer shares.' },
        { q: '1R is…', choices: ['$1', 'The amount you lose if your stop is hit', '1% of the market', 'One trade per day'], answer: 1, explain: 'A unit of risk for measuring results.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Account $10,000. You risk 1.5% per trade. Entry $80, stop $74. How many whole shares should you buy (round down)?',
        answer: 25,
        tolerance: 0,
        unit: 'shares',
        hint: 'Dollar risk = 1.5% × 10,000. Divide by (entry − stop).',
        solution: '$150 / $6 = 25 shares.',
      },
    },
    {
      id: 't5',
      title: 'Stop losses, risk/reward and expectancy',
      minutes: 15,
      summary: 'A strategy is worth trading only if its average result per trade is positive after costs. Win rate alone tells you nothing.',
      terms: [
        { term: 'Risk/reward ratio', def: 'Planned gain divided by planned loss. A 3:1 trade targets $3 for each $1 risked.' },
        { term: 'Win rate', def: 'Fraction of trades that make money.' },
        { term: 'Expectancy', def: 'Average profit per trade: win rate × avg win − loss rate × avg loss.' },
        { term: 'Take-profit (target)', def: 'A planned exit price for a winning trade.' },
        { term: 'Risk of ruin', def: 'The chance a sequence of losses shrinks your account below a level you cannot recover from.' },
      ],
      body: `
<p class="math center">Expectancy (in R) = p × W − (1 − p) × 1</p>
<p>where <span class="math">p</span> is the win rate and <span class="math">W</span> the average win in R (losses are −1R by design, if stops work).</p>
<ul><li>Win 40% with 2R winners: 0.4×2 − 0.6 = <b>+0.2R</b> per trade. Profitable despite losing most trades.</li>
<li>Win 70% with 0.3R winners: 0.7×0.3 − 0.3 = <b>−0.09R</b>. Loses money despite winning most trades.</li></ul>
<p>Then subtract costs. If spread and slippage cost 0.1R per round trip, the first system nets +0.1R and the second gets worse.</p>
<h3>Where expectancy comes from</h3>
<p>You cannot calculate expectancy by thinking about it. You estimate it from a large number of trades, ideally out-of-sample (Level 5). With 20 trades, a lucky streak looks like skill.</p>
<h3>Streaks are normal</h3>
<p>With a 40% win rate, the chance of 8 losses in a row somewhere in 200 trades is high. Use the Monte Carlo simulator's "trade risk" mode to see how ugly perfectly normal streaks look.</p>
<div class="callout">Never move a stop farther away to "give it room" once in a trade. That changes your risk after the fact, usually at the worst time.</div>`,
      lab: { id: 'expectancyLab', title: 'Expectancy and streaks', intro: 'Set win rate and reward:risk. See expectancy, then simulate 100 trades a few times to see how different luck feels.' },
      quiz: [
        { q: 'Win rate 50%, average win 1R, average loss 1R, no costs. Expectancy?', choices: ['+0.5R', '0R', '−0.5R', '+1R'], answer: 1, explain: '0.5×1 − 0.5×1 = 0.' },
        { q: 'Win rate 30%, average win 3R, loss 1R. Expectancy?', choices: ['+0.2R', '−0.1R', '+0.9R', '0R'], answer: 0, explain: '0.3×3 − 0.7 = 0.2R.' },
        { q: 'A system wins 80% of trades. Is it profitable?', choices: ['Yes, certainly', 'Not necessarily: it depends on win and loss sizes and costs', 'No, never', 'Only with margin'], answer: 1, explain: 'Small wins and big losses can make a high win rate lose money.' },
        { q: 'Why is 20 trades not enough to judge a strategy?', choices: ['Brokers forbid it', 'Random luck dominates small samples', 'Taxes', 'It is too many'], answer: 1, explain: 'You need many trades to separate skill from noise.' },
        { q: 'You are in a losing trade near your stop. The best practice is…', choices: ['Move the stop lower to avoid the loss', 'Let the stop do its job as planned', 'Double the position', 'Remove the stop'], answer: 1, explain: 'Moving stops increases risk after the fact.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A strategy wins 45% of the time. Winners average 1.8R, losers 1R, and costs are 0.05R per trade. What is the expectancy per trade, in R? (2 decimals)',
        answer: 0.45 * 1.8 - 0.55 - 0.05,
        tolerance: 0.006,
        unit: 'R',
        hint: 'p × W − (1−p) × 1 − costs.',
        solution: '0.45 × 1.8 = 0.81. Minus 0.55, minus 0.05 = +0.21R per trade.',
      },
    },
    {
      id: 't6',
      title: 'The limits of technical analysis',
      minutes: 14,
      summary: 'Humans see patterns everywhere, even in pure randomness. Be skeptical, demand evidence, and count costs.',
      terms: [
        { term: 'Random walk', def: 'A series where each step is random and independent, so past moves do not predict future ones.' },
        { term: 'Efficient market hypothesis', def: 'The idea that prices quickly reflect available information, making consistent excess returns hard.' },
        { term: 'Apophenia', def: 'Seeing meaningful patterns in random data.' },
        { term: 'Survivorship bias', def: 'Only hearing about the winners, because the losers quit or disappeared.' },
        { term: 'Data snooping', def: 'Trying so many rules on the same data that some look good by pure chance.' },
      ],
      body: `
<p>Every chart on this site's simulated market is generated from a random model: there is <b>no pattern</b> to find by construction. Yet you will see trends, "double bottoms", "head and shoulders", breakouts and support levels in them. That is the first lesson of technical analysis: <b>patterns appear in randomness</b>.</p>
<h3>What the evidence says</h3>
<ul>
<li>Markets are very competitive. Simple, well-known chart rules have been tested by many researchers, and most show little or no edge after trading costs.</li>
<li>Some effects (like medium-term momentum) appear in long-run studies, but they are modest, noisy, and can fail for years.</li>
<li>Most individual day traders lose money over time in the studies that track them.</li>
</ul>
<h3>Why it still feels like it works</h3>
<p><b>Survivorship bias:</b> you see the few trader success stories, not the many who quit. <b>Hindsight:</b> patterns are obvious after the fact. <b>Data snooping:</b> try 1,000 rules and a few will look amazing by luck.</p>
<h3>So what is it good for?</h3>
<p>Charts are good for <b>describing</b> what happened, planning entries and exits, and managing risk (where to put a stop). Treat any claim that a pattern <b>predicts</b> prices as a hypothesis that must survive an honest out-of-sample test, which you will learn to do in Level 5.</p>
<div class="callout warn">Nobody can reliably predict stock prices. Anyone selling a system that "always works" is selling you something else.</div>`,
      lab: { id: 'randomLab', title: 'Real pattern or random?', intro: 'Every chart here is a random walk. Look for "patterns". Then flip the card to see the next 60 days, which were just as random.' },
      quiz: [
        { q: 'The simulated stocks on this site are…', choices: ['Real companies', 'Generated by a random model', 'Copied from the S&P 500', 'Predicted by AI'], answer: 1, explain: 'And yet they show "patterns".' },
        { q: 'Trying 500 trading rules on the same data and keeping the best one is an example of…', choices: ['Diversification', 'Data snooping', 'Dollar-cost averaging', 'Settlement'], answer: 1, explain: 'Some rule will look good by luck.' },
        { q: 'You only hear about traders who got rich. This is…', choices: ['Survivorship bias', 'Mean reversion', 'Liquidity', 'Compounding'], answer: 0, explain: 'The losers are invisible.' },
        { q: 'What can charts legitimately help with?', choices: ['Guaranteed predictions', 'Describing price history and planning risk (stops)', 'Avoiding taxes', 'Knowing earnings in advance'], answer: 1, explain: 'Description and risk management.' },
        { q: 'A chart rule looks great on past data. What should you do before trusting it?', choices: ['Trade it with all your money', 'Test it out-of-sample with realistic costs', 'Ask social media', 'Nothing'], answer: 1, explain: 'Level 5: backtesting properly.' },
      ],
      challenge: {
        kind: 'choice',
        prompt: 'You flip a fair coin 200 times and plot the running total. You see a clear "uptrend" in the last 30 flips. What is the probability the next flip is heads?',
        choices: ['More than 50%, the trend continues', 'Less than 50%, it must revert', 'Exactly 50%', 'Cannot be known'],
        answer: 2,
        hint: 'Is the coin affected by its history?',
        solution: 'Exactly 50%. In a pure random walk, the "trend" you saw carries no information about the next step.',
      },
    },
  ],
};
