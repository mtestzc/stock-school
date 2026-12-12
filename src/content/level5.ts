import type { Level } from './types';

export const level5: Level = {
  id: 'quant',
  num: 5,
  title: 'Quant',
  tagline: 'Returns, risk, regression, a little machine learning, and how to test ideas without fooling yourself.',
  color: '#06b6d4',
  lessons: [
    {
      id: 'q1',
      title: 'Returns: simple, log and annualized',
      minutes: 15,
      summary: 'Returns are the raw material of quant finance. Simple returns combine across assets; log returns add across time.',
      terms: [
        { term: 'Simple return', def: 'R = P₁/P₀ − 1. The percent change.' },
        { term: 'Log return', def: 'r = ln(P₁/P₀). Adds up over time: r over two days = r₁ + r₂.' },
        { term: 'Total return', def: 'Price change plus dividends, as a percent.' },
        { term: 'Annualizing', def: 'Converting a return over some period into an equivalent yearly rate.' },
        { term: 'Arithmetic vs. geometric mean', def: 'The plain average of returns vs. the compound growth rate. The geometric mean is always ≤ the arithmetic mean.' },
      ],
      body: `
<p><b>Simple return:</b> <span class="math">R = P<sub>1</sub>/P<sub>0</sub> − 1</span>. Over several periods they compound: <span class="math">1 + R<sub>total</sub> = Π(1 + R<sub>i</sub>)</span>.</p>
<p><b>Log return:</b> <span class="math">r = ln(P<sub>1</sub>/P<sub>0</sub>) = ln(1 + R)</span>. Over several periods they simply add: <span class="math">r<sub>total</sub> = Σ r<sub>i</sub></span>. That makes them convenient for statistics, since sums of independent variables are easy to work with (hello, central limit theorem).</p>
<h3>The volatility tax</h3>
<p>+50% then −50% averages 0% arithmetically, but $100 → $150 → $75: you lost 25%. The geometric (compound) growth rate is roughly <span class="math">μ − σ²/2</span>. Volatility drags down compound growth. This is why a volatile investment with the same average return grows less.</p>
<h3>Annualizing</h3>
<ul><li>Daily mean log return × 252 ≈ annual log return (≈ 252 trading days per year).</li>
<li>Total return over <span class="math">n</span> years → <b>CAGR</b> = (end/start)<sup>1/n</sup> − 1.</li></ul>
<h3>Simple returns for portfolios</h3>
<p>A portfolio's simple return is the weighted average of its assets' simple returns, which is not exactly true for log returns. So: log returns across time, simple returns across assets.</p>`,
      lab: { id: 'returnsLab', title: 'Returns explorer', intro: 'Pick a dataset. See daily simple vs. log returns, their histogram, and how the arithmetic and geometric averages differ.' },
      quiz: [
        { q: 'Price goes from $80 to $100. Simple return?', choices: ['20%', '25%', '80%', '125%'], answer: 1, explain: '100/80 − 1 = 25%.' },
        { q: 'Which return type adds up over time?', choices: ['Simple', 'Log', 'Both', 'Neither'], answer: 1, explain: 'ln(P₂/P₀) = ln(P₂/P₁) + ln(P₁/P₀).' },
        { q: '+50% then −50%. Total simple return?', choices: ['0%', '−25%', '+25%', '−50%'], answer: 1, explain: '1.5 × 0.5 = 0.75.' },
        { q: 'A portfolio\'s return equals the weighted average of its assets\' returns exactly for…', choices: ['Log returns', 'Simple returns', 'Both', 'Neither'], answer: 1, explain: 'Simple returns aggregate across assets.' },
        { q: '$10,000 grows to $16,105 in 5 years. CAGR?', choices: ['10%', '12.2%', '61%', '6.1%'], answer: 0, explain: '1.6105^(1/5) = 1.10.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Daily log returns over 3 days are +1.0%, −0.5% and +2.0% (as log returns 0.010, −0.005, 0.020). What is the total SIMPLE return over the 3 days, in percent? (3 decimals)',
        answer: 100 * (Math.exp(0.025) - 1),
        tolerance: 0.002,
        unit: '%',
        hint: 'Add the log returns, then R = e^r − 1.',
        solution: 'r = 0.025. R = e^0.025 − 1 ≈ 2.532%.',
      },
    },
    {
      id: 'q2',
      title: 'Volatility, drawdown and risk-adjusted return',
      minutes: 16,
      summary: 'Risk has several faces: how much returns wiggle, how far you fall, and how much return you get per unit of risk.',
      terms: [
        { term: 'Volatility', def: 'Standard deviation of returns, usually annualized: σ_annual ≈ σ_daily × √252.' },
        { term: 'Maximum drawdown', def: 'The largest peak-to-trough fall in value.' },
        { term: 'Sharpe ratio', def: '(Return − risk-free rate) / volatility. Return per unit of risk.' },
        { term: 'Risk-free rate', def: 'The return on a very safe investment, such as short-term US Treasury bills.' },
        { term: 'Fat tails', def: 'Extreme moves happen more often than a normal distribution predicts.' },
        { term: 'Value at Risk (VaR)', def: 'A loss level that is exceeded only with a small probability (say 5%) over a period.' },
      ],
      body: `
<h3>Volatility and the square-root-of-time rule</h3>
<p>If daily returns are independent with standard deviation <span class="math">σ<sub>d</sub></span>, the variance of a sum of <span class="math">n</span> days is <span class="math">nσ<sub>d</sub>²</span>, so <span class="math">σ<sub>annual</sub> ≈ σ<sub>d</sub>√252</span>. A 1% daily volatility is about 16% per year.</p>
<h3>Drawdown</h3>
<p>Volatility treats up and down moves the same. Investors feel <b>drawdowns</b>: the fall from the last peak. A strategy with a 60% max drawdown is psychologically very hard to stick with, whatever its average return.</p>
<h3>Sharpe ratio</h3>
<p class="math center">Sharpe = (mean return − risk-free) / σ   (annualized: × √252 for daily data)</p>
<p>A Sharpe ratio estimated from a short backtest is very noisy. Its standard error is roughly <span class="math">√(1/years)</span>, so a 3-year Sharpe of 1.0 has an uncertainty of about ±0.6.</p>
<h3>Real returns have fat tails</h3>
<p>Under a normal distribution, a daily move of 5 standard deviations should almost never happen. In real markets such days happen every few years (October 19, 1987 was about −20% in a single day for the Dow). Models that assume normal returns understate crash risk. The Monte Carlo simulator's bootstrap mode resamples real (or simulated) returns to keep their actual shape.</p>`,
      lab: { id: 'riskLab', title: 'Risk dashboard', intro: 'Pick a dataset and a time window. See annualized volatility, max drawdown with the underwater chart, Sharpe ratio and a histogram vs. a normal curve.' },
      quiz: [
        { q: 'Daily volatility 2%. Approximate annual volatility?', choices: ['2%', '32%', '504%', '14%'], answer: 1, explain: '2% × √252 ≈ 31.7%.' },
        { q: 'Value goes 100 → 150 → 90 → 160. Max drawdown?', choices: ['10%', '40%', '60%', '50%'], answer: 1, explain: 'Peak 150 to trough 90 = −40%.' },
        { q: 'Return 9%, risk-free 4%, volatility 20%. Sharpe?', choices: ['0.45', '0.25', '0.2', '2.5'], answer: 1, explain: '(9 − 4) / 20 = 0.25.' },
        { q: 'Fat tails means…', choices: ['Extreme moves are rarer than normal', 'Extreme moves are more common than a normal distribution predicts', 'Returns are always positive', 'Volume is high'], answer: 1, explain: 'Crashes happen more than "normal" math says.' },
        { q: 'Why is a 2-year backtest Sharpe ratio unreliable?', choices: ['It is too precise', 'Large estimation error with few years of data', 'Sharpe needs options', 'It is always 0'], answer: 1, explain: 'SE ≈ √(1/T) years.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A portfolio\'s value path is 100, 120, 90, 110, 130, 104. What is its maximum drawdown in percent?',
        answer: 25,
        tolerance: 0.01,
        unit: '%',
        hint: 'Track the running peak and the deepest fall below it.',
        solution: 'Peak 120 → 90 is −25%. Later peak 130 → 104 is −20%. Max drawdown = 25%.',
      },
    },
    {
      id: 'q3',
      title: 'Regression, beta and correlation',
      minutes: 16,
      summary: 'Linear regression of a stock\'s returns on the market\'s returns gives beta (market sensitivity) and alpha (what is left).',
      terms: [
        { term: 'Linear regression', def: 'Fitting a line y = α + βx that minimizes squared errors.' },
        { term: 'Beta (β)', def: 'How much a stock moves per 1% move in the market. β = cov(stock, market) / var(market).' },
        { term: 'Alpha (α)', def: 'The average return not explained by the market. Often tiny and noisy.' },
        { term: 'R²', def: 'Share of the variance in y explained by x. 0 to 1.' },
        { term: 'Factor', def: 'A common driver of returns, like the market, company size, or value.' },
        { term: 'Spurious regression', def: 'A strong-looking relationship that is just coincidence, common when regressing prices (not returns) on each other.' },
      ],
      body: `
<p>Regress daily stock returns <span class="math">y</span> on market returns <span class="math">x</span>:</p>
<p class="math center">y<sub>t</sub> = α + β x<sub>t</sub> + ε<sub>t</sub>,  β = Cov(x, y) / Var(x)</p>
<ul><li><b>β = 1:</b> moves with the market. <b>β = 1.5:</b> about 1.5% for every 1% market move. <b>β = 0.5:</b> defensive.</li>
<li><b>α:</b> the average return left over. A positive α in a backtest is what everyone hunts for; it is usually small, noisy, and shrinks out-of-sample.</li>
<li><b>R²:</b> how much of the stock's daily movement is the market. For a single stock it is often 0.2 to 0.5, the rest is company-specific.</li></ul>
<h3>Regress returns, not prices</h3>
<p>Two unrelated trending price series will often show a high R² when regressed on each other. That is a <b>spurious regression</b>. Use returns (roughly stationary) instead of prices (non-stationary).</p>
<h3>Factor models</h3>
<p>Adding more explanatory variables (company size, value, momentum…) gives factor models like the Fama-French models. Much of what looks like stock-picking skill turns out to be exposure to known factors.</p>`,
      lab: { id: 'betaLab', title: 'Beta regression', intro: 'Regress a simulated stock\'s daily returns on the simulated market ETF. See the scatter plot, the fitted line, β, α and R².' },
      quiz: [
        { q: 'β = Cov(stock, market) / …', choices: ['Var(stock)', 'Var(market)', 'Mean(market)', 'σ(stock)'], answer: 1, explain: 'OLS slope formula.' },
        { q: 'The market falls 2%. A stock with β = 1.5 is expected to…', choices: ['Rise 3%', 'Fall about 3%', 'Fall 1.5%', 'Not move'], answer: 1, explain: '1.5 × −2% = −3%, plus noise.' },
        { q: 'R² of 0.3 means…', choices: ['30% of the variance is explained by the market', 'The stock returns 30%', 'Beta is 0.3', 'Correlation is 0.3'], answer: 0, explain: 'R² = share of variance explained.' },
        { q: 'Why regress returns rather than prices?', choices: ['Prices are secret', 'Trending prices cause spurious relationships', 'Returns are always positive', 'No reason'], answer: 1, explain: 'Non-stationary series mislead.' },
        { q: 'A fund shows high returns but they are fully explained by a β of 2. Its alpha is…', choices: ['High', 'About zero', 'Negative 2', 'Undefined'], answer: 1, explain: 'It just took more market risk.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Market returns x: −1, 0, 1, 2 (percent). Stock returns y: −1.5, 0.5, 1.5, 3.5. What is the OLS beta?',
        answer: 1.6,
        tolerance: 0.001,
        hint: 'β = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)². x̄ = 0.5, ȳ = 1.0.',
        solution: 'Deviations x: −1.5, −0.5, 0.5, 1.5; y: −2.5, −0.5, 0.5, 2.5. Σxy = 3.75 + 0.25 + 0.25 + 3.75 = 8. Σx² = 2.25 + 0.25 + 0.25 + 2.25 = 5. β = 8/5 = 1.6.',
      },
    },
    {
      id: 'q4',
      title: 'Simple machine learning (and why it usually fails here)',
      minutes: 18,
      summary: 'Train a classifier to predict up/down days, evaluate it honestly on unseen data, and compare it to a dumb baseline.',
      terms: [
        { term: 'Feature', def: 'An input to a model, like yesterday\'s return.' },
        { term: 'Label', def: 'What the model predicts, like "is tomorrow up?".' },
        { term: 'Logistic regression', def: 'A model that outputs a probability: σ(w·x + b).' },
        { term: 'Training / test set', def: 'Data used to fit the model / data held back to evaluate it. In time series, test must come AFTER training.' },
        { term: 'Baseline', def: 'A trivial strategy (like "always predict up") the model must beat to be useful.' },
        { term: 'Signal-to-noise ratio', def: 'How much predictable structure there is compared to randomness. Very low in daily returns.' },
      ],
      body: `
<p>Machine learning finds patterns in data. Financial returns are mostly noise, so ML in finance is mostly an exercise in not fooling yourself.</p>
<h3>The setup</h3>
<ul><li><b>Features:</b> the last <span class="math">k</span> daily returns (known at the close of day <span class="math">t</span>).</li><li><b>Label:</b> 1 if day <span class="math">t+1</span> is up, else 0.</li><li><b>Model:</b> logistic regression, <span class="math">p = σ(w·x + b)</span>, trained by gradient descent on cross-entropy loss.</li></ul>
<h3>Chronological split</h3>
<p>Train on the first 70% of days, test on the last 30%. Never shuffle time-series data before splitting: if training data includes days after test days, the model has seen the future.</p>
<h3>Beat the baseline</h3>
<p>Markets tend to rise slightly more often than they fall, so "always predict up" might score 52% to 54%. A model with 53% test accuracy is not an achievement if the baseline gets 53% too. And even a real 51% to 52% edge can vanish after trading costs.</p>
<h3>What you will see in the lab</h3>
<p>On the simulated stocks (pure random walks) the model's test accuracy hovers around 50%, sometimes above, sometimes below, while training accuracy can look better. More features make training accuracy look better and test accuracy no better. That gap is overfitting, the topic after next.</p>`,
      lab: { id: 'mlLab', title: 'Logistic regression up/down predictor', intro: 'Choose a dataset, number of lagged returns and training epochs. Train, then compare train vs. test accuracy against the baseline.' },
      quiz: [
        { q: 'For time series, the test set should be…', choices: ['A random shuffle of days', 'Later in time than the training set', 'The same as training', 'Earlier than training'], answer: 1, explain: 'Otherwise the model learns from the future.' },
        { q: 'Test accuracy 54%, baseline "always up" 54%. The model is…', choices: ['Excellent', 'No better than the baseline', 'Overfit for sure', 'Illegal'], answer: 1, explain: 'Compare to the baseline, not to 50%.' },
        { q: 'Logistic regression outputs…', choices: ['A price', 'A probability between 0 and 1', 'A volatility', 'A ticker'], answer: 1, explain: 'σ(w·x + b).' },
        { q: 'Training accuracy 65%, test accuracy 49%. Most likely?', choices: ['Great model', 'Overfitting', 'Data error in test', 'Market closed'], answer: 1, explain: 'The model memorized training noise.' },
        { q: 'Why is predicting daily returns so hard?', choices: ['Computers are slow', 'Very low signal-to-noise ratio and competition', 'Data is illegal', 'Returns are always 0'], answer: 1, explain: 'Any easy pattern gets traded away.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A logistic model has weights w = (2, −1), bias b = 0. For the input x = (0.5, 1), what probability does it predict? (3 decimals)',
        answer: 0.5,
        tolerance: 0.0005,
        hint: 'z = w·x + b. p = 1/(1+e^−z).',
        solution: 'z = 2×0.5 − 1×1 + 0 = 0. p = σ(0) = 0.500. The model is a coin flip for this input.',
      },
    },
    {
      id: 'q5',
      title: 'Backtesting a strategy honestly',
      minutes: 20,
      summary: 'A backtest replays a rule on past data. Done right, it includes costs, compares to buy-and-hold, and keeps unseen test data.',
      terms: [
        { term: 'Backtest', def: 'Simulating how a trading rule would have performed on historical data.' },
        { term: 'Buy and hold', def: 'Buy once and keep it. The benchmark every active strategy must beat after costs.' },
        { term: 'In-sample / out-of-sample', def: 'Data used to design the strategy / fresh data used only to test it.' },
        { term: 'Equity curve', def: 'A chart of account value over time.' },
        { term: 'Exposure', def: 'Fraction of time the strategy holds the asset.' },
        { term: 'Walk-forward testing', def: 'Repeatedly optimizing on a past window and testing on the next one.' },
      ],
      body: `
<h3>The checklist</h3>
<ol>
<li><b>No lookahead:</b> a signal computed from day <span class="math">t</span>'s close can only trade at or after that close and earn day <span class="math">t+1</span>'s return.</li>
<li><b>Costs:</b> include spread, slippage and commissions on every position change.</li>
<li><b>Benchmark:</b> compare to buy-and-hold of the same asset over the same period, with the same costs.</li>
<li><b>Split:</b> design and tune on training data; look at the test data once, at the end.</li>
<li><b>Risk, not just return:</b> report volatility, max drawdown and Sharpe, not only total return.</li>
<li><b>Enough data:</b> many trades across different market conditions.</li>
</ol>
<h3>Reading the results</h3>
<p>A trend-following rule that is out of the market half the time might have a lower return than buy-and-hold but a smaller drawdown. Whether that is "better" depends on what you value; the Sharpe ratio and drawdown help compare.</p>
<h3>On real data</h3>
<p>Use split- and dividend-adjusted prices (this site uses adjusted prices from Tiingo when you load real data). Beware <b>survivorship bias</b>: testing only on today's well-known stocks ignores companies that failed and disappeared.</p>
<div class="callout">Open the Backtester from the sidebar. It implements this checklist, and also has a "lookahead bug" switch so you can see how a one-day timing mistake creates spectacular fake profits.</div>`,
      lab: { id: 'backtestMini', title: 'Mini backtest', intro: 'A moving-average strategy on a simulated stock, with and without costs, against buy-and-hold. The full Backtester has many more options.' },
      quiz: [
        { q: 'A signal is computed from today\'s close. The earliest return it can honestly earn is…', choices: ['Today\'s return', 'Tomorrow\'s return', 'Yesterday\'s return', 'Last year\'s'], answer: 1, explain: 'Using today\'s return would be lookahead.' },
        { q: 'Why compare to buy-and-hold?', choices: ['It is required by law', 'It is the simplest alternative: if you cannot beat it after costs, why trade?', 'It always loses', 'It has no costs'], answer: 1, explain: 'The benchmark question.' },
        { q: 'Out-of-sample data should be used…', choices: ['To tune parameters many times', 'Once, at the end, to evaluate', 'Never', 'Only for buy-and-hold'], answer: 1, explain: 'Repeated peeking turns it into training data.' },
        { q: 'Testing only on stocks in today\'s index suffers from…', choices: ['Lookahead bias', 'Survivorship bias', 'Mean reversion', 'Fat tails'], answer: 1, explain: 'Failed companies are missing.' },
        { q: 'Why use dividend- and split-adjusted prices?', choices: ['They are prettier', 'Raw prices show fake crashes at splits and ignore dividends', 'They are always higher', 'Tiingo requires it'], answer: 1, explain: 'A 2-for-1 split halves the raw price overnight.' },
      ],
      challenge: {
        kind: 'task',
        prompt: 'In the Backtester, run any strategy and compare it to buy-and-hold on the TEST period, with trading costs above zero.',
        check: 'backtest_test_period',
        link: '#/backtest',
        linkLabel: 'Open Backtester',
        hint: 'Leave costs at their defaults (they are non-zero) and press Run.',
        solution: 'You now have an honest comparison: unseen data, realistic costs, and a benchmark.',
      },
    },
    {
      id: 'q6',
      title: 'Overfitting and lookahead bias',
      minutes: 18,
      summary: 'The two classic ways backtests lie. Learn to spot them before they cost you money.',
      terms: [
        { term: 'Overfitting', def: 'Tuning a model so closely to past data that it captures noise, not signal. Looks great in-sample, fails out-of-sample.' },
        { term: 'Lookahead bias', def: 'Accidentally using information that was not available at the time of the trade.' },
        { term: 'Degrees of freedom', def: 'How many knobs (parameters, rules, filters) you tuned. More knobs = easier to overfit.' },
        { term: 'Multiple testing', def: 'Testing many strategies raises the chance that one looks good by luck.' },
        { term: 'Deflated Sharpe ratio', def: 'A Sharpe ratio adjusted for how many strategies were tried.' },
      ],
      body: `
<h3>Overfitting</h3>
<p>Suppose you try 400 parameter combinations of a moving-average rule on 7 years of data and keep the best. Even on a pure random walk, the best of 400 will look good in-sample. On the test data, its edge disappears, because there never was one. The Backtester's <b>Optimize on training data</b> button does exactly this experiment for you.</p>
<p><b>Defenses:</b> few parameters, rules that make economic sense before you test them, a true holdout set you only look at once, walk-forward testing, and skepticism proportional to how many things you tried.</p>
<h3>Lookahead bias</h3>
<p>Common ways the future leaks into a backtest:</p>
<ul>
<li>Trading at the same close used to compute the signal (or at the day's high or low, which you only know after the fact).</li>
<li>Using financial data stamped with the period it covers, rather than the date it was actually published.</li>
<li>Normalizing or scaling features with statistics computed over the whole dataset, including the test period.</li>
<li>Choosing which stocks to test based on what they are today (survivorship).</li>
</ul>
<p>A tell-tale sign: results that are too smooth, too good, or a Sharpe ratio above 3 from a simple daily rule.</p>
<div class="callout warn">If a backtest looks amazing, your first assumption should be a bug, not genius.</div>`,
      lab: { id: 'overfitLab', title: 'Overfitting and lookahead experiment', intro: 'Optimize a strategy on random-walk training data, then check the test data. Then flip on the lookahead bug and watch fake profits appear.' },
      quiz: [
        { q: 'You try 1,000 strategies on the same data and the best has Sharpe 2.0 in-sample. Expect out-of-sample Sharpe to be…', choices: ['About 2.0', 'Much lower, likely near 0', 'Higher', 'Exactly 1,000'], answer: 1, explain: 'Selection from many trials inflates results.' },
        { q: 'Which is lookahead bias?', choices: ['Using yesterday\'s close to decide today', 'Buying at today\'s low price because you know it was the low', 'Using a 200-day average', 'Including commissions'], answer: 1, explain: 'You only know the day\'s low after it ends.' },
        { q: 'Scaling features using the mean and std of the full dataset leaks…', choices: ['Nothing', 'Information from the test period into training', 'Taxes', 'Costs'], answer: 1, explain: 'Compute scaling on training data only.' },
        { q: 'Best defense against overfitting?', choices: ['More parameters', 'A holdout test set checked once, simple rules, and few trials', 'Shorter data', 'Ignoring costs'], answer: 1, explain: 'Limit degrees of freedom and peeking.' },
        { q: 'A simple daily rule shows Sharpe 5 with a perfectly straight equity curve. First suspicion?', choices: ['Genius', 'A bug such as lookahead', 'Low costs', 'Good luck'], answer: 1, explain: 'Too good to be true usually is.' },
      ],
      challenge: {
        kind: 'choice',
        prompt: 'A backtest buys a stock at the open whenever that SAME day\'s close is higher than the open. It shows huge returns. What is wrong?',
        choices: ['Nothing, it is a great strategy', 'Lookahead bias: the close is not known at the open', 'Overfitting only', 'It ignores dividends'],
        answer: 1,
        hint: 'When is the close known?',
        solution: 'The rule uses the close to decide a trade at the open, hours earlier. That is information from the future.',
      },
    },
  ],
};
