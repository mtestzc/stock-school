import type { Level } from './types';

export const level1: Level = {
  id: 'foundations',
  num: 1,
  title: 'Foundations',
  tagline: 'What a stock is, where it trades, and the tools you use to buy it.',
  color: '#4f8cff',
  lessons: [
    {
      id: 'f1',
      title: 'What is a stock?',
      minutes: 12,
      summary: 'A share is a tiny slice of ownership in a company. Its price is what buyers and sellers agree it is worth today.',
      terms: [
        { term: 'Stock / share', def: 'A unit of ownership in a company. Owning 1 share of a company with 1,000 shares means you own 0.1% of it.' },
        { term: 'Shareholder', def: 'Anyone who owns at least one share.' },
        { term: 'Market capitalization (market cap)', def: 'Share price × number of shares. The price the market is putting on the whole company.' },
        { term: 'Shares outstanding', def: 'The total number of shares the company has issued and that investors hold.' },
        { term: 'Dividend', def: 'Cash a company chooses to pay its shareholders, usually from profits. Not guaranteed.' },
        { term: 'Earnings per share (EPS)', def: 'Company profit divided by shares outstanding. Your "slice" of the profit per share.' },
        { term: 'IPO', def: 'Initial public offering: the first time a company sells shares to the public.' },
      ],
      body: `
<p>A company needs money to grow. One way to get it is to sell pieces of the company to investors. Each piece is a <b>share</b> (also called a <b>stock</b>). If you own shares, you own part of the business: a claim on its future profits, and usually a vote on some decisions.</p>
<h3>Why would a share be worth anything?</h3>
<p>A share is valuable because the company may earn money for years to come. Profits can be paid out to owners as <b>dividends</b>, or reinvested to make the company bigger (which should make each share worth more later). The price of a share is a crowd's guess about the value of all those future profits.</p>
<div class="callout">Think of a pizza cut into 1,000,000 slices. If you own 1,000 slices, you own 0.1% of the pizza. If the pizza gets bigger (the company grows), your slices get bigger too, even though you still own 0.1%.</div>
<h3>Market cap: the price of the whole company</h3>
<p><span class="math">market cap = share price × shares outstanding</span>. A $50 stock is not "cheaper" than a $500 stock. What matters is the price compared to what you own. A $50 stock with 10 billion shares (market cap $500B) is a far bigger company than a $500 stock with 100 million shares ($50B).</p>
<h3>Primary vs. secondary market</h3>
<p>When a company first sells shares to the public, that is an <b>IPO</b>, and the company receives the money. After that, almost all trading is between investors, on the <b>secondary market</b>. When you buy a share of a big company today, you are buying it from another investor, not from the company.</p>
<h3>What owning a stock does and does not mean</h3>
<ul>
<li><b>Limited liability:</b> the most you can lose on a plain stock purchase is what you paid. If the company goes bankrupt, your shares can go to $0, but you do not owe its debts.</li>
<li><b>Last in line:</b> if a company fails, lenders get paid before shareholders. Shareholders often get nothing.</li>
<li><b>No promise of return:</b> prices go down as well as up, sometimes for years.</li>
</ul>
<div class="callout warn"><b>Honesty note:</b> nobody can reliably predict where a stock's price will go next. This course teaches you how markets work and how to manage risk, not a secret way to win.</div>`,
      lab: { id: 'ownership', title: 'Ownership calculator', intro: 'Change the company size and your holding to see your share of the company, its value, and its profits.' },
      quiz: [
        { q: 'You own 500 shares of a company that has 1,000,000 shares outstanding. What fraction of the company do you own?', choices: ['5%', '0.5%', '0.05%', '50%'], answer: 2, explain: '500 / 1,000,000 = 0.0005 = 0.05%.' },
        { q: 'Stock A costs $20 per share, stock B costs $400 per share. Which statement is TRUE?', choices: ['A is a cheaper company than B', 'B is a bigger company than A', 'You cannot compare company size from share price alone', 'A will grow faster because it is cheap'], answer: 2, explain: 'Company size is market cap = price × shares outstanding. You need the share count too.' },
        { q: 'When you buy a share of a large public company through a broker today, who usually receives your money?', choices: ['The company', 'Another investor who sold the share', 'The government', 'The stock exchange keeps it'], answer: 1, explain: 'After the IPO, trading happens on the secondary market between investors.' },
        { q: 'A company goes bankrupt. What is the most a plain shareholder can lose?', choices: ['Nothing, stocks are insured', 'The amount they paid for the shares', 'Twice what they paid', 'Unlimited: they must pay the company\'s debts'], answer: 1, explain: 'Limited liability: your loss is capped at what you invested. (Borrowing to buy, or short selling, changes this. See Level 6.)' },
        { q: 'What is a dividend?', choices: ['A guaranteed yearly interest payment', 'A cash payment a company may choose to make to shareholders', 'A fee you pay to own a stock', 'The difference between buy and sell price'], answer: 1, explain: 'Dividends are optional payouts, usually from profits. Companies can cut or stop them.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A company has 250,000,000 shares outstanding and its share price is $36. What is its market cap, in billions of dollars?',
        answer: 9,
        tolerance: 0.01,
        unit: 'billion $',
        hint: 'Market cap = price × shares. Then divide by 1,000,000,000.',
        solution: '$36 × 250,000,000 = $9,000,000,000 = $9 billion.',
      },
      sources: [{ label: 'Investor.gov: Stocks', url: 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks' }],
    },
    {
      id: 'f2',
      title: 'Exchanges and how a price is set',
      minutes: 14,
      summary: 'Exchanges are marketplaces that match buyers and sellers. The price is simply where the last trade happened.',
      terms: [
        { term: 'Stock exchange', def: 'A regulated marketplace where buy and sell orders meet, such as the NYSE or Nasdaq.' },
        { term: 'Ticker symbol', def: 'A short code for a stock, like a nickname, used to look it up and trade it.' },
        { term: 'Bid', def: 'The highest price a buyer is currently willing to pay.' },
        { term: 'Ask (offer)', def: 'The lowest price a seller is currently willing to accept.' },
        { term: 'Market maker', def: 'A firm that constantly offers to both buy and sell, earning the small gap between the two prices.' },
        { term: 'Liquidity', def: 'How easily you can buy or sell without moving the price. Lots of buyers and sellers = liquid.' },
        { term: 'Volume', def: 'How many shares traded in a period, such as one day.' },
        { term: 'Trading session', def: 'The hours an exchange is open. NYSE core session: 9:30 a.m. to 4:00 p.m. Eastern Time.' },
      ],
      body: `
<p>An <b>exchange</b> is a marketplace with rules. Buyers send orders saying "I will pay up to X", sellers send orders saying "I will sell at Y or more", and a computer called a <b>matching engine</b> pairs them. In the US the best-known exchanges are the New York Stock Exchange (NYSE) and Nasdaq, but there are many others, plus private venues. They are all connected and regulated by the SEC.</p>
<h3>The price is the last trade</h3>
<p>There is no "official" price set by anyone. The number you see on a screen is usually the price of the most recent trade. At any moment there are two other important numbers:</p>
<ul><li>the <b>bid</b>: the best price someone will pay right now,</li><li>the <b>ask</b>: the best price someone will sell for right now.</li></ul>
<p>A trade happens when a buyer agrees to pay the ask, or a seller agrees to accept the bid.</p>
<h3>Supply and demand</h3>
<p>If more people want to buy than sell at the current price, buyers must offer more, and the price rises. If sellers are more eager, the price falls. News moves prices because it changes how much people think the company will earn.</p>
<h3>Market makers and liquidity</h3>
<p><b>Market makers</b> are firms that always post both a bid and an ask. They make money on the small gap, and in return you can almost always trade instantly. A stock with many buyers, sellers and market makers is <b>liquid</b>: you can trade a lot without pushing the price much.</p>
<h3>When markets are open</h3>
<p>The NYSE core trading session runs from <b>9:30 a.m. to 4:00 p.m. Eastern Time</b> on business days, and some NYSE markets also offer early, late and overnight sessions. Fewer people trade outside core hours, so prices can jump more and gaps between bid and ask are wider. Hours change over time, so check the exchange's own page.</p>`,
      lab: { id: 'auction', title: 'Run an auction', intro: 'Buyers and sellers each have a price limit. Move the price and see how many shares can trade. The price that trades the most is where the market "clears".' },
      quiz: [
        { q: 'What is the "bid"?', choices: ['The lowest price a seller will accept', 'The highest price a buyer will pay right now', 'The price of the last trade', 'The price the company sets'], answer: 1, explain: 'Bid = best buying price. Ask = best selling price.' },
        { q: 'Who sets the price of a stock on an exchange?', choices: ['The exchange', 'The SEC', 'The company CEO', 'Buyers and sellers through their trades'], answer: 3, explain: 'Prices come from trades between buyers and sellers. Nobody sets them.' },
        { q: 'Many more investors suddenly want to buy than sell. What is most likely?', choices: ['The price rises', 'The price falls', 'The exchange closes', 'Nothing changes'], answer: 0, explain: 'Excess demand pushes buyers to pay higher asks.' },
        { q: 'What does a market maker do?', choices: ['Decides which companies can list', 'Continuously offers to buy and sell, earning the gap', 'Guarantees you a profit', 'Audits companies'], answer: 1, explain: 'Market makers provide liquidity and earn the bid/ask spread.' },
        { q: 'What are NYSE core trading hours?', choices: ['24 hours a day', '8 a.m. to 8 p.m. ET', '9:30 a.m. to 4:00 p.m. ET', '10 a.m. to 3 p.m. ET'], answer: 2, explain: 'Core session is 9:30 to 4:00 ET. Extended sessions exist with thinner trading.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'Buyers want: 100 shares at up to $10.30, 200 at up to $10.20, 300 at up to $10.10. Sellers offer: 150 shares at $10.00 or more, 150 at $10.10 or more, 300 at $10.25 or more. At a single price of $10.10, how many shares can trade?',
        answer: 300,
        tolerance: 0,
        unit: 'shares',
        hint: 'At $10.10, count buyers willing to pay at least $10.10 and sellers willing to accept $10.10 or less. Trades = the smaller number.',
        solution: 'Buyers at ≥ $10.10: 100 + 200 + 300 = 600. Sellers at ≤ $10.10: 150 + 150 = 300. Only 300 can trade (the smaller side).',
      },
      sources: [
        { label: 'NYSE holidays and trading hours', url: 'https://www.nyse.com/markets/hours-calendars' },
        { label: 'Investor.gov: How stock markets work', url: 'https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work' },
      ],
    },
    {
      id: 'f3',
      title: 'Indexes: measuring "the market"',
      minutes: 12,
      summary: 'An index is a scoreboard that tracks a basket of stocks. How it is weighted changes what it tells you.',
      terms: [
        { term: 'Index', def: 'A number that tracks the combined price of a chosen group of stocks, like a scoreboard for a market.' },
        { term: 'S&P 500', def: 'An index of about 500 large US companies, weighted by market cap.' },
        { term: 'Dow Jones Industrial Average', def: 'An index of 30 large US companies, weighted by share price.' },
        { term: 'Cap-weighted', def: 'Bigger companies (by market cap) count more in the index.' },
        { term: 'Price-weighted', def: 'Stocks with higher share prices count more, regardless of company size.' },
        { term: 'Benchmark', def: 'A standard you compare your results against, often an index.' },
      ],
      body: `
<p>When the news says "the market went up 1% today", they usually mean an <b>index</b> went up 1%. An index tracks a basket of stocks with one number, so you can see the general direction.</p>
<h3>Two ways to weight an index</h3>
<p><b>Cap-weighted</b> (like the S&P 500): each company counts in proportion to its market cap. If a company makes up 7% of the total value, a 10% move in it moves the index about 0.7%.</p>
<p><b>Price-weighted</b> (like the Dow): add up the share prices and divide by a number called the divisor. A $500 stock moves the index ten times more than a $50 stock for the same percentage move, even if the $50 company is bigger. Most finance professionals prefer cap weighting, but the Dow is old and famous.</p>
<h3>Why indexes matter to you</h3>
<ul>
<li>They are the <b>benchmark</b>. If your stock picks earned 8% while the index earned 12%, you would have done better buying the index.</li>
<li>Most professional fund managers fail to beat their benchmark index over long periods after fees, which is a big reason index funds became popular.</li>
<li>You cannot buy an index directly, but you can buy a fund that copies it (next lesson).</li>
</ul>
<div class="callout">An index going up does not mean every stock went up. A few giant companies can carry a cap-weighted index while most stocks fall.</div>`,
      lab: { id: 'indexBuilder', title: 'Build an index two ways', intro: 'Three fictional companies. Change one price and compare how a price-weighted and a cap-weighted index react.' },
      quiz: [
        { q: 'In a cap-weighted index, which company has the most influence?', choices: ['The one with the highest share price', 'The one with the largest market cap', 'The oldest one', 'All have equal influence'], answer: 1, explain: 'Cap weighting = influence proportional to market cap.' },
        { q: 'The Dow Jones Industrial Average is…', choices: ['Cap-weighted, 500 stocks', 'Price-weighted, 30 stocks', 'Equal-weighted, 100 stocks', 'An index of bonds'], answer: 1, explain: 'The Dow is a price-weighted index of 30 large US companies.' },
        { q: 'A price-weighted index holds a $300 stock and a $30 stock. Both rise 10%. Which adds more points to the index?', choices: ['The $30 stock', 'The $300 stock', 'Same', 'Depends on market cap'], answer: 1, explain: 'In price weighting, a $30 move on the $300 stock outweighs the $3 move on the $30 stock.' },
        { q: 'What is a benchmark?', choices: ['A broker fee', 'A standard to compare your results against', 'A type of stock order', 'A guaranteed return'], answer: 1, explain: 'Usually a relevant index.' },
        { q: 'The S&P 500 rose 1% today. What must be true?', choices: ['All 500 stocks rose', 'Most stocks rose', 'The cap-weighted total value rose about 1%', 'The Dow also rose 1%'], answer: 2, explain: 'A few large companies can drive the index even if most stocks fell.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'A price-weighted index has 3 stocks priced $10, $50 and $140 and a divisor of 3. The $10 stock doubles to $20; the others do not move. What is the new index value?',
        answer: 70,
        tolerance: 0.01,
        hint: 'Index = (sum of prices) / divisor.',
        solution: 'Before: (10 + 50 + 140) / 3 = 66.67. After: (20 + 50 + 140) / 3 = 70. A 100% move in the cheap stock only moved the index 5%.',
      },
      sources: [{ label: 'S&P Dow Jones Indices: S&P 500', url: 'https://www.spglobal.com/spdji/en/indices/equity/sp-500/' }],
    },
    {
      id: 'f4',
      title: 'Funds and ETFs',
      minutes: 13,
      summary: 'A fund lets you buy hundreds of stocks in one purchase. Fees look tiny but compound for decades.',
      terms: [
        { term: 'Mutual fund', def: 'A pooled investment that buys many securities. Bought and sold once a day at the closing value.' },
        { term: 'ETF (exchange-traded fund)', def: 'A fund that trades on an exchange like a stock, all day long.' },
        { term: 'Index fund', def: 'A fund that simply copies an index instead of picking stocks.' },
        { term: 'Expense ratio', def: 'The yearly fee a fund charges, as a percent of your money. 0.10% = $10 per year per $10,000.' },
        { term: 'NAV (net asset value)', def: 'The value of everything a fund owns, per share of the fund.' },
        { term: 'Diversification', def: 'Spreading money across many investments so one failure does not sink you.' },
      ],
      body: `
<p>Buying 500 different stocks yourself would be expensive and tedious. A <b>fund</b> pools money from many investors and buys the whole basket for you.</p>
<h3>ETFs vs. mutual funds</h3>
<table class="t"><tr><th></th><th>ETF</th><th>Mutual fund</th></tr>
<tr><td>How you trade</td><td>On an exchange, any time markets are open, like a stock</td><td>Directly with the fund, once a day at the closing NAV</td></tr>
<tr><td>Price you get</td><td>Market price (bid/ask), usually very close to NAV</td><td>Exactly the end-of-day NAV</td></tr>
<tr><td>Typical minimum</td><td>One share (or a fraction at some brokers)</td><td>Often a set dollar minimum</td></tr></table>
<h3>Index funds</h3>
<p>An <b>index fund</b> copies an index instead of trying to pick winners. That makes it cheap to run and gives you the market's return minus a small fee. Because most active managers trail their index after fees over long periods, low-cost index funds are the default starting point for many long-term investors.</p>
<h3>The fee that compounds</h3>
<p>The <b>expense ratio</b> is charged every year on all your money. The difference between 0.05% and 1% sounds small, but over 30 years it can eat a large part of your final balance, because the fees also stop that money from growing. Try it in the lab.</p>
<div class="callout warn">Not every ETF is a simple index fund. Some use borrowed money (leveraged ETFs) or complex derivatives and can lose value quickly even if the underlying index goes nowhere. Read what a fund holds before buying it.</div>`,
      lab: { id: 'feeDrag', title: 'Fee drag over time', intro: 'Two funds earn the same market return. One charges more. Watch the gap grow.' },
      quiz: [
        { q: 'What is the main advantage of an index fund?', choices: ['It always beats the market', 'Low cost and instant diversification', 'It never loses money', 'It pays guaranteed dividends'], answer: 1, explain: 'It gives you the market return minus a small fee, across many stocks.' },
        { q: 'How is an ETF traded?', choices: ['Once a day at NAV only', 'On an exchange throughout the trading day', 'Only through the fund company by mail', 'It cannot be sold'], answer: 1, explain: 'ETF = exchange-traded fund.' },
        { q: 'An expense ratio of 0.20% on $10,000 costs about how much per year?', choices: ['$2', '$20', '$200', '$2,000'], answer: 1, explain: '0.20% × $10,000 = $20.' },
        { q: 'Why do small fee differences matter over decades?', choices: ['They don\'t', 'Fees compound: money lost to fees also stops growing', 'Fees are refunded later', 'Higher fees mean better performance'], answer: 1, explain: 'Compounding works against you on fees.' },
        { q: 'Which is TRUE about leveraged ETFs?', choices: ['They are the same as index funds', 'They can lose value even if the index ends flat', 'They are risk-free', 'They have no fees'], answer: 1, explain: 'Daily rebalancing of leverage causes "volatility decay".' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'You invest $10,000 for 30 years. The market returns 7% per year before fees. Fund A charges 0.03%, fund B charges 1.00%. Using growth = (1 + 0.07 − fee)^30, how many dollars more does fund A end with? (round to the nearest $100)',
        answer: 10_000 * (1.0697 ** 30 - 1.06 ** 30),
        tolerance: 150,
        unit: '$',
        hint: 'Compute 10,000 × 1.0697^30 and 10,000 × 1.06^30, then subtract.',
        solution: 'A: 10,000 × 1.0697^30 ≈ $75,500. B: 10,000 × 1.06^30 ≈ $57,400. Difference ≈ $18,000, almost double the original investment, lost to a 0.97% yearly fee gap.',
      },
      sources: [
        { label: 'Investor.gov: Exchange-traded funds', url: 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/mutual-funds-and-exchange-traded-1' },
        { label: 'SEC: How fees and expenses affect your portfolio', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/updated' },
      ],
    },
    {
      id: 'f5',
      title: 'Brokers, accounts and settlement',
      minutes: 14,
      summary: 'A broker is the company that lets you place trades. Know the account types, protections, and when your trade really settles.',
      terms: [
        { term: 'Broker / brokerage', def: 'A licensed company that sends your orders to the market and holds your investments.' },
        { term: 'Cash account', def: 'An account where you can only buy with money you have. No borrowing.' },
        { term: 'Margin account', def: 'An account that lets you borrow from the broker to invest. Increases risk (Level 6).' },
        { term: 'Settlement', def: 'When the cash and shares officially change hands after a trade.' },
        { term: 'T+1', def: 'Trade date plus one business day: the standard US settlement time for stocks since May 28, 2024.' },
        { term: 'SIPC', def: 'Securities Investor Protection Corporation. Protects customers if a member broker fails, up to limits. It does NOT protect against investment losses.' },
        { term: 'Tax-advantaged account', def: 'An account like an IRA or 401(k) with special tax rules, usually for retirement.' },
      ],
      body: `
<p>You cannot walk into the NYSE and buy a share. You open an account with a <b>broker</b>, deposit money, and the broker sends your orders to the market.</p>
<h3>Account types</h3>
<ul>
<li><b>Cash account:</b> you buy only with money you have. Simplest and safest. The paper-trading simulator on this site works like a cash account.</li>
<li><b>Margin account:</b> the broker lends you money against your investments. Gains and losses get bigger, and you can lose more than you put in. Covered in Level 6.</li>
<li><b>Retirement accounts</b> (in the US, IRAs and 401(k)s): tax advantages in exchange for rules about when you can take money out.</li>
</ul>
<h3>Settlement: T+1</h3>
<p>When you click "buy", the trade happens in seconds, but the official exchange of cash and shares (<b>settlement</b>) takes longer. Since <b>May 28, 2024</b>, most US stock trades settle on <b>T+1</b>: one business day after the trade date. Sell on Monday, and the cash settles Tuesday. Sell on Friday, and it settles Monday.</p>
<h3>Protections and what they do not cover</h3>
<p>If a US broker that is a SIPC member fails, <b>SIPC</b> helps return customers' securities and cash up to limits. SIPC does <b>not</b> protect you from losing money because a stock went down. Use the free <b>FINRA BrokerCheck</b> tool to confirm a broker or advisor is registered before giving them money.</p>
<h3>Choosing a broker (when you are ready)</h3>
<ul><li>Is it registered (BrokerCheck) and a SIPC member?</li><li>What are the fees, including for transfers and account closing?</li><li>How does it route orders and make money (for example, payment for order flow)?</li><li>Does it push you toward frequent trading with alerts and game-like features?</li></ul>
<div class="callout">This website never connects to a real broker and never uses real money. Practice here first.</div>`,
      lab: { id: 'settlement', title: 'T+1 settlement calendar', intro: 'Pick a trade date and see when it settles. Weekends are skipped. (Market holidays are not modeled here.)' },
      quiz: [
        { q: 'Since May 28, 2024, most US stock trades settle…', choices: ['Instantly', 'T+1: one business day after the trade', 'T+3', 'At the end of the month'], answer: 1, explain: 'The SEC moved the standard settlement cycle from T+2 to T+1.' },
        { q: 'You sell shares on a Friday (no holiday). When does the trade settle?', choices: ['Friday', 'Saturday', 'Monday', 'Tuesday'], answer: 2, explain: 'One business day after Friday is Monday.' },
        { q: 'What does SIPC protect against?', choices: ['Your stock falling in price', 'A member broker failing and missing customer assets, up to limits', 'Bad advice', 'Inflation'], answer: 1, explain: 'SIPC does not cover investment losses.' },
        { q: 'Which account lets you borrow from the broker to buy stocks?', choices: ['Cash account', 'Margin account', 'Savings account', 'Checking account'], answer: 1, explain: 'Margin = borrowing. It magnifies gains and losses.' },
        { q: 'What free tool checks whether a broker or advisor is registered?', choices: ['FINRA BrokerCheck', 'A social media poll', 'The company\'s own website', 'A stock screener'], answer: 0, explain: 'brokercheck.finra.org' },
      ],
      challenge: {
        kind: 'choice',
        prompt: 'You sell shares on Thursday, December 10, 2026. Under T+1, on what day does the sale settle?',
        choices: ['Thursday, Dec 10', 'Friday, Dec 11', 'Monday, Dec 14', 'Tuesday, Dec 15'],
        answer: 1,
        hint: 'Add one business day.',
        solution: 'Thursday + 1 business day = Friday, December 11.',
      },
      sources: [
        { label: 'SEC: New T+1 settlement cycle', url: 'https://www.sec.gov/oiea/investor-alerts-and-bulletins/new-t1-settlement-cycle-what-investors-need-know-investor' },
        { label: 'SIPC: What SIPC protects', url: 'https://www.sipc.org/for-investors/what-sipc-protects' },
        { label: 'FINRA BrokerCheck', url: 'https://brokercheck.finra.org/' },
      ],
    },
  ],
};
