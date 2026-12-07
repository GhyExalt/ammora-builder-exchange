# Allintrx Exchange

A GIWA Sepolia testnet exchange built for the **Ammora Builder Mission**: “Ship an exchange or launchpad with the Ammora SDK.”

## What it does

- Lists Ammora DBC markets discovered and authenticated from GIWA Sepolia factory logs.
- Gets live exact-input routes with `AmmoraRouteClient.quoteExactIn()`.
- Shows expected output, minimum output after slippage, SDK fee, route hops, quote block, expiry, execution target, and approvals.
- Connects an injected wallet, switches/adds GIWA Sepolia (chain ID `91342`), prepares a reviewed transaction with `prepareExactIn()`, and can execute it with `execute()` only after explicit user confirmation.
- Keeps signing inside the user's wallet. No private keys, API keys, relayer, or auto-signing.

## Ammora SDK integration

- Package: `@ammora-protocol/sdk@0.3.9`
- Math dependency: `@ammora-protocol/math@0.3.0` (declared by the SDK)
- Network: GIWA Sepolia, chain ID `91342`
- RPC: `https://sepolia-rpc.giwa.io`
- Deployment catalog: `giwaSepoliaAutoRouteDeployment`
- Pool discovery: `AmmoraRouteClient.discoverPools()`
- Routing: `AmmoraRouteClient.create()` + `quoteExactIn()`
- Transaction planning/execution: `prepareExactIn()` + `execute()`

The seeded market inventory was discovered from a recent finalized block window and authenticated by the SDK. Quotes are never cached as executable prices: the app creates a route client at the current block and asks the SDK for a fresh quote for the selected pool.

## Run locally

Use Node 22 or 24.

```bash
npm install --ignore-scripts
npm run dev
```

Build and test:

```bash
npm test
npm run build
npm run preview
```

## Safety

This is a testnet demo. GIWA Sepolia assets have no monetary value. The SDK quote expires quickly; review the minimum output, approvals, target, calldata summary, and every wallet prompt before signing. Do not use mainnet funds with this deployment.

## Official references

- Ammora: https://ammora.org/waitlist
- Ammora Docs: https://docs.ammora.org
- SDK quickstart: https://ammora-docs.vercel.app/guides/sdk-quickstart
- GIWA Sepolia explorer: https://sepolia-explorer.giwa.io
