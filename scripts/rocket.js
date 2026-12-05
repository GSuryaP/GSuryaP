const fs = require("fs");

const USER = process.env.GH_USER || "GSuryaP";
const TOKEN = process.env.GITHUB_TOKEN;
const OUT = "assets/rocket-contrib.svg";

const QUERY = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{contributionCount weekday}}}}}}`;

const W = 680, H = 230, PADX = 16, Y0 = 14, ROWS = 7;
const T = 18, SWEEP = 8, FLIGHT_SPEED = 520;
const COLORS = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];
const n = (x, d = 3) => String(+x.toFixed(d));

(async () => {
    const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
    });
    const json = await res.json();
    if (!json.data || !json.data.user) throw new Error(JSON.stringify(json));
    const weeks = json.data.user.contributionsCollection.contributionCalendar.weeks;

    const COLS = weeks.length;
    const STEP = (W - 2 * PADX) / COLS;
    const G = Math.max(2, STEP * 0.22);
    const S = STEP - G;
    const RY = H - 34;
    const cx = (c) => PADX + c * STEP + S / 2;
    const cy = (r) => Y0 + r * STEP + S / 2;

    const max = Math.max(1, ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
    const targets = [];
    weeks.forEach((w, c) =>
        w.contributionDays.forEach((d) => {
            if (d.contributionCount > 0) {
                const lv = Math.min(4, Math.max(1, Math.ceil((4 * d.contributionCount) / max)));
                targets.push({ c, r: d.weekday, lv });
            }
        })
    );

    const o = [];
    o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
    o.push(`<defs><pattern id="g" width="${n(STEP)}" height="${n(STEP)}" patternUnits="userSpaceOnUse" x="${PADX}" y="${Y0}"><rect width="${n(S)}" height="${n(S)}" rx="3" fill="${COLORS[0]}"/></pattern></defs>`);
    o.push(`<rect width="${W}" height="${H}" fill="#0d1117"/>`);
    o.push(`<rect x="${PADX}" y="${Y0}" width="${n(COLS * STEP)}" height="${n(ROWS * STEP)}" fill="url(#g)"/>`);

    for (const { c, r, lv } of targets) {
        const frac = COLS > 1 ? c / (COLS - 1) : 0;
        const fwd = c % 2 === 0;
        const s = Math.max(0.1, fwd ? frac * SWEEP : SWEEP + (1 - frac) * SWEEP);
        const a = s + (RY - 20 - cy(r)) / FLIGHT_SPEED;
        const x = PADX + c * STEP, y = Y0 + r * STEP;

        o.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(S)}" height="${n(S)}" rx="3" fill="${COLORS[0]}"><animate attributeName="fill" calcMode="discrete" dur="${T}s" repeatCount="indefinite" values="${COLORS[0]};${COLORS[lv]};${COLORS[0]};${COLORS[0]}" keyTimes="0;${n(a / T, 5)};0.985;1"/></rect>`);
        o.push(`<circle cx="${n(cx(c))}" cy="-20" r="2.5" fill="#39d353"><animate attributeName="cy" dur="${T}s" repeatCount="indefinite" values="-20;-20;${RY - 20};${n(cy(r))};-20;-20" keyTimes="0;${n(s / T - 0.0001, 5)};${n(s / T, 5)};${n(a / T, 5)};${n(a / T + 0.0001, 5)};1"/></circle>`);
    }

    const xa = cx(0), xb = cx(COLS - 1);
    o.push(`<g><animateTransform attributeName="transform" type="translate" dur="${T}s" repeatCount="indefinite" values="${n(xa)} ${RY};${n(xb)} ${RY};${n(xa)} ${RY};${n(xa)} ${RY}" keyTimes="0;${n(SWEEP / T, 5)};${n((2 * SWEEP) / T, 5)};1"/>`);
    o.push(`<path d="M-4 10h8l-4 8z" fill="#e8863a"/><path d="M0-18Q9-2 7 10h-14Q-9-2 0-18z" fill="#2f7be0"/><path d="M-6 2l-9 12 9-4zM6 2l9 12-9-4z" fill="#1c58a8"/><circle cy="-3" r="3" fill="#bfe3ff"/></g>`);
    o.push(`</svg>`);

    fs.mkdirSync("assets", { recursive: true });
    fs.writeFileSync(OUT, o.join("\n"));
    console.log(`Wrote ${OUT}: ${targets.length} active days`);
})().catch((e) => { console.error(e); process.exit(1); });