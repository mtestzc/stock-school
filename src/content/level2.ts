import type { Level } from './types';

const ORDERS_SRC = { label: 'Investor.gov: Types of orders', url: 'https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders' };
const STOPS_SRC = { label: 'Investor.gov: Stop, stop-limit and trailing stop orders', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-15' };

export const level2: Level = {
  id: 'trading-basics',
  num: 2,
  title: 'Buying and selling',
  tagline: 'Order types, the spread, fees, taxes, and your first paper trades.',
  color: '#22c55e',
  lessons: [
    {
      id: 'b1',
      title: 'Bid, ask and the spread',
      minutes: 10,
      summary: 'Every round trip costs you the spread. It is the hidden fee in "commission-free" trading.',
      terms: [
        { term: 'Spread (bid-ask spread)', def: 'Ask minus bid. What you lose if you buy and immediately sell.' },
        { term: 'Mid price', def: 'Halfway between bid and ask. A fair estimate of "the price" right now.' },
        { term: 'Basis point (bp)', def: 'One hundredth of a percent: 0.01%. 25 bp = 0.25%.' },
        { term: 'Round trip', def: 'Buying and then selling the same shares (or the reverse).' },
        { term: 'Tick size', def: 'The smallest allowed price step, usually $0.01 for US stocks above $1.' },
      ],
      body: `
<p>A stock never has just one price. It has a <b>bid</b> (what you can sell for right now) and an <b>ask</b> (what you must pay to buy right now). The gap is the <b>spread</b>.</p>
<div class="callout">Bid $99.95, ask $100.05. The spread is $0.10. Buy 100 shares at the ask ($10,005), sell right away at the bid ($9,995) and you have lost $10 without the price moving at all.</div>
<h3>Spread as a percent</h3>
<p>Compare spreads in percent of price, often in <b>basis points</b>: <span class="math">spread % = (ask − bid) / mid</span>. Large, popular stocks and ETFs often have spreads of a few basis points. Small, rarely traded stocks can have spreads of 1% or more.</p>
<h3>Why spreads exist</h3>
<p>Market makers take on risk by standing ready to trade with anyone. The spread pays them for that risk. Spreads widen when the market is uncertain (big news, the opening minutes, extended hours) or when few people trade the stock.</p>
<h3>What this means for you</h3>
<ul><li>Every round trip costs roughly one full spread (half on the way in, half on the way out).</li>
<li>Trading often in wide-spread stocks is a reliable way to lose money slowly.</li>
<li>A <b>limit order</b> (next lesson) lets you avoid paying more than you choose.</li></ul>`,
      lab: { id: 'spreadLab', title: 'Spread cost calculator', intro: 'Pick a simulated stock and a trade size. See what a round trip costs you in spread alone, and how it adds up if you trade often.' },
      quiz: [
        { q: 'Bid $50.00, ask $50.04. What is the spread?', choices: ['$0.02', '$0.04', '$50.02', '$100.04'], answer: 1, explain: 'Ask − bid = $0.04.' },
        { q: 'You place a market BUY order. Roughly what price do you pay?', choices: ['The bid', 'The ask', 'The mid', 'Yesterday\'s close'], answer: 1, explain: 'Buyers pay the ask (the sellers\' price).' },
        { q: '25 basis points equals…', choices: ['25%', '2.5%', '0.25%', '0.025%'], answer: 2, explain: '1 bp = 0.01%, so 25 bp = 0.25%.' },
        { q: 'When are spreads usually WIDEST?', choices: ['Midday in a huge, popular stock', 'Right after big news or in thinly traded stocks', 'Never: spreads are fixed', 'Only on weekends'], answer: 1, explain: 'Uncertainty and low liquidity widen spreads.' },
        { q: 'A broker charges $0 commission. Is trading free?', choices: ['Yes, completely', 'No, you still pay the spread and possibly other costs', 'Only for ETFs', 'Only if you hold for a year'], answer: 1, explain: 'The spread (and price impact) is a real cost on every trade.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Bid $24.98, ask $25.02. You buy 300 shares with a market order and sell them a minute later with a market order. The quote has not changed. How many dollars did the spread cost you?',
        answer: 12,
        tolerance: 0.001,
        unit: '$',
        hint: 'Spread × shares.',
        solution: '($25.02 − $24.98) × 300 = $0.04 × 300 = $12.',
      },
      sources: [ORDERS_SRC],
    },
    {
      id: 'b2',
      title: 'Market orders vs. limit orders',
      minutes: 14,
      summary: 'A market order says "now, at any price." A limit order says "at this price or better, or not at all."',
      terms: [
        { term: 'Order', def: 'An instruction to your broker to buy or sell.' },
        { term: 'Market order', def: 'Buy or sell immediately at the best available price. Guarantees a fill, not a price.' },
        { term: 'Limit order', def: 'Buy at or below, or sell at or above, a price you choose. Guarantees the price, not a fill.' },
        { term: 'Fill', def: 'When your order actually trades.' },
        { term: 'Slippage', def: 'The difference between the price you expected and the price you got.' },
        { term: 'Order book', def: 'The live list of all resting buy and sell limit orders at each price.' },
        { term: 'Time in force', def: 'How long an order stays active: "Day" (until the session ends) or "GTC" (good till canceled, usually with a broker time limit).' },
      ],
      body: `
<h3>Market order: speed first</h3>
<p>A <b>market order</b> trades right away against the best prices waiting in the <b>order book</b>. If your order is bigger than what is offered at the best price, it keeps "walking" to worse prices. Your average price can be worse than the quote you saw. That difference is <b>slippage</b>.</p>
<h3>Limit order: price first</h3>
<p>A <b>limit order</b> sets the worst price you accept. A buy limit at $50 means "pay $50 or less". If someone is already selling at or below $50, it fills right away (and you may even get a better price). If not, it waits in the order book until the price comes to you, or it expires.</p>
<table class="t"><tr><th></th><th>Market order</th><th>Limit order</th></tr>
<tr><td>Fill guaranteed?</td><td>Practically yes (in a normal market)</td><td>No</td></tr>
<tr><td>Price guaranteed?</td><td>No</td><td>Yes, your limit or better</td></tr>
<tr><td>Good for</td><td>Small orders in very liquid stocks</td><td>Everything else, especially wide spreads or fast markets</td></tr></table>
<h3>Time in force</h3>
<p>A <b>Day</b> order is canceled if it has not filled by the end of the trading session. A <b>GTC</b> (good-till-canceled) order stays open until it fills or you cancel it, though brokers usually cancel GTC orders after a set period.</p>
<div class="callout warn">Market orders right at the open, after big news, or in thinly traded stocks can fill far from the last price you saw. Prefer limit orders when in doubt.</div>`,
      lab: { id: 'bookWalk', title: 'Walk the order book', intro: 'Here is a small order book. Send a market or limit buy order and see exactly which sellers you trade with and what you pay.' },
      quiz: [
        { q: 'What does a market order guarantee (in a normal market)?', choices: ['The price', 'A fill', 'Both', 'Neither'], answer: 1, explain: 'Market orders guarantee execution, not price.' },
        { q: 'A BUY limit order at $40 can fill at…', choices: ['$40 or lower', '$40 or higher', 'Exactly $40 only', 'Any price'], answer: 0, explain: 'A buy limit is the maximum you will pay.' },
        { q: 'The best ask is $20.00 for 100 shares, then $20.05 for 500. You market-buy 300 shares. Your average price is closest to…', choices: ['$20.00', '$20.033', '$20.05', '$20.025'], answer: 1, explain: '(100×20.00 + 200×20.05)/300 = $20.033.' },
        { q: 'What is slippage?', choices: ['A broker fee', 'The gap between expected price and actual fill price', 'A type of dividend', 'Settlement delay'], answer: 1, explain: 'Slippage grows with order size and fast markets.' },
        { q: 'You place a SELL limit at $55 while the bid is $53. What happens?', choices: ['It sells now at $53', 'It waits until someone will pay $55 or more', 'It is rejected', 'It sells at $55 immediately'], answer: 1, explain: 'A sell limit is the minimum you accept; it rests in the book.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Asks in the book: 100 shares at $50.00, 200 at $50.02, 300 at $50.05. You send a market buy for 400 shares. What is your average price per share? (4 decimals)',
        answer: 50.0225,
        tolerance: 0.0006,
        unit: '$',
        hint: 'Take 100 at $50.00, 200 at $50.02, then the remaining 100 at $50.05.',
        solution: '(100×50.00 + 200×50.02 + 100×50.05) / 400 = 20,009 / 400 = $50.0225.',
      },
      sources: [ORDERS_SRC, { label: 'Investor.gov: Limit orders', url: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/limit-orders' }],
    },
    {
      id: 'b3',
      title: 'Stop and stop-limit orders',
      minutes: 14,
      summary: 'Stops are orders that wake up when a price is hit. They limit losses, but gaps can jump right over them.',
      terms: [
        { term: 'Stop order (stop-loss)', def: 'Becomes a market order once the price reaches your stop price. Used to cap losses.' },
        { term: 'Stop price', def: 'The trigger price for a stop order.' },
        { term: 'Stop-limit order', def: 'Becomes a LIMIT order once the stop price is reached. Controls price but may never fill.' },
        { term: 'Trailing stop', def: 'A stop that moves up as the price rises, staying a set distance below the high.' },
        { term: 'Gap', def: 'When a price opens far from the previous close, skipping all prices in between (often after overnight news).' },
      ],
      body: `
<p>A <b>stop order</b> sits quietly until the price reaches your <b>stop price</b>. Then it turns into a market order. Investors use a sell stop below the current price as a <b>stop-loss</b>: "if it falls to $45, get me out."</p>
<h3>The gap problem</h3>
<p>Stop orders are triggered by trades, and prices do not have to pass smoothly through every cent. If bad news comes out overnight, a stock that closed at $48 can open at $40. Your $45 stop triggers at the open and sells near <b>$40</b>, not $45. A stop limits losses in normal markets but is not a guarantee.</p>
<h3>Stop-limit: control the price, risk no fill</h3>
<p>A <b>stop-limit</b> has two prices: the stop (trigger) and a limit (the worst price you accept). Stop $45, limit $44: once the price hits $45, you place a sell limit at $44. If the stock gaps to $40, your order will <b>not</b> fill, and you still own a falling stock.</p>
<table class="t"><tr><th>Scenario: close $48, stop $45</th><th>Stop (market)</th><th>Stop-limit (limit $44)</th></tr>
<tr><td>Price drifts down to $45</td><td>Sells near $45</td><td>Sells around $45 to $44</td></tr>
<tr><td>Opens at $40 on news</td><td>Sells near $40</td><td>Does not sell</td></tr></table>
<h3>Trailing stops</h3>
<p>A <b>trailing stop</b> follows the price up. With a 10% trail, if the stock rises from $50 to $60, the stop rises from $45 to $54. It never moves down. It can lock in gains, with the same gap risk.</p>
<div class="callout">A stop is a plan written in advance. Its real value is that you decided your exit before emotions kick in.</div>`,
      lab: { id: 'stopGap', title: 'Stop vs. stop-limit in a gap', intro: 'A stock path with an overnight gap. Set a stop and a limit and replay it to see which order gets you out, and at what price.' },
      quiz: [
        { q: 'A sell stop at $45 is triggered. What does it become?', choices: ['A market order', 'A limit order at $45', 'It is canceled', 'A buy order'], answer: 0, explain: 'A plain stop becomes a market order.' },
        { q: 'A stock closes at $30. You have a $28 sell stop. It opens at $24 after bad news. Your sale price is closest to…', choices: ['$30', '$28', '$24', 'It does not sell'], answer: 2, explain: 'The stop triggers at the open and sells at market, around $24.' },
        { q: 'Same gap, but you used a stop-limit with stop $28 and limit $27. What happens?', choices: ['Sells at $28', 'Sells at $27', 'Sells at $24', 'Does not sell unless the price comes back to $27'], answer: 3, explain: 'The limit order at $27 is above the market, so it rests unfilled.' },
        { q: 'A 10% trailing stop on a stock that rose from $100 to $150 sits at…', choices: ['$90', '$135', '$140', '$150'], answer: 1, explain: '10% below the high of $150 = $135.' },
        { q: 'What is the main RISK of a stop-limit order?', choices: ['It always fills at a bad price', 'It may never fill in a fast fall', 'It costs more commission', 'It sells too early always'], answer: 1, explain: 'Price control comes with the risk of no execution.' },
      ],
      challenge: {
        kind: 'task',
        prompt: 'In the Paper Trading app, buy any stock and protect it with a sell STOP (or stop-limit) order below the current price.',
        check: 'trader_stop_protected',
        link: '#/trade',
        linkLabel: 'Open Paper Trading',
        hint: 'Buy shares first. Then choose Sell → Stop, set a stop price below the bid, and choose GTC so it stays active.',
        solution: 'A GTC sell stop below the market protects the position on every future simulated day until it is filled or canceled.',
      },
      sources: [STOPS_SRC],
    },
    {
      id: 'b4',
      title: 'Fees, costs and slippage',
      minutes: 12,
      summary: 'Small costs on every trade add up fast. The more you trade, the more the costs decide your results.',
      terms: [
        { term: 'Commission', def: 'A fee a broker charges per trade. Many US brokers now charge $0 for online stock trades.' },
        { term: 'Payment for order flow (PFOF)', def: 'Money some brokers receive from market makers for sending them customer orders.' },
        { term: 'Regulatory fees', def: 'Small fees on stock sales that pass through to customers, such as the SEC Section 31 fee and FINRA\'s trading activity fee.' },
        { term: 'Price impact', def: 'The price moving against you because of your own order.' },
        { term: 'Turnover', def: 'How much of a portfolio is traded in a year. High turnover = high costs.' },
      ],
      body: `
<p>Trading costs come in several layers:</p>
<ol>
<li><b>Commission:</b> often $0 for online US stock trades today, but not everywhere or for every product.</li>
<li><b>Spread:</b> paid on every round trip (lesson 2.1).</li>
<li><b>Slippage and price impact:</b> fast markets and larger orders get worse prices.</li>
<li><b>Regulatory fees:</b> tiny fees on sales passed through by brokers.</li>
<li><b>Taxes:</b> often the biggest cost of frequent trading (next lesson).</li>
</ol>
<h3>How "free" brokers make money</h3>
<p>Some brokers earn <b>payment for order flow</b> from market makers, interest on your cash, margin lending and premium subscriptions. None of this is necessarily bad, but it is a reason to understand who you are trading with.</p>
<h3>The math of frequent trading</h3>
<p>Suppose each round trip costs 0.10% in spread and slippage. One trade a month costs about 1.2% per year. One trade a day costs about 25% per year. A strategy has to beat that cost before it earns anything. This is why the backtester on this site always includes costs.</p>
<div class="callout">Costs are the one part of investing you can control with certainty. Returns are not.</div>`,
      lab: { id: 'costDrag', title: 'How trading frequency eats returns', intro: 'Set your account size, how often you trade and your cost per trade. See the yearly cost and what it does to growth over 10 years.' },
      quiz: [
        { q: 'Which cost exists even with $0 commissions?', choices: ['The spread', 'The SIPC fee', 'The dividend fee', 'None'], answer: 0, explain: 'You always cross the spread on market orders.' },
        { q: 'What is payment for order flow?', choices: ['A tax', 'Money brokers may receive from market makers for routing orders', 'A fee you pay to the exchange', 'Interest on margin'], answer: 1, explain: 'It is one way "commission-free" brokers earn revenue.' },
        { q: 'Each round trip costs 0.2%. You make 10 round trips a month. Annual cost is about…', choices: ['2%', '12%', '24%', '0.2%'], answer: 2, explain: '0.2% × 10 × 12 = 24% per year.' },
        { q: 'Which strategy will usually have the LOWEST costs?', choices: ['Day trading', 'Weekly swing trading', 'Buying an index fund and holding', 'Trading options daily'], answer: 2, explain: 'Low turnover = low costs.' },
        { q: 'Price impact means…', choices: ['News moves prices', 'Your own big order pushes the price against you', 'Dividends reduce price', 'Fees reduce returns'], answer: 1, explain: 'Large orders eat through the book.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A $5,000 account makes 20 round trips a month. Each round trip costs 0.10% of the account in spread and slippage, with $0 commission. What is the yearly cost, as a percent of the account?',
        answer: 24,
        tolerance: 0.01,
        unit: '%',
        hint: 'Trades per year × cost per trade.',
        solution: '20 × 12 = 240 round trips × 0.10% = 24% per year. The strategy must earn more than 24% a year just to break even.',
      },
      sources: [
        ORDERS_SRC,
        { label: 'SEC: Section 31 fees', url: 'https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2' },
      ],
    },
    {
      id: 'b5',
      title: 'Taxes on stock gains (US basics)',
      minutes: 16,
      summary: 'Gains are taxed when you sell. Holding more than a year usually cuts the tax rate a lot.',
      terms: [
        { term: 'Capital gain / loss', def: 'Sale price minus what you paid (your cost basis). Positive = gain, negative = loss.' },
        { term: 'Cost basis', def: 'What you paid for an investment, including fees. Used to calculate gain or loss.' },
        { term: 'Realized vs. unrealized', def: 'Realized = you sold. Unrealized = still on paper. Only realized gains are taxed.' },
        { term: 'Short-term', def: 'Held one year or less. Taxed at your ordinary income tax rate.' },
        { term: 'Long-term', def: 'Held MORE than one year. Taxed at lower capital gains rates (0%, 15% or 20%).' },
        { term: 'Wash sale', def: 'Selling at a loss and buying the same or a substantially identical security within 30 days before or after. The loss is disallowed for now.' },
        { term: 'Qualified dividend', def: 'A dividend that meets IRS rules and is taxed at the lower long-term rates.' },
      ],
      body: `
<div class="callout warn">This is a simplified overview of US federal rules for tax year ${2026} for education. It is not tax advice. States add their own taxes. Rules change, so check the IRS sources below or a tax professional.</div>
<h3>When are you taxed?</h3>
<p>Only when you <b>realize</b> a gain by selling (in a regular taxable account). A stock that doubled but that you still own has an <b>unrealized</b> gain and no tax yet. Dividends are taxed in the year you receive them.</p>
<h3>Short-term vs. long-term</h3>
<p>If you held the shares <b>more than one year</b>, the gain is <b>long-term</b>. One year or less is <b>short-term</b>, taxed like your wages.</p>
<p>For 2026, long-term rates for a <b>single filer</b> by taxable income (IRS Rev. Proc. 2025-32):</p>
<table class="t"><tr><th>Taxable income (single)</th><th>Long-term rate</th></tr>
<tr><td>Up to $49,450</td><td>0%</td></tr><tr><td>$49,451 to $545,500</td><td>15%</td></tr><tr><td>Over $545,500</td><td>20%</td></tr></table>
<p>Short-term gains use the ordinary brackets: 10%, 12%, 22%, 24%, 32%, 35% and 37% (single, 2026). Higher earners may also owe the 3.8% Net Investment Income Tax.</p>
<h3>Losses</h3>
<p>Losses offset gains. If losses exceed gains, you can deduct up to <b>$3,000</b> a year against other income ($1,500 if married filing separately) and carry the rest forward to future years (IRS Topic 409).</p>
<h3>The wash-sale rule</h3>
<p>If you sell at a loss and buy the same or a "substantially identical" security within <b>30 days before or after</b> the sale, the loss is not deductible now. It is added to the cost basis of the new shares instead (IRS Publication 550).</p>
<h3>Why it matters for trading</h3>
<p>A frequent trader's gains are mostly short-term, taxed at the higher ordinary rates. A buy-and-hold investor pays no tax until selling, and then often at the lower long-term rate. Retirement accounts (IRA, 401(k)) have their own rules that can defer or avoid these taxes.</p>`,
      lab: { id: 'taxLab', title: 'Capital gains tax estimator (2026, single)', intro: 'Enter your other taxable income, the gain, and how long you held. Compare short-term vs. long-term tax. Simplified: federal only.' },
      quiz: [
        { q: 'You bought a stock on March 10, 2025 and sold it on March 10, 2026. The gain is…', choices: ['Long-term', 'Short-term', 'Tax-free', 'Not a capital gain'], answer: 1, explain: 'Long-term requires MORE than one year. Exactly one year is still short-term.' },
        { q: 'Your shares are up $5,000 but you have not sold. What federal capital gains tax do you owe now?', choices: ['15% of $5,000', 'Your ordinary rate', 'None: the gain is unrealized', '$3,000'], answer: 2, explain: 'Only realized gains are taxed.' },
        { q: 'A single filer with $40,000 of taxable income and a long-term gain: what rate applies to the first $9,450 of that gain (2026)?', choices: ['0%', '15%', '20%', '22%'], answer: 0, explain: 'The 0% bracket goes up to $49,450 of taxable income.' },
        { q: 'Net capital losses can offset how much ordinary income per year (single)?', choices: ['$0', '$3,000', '$10,000', 'Unlimited'], answer: 1, explain: 'Up to $3,000; the rest carries forward.' },
        { q: 'You sell a stock at a loss on June 1 and buy it back June 15. What happens?', choices: ['Loss deducted normally', 'Wash sale: the loss is disallowed now and added to the new shares\' basis', 'You pay a penalty', 'The trade is canceled'], answer: 1, explain: 'Repurchase within 30 days triggers the wash-sale rule.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A single filer has $40,000 of other taxable income in 2026 and sells shares held 3 years for a $15,000 long-term gain. Using the 2026 brackets (0% to $49,450, then 15%), how much federal capital gains tax is due on the gain?',
        answer: 832.5,
        tolerance: 0.5,
        unit: '$',
        hint: 'The gain fills the brackets on top of the $40,000. How much of it fits under $49,450?',
        solution: '$9,450 of the gain fits under $49,450 at 0%. The remaining $5,550 is taxed at 15% = $832.50.',
      },
      sources: [
        { label: 'IRS Rev. Proc. 2025-32 (2026 inflation adjustments)', url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf' },
        { label: 'IRS Topic 409: Capital gains and losses', url: 'https://www.irs.gov/taxtopics/tc409' },
        { label: 'IRS Publication 550: Wash sales', url: 'https://www.irs.gov/publications/p550' },
      ],
    },
    {
      id: 'b6',
      title: 'Your first paper trades',
      minutes: 20,
      summary: 'Put it together: place real-looking orders with $10,000 of virtual cash and keep a trade journal.',
      terms: [
        { term: 'Paper trading', def: 'Practicing with pretend money in a realistic simulator. Nothing real is bought or sold.' },
        { term: 'Position', def: 'How many shares of a stock you currently own.' },
        { term: 'P&L', def: 'Profit and loss. Unrealized P&L is on open positions; realized P&L is from shares you sold.' },
        { term: 'Average cost', def: 'Total paid (including fees) divided by shares held.' },
        { term: 'Trade journal', def: 'A written record of why you made each trade and what you learned.' },
        { term: 'Buying power', def: 'Cash you can still use, after setting aside money for open buy orders.' },
      ],
      body: `
<p>Time to practice. The <b>Paper Trading</b> app gives you <b>$10,000 of virtual cash</b> and a market of fictional, <b>simulated</b> stocks. Prices are generated by a random model, so nothing you learn about a specific simulated "company" applies to real ones, and that is on purpose.</p>
<h3>How the simulator works</h3>
<ul>
<li>The market moves one trading day at a time when you press <b>Next day</b> (or play it).</li>
<li><b>Market orders</b> fill immediately at the ask (buy) or bid (sell).</li>
<li><b>Limit and stop orders</b> rest and are checked against the next day's open, high and low. Gaps are real: a stop can fill far below its price.</li>
<li>It is a cash account: no borrowing and no short selling.</li>
<li>Every order can carry a note explaining <i>why</i>. Those notes become your <b>trade journal</b>.</li>
</ul>
<h3>A good habit for every trade</h3>
<ol><li><b>Why</b> am I buying? (one sentence)</li><li><b>Where</b> will I get out if I am wrong? (a stop)</li><li><b>How much</b> am I risking? (Level 4 covers position sizing)</li><li>After it closes: <b>what happened</b> and what did I learn?</li></ol>
<div class="callout">Judge yourself on following your plan, not on whether a single trade made money. In a random market, good decisions can lose and bad ones can win.</div>`,
      lab: { id: 'traderMini', title: 'Quick tour of the trading screen', intro: 'A guided overview of every panel in the Paper Trading app. Then open the full app for the challenge.' },
      quiz: [
        { q: 'In this simulator, when does a market BUY fill?', choices: ['At the next day\'s close', 'Immediately at the ask', 'At the mid price', 'Only if the price falls'], answer: 1, explain: 'Market orders fill now at the ask (buy) or bid (sell).' },
        { q: 'You have $10,000 cash and a resting buy limit for 50 shares at $100. What is your buying power?', choices: ['$10,000', '$5,000', '$0', '$15,000'], answer: 1, explain: '$5,000 is reserved for the open order.' },
        { q: 'You bought 10 shares at $50 and 10 more at $70. Average cost?', choices: ['$50', '$60', '$70', '$120'], answer: 1, explain: '(500 + 700) / 20 = $60.' },
        { q: 'What is the point of a trade journal?', choices: ['Taxes only', 'To record your reasons and learn from mistakes', 'Brokers require it', 'To predict prices'], answer: 1, explain: 'It turns trades into lessons.' },
        { q: 'A trade followed your plan and lost money. Was it a bad decision?', choices: ['Yes, always', 'Not necessarily: outcomes include luck', 'Only if the loss was big', 'Yes if the market went up'], answer: 1, explain: 'Separate decision quality from outcome.' },
      ],
      challenge: {
        kind: 'task',
        prompt: 'In Paper Trading: (1) get a LIMIT buy order filled, (2) make at least 3 trades in total, and (3) write a reason (note) for at least one order.',
        check: 'trader_first_trades',
        link: '#/trade',
        linkLabel: 'Open Paper Trading',
        hint: 'Place a buy limit slightly below the ask with GTC, then press Next day until it fills. Use the "Why?" box on the order ticket.',
        solution: 'You practiced the three core habits: controlling price with limits, actually trading, and writing down your reasoning.',
      },
    },
  ],
};
