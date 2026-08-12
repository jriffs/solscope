# Solscope

<p align="center">
  <!-- Replace with your horizontal logo (transparent background recommended) -->
  <img src="docs/logo-horizontal.png" alt="Solscope logo" width="420" />
</p>

<p align="center">
  <strong>Investigate any Solana Devnet wallet</strong><br>
  Check account type, balance, and transaction history — instantly.
</p>

<p align="center">
  <a href="#-try-it-in-github-codespaces"><img src="https://img.shields.io/badge/Try%20it-Codespaces-181717?style=for-the-badge&logo=github" alt="Try in Codespaces" /></a>
  <img src="https://img.shields.io/badge/Network-Devnet-14F195?style=for-the-badge" alt="Devnet" />
  <img src="https://img.shields.io/badge/Built%20with-Vite-9945FF?style=for-the-badge&logo=vite" alt="Vite" />
</p>

---

## What is Solscope?

Solscope is a lightweight, browser-based explorer for **Solana Devnet**.  
Paste any address and instantly see:

- **Account type** — Wallet, Program, or Unknown
- **SOL balance**
- **Recent transaction history** (with pagination)
- Quick links to Solscan, Solana Explorer, and XRAY

Built with a clean dark UI inspired by Solana’s purple → teal palette.

---

## Features

| Feature              | Description                                      |
|----------------------|--------------------------------------------------|
| Wallet lookup        | Search any valid Solana address                  |
| Account classification | Detects Wallet / Program / Unknown             |
| Balance              | Live SOL balance from Devnet                     |
| Transaction history  | Paginated list of recent signatures              |
| Explorer links       | One-click jump to Solscan, Explorer & XRAY       |
| Modern UI            | Dark theme, gradient accents, smooth animations  |

---

## Tech Stack

- **Frontend**: Vite
- **Solana**: [`@solana/kit`](https://github.com/anza-xyz/kit)
- **Network**: Solana Devnet (`https://api.devnet.solana.com`)
- **Styling**: Custom CSS (Space Grotesk + Space Mono)

No backend. Everything runs client-side against the public Devnet RPC.

---

## Try it in GitHub Codespaces

The fastest way to run Solscope is with **GitHub Codespaces** — no local setup required.

### 1. Fork the repository (recommended)

Forking lets you keep your own copy and any changes you make.

> **Optional?** Yes — you can also create a Codespace directly on the original repo if you only want to try it.

1. Click the **Fork** button at the top-right of this page.
2. Create the fork under your account.

<!-- IMAGE: Screenshot of the Fork button on the repo page -->
![Fork the repository](docs/screenshots/01-fork.png)

### 2. Create a new Codespace

1. On **your fork** (or the original repo), click the green **Code** button.
2. Switch to the **Codespaces** tab.
3. Click **Create codespace on main**.

<!-- IMAGE: Screenshot of creating a Codespace -->
![Create a Codespace](docs/screenshots/02-create-codespace.png)

Wait for the Codespace to finish building (usually 30–60 seconds).

### 3. Install dependencies

Once the terminal is ready, run:

```bash
npm install
```

### 4. Start the build watcher
```bash
npm run build
```
This runs `vite build` so the app rebuilds in case of file changes.

### 5. Serve the app
In the same terminal (after the first command runs), execute:
```bash
npm run start
```
This starts the Vite preview server on `port 8080` and makes it accessible.

### 6. Open the app
In the terminal output you will see a link similar to:
```text
➜  Local:   http://localhost:8080/
➜  Network: http://0.0.0.0:8080/
```
Hold `Ctrl` (or `Cmd` on Mac) and click the link.
GitHub Codespaces will open the forwarded port in a new browser tab.
![Create a Codespace](docs/screenshots/03-click-link.png)
You should now see Solscope running!

---

## Local Development (optional)
If you prefer to run it on your machine:
```bash
git clone https://github.com/YOUR_USERNAME/solscope.git
cd solscope
npm install
npm run dev          # builds + watches
npm run start        # serves on http://localhost:8080
```
Then open http://localhost:8080.

---

## Project Structure
```text
solscope/
├── index.html              # Main HTML + embedded styles
├── package.json
├── public/                 # Static assets
└── src/
    ├── main.js             # UI logic & rendering
    ├── solana-fetch.js     # RPC calls (balance + signatures)
    ├── style.css
    └── assets/
```
---

<p align="center">
  Built for the Solana Devnet · Purple → Teal
</p>

---
