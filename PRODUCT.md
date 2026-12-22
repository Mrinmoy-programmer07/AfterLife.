# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: people who hold XLM in their own Stellar wallet (self-custody) and want it to reach family or friends if they stop being around, without a lawyer, an exchange or any other custodian. They set the plan up once and then only need to check in now and then.

Secondary, invited by the owner:
- **Guardians**: trusted people who vote to confirm the owner has really gone quiet once the timer runs out.
- **Beneficiaries**: the people who receive the XLM, claiming it over time.

## Product Purpose

AfterLife is a dead man's switch for XLM. The owner deposits XLM in a vault controlled by a Soroban smart contract, names guardians and beneficiaries, and sets an inactivity period. Each check-in (a heartbeat) resets the timer. If the owner goes silent past the period, a majority of guardians confirms it and the beneficiaries claim their shares. Success means the money reaches the right people when the owner can't send it, and never before.

## Positioning

The contract enforces the plan without anyone holding the funds: no custodian, no company that can freeze or lose it. Two checks must both pass before anything pays out: the inactivity timer runs out, and a strict majority of guardians votes. A late check-in during a short grace window still undoes the declaration. Payouts can vest over time (linear or cliff) instead of landing in one go.

## Operating Context

- Owners use a browser and a Stellar wallet (Freighter, xBull, Albedo and others through Stellar Wallets Kit). Every action is a signed transaction.
- Guardians and beneficiaries open the app with the owner's address (shared link `?owner=G…`) and connect their own wallet.
- The state is read live from the contract: Active, Warning (70% of the period gone), Pending (time is up, waiting for guardians), Executing (beneficiaries claiming), Completed.

## Capabilities and Constraints

- Up to 10 guardians and 20 beneficiaries per owner; beneficiary shares are in basis points and must total 100%.
- Inactivity period of at least 24 ledgers; a grace window of 120 ledgers after death to revive.
- A 10% platform fee is taken from each claim.
- After death is declared the vault is frozen: no deposits, withdrawals or changes to guardians, heirs or the period.
- Terminology: owner, guardian, beneficiary (heir), heartbeat (prove life), inactivity period (threshold), vault, claim, vesting.

## Brand Commitments

Name: AfterLife. The logo is a cherry blossom with a keyhole at its heart. The tone is calm and plain, never morbid, never hype.

## Evidence on Hand

- Testnet only. The contract has not been audited. Never present it as production-ready or as holding real funds.
- No real users, testimonials, partner logos, TVL or usage numbers exist. Do not invent any.
- Real facts that can be shown: the protocol constants above, the state machine, and the live testnet contract address in `.env.example`.

## Product Principles

1. Never claim more than the contract enforces, and say plainly what it does not do.
2. The owner should always see exactly where their timer stands and what happens next.
3. Irreversible actions (declaring death, claiming, withdrawing) are explained before they're signed.
4. Each role sees only what it needs: owners manage, guardians vote, beneficiaries claim.

## Accessibility & Inclusion

Target WCAG 2.1 AA: contrast, full keyboard use, screen-reader labels (including on the 3D scenes), and a reduced-motion mode that keeps every 3D scene still.
