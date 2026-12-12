import type { Level } from './types';

export const level6: Level = {
  id: 'safety',
  num: 6,
  title: 'Safety',
  tagline: 'Your own brain, scams, borrowed money, short selling and options: the ways people lose big.',
  color: '#ef4444',
  lessons: [
    {
      id: 's1',
      title: 'Trading psychology and biases',
      minutes: 14,
      summary: 'The biggest risk to your money is often your own behavior. Know the biases so you can build rules around them.',
      terms: [
        { term: 'Loss aversion', def: 'Losses feel about twice as painful as equal gains feel good.' },
        { term: 'Disposition effect', def: 'Selling winners too early and holding losers too long.' },
        { term: 'Overconfidence', def: 'Believing your skill or information is better than it is.' },
        { term: 'FOMO', def: 'Fear of missing out: buying because a price is rising fast and others are making money.' },
        { term: 'Confirmation bias', def: 'Seeking information that agrees with what you already believe.' },
        { term: 'Recency bias', def: 'Giving recent events too much weight.' },
        { term: 'Revenge trading', def: 'Trading bigger or more often to "win back" a loss.' },
      ],
      body: `
<p>Studies of individual investors repeatedly find that people who trade the most tend to earn the least, mostly due to costs and poorly timed decisions. Your brain evolved for many things; probabilistic decisions under uncertainty with money on the line is not one of them.</p>
<h3>The usual suspects</h3>
<ul>
<li><b>Loss aversion and the disposition effect:</b> you sell a winner to "lock it in" but keep a loser hoping to get back to even.</li>
<li><b>Overconfidence:</b> a few lucky trades feel like skill.</li>
<li><b>FOMO and herding:</b> buying after a huge run because everyone online is.</li>
<li><b>Recency bias:</b> after a crash, stocks feel dangerous (when prices are lower); after a boom, safe (when prices are higher).</li>
<li><b>Revenge trading:</b> after a loss, increasing size to win it back quickly.</li>
</ul>
<h3>Rules beat willpower</h3>
<ol><li>Write the plan (entry, stop, size, reason) <b>before</b> the trade. The paper trader's journal does this.</li><li>Fixed risk per trade, no exceptions.</li><li>A maximum daily or weekly loss, after which you stop.</li><li>Review your journal regularly: are you following your rules?</li><li>Automate long-term investing (monthly contributions) so you do not have to decide each time.</li></ol>`,
      lab: { id: 'biasLab', title: 'Loss aversion test', intro: 'Answer a few quick choices between sure things and gambles. See whether your choices are consistent, and what they reveal.' },
      quiz: [
        { q: 'Selling winners quickly but holding losers is called…', choices: ['The disposition effect', 'Diversification', 'Rebalancing', 'Momentum'], answer: 0, explain: 'Driven by loss aversion.' },
        { q: 'After three losing trades you double your size to win it back. This is…', choices: ['Position sizing', 'Revenge trading', 'Dollar-cost averaging', 'Hedging'], answer: 1, explain: 'A classic way small losses become big ones.' },
        { q: 'Which habit best protects against emotional decisions?', choices: ['Checking prices every minute', 'Writing a plan with exit and size before each trade', 'Following social media tips', 'Trading after big news'], answer: 1, explain: 'Pre-commitment.' },
        { q: 'Loss aversion says a $100 loss feels…', choices: ['Like a $100 gain', 'About twice as bad as a $100 gain feels good', 'Neutral', 'Good'], answer: 1, explain: 'Roughly 2:1 in many experiments.' },
        { q: 'A stock is up 300% this month and everyone is talking about it. The urge to buy now is most likely…', choices: ['Careful analysis', 'FOMO', 'Diversification', 'Rebalancing'], answer: 1, explain: 'Fear of missing out.' },
      ],
      challenge: {
        kind: 'task',
        prompt: 'In Paper Trading, write a REVIEW entry in your journal about a closed trade: what was the plan, what happened, and what you learned.',
        check: 'journal_review',
        link: '#/trade',
        linkLabel: 'Open Paper Trading',
        hint: 'Open the Journal tab and choose "Review" as the entry type.',
        solution: 'Reviewing trades turns outcomes into lessons and exposes biases you did not notice in the moment.',
      },
    },
    {
      id: 's2',
      title: 'Scams and fraud',
      minutes: 14,
      summary: 'Guaranteed returns, urgency, secrecy and pressure to move money are the red flags. Verify before you trust.',
      terms: [
        { term: 'Pump and dump', def: 'Fraudsters hype a small stock to push its price up, then sell their shares to the people they lured in.' },
        { term: 'Ponzi scheme', def: 'Paying "returns" to old investors with new investors\' money, until it collapses.' },
        { term: 'Affinity fraud', def: 'Scams that target members of a group (religious, ethnic, professional) using trust within the group.' },
        { term: 'Impostor scam', def: 'Pretending to be a real firm, regulator, or celebrity to steal money or information.' },
        { term: 'Pig butchering', def: 'A long-con scam that builds an online relationship, then steers the victim into a fake investment platform.' },
        { term: 'Guaranteed return', def: 'A promise of profit with no risk. In investing, this is almost always a red flag.' },
      ],
      body: `
<h3>Red flags (from the SEC and FINRA)</h3>
<ul>
<li><b>Guaranteed</b> high returns with little or no risk.</li>
<li><b>Urgency:</b> "act now", "only a few spots left".</li>
<li><b>Unregistered</b> sellers or products. Check with FINRA BrokerCheck and the SEC's Investor.gov search.</li>
<li><b>Unsolicited</b> tips by text, social media, group chats, or a new online "friend".</li>
<li>Requests to pay by <b>crypto, wire, gift cards</b>, or to move money to a platform you have never heard of.</li>
<li>Pressure to keep it <b>secret</b>, or excuses when you try to withdraw.</li>
<li>Impersonation: fake websites and apps that copy real brokers, fake "regulators" asking for fees to release your money.</li>
</ul>
<h3>Pump and dump today</h3>
<p>Small, thinly traded stocks are hyped in chat groups or social media. Early holders sell into the buying frenzy. The price collapses, often within days. If you learn about a "can't miss" small stock from a stranger online, you are probably the exit liquidity.</p>
<h3>Protect yourself</h3>
<ol><li>Verify registration before investing anything.</li><li>Type the website address yourself; do not click links in messages.</li><li>Never share passwords or one-time codes.</li><li>If you are told to pay a fee to withdraw your own money, it is a scam.</li><li>Report suspected fraud to the SEC (sec.gov/tcr) or FINRA.</li></ol>`,
      lab: { id: 'scamLab', title: 'Spot the red flags', intro: 'Read each message and decide whether it is legitimate or a likely scam. Then see the red flags explained.' },
      quiz: [
        { q: 'Which is the biggest red flag?', choices: ['A fund publishes its fees', '"Guaranteed 30% a month with zero risk"', 'A broker is SIPC member', 'An index fund with low costs'], answer: 1, explain: 'No legitimate investment guarantees high returns without risk.' },
        { q: 'A new online friend shows you huge profits on a platform and urges you to join. Most likely…', choices: ['A lucky break', 'A relationship investment scam', 'A regulated broker', 'A government program'], answer: 1, explain: 'Classic "pig butchering" pattern.' },
        { q: 'You are asked to pay a "tax" before you can withdraw your gains. You should…', choices: ['Pay it', 'Recognize it as a scam and stop sending money', 'Pay half', 'Borrow to pay'], answer: 1, explain: 'Real brokers do not hold your money hostage.' },
        { q: 'How can you check if a broker is registered?', choices: ['FINRA BrokerCheck', 'Their Instagram', 'A testimonial video', 'Their own app store review'], answer: 0, explain: 'Independent verification.' },
        { q: 'In a pump and dump, who usually loses?', choices: ['The promoters', 'Late buyers who believed the hype', 'The exchange', 'Nobody'], answer: 1, explain: 'Promoters sell to them.' },
      ],
      challenge: {
        kind: 'choice',
        prompt: 'A text says: "Hi, it\'s Jane from your broker\'s security team. Unusual activity detected. Reply with the 6-digit code we just sent to keep your account open." What should you do?',
        choices: ['Reply with the code quickly', 'Ignore the message and contact the broker using the number or app you already know', 'Forward it to friends', 'Click any link in it to check'],
        answer: 1,
        hint: 'Who should ever know your one-time codes?',
        solution: 'Never share one-time codes. Contact the firm through a channel you trust, not the message.',
      },
      sources: [
        { label: 'Investor.gov: Red flags of fraud', url: 'https://www.investor.gov/protect-your-investments/fraud/how-avoid-fraud/red-flags-investment-fraud-checklist' },
        { label: 'FINRA BrokerCheck', url: 'https://brokercheck.finra.org/' },
      ],
    },
    {
      id: 's3',
      title: 'Margin: borrowing to invest',
      minutes: 16,
      summary: 'Margin magnifies both gains and losses, charges interest, and can force you to sell at the worst time.',
      terms: [
        { term: 'Margin loan', def: 'Money borrowed from your broker, using your investments as collateral.' },
        { term: 'Leverage', def: 'Controlling more assets than your own money. 2× leverage = $2 of stock per $1 of your equity.' },
        { term: 'Initial margin', def: 'The share of a purchase you must pay with your own money. Federal Reserve Regulation T: 50% for most stocks.' },
        { term: 'Maintenance margin', def: 'Minimum equity you must keep as a percent of the position value. FINRA minimum 25%; brokers often require more.' },
        { term: 'Margin call', def: 'A demand to add cash or sell because your equity fell below the maintenance requirement.' },
        { term: 'Intraday margin', def: 'FINRA rules (effective June 4, 2026) requiring margin to be measured during the day, which replaced the old pattern-day-trader rules.' },
      ],
      body: `
<h3>How leverage magnifies</h3>
<p>You have $5,000 and borrow $5,000 to buy $10,000 of stock (2× leverage). If the stock rises 20%, you gain $2,000: +40% on your money. If it falls 20%, you lose $2,000: −40%. Plus you pay interest on the loan either way.</p>
<h3>Margin calls</h3>
<p>Your equity = position value − loan. If the stock falls to $6,500, your equity is $1,500, which is 23% of the position. Below a 25% maintenance requirement, the broker issues a <b>margin call</b>. If you do not add money, the broker can sell your shares, without asking, at whatever the price is. A temporary dip can lock in a permanent loss.</p>
<h3>You can lose more than you invested</h3>
<p>If a stock gaps down hard, your losses can exceed your equity, leaving you owing the broker money.</p>
<h3>Rule change in 2026: goodbye pattern-day-trader rule</h3>
<p>For years, margin accounts making 4 or more day trades in 5 business days were labeled "pattern day traders" and needed $25,000 in equity. FINRA replaced those rules with <b>intraday margin standards</b> (amendments to FINRA Rule 4210, approved by the SEC on April 14, 2026, effective <b>June 4, 2026</b>; firms may phase them in until October 20, 2027). Margin is now measured on intraday exposure instead of counting day trades. Your broker may still apply its own stricter rules.</p>
<div class="callout warn">For beginners, the simplest margin rule is: don't. Learn with a cash account first.</div>`,
      lab: { id: 'marginLab', title: 'Margin call calculator', intro: 'Set your cash, leverage and maintenance requirement. Drag the price and see equity, the margin call price and losses beyond your money.' },
      quiz: [
        { q: '2× leverage and the stock falls 15%. Your equity falls about…', choices: ['7.5%', '15%', '30%', '0%'], answer: 2, explain: '2 × 15% = 30% (before interest).' },
        { q: 'Reg T initial margin for most stocks is…', choices: ['10%', '25%', '50%', '100%'], answer: 2, explain: 'You must put up at least half.' },
        { q: 'What happens if you ignore a margin call?', choices: ['Nothing', 'The broker may sell your positions without asking', 'Your loan is forgiven', 'SIPC pays'], answer: 1, explain: 'Brokers can liquidate.' },
        { q: 'What replaced the $25,000 pattern-day-trader requirement in 2026?', choices: ['Nothing, it still applies', 'FINRA intraday margin standards', 'A $100,000 requirement', 'A ban on day trading'], answer: 1, explain: 'Effective June 4, 2026 (FINRA Regulatory Notice 26-10).' },
        { q: 'Can a margin investor lose more than they deposited?', choices: ['No, never', 'Yes, especially in a gap down', 'Only with options', 'Only in a cash account'], answer: 1, explain: 'Borrowed money must be repaid.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'You buy 200 shares at $50 with $5,000 of your own money and a $5,000 margin loan. Maintenance requirement is 25%. Below what share price do you get a margin call? (2 decimals)',
        answer: 5000 / (200 * 0.75),
        tolerance: 0.01,
        unit: '$',
        hint: 'Call when (200P − 5,000) / (200P) < 0.25. Solve for P.',
        solution: '200P − 5,000 = 0.25 × 200P → 150P = 5,000 → P ≈ $33.33.',
      },
      sources: [
        { label: 'FINRA Regulatory Notice 26-10: Intraday margin standards', url: 'https://www.finra.org/rules-guidance/notices/26-10' },
        { label: 'Investor.gov: Margin', url: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/margin-account' },
      ],
    },
    {
      id: 's4',
      title: 'Short selling',
      minutes: 14,
      summary: 'Shorting profits when a price falls, but losses have no ceiling and you pay to borrow.',
      terms: [
        { term: 'Short selling', def: 'Borrowing shares, selling them, and hoping to buy them back cheaper later to return them.' },
        { term: 'Cover', def: 'Buying back shares to close a short position.' },
        { term: 'Borrow fee', def: 'Interest paid to borrow shares to short. Can be very high for popular shorts.' },
        { term: 'Short squeeze', def: 'A rapid rise forcing short sellers to buy back, which pushes the price even higher.' },
        { term: 'Short interest', def: 'The number of shares currently sold short.' },
      ],
      body: `
<p>To <b>short</b>, you borrow shares from your broker, sell them now, and later buy them back (<b>cover</b>) to return them. If the price falls from $100 to $70, you keep $30 per share minus fees.</p>
<h3>The asymmetry</h3>
<table class="t"><tr><th></th><th>Buy (long)</th><th>Short</th></tr>
<tr><td>Best case</td><td>Unlimited gain</td><td>+100% (price goes to $0)</td></tr>
<tr><td>Worst case</td><td>−100% (price goes to $0)</td><td><b>Unlimited loss</b></td></tr></table>
<p>A stock can only fall to zero, but it can rise without limit.</p>
<h3>Other costs and risks</h3>
<ul><li>Shorting requires a margin account and is subject to margin calls.</li><li>You pay a <b>borrow fee</b>, and you owe any dividends paid while you are short.</li><li>The lender can recall the shares, forcing you to cover.</li><li>A <b>short squeeze</b>: rising prices force shorts to buy, which pushes prices up more.</li></ul>
<p>Short sellers can play a useful role (finding fraud, adding liquidity), but shorting is not a beginner tool. This site's paper trader does not allow shorting.</p>`,
      lab: { id: 'shortLab', title: 'Long vs. short payoff', intro: 'Compare profit and loss for a long and a short position as the price moves, including borrow fees over time.' },
      quiz: [
        { q: 'A short seller profits when the price…', choices: ['Rises', 'Falls', 'Stays exactly flat', 'Pays dividends'], answer: 1, explain: 'Sell high now, buy back lower.' },
        { q: 'Maximum loss on a short position is…', choices: ['The amount received', '100%', 'Unlimited', 'Zero'], answer: 2, explain: 'Price can rise without limit.' },
        { q: 'You shorted at $20; the stock is now $50. Loss per share (ignore fees)?', choices: ['$20', '$30', '$50', '$70'], answer: 1, explain: '$50 − $20 = $30.' },
        { q: 'A short squeeze happens when…', choices: ['Shorts are forced to buy, pushing price up further', 'The company buys back shares', 'Dividends are paid', 'Volume is low'], answer: 0, explain: 'Covering adds buying pressure.' },
        { q: 'While short, a dividend is paid. Who pays it to the lender?', choices: ['The company', 'You, the short seller', 'The exchange', 'Nobody'], answer: 1, explain: 'Short sellers owe the dividend.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'You short 100 shares at $40. You cover at $46. The borrow fee totaled $15. What is your profit or loss in dollars? (use a minus sign for a loss)',
        answer: -615,
        tolerance: 0.01,
        unit: '$',
        hint: '(sell price − buy price) × shares − fees.',
        solution: '(40 − 46) × 100 = −$600, minus $15 fee = −$615.',
      },
      sources: [{ label: 'Investor.gov: Short sales', url: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/short-sales' }],
    },
    {
      id: 's5',
      title: 'Options: an overview',
      minutes: 18,
      summary: 'Options are contracts with a right to buy or sell at a set price. Buyers can lose 100% fast; some sellers face unlimited risk.',
      terms: [
        { term: 'Option', def: 'A contract giving the right, but not the obligation, to buy or sell a stock at a set price by a set date.' },
        { term: 'Call option', def: 'The right to BUY at the strike price.' },
        { term: 'Put option', def: 'The right to SELL at the strike price.' },
        { term: 'Strike price', def: 'The price at which the option lets you buy or sell.' },
        { term: 'Expiration', def: 'The last date the option can be used. After that it is worthless.' },
        { term: 'Premium', def: 'The price you pay to buy an option.' },
        { term: 'Contract size', def: 'A standard US stock option covers 100 shares.' },
        { term: 'Time decay', def: 'Options lose value as expiration approaches, all else equal.' },
      ],
      body: `
<div class="callout warn">This is an overview only, so you understand what options are and why they are risky. Brokers require special approval to trade options. Read the official "Characteristics and Risks of Standardized Options" document from the OCC before ever trading them.</div>
<h3>Calls and puts</h3>
<p>A <b>call</b> with strike $100 lets you buy the stock at $100 until expiration. If the stock is at $120 at expiration, the call is worth $20 per share. If the stock is below $100, it expires worthless. A <b>put</b> is the mirror image: it gains when the stock falls below the strike.</p>
<p>US stock options usually cover <b>100 shares</b>. A premium quoted as $3.00 costs $300 per contract.</p>
<h3>Payoff at expiration (buyer)</h3>
<p class="math center">Call: max(S − K, 0) − premium   Put: max(K − S, 0) − premium</p>
<h3>Why beginners lose money with options</h3>
<ul><li><b>Time decay:</b> you can be right about direction and still lose if the move comes too late.</li><li><b>100% losses are common:</b> many options bought expire worthless.</li><li><b>Leverage:</b> small price moves create big percentage swings.</li><li><b>Selling options:</b> collects premium but can create large or (for uncovered calls) unlimited losses.</li></ul>
<h3>Legitimate uses</h3>
<p>Investors use puts as insurance on holdings, or covered calls to earn income on shares they own. These are still trade-offs, not free money.</p>`,
      lab: { id: 'optionsLab', title: 'Option payoff diagram', intro: 'Choose call or put, buy or sell, strike and premium. See profit and loss at expiration for every stock price.' },
      quiz: [
        { q: 'A call option gives the right to…', choices: ['Sell at the strike', 'Buy at the strike', 'Receive dividends', 'Vote'], answer: 1, explain: 'Call = buy.' },
        { q: 'You bought a $50 put for $2. At expiration the stock is $45. Profit per share?', choices: ['$5', '$3', '$2', '−$2'], answer: 1, explain: 'max(50 − 45, 0) − 2 = $3.' },
        { q: 'A premium of $1.50 on one standard US stock option contract costs…', choices: ['$1.50', '$15', '$150', '$1,500'], answer: 2, explain: '100 shares × $1.50.' },
        { q: 'You bought a call. The stock goes nowhere for months. What happens to your option?', choices: ['Gains value', 'Loses value from time decay', 'Stays the same', 'Converts to shares'], answer: 1, explain: 'Time decay erodes value.' },
        { q: 'Which position has potentially UNLIMITED loss?', choices: ['Buying a call', 'Buying a put', 'Selling an uncovered call', 'Buying the stock'], answer: 2, explain: 'The stock can rise without limit.' },
      ],
      challenge: {
        kind: 'numeric',
        prompt: 'You buy 1 call contract (100 shares) with strike $80 for a premium of $4.00. At expiration the stock is $90. What is your total profit in dollars?',
        answer: 600,
        tolerance: 0.01,
        unit: '$',
        hint: '(max(S − K, 0) − premium) × 100.',
        solution: '(90 − 80 − 4) × 100 = $600. If the stock had ended at $83, you would have lost $100 even though you were "right" about direction.',
      },
      sources: [
        { label: 'OCC: Characteristics and Risks of Standardized Options', url: 'https://www.theocc.com/company-information/documents-and-archives/options-disclosure-document' },
        { label: 'Investor.gov: Options', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-63' },
      ],
    },
  ],
};
