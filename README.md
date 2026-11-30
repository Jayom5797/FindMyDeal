<div align="center">

<img src="frontend/src/assets/brand/logo.png" alt="FindMyDeal" width="240" />

### Your voice-first AI procurement teammate for Indian small businesses

**You run your business. We find your deal.**

Built by **DeadCode Labs** for the **Scaler x Wispr Flow Hackathon**

<p>
<img src="https://img.shields.io/badge/Voice-Hindi%20·%20मराठी%20·%20English%20·%20Hinglish-00BAF2?style=for-the-badge" alt="Languages" />
</p>
<p>
<img src="https://img.shields.io/badge/AWS-Mumbai-FF9900?style=flat-square&logo=amazonwebservices&logoColor=white" alt="AWS Mumbai" />
<img src="https://img.shields.io/badge/Amazon%20Bedrock-Nova%20Pro-002970?style=flat-square" alt="Amazon Bedrock" />
<img src="https://img.shields.io/badge/Sarvam%20AI-Saaras%20v4-002970?style=flat-square" alt="Sarvam AI" />
<img src="https://img.shields.io/badge/WhatsApp-AI%20chat-25D366?style=flat-square&logo=whatsapp&logoColor=white" alt="WhatsApp" />
<img src="https://img.shields.io/badge/UPI-Paytm%20%2F%20any%20app-00BAF2?style=flat-square" alt="UPI" />
<img src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
<img src="https://img.shields.io/badge/tests-automated-0F6B3A?style=flat-square" alt="Automated tests" />
</p>

[**Run with Docker**](#-run-it-with-one-command) · [**How it works**](#-how-it-works) · [**See it in action**](#-see-it-in-action) · [**Why trust it**](#-why-buyers-can-trust-it) · [**Architecture**](#-architecture) · [**Team**](#-meet-the-developers) · [**For developers**](#-for-developers)

<br />

<img src="docs/brand/fmd-hero.png" alt="FindMyDeal on a laptop and a phone" width="100%" />

</div>

---

## 🐳 Run it with one command

You need [Docker](https://docs.docker.com/get-docker/) and nothing else. No account, no keys, no `.env` file.

```bash
git clone https://github.com/Jayom5797/FindMyDeal.git
cd FindMyDeal
docker compose up --build
```

Open **http://localhost:3000**. The purchases screen opens straight away (no sign-in in local mode). Data stays in memory and clears when the container stops.

Features that need an outside service show **"key not set"** with what to add, instead of failing. To switch one on, copy `.env.example` to `.env`, fill in what you have and run `docker compose up` again.

| Feature | Variables in `.env` | Without it |
|---|---|---|
| Understanding requests, quotes, bills (Amazon Bedrock) | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | "key not set" when you send a request |
| Spec and dealer web research (Tavily) | `TAVILY_API_KEY` | "key not set" |
| Voice requests in Indian languages (Sarvam) | `SARVAM_API_KEY` | The browser's own speech recognition is used |
| AI phone calls to dealers (OmniDimension) | `OMNIDIM_API_KEY`, `OMNIDIM_AGENT_ID` | "key not set" |
| Your own WhatsApp | Run `whatsapp-gateway/` and set `GATEWAY_SECRET` | The WhatsApp page says it is not configured |

Maps, dealer search on OpenStreetMap, GST and landed-cost maths, the agreement and the deal record need no key.

> Local mode has no sign-in. Run it on your own machine, not on a public server. The AWS deployment (Cognito sign-in, DynamoDB, S3) is described under [For developers](#-for-developers).
## 🧩 The problem

Imagine you run a welding shop. A housing society has just ordered **100 safety doors** from you. Now you need hundreds of hinges, handles and steel sections.

<table>
<tr>
<td width="33%" valign="top">

### 📞 Calls, one by one
You phone dealer after dealer between jobs, asking the same questions about stock, rate, GST, transport and delivery each time.

</td>
<td width="33%" valign="top">

### 🧾 Hidden costs
Some quotes include GST and some don't. Transport is "extra". The cheapest quote is often for the wrong grade or size.

</td>
<td width="33%" valign="top">

### 🤷 No record
Terms live in call memory and scattered chats. You pay an advance with nothing in writing.

</td>
</tr>
</table>

On a bulk order, a few rupees per piece can wipe out your margin.

## 💡 The solution

**FindMyDeal (FMD)** does the buying legwork. You say what you need in your own words, and FMD:

- 🔎 works out **which specifications matter** and confirms them with you
- 🏪 **finds dealers** on the map, on the web and in a merchant directory
- 💬 **collects quotes** with an **AI WhatsApp chat** and **AI phone calls**, and asks each dealer for their best price
- ⚖️ **compares the true landed cost**, including GST and freight
- 📞 checks that what a dealer **said on the call matches what they wrote**
- ✍️ closes the deal with an **e-agreement** the dealer accepts by OTP, plus a **UPI link** for the advance

> **You approve every step.** FMD never pays, signs or accepts an order on your behalf.

---

## 🔄 How it works

```mermaid
flowchart LR
    A["🎙️ 1. Request<br/>speak in your language"] --> B["🔎 2. Specifications<br/>researched, with sources"]
    B --> C["🏪 3. Dealers<br/>map · web · directory"]
    C --> D["💬 4. Quotes<br/>AI chat · AI calls"]
    D --> E["⚖️ 5. Compare & approve<br/>landed cost"]
    E --> F["✍️ 6. Agreement & payment<br/>OTP · UPI"]
    F --> G["🧾 7. Deal record<br/>tamper-evident"]

    classDef sky fill:#E6F8FE,stroke:#00BAF2,stroke-width:2px,color:#002970;
    classDef navy fill:#002970,stroke:#002970,color:#ffffff;
    class A,C,E,G navy;
    class B,D,F sky;
```

| | Step | What happens |
|:-:|---|---|
| 🎙️ | **1. Request** | Tap the mic and speak: *"Mujhe 100 safety doors ke liye hinges aur handles bulk mein chahiye."* |
| 🔎 | **2. Specifications** | FMD researches what defines each item (size, material, type, HSN) and asks only what it can't confirm. Upload an old bill or a photo and it reads the values for you to check. |
| 🏪 | **3. Dealers** | Nearby shops on the map, dealers found on the web (each number links to its source page), the merchant directory, or dealers you know. Each number is checked on WhatsApp. Set your target and walk-away price. |
| 💬 | **4. Quotes** | With your approval, FMD messages dealers from **your own WhatsApp** and can let the **AI chat** with them. It can also **call** them with an AI voice agent. Replies, photos and PDFs are read automatically. |
| ⚖️ | **5. Compare & approve** | Every quote becomes a **total landed cost** (price + freight + GST) and is scored on cost, spec match and delivery. Quotes that don't match your spec are never recommended. |
| ✍️ | **6. Agreement & payment** | One tap creates the purchase agreement. The dealer accepts it with an OTP on WhatsApp, and you pay the advance with a UPI link that opens in **Paytm** or any UPI app. |
| 🧾 | **7. Deal record** | Every message, call and file is saved in a tamper-evident record. |

### 🤝 How FMD negotiates for you

The AI talks to dealers; plain code decides every number.

```mermaid
sequenceDiagram
    autonumber
    actor Buyer
    participant FMD as FindMyDeal
    participant Dealer

    Buyer->>FMD: Approve AI chat / call for this dealer
    FMD->>Dealer: Quote request (says it is an AI assistant)
    Dealer-->>FMD: "Hinge ₹50 per piece, GST extra..."
    Note over FMD: AI reads the reply.<br/>Every value must appear word for word.
    FMD->>Dealer: Missing terms? Asks for them
    FMD->>Dealer: "Is this your best price?" (once)
    Dealer-->>FMD: "₹48 kar denge"
    Note over FMD: Code picks the counter-offer:<br/>your target, then a midpoint.<br/>Never the walk-away price.
    FMD->>Dealer: "Can you do ₹45 per piece?"
    Dealer-->>FMD: "₹46 final"
    FMD-->>Buyer: Written quote ready to compare
    Buyer->>FMD: Approve deal
    FMD->>Dealer: e-Agreement link → dealer accepts by OTP
```

---

## 📸 See it in action

One purchase from start to finish: **Jadhav Welding Works, Pune, buying 300 hinges and 100 handles for 100 safety doors.**

<table>
<tr>
<td width="50%" valign="top">

**🎙️ 1 · Just say what you need**<br/>
<sub>Hindi, Marathi, English or Hinglish. The transcript stays editable.</sub>
<img src="docs/screenshots/request.png" alt="Voice request" width="100%" />

</td>
<td width="50%" valign="top">

**🔎 2 · Confirm exactly what to buy**<br/>
<sub>One clear question at a time. Every value shows where it came from.</sub>
<img src="docs/screenshots/specs.png" alt="Specification check" width="100%" />

</td>
</tr>
<tr>
<td width="50%" valign="top">

**🏪 3 · Find dealers**<br/>
<sub>Map, web and dealers you already know, in one list.</sub>
<img src="docs/screenshots/dealers.png" alt="Dealer search" width="100%" />

</td>
<td width="50%" valign="top">

**💬 Your WhatsApp, your dealers**<br/>
<sub>Link your own WhatsApp with a QR or pairing code.</sub>
<img src="docs/screenshots/whatsapp.png" alt="WhatsApp linking and dealer contacts" width="100%" />

</td>
</tr>
</table>

### ⚖️ 5 · The lowest price isn't always the best deal

Rajkot Steel Fittings is ₹1,534 cheaper, but its hinges are 90 mm instead of 100 mm and its handles are SS 202 instead of SS 304. FMD recommends **Naroda Metal Fittings**, which matches the spec 100%.

<img src="docs/screenshots/compare.png" alt="Landed cost comparison" width="100%" />

<table>
<tr>
<td width="50%" valign="top">

**✍️ 6 · Close the deal and pay the advance**
<img src="docs/screenshots/close.png" alt="Agreement and UPI payment" width="100%" />

</td>
<td width="50%" valign="top">

**📲 The dealer accepts by OTP, no app or login needed**
<img src="docs/screenshots/agreement.png" alt="Dealer agreement page" width="100%" />

</td>
</tr>
</table>

### 🧾 7 · A deal record nobody can quietly change

Each entry is linked to the previous one by a SHA-256 hash, so any later edit breaks the chain and shows up.

<img src="docs/screenshots/ledger.png" alt="Tamper-evident deal record" width="100%" />

### 📱 Built for the phone in your pocket

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-home.png" alt="Phone home" width="170" /><br /><sub>Start a purchase</sub></td>
    <td align="center"><img src="docs/screenshots/phone-dealers.png" alt="Phone dealer cards" width="170" /><br /><sub>Dealer cards</sub></td>
    <td align="center"><img src="docs/screenshots/phone-close.png" alt="Phone payment" width="170" /><br /><sub>Agreement & UPI</sub></td>
    <td align="center"><img src="docs/screenshots/phone-sheet.png" alt="Phone step list" width="170" /><br /><sub>All steps</sub></td>
    <td align="center"><img src="docs/screenshots/phone-menu.png" alt="Phone menu" width="170" /><br /><sub>Simple menu</sub></td>
  </tr>
</table>

---

## 🛡️ Why buyers can trust it

```mermaid
flowchart LR
    I["📥 Dealer message,<br/>bill, photo or call"] --> X["🤖 AI reads it<br/>fixed schema"]
    X --> V{"🧷 Every value<br/>word for word<br/>in the source?"}
    V -- no --> M["❓ Left blank,<br/>asked again"]
    V -- yes --> C["🧮 Code computes<br/>GST · freight · totals · scores"]
    C --> B["✋ Buyer approves"]
    B --> L["🧾 Hash-chained record"]

    classDef sky fill:#E6F8FE,stroke:#00BAF2,stroke-width:2px,color:#002970;
    classDef navy fill:#002970,stroke:#002970,color:#ffffff;
    classDef warn fill:#FFF3D1,stroke:#7A4B00,color:#7A4B00;
    class I,C,L navy;
    class X,V,B sky;
    class M warn;
```

| | |
|---|---|
| ✋ **You approve every action** | No message, AI chat, call, agreement or payment goes out without your tap. |
| 🧷 **AI never invents numbers** | Every price, spec and term must appear word for word in the dealer's message, bill or call. Anything it can't ground is left blank and asked again. |
| 🧮 **Money maths is plain code** | GST, landed cost, scores, recommendations and counter-offers come from tested code, not from the AI. |
| 🔒 **Your limits stay private** | The walk-away price is never sent to a dealer, the call agent or a chat message. |
| 📞 **Said vs. written** | If a dealer's call and written quote disagree, approval is blocked until you decide. |
| 💸 **FMD never holds money** | The advance goes straight from your UPI app to the dealer's UPI ID. |
| 🇮🇳 **Your data stays in India** | Hosted in AWS Mumbai. You can delete any purchase and its data at any time. |
| 🤖 **Honest AI** | Calls and messages say they come from an AI assistant acting for you. The AI never accepts a deal; you do. |

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph U["👤 Buyer (phone or laptop)"]
        WEB["React + Vite app<br/>S3 + CloudFront"]
    end
    subgraph AWS["☁️ AWS Mumbai (ap-south-1), all infrastructure as code (CDK)"]
        API["API Gateway + Cognito"]
        L["Lambda (Node 22, TypeScript)<br/>case ledger · AI extraction · domain logic"]
        DB[("DynamoDB<br/>hash-chained event ledger")]
        S3[("S3 Object Lock<br/>evidence: messages, calls, files")]
        GW["WhatsApp gateway on EC2<br/>Baileys, buyer's own number"]
    end
    subgraph AI["🧠 AI and data services"]
        BR["Amazon Bedrock<br/>Nova Pro"]
        SV["Sarvam Saaras v4<br/>speech-to-text"]
        TV["Tavily<br/>web research"]
        OSM["OpenStreetMap<br/>shops · places · road distance"]
    end
    OD["📞 OmniDimension<br/>AI voice agents"]
    WA["💬 WhatsApp"]
    D["🏪 Dealer"]

    WEB --> API --> L
    L --> DB & S3
    L --> BR & SV & TV & OSM
    L <--> GW <--> WA <--> D
    L <--> OD <--> D

    classDef navy fill:#002970,stroke:#002970,color:#ffffff;
    classDef sky fill:#E6F8FE,stroke:#00BAF2,stroke-width:2px,color:#002970;
    class WEB,API,L,GW navy;
    class BR,SV,TV,OSM,OD,WA,DB,S3 sky;
```

### Tech stack

| Area | Technology |
|---|---|
| **Cloud** | AWS (Mumbai region), infrastructure as code with AWS CDK, USD 60/month budget alarm, one-command teardown |
| **Frontend** | React + Vite on S3 and CloudFront, mobile-first, Paytm colour theme |
| **Backend** | Node.js and TypeScript on AWS Lambda, API Gateway, Cognito sign-in, Zod validation |
| **Database** | DynamoDB (event-sourced, tamper-evident deal ledger), S3 with Object Lock for evidence |
| **WhatsApp** | Our own gateway (Baileys) on EC2; each buyer links their own number |
| **AI dealer calls** | OmniDimension voice agent, Twilio as an alternative |
| **Maps and research** | OpenStreetMap (shop search, geocoding, road distance), Tavily web search |
| **Payments** | UPI intent links that open in Paytm or any UPI app |

### AI used

| Model / service | What it does |
|---|---|
| **Amazon Bedrock · Amazon Nova Pro** | Understands requests in four languages, reads quotes from WhatsApp messages, bills, photos and call transcripts, and words the WhatsApp chat with dealers. Runs on fixed schemas, with every value grounded in its source. |
| **Sarvam AI · Saaras v4** | Indian-language speech-to-text, including Hinglish code-mixing |
| **OmniDimension** | AI voice agent that phones dealers, asks their preferred language and their best price |

---

## 👥 Meet the Developers

<div align="center">

### The team behind FindMyDeal

**DeadCode Labs**

</div>

<table align="center">
<tr>
<td align="center" width="33%">
<h3>Utsav Singh</h3>
<p>
<a href="https://github.com/Utsav-Singh-35" target="_blank"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub"/></a>
<a href="https://www.linkedin.com/in/utsavsingh35/" target="_blank"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn"/></a>
<a href="https://utsavsingh35.vercel.app/" target="_blank"><img src="https://img.shields.io/badge/Portfolio-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Portfolio"/></a>
</p>
</td>
<td align="center" width="33%">
<h3>Om Singh</h3>
<p>
<a href="https://github.com/Jayom5797" target="_blank"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub"/></a>
<a href="https://www.linkedin.com/in/5797omsingh/" target="_blank"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn"/></a>
<a href="https://om07.vercel.app/" target="_blank"><img src="https://img.shields.io/badge/Portfolio-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Portfolio"/></a>
</p>
</td>
<td align="center" width="33%">
<h3>Vikas Tiwari</h3>
<p>
<a href="https://github.com/Cyberexe1" target="_blank"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub"/></a>
<a href="https://www.linkedin.com/in/1045-vikas-tiwari/" target="_blank"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn"/></a>
<a href="https://www.vikas-tiwari.in" target="_blank"><img src="https://img.shields.io/badge/Portfolio-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Portfolio"/></a>
</p>
</td>
</tr>
</table>
---

## 🛠️ For developers

<details>
<summary><b>Repository, build, run and deploy</b></summary>

### Repository

| Path | Contents |
|---|---|
| `core/` | `@findmydeal/core`: deterministic domain logic (GST, landed cost, scoring, ledger) |
| `backend/` | `@findmydeal/backend`: case ledger, AI extraction, AI chat planner, integrations, HTTP API |
| `frontend/` | React buyer workspace and dealer agreement page |
| `infra/` | AWS CDK app, Lambda handler, `fmd:status` / `fmd:destroy` |
| `whatsapp-gateway/` | WhatsApp Web gateway (Baileys) |
| `prototype/` | Original static prototype (reference) |
| `docs/` | `ARCHITECTURE.md`, `OPERATIONS.md`, `PENDING.md`, `ROADMAP.md`, `CALLING_SETUP.md`; `brand/make_mockup.py` renders the hero image |

### Build and test

Node.js 22+.

```bash
(cd core && npm ci && npx projen build)
(cd backend && npm ci && npx projen build)     # includes the full 100-door scenario
(cd frontend && npm ci && npm test && npm run build)
(cd infra && npm ci && npx projen build)       # CDK tests + synth
(cd whatsapp-gateway && npm ci && npm test && npm run build)
```

Edit `.projenrc.ts` (not generated files) in `core`, `backend` and `infra`, then run `npx projen`.

### Run the frontend locally

The frontend runs against the deployed AWS backend; no local backend is needed. The Vite dev server proxies `/api`, `/config.json` and `/wa` to the deployed `AppUrl`.

```bash
cd frontend && npm install
FMD_API_ORIGIN=https://<AppUrl host> npm run dev          # macOS / Linux / Git Bash
$env:FMD_API_ORIGIN='https://<AppUrl host>'; npm run dev  # Windows PowerShell
```

Or put `FMD_API_ORIGIN=https://<AppUrl host>` in `frontend/.env.local` (gitignored) and run `npm run dev`.

The frontend imports types from `@findmydeal/backend` and `@findmydeal/core`, so clone the whole repository. `npm run build` type-checks, so build `core` and then `backend` first.

### Deploy, monitor, destroy

See [`docs/OPERATIONS.md`](docs/OPERATIONS.md). Integrations that need accounts or approval are listed in [`docs/PENDING.md`](docs/PENDING.md). Architecture and the anti-hallucination design are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

</details>

---

<div align="center">
<img src="frontend/src/assets/brand/logo.png" alt="FindMyDeal" width="120" />
<br />
<sub>Screenshots use sample data generated from the project's end-to-end test scenario. No real customer data is shown.</sub>
</div>
