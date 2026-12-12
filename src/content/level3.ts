import type { Level } from './types';

export const level3: Level = {
  id: 'investing',
  num: 3,
  title: 'Investing',
  tagline: 'Read a company\'s numbers, estimate what it is worth, and build a portfolio that survives.',
  color: '#a855f7',
  lessons: [
    {
      id: 'i1',
      title: 'Reading financial statements',
      minutes: 18,
      summary: 'Three reports tell you how a company makes money, what it owns and owes, and where its cash really goes.',
      terms: [
        { term: 'Income statement', def: 'Revenue minus expenses over a period = profit (net income). "Did they make money?"' },
        { term: 'Balance sheet', def: 'A snapshot of what a company owns (assets), owes (liabilities), and what is left for owners (equity).' },
        { term: 'Cash flow statement', def: 'The actual cash coming in and going out, split into operating, investing and financing.' },
        { term: 'Revenue (sales)', def: 'Money from selling products or services, before any costs.' },
        { term: 'Gross margin', def: '(Revenue − cost of goods sold) / revenue. How much of each sales dollar is left after making the product.' },
        { term: 'Operating margin', def: 'Operating income / revenue. Profit from the core business per dollar of sales.' },
        { term: 'Net income', def: 'The bottom line: profit after all expenses, interest and taxes.' },
        { term: 'Free cash flow (FCF)', def: 'Operating cash flow minus capital spending. Cash the business could hand to owners.' },
        { term: '10-K / 10-Q', def: 'Annual and quarterly reports US public companies file with the SEC. Free on SEC EDGAR.' },
      ],
      body: `
<p>US public companies must publish audited financial reports. The annual report is the <b>10-K</b>, the quarterly one is the <b>10-Q</b>. You can read them free on the SEC's <b>EDGAR</b> database.</p>
<h3>1. Income statement: did they make money?</h3>
<pre class="fin">Revenue                         1,000
− Cost of goods sold              600
= Gross profit                    400   (gross margin 40%)
− Operating expenses (R&D, sales) 250
= Operating income                150   (operating margin 15%)
− Interest and taxes               50
= Net income                      100   (net margin 10%)</pre>
<p>Divide net income by shares outstanding to get <b>EPS</b>.</p>
<h3>2. Balance sheet: what do they own and owe?</h3>
<p><span class="math">Assets = Liabilities + Shareholders' equity</span>, always. Lots of debt relative to equity means more risk if business slows.</p>
<h3>3. Cash flow statement: where did the cash go?</h3>
<p>Profit is an accounting number; cash is reality. A company can report profits while running out of cash. <b>Free cash flow</b> = operating cash flow − capital expenditures. Healthy, growing FCF is one of the best signs of a strong business.</p>
<h3>What to look for as a beginner</h3>
<ul><li>Is revenue growing over several years?</li><li>Are margins stable or improving?</li><li>Is free cash flow positive?</li><li>Is debt manageable compared to cash flow?</li></ul>
<div class="callout">Good numbers do not guarantee a good investment. If everyone already knows the company is great, the price may already reflect it. That is the topic of the next lesson.</div>`,
      lab: { id: 'statementLab', title: 'Build an income statement', intro: 'Adjust revenue and costs of a fictional company. Watch margins, EPS and free cash flow update.' },
      quiz: [
        { q: 'Which statement shows a company\'s profit over a period?', choices: ['Balance sheet', 'Income statement', 'Cash flow statement', 'Proxy statement'], answer: 1, explain: 'Revenue − expenses = net income, over a quarter or year.' },
        { q: 'Revenue $500, cost of goods sold $300. Gross margin?', choices: ['60%', '40%', '30%', '200%'], answer: 1, explain: '(500 − 300) / 500 = 40%.' },
        { q: 'The balance sheet always satisfies…', choices: ['Revenue = Expenses', 'Assets = Liabilities + Equity', 'Cash = Profit', 'Debt = Equity'], answer: 1, explain: 'The accounting identity.' },
        { q: 'Free cash flow is…', choices: ['Revenue − taxes', 'Operating cash flow − capital expenditures', 'Net income + dividends', 'Cash on the balance sheet'], answer: 1, explain: 'Cash generated after maintaining and growing the business.' },
        { q: 'Where can you read a US company\'s 10-K for free?', choices: ['SEC EDGAR', 'Only paid terminals', 'Social media', 'Nowhere'], answer: 0, explain: 'sec.gov/edgar' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A company has revenue of $2,000M, operating income of $300M and net income of $180M, with 90M shares outstanding. What is its EPS in dollars?',
        answer: 2,
        tolerance: 0.001,
        unit: '$',
        hint: 'EPS = net income / shares.',
        solution: '$180M / 90M = $2.00 per share.',
      },
      sources: [{ label: 'SEC EDGAR full-text search', url: 'https://www.sec.gov/edgar/search/' }],
    },
    {
      id: 'i2',
      title: 'Valuation: what is it worth?',
      minutes: 20,
      summary: 'Price is what you pay; value is what you get. Ratios give a quick read; discounted cash flow gives the theory.',
      terms: [
        { term: 'P/E ratio', def: 'Price / earnings per share. How many dollars you pay for $1 of yearly profit.' },
        { term: 'Earnings yield', def: 'EPS / price, the inverse of P/E. A P/E of 20 = 5% earnings yield.' },
        { term: 'P/B ratio', def: 'Price / book value (equity) per share.' },
        { term: 'Dividend yield', def: 'Yearly dividends per share / price.' },
        { term: 'Discounted cash flow (DCF)', def: 'Valuing a business as the sum of its future cash flows, each discounted back to today.' },
        { term: 'Discount rate', def: 'The yearly return you require. Future money is worth less today, more so with a higher rate.' },
        { term: 'Terminal value', def: 'In a DCF, the value of all cash flows after the forecast years, often a large share of the total.' },
        { term: 'Margin of safety', def: 'Buying well below your value estimate, to allow for being wrong.' },
      ],
      body: `
<h3>Quick ratios</h3>
<p><b>P/E</b> = price / EPS. A stock at $60 with EPS of $3 has P/E 20: you pay $20 for each $1 of annual profit. A high P/E means the market expects fast growth, or the stock is expensive, or both. Compare P/E only between similar companies.</p>
<h3>The real theory: discounted cash flow</h3>
<p>A dollar next year is worth less than a dollar today, because today's dollar could be invested. With a required return <span class="math">r</span>, a cash flow <span class="math">CF</span> received in <span class="math">t</span> years is worth <span class="math">CF / (1 + r)^t</span> today.</p>
<p>A DCF adds up the discounted free cash flows for, say, 10 years, plus a <b>terminal value</b> for everything after, often with the Gordon growth formula: <span class="math">TV = CF<sub>n+1</sub> / (r − g)</span>, where <span class="math">g</span> is long-run growth (must be below <span class="math">r</span>).</p>
<h3>Why DCF is humbling</h3>
<p>Small changes in growth or discount rate change the answer a lot. Try it in the lab: move the discount rate from 8% to 10% and the value can drop by a third. A DCF is a way to make your assumptions explicit, not a precise price target.</p>
<div class="callout"><b>Margin of safety:</b> since your estimate is uncertain, only buy if the price is well below it. If you estimate $100 and the price is $95, you have almost no room to be wrong.</div>
<div class="callout warn">Markets are competitive. Thousands of professionals run the same numbers. Finding stocks that are truly mispriced is hard, which is another reason index funds are a strong default.</div>`,
      lab: { id: 'dcfLab', title: 'DCF valuation sandbox', intro: 'Set starting free cash flow, growth, discount rate and terminal growth. See the value per share and how sensitive it is.' },
      quiz: [
        { q: 'Price $45, EPS $3. P/E?', choices: ['3', '15', '45', '135'], answer: 1, explain: '45 / 3 = 15.' },
        { q: 'A P/E of 25 means an earnings yield of…', choices: ['25%', '4%', '2.5%', '0.25%'], answer: 1, explain: '1 / 25 = 4%.' },
        { q: '$110 received in one year, discount rate 10%. Present value?', choices: ['$90', '$99', '$100', '$110'], answer: 2, explain: '110 / 1.10 = $100.' },
        { q: 'In a DCF, raising the discount rate usually makes the value…', choices: ['Higher', 'Lower', 'Unchanged', 'Negative'], answer: 1, explain: 'Future cash is discounted more heavily.' },
        { q: 'Why use a margin of safety?', choices: ['To pay less tax', 'Because value estimates can be wrong', 'It is required by law', 'To increase volatility'], answer: 1, explain: 'It leaves room for error.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A company will pay a free cash flow of $5 per share next year, growing 3% per year forever. Your required return is 8%. Using the Gordon growth formula, what is one share worth today?',
        answer: 100,
        tolerance: 0.01,
        unit: '$',
        hint: 'Value = CF₁ / (r − g).',
        solution: '$5 / (0.08 − 0.03) = $5 / 0.05 = $100.',
      },
    },
    {
      id: 'i3',
      title: 'Compounding and time',
      minutes: 12,
      summary: 'Returns on top of returns. Time in the market is the strongest tool a beginner has.',
      terms: [
        { term: 'Compounding', def: 'Earning returns on your past returns, so growth speeds up over time.' },
        { term: 'CAGR', def: 'Compound annual growth rate: the steady yearly rate that turns the start value into the end value.' },
        { term: 'Dollar-cost averaging (DCA)', def: 'Investing a fixed amount on a schedule, regardless of price.' },
        { term: 'Rule of 72', def: 'Rough shortcut: years to double ≈ 72 / annual return in %.' },
        { term: 'Inflation', def: 'Prices rising over time, so each dollar buys less. Real return = return minus inflation (roughly).' },
        { term: 'Sequence risk', def: 'The danger that big losses happen at a bad time, like right before you need the money.' },
      ],
      body: `
<p>If you earn 7% a year, $10,000 becomes $10,700 after a year. In year two you earn 7% on $10,700, not on $10,000. That is <b>compounding</b>. Over 30 years, $10,000 at 7% grows to about $76,000, and most of that is "return on return".</p>
<h3>Rule of 72</h3>
<p>At 6% a year, money doubles in about 72 / 6 = 12 years. At 9%, about 8 years.</p>
<h3>Starting early beats starting big</h3>
<p>Someone who invests $200 a month from age 22 to 32 and then stops can end up with more at 65 than someone who invests $200 a month from 32 to 65, at the same return, because the early money compounds longer. (Try it in the lab.)</p>
<h3>Dollar-cost averaging</h3>
<p>Investing a fixed amount every month buys more shares when prices are low and fewer when they are high. It does not guarantee a profit, but it builds a habit and removes the impossible job of timing the market.</p>
<h3>Returns are not smooth</h3>
<p>Real markets do not go up 7% every year. Some years are +25%, others −30%. The average can be the same while your experience is very different. That is why Level 5 and the Monte Carlo simulator look at the whole range of outcomes, and why money you need soon should not be in stocks.</p>`,
      lab: { id: 'compoundLab', title: 'Compounding and monthly investing', intro: 'Choose a starting amount, a monthly contribution, a return and a time span. See contributions vs. growth.' },
      quiz: [
        { q: 'Using the Rule of 72, at 8% per year money doubles in about…', choices: ['4 years', '9 years', '12 years', '72 years'], answer: 1, explain: '72 / 8 = 9.' },
        { q: '$1,000 at 10% per year for 2 years, compounded yearly, becomes…', choices: ['$1,200', '$1,210', '$1,100', '$1,020'], answer: 1, explain: '1,000 × 1.1² = 1,210.' },
        { q: 'Dollar-cost averaging means…', choices: ['Buying only when prices fall', 'Investing a fixed amount on a regular schedule', 'Selling a little every day', 'Averaging analyst targets'], answer: 1, explain: 'Fixed amount, fixed schedule.' },
        { q: 'Nominal return 7%, inflation 3%. Approximate real return?', choices: ['10%', '7%', '4%', '3%'], answer: 2, explain: 'Real ≈ nominal − inflation.' },
        { q: 'Which matters MORE for a beginner\'s final wealth over 40 years?', choices: ['Picking the best stock each year', 'Starting early and staying invested at low cost', 'Day trading', 'Timing the market top'], answer: 1, explain: 'Time and low costs are reliable; picking and timing are not.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'What does $5,000 grow to after 20 years at 6% per year, compounded yearly? (nearest dollar)',
        answer: 5000 * 1.06 ** 20,
        tolerance: 2,
        unit: '$',
        hint: '5,000 × 1.06^20',
        solution: '5,000 × 1.06^20 ≈ $16,036.',
      },
    },
    {
      id: 'i4',
      title: 'Diversification and correlation',
      minutes: 18,
      summary: 'Mixing investments that do not move together lowers risk without giving up as much return. It is the closest thing to a free lunch.',
      terms: [
        { term: 'Volatility (σ)', def: 'How much returns swing around their average, measured by standard deviation.' },
        { term: 'Correlation (ρ)', def: 'From −1 to +1: how much two investments move together. +1 = in lockstep, 0 = unrelated, −1 = opposite.' },
        { term: 'Portfolio', def: 'All your investments together.' },
        { term: 'Systematic risk', def: 'Market-wide risk that diversification cannot remove (recessions, crashes).' },
        { term: 'Idiosyncratic risk', def: 'Risk specific to one company (a failed product, fraud). Diversification removes most of it.' },
        { term: 'Asset allocation', def: 'How you split money between types of assets, such as stocks, bonds and cash.' },
      ],
      body: `
<p>You know this from linear algebra and statistics. For two assets with weights <span class="math">w₁, w₂</span>, volatilities <span class="math">σ₁, σ₂</span> and correlation <span class="math">ρ</span>:</p>
<p class="math center">σ<sub>p</sub>² = w₁²σ₁² + w₂²σ₂² + 2w₁w₂ρσ₁σ₂</p>
<p>The expected return is just the weighted average, but the risk is <b>less</b> than the weighted average whenever <span class="math">ρ &lt; 1</span>. That gap is the benefit of diversification.</p>
<h3>Two kinds of risk</h3>
<p><b>Idiosyncratic</b> risk (one company's bad news) mostly cancels out across many stocks. <b>Systematic</b> risk (the whole market falling) does not. With 20 to 30 stocks from different industries you remove much of the single-company risk; an index fund with hundreds of stocks removes even more.</p>
<h3>Correlations change in a crisis</h3>
<p>In crashes, many stocks fall together and correlations jump toward 1, just when you want diversification most. Different asset classes (like high-quality bonds and cash) have historically helped more in crashes than more stocks did, but no relationship is guaranteed.</p>
<div class="callout">Owning 5 tech stocks is not diversified; they share the same risks. Diversification is about owning things that react differently.</div>`,
      lab: { id: 'diversifyLab', title: 'Two-asset portfolio and correlation', intro: 'Set two assets\' return and volatility, and their correlation. Drag the weight and watch the risk curve bend.' },
      quiz: [
        { q: 'Two assets each have 20% volatility and correlation +1. A 50/50 portfolio has volatility…', choices: ['0%', '10%', '14%', '20%'], answer: 3, explain: 'Perfect correlation gives no diversification benefit.' },
        { q: 'Same assets but correlation 0. 50/50 volatility is about…', choices: ['20%', '14.1%', '10%', '0%'], answer: 1, explain: '√(0.25×0.04 + 0.25×0.04) = √0.02 ≈ 14.1%.' },
        { q: 'Which risk can diversification across many stocks NOT remove?', choices: ['A CEO scandal at one company', 'A market-wide recession', 'One factory fire', 'One failed product'], answer: 1, explain: 'Systematic risk remains.' },
        { q: 'During market crashes, correlations between stocks tend to…', choices: ['Fall to −1', 'Rise', 'Stay exactly the same', 'Disappear'], answer: 1, explain: 'Things tend to fall together in panics.' },
        { q: 'Which portfolio is MOST diversified?', choices: ['5 chip makers', 'A total-market index fund', 'One large tech stock', '3 airline stocks'], answer: 1, explain: 'Hundreds of companies across industries.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Asset A: σ = 30%. Asset B: σ = 10%. Correlation 0. Portfolio 25% A and 75% B. What is the portfolio volatility, in percent? (2 decimals)',
        answer: 100 * Math.sqrt(0.25 ** 2 * 0.09 + 0.75 ** 2 * 0.01),
        tolerance: 0.02,
        unit: '%',
        hint: 'σp² = w₁²σ₁² + w₂²σ₂² (the cross term is 0 when ρ = 0).',
        solution: 'σp² = 0.0625×0.09 + 0.5625×0.01 = 0.005625 + 0.005625 = 0.01125. σp ≈ 10.61%, barely above B alone even with 25% in a much riskier asset.',
      },
    },
    {
      id: 'i5',
      title: 'Building and rebalancing a portfolio',
      minutes: 15,
      summary: 'Pick an allocation you can stick with through a crash, keep costs low, and rebalance on a schedule.',
      terms: [
        { term: 'Rebalancing', def: 'Selling what grew and buying what shrank to return to your target mix.' },
        { term: 'Risk tolerance', def: 'How much loss you can handle, financially and emotionally, without selling in panic.' },
        { term: 'Time horizon', def: 'How long until you need the money.' },
        { term: 'Emergency fund', def: 'Cash for unexpected expenses, kept outside the stock market.' },
        { term: 'Bond', def: 'A loan to a government or company that pays interest. Usually less volatile than stocks.' },
        { term: 'Drawdown', def: 'A fall from a previous peak, in percent.' },
      ],
      body: `
<h3>Before investing</h3>
<ol><li>Pay off high-interest debt (credit cards). A guaranteed 25% "return" from paying it off beats the stock market.</li><li>Build an <b>emergency fund</b> in cash.</li><li>Money needed within a few years should not be in stocks.</li></ol>
<h3>Choosing an allocation</h3>
<p>The biggest decision is the split between stocks (higher expected return, bigger drops) and safer assets like bonds and cash. A long <b>time horizon</b> can handle more stock. But the real limit is behavior: a 50% <b>drawdown</b> has happened to broad US stocks more than once (2000 to 2002 and 2007 to 2009). Choose a mix you would not sell in panic.</p>
<h3>Rebalancing</h3>
<p>If you target 80% stocks and 20% bonds and stocks have a great year, you may drift to 88/12, which is riskier than you planned. <b>Rebalancing</b> (once a year, or when off by 5 percentage points) sells some of the winner and buys the laggard. It is a disciplined "buy low, sell high" and keeps risk where you chose it. In a taxable account, rebalancing with new contributions avoids selling and taxes.</p>
<h3>A simple, common approach</h3>
<p>Many long-term investors hold a few broad, low-cost index funds (for example a total US stock fund, a total international stock fund, and a bond fund), add money every month, and rebalance once a year. This is not advice for you specifically; it is a description of a widely used, low-cost approach.</p>`,
      lab: { id: 'rebalanceLab', title: 'Rebalancing simulator', intro: 'A stock/bond portfolio over 20 simulated years. Compare never rebalancing with yearly rebalancing.' },
      quiz: [
        { q: 'What should usually come BEFORE investing in stocks?', choices: ['Buying options', 'An emergency fund and paying off high-interest debt', 'Opening a margin account', 'Picking 5 hot stocks'], answer: 1, explain: 'Secure the basics first.' },
        { q: 'Your 80/20 portfolio drifted to 88/12 after a stock rally. Rebalancing means…', choices: ['Buying more stocks', 'Selling some stocks and buying bonds', 'Doing nothing', 'Selling everything'], answer: 1, explain: 'Return to the target mix.' },
        { q: 'Why might someone choose LESS stock than their horizon allows?', choices: ['Stocks always lose', 'They might panic and sell during a big drop', 'Bonds always win', 'Taxes forbid it'], answer: 1, explain: 'An allocation you abandon in a crash is worse than a calmer one you keep.' },
        { q: 'Money you need for tuition in 1 year should be…', choices: ['In a single growth stock', 'In stable, low-risk assets like cash', 'Leveraged ETFs', 'Crypto'], answer: 1, explain: 'Short horizons cannot wait out a crash.' },
        { q: 'A tax-friendly way to rebalance in a taxable account is…', choices: ['Sell winners daily', 'Direct new contributions to the underweight asset', 'Never rebalance', 'Use margin'], answer: 1, explain: 'No sale means no realized gain.' },
      ],
      challenge: {
        kind: 'task',
        prompt: 'In Paper Trading, hold a diversified portfolio: at least 3 different symbols at the same time, with no single position over 50% of your total equity.',
        check: 'trader_diversified',
        link: '#/trade',
        linkLabel: 'Open Paper Trading',
        hint: 'The ETF (SIMX) plus two stocks works. Check the position weights in the Positions tab.',
        solution: 'Diversification across holdings reduces single-company risk, as you saw in the correlation lab.',
      },
      sources: [{ label: 'Investor.gov: Asset allocation', url: 'https://www.investor.gov/introduction-investing/getting-started/asset-allocation' }],
    },
  ],
};
