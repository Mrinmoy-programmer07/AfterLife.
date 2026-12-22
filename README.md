# AfterLife

A dead man's switch for XLM on Stellar Soroban. The owner proves they are alive now and then. If they stop for longer than their threshold, a majority of their guardians can declare them inactive, and their heirs claim the vault on the vesting schedule the owner chose.

[![CI](https://github.com/Mrinmoy-programmer07/AfterLife/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Mrinmoy-programmer07/AfterLife/actions/workflows/ci.yml)

> Testnet software. The contract has not been audited. Do not store real value.

## How it works

| State | Begins when | Who acts |
| --- | --- | --- |
| Active | The owner proves life | The owner, any time |
| Warning | 70% of the threshold has passed | The owner, before it runs out |
| Pending | A guardian confirms inactivity | The other guardians, until a strict majority |
| Executing | A majority of guardians agree | Heirs claim as they vest; the owner may revive for 120 ledgers |
| Completed | Every heir has claimed in full | Nobody |

- **Owner:** registers with a threshold, deposits XLM, names up to 10 guardians and 20 heirs, and calls `prove_life`. Any proof of life clears pending votes.
- **Guardian:** may vote only after the threshold passes. Guardians never touch funds.
- **Heir:** claims what has vested, linear (ledger by ledger) or cliff (all at once at the end). 10% of each claim goes to the platform treasury.

Time is counted in ledgers, about 5 seconds each. The testnet build uses short limits so a full cycle fits in minutes: a 24-ledger minimum threshold (about 2 minutes) and a 120-ledger revival window (about 10 minutes).

## Repository

```
contracts/afterlife/     Soroban contract (Rust)
  src/lib.rs             entry points: owner, guardian, heir, views
  src/storage.rs         persistent storage with TTL bumps
  src/types.rs           Protocol, Guardian, Beneficiary, ClaimInfo, VoteStatus
  src/errors.rs          stable error codes 1 to 28
  src/test.rs            unit tests against a real Stellar Asset Contract
scripts/deploy.sh        build, deploy with constructor args, write .env
src/
  config/network.ts      network presets and protocol constants
  lib/soroban.ts         RPC: simulate, sign, submit, poll, events
  lib/contract.ts        typed client for every contract method
  lib/address.ts         account address check (apart from format.ts, so Home never loads the SDK)
  lib/protocolState.ts   the five-state machine, derived client side
  wallet/                Stellar Wallets Kit (Freighter, Albedo, xBull, Lobstr…)
  hooks/                 TanStack Query hooks and the transaction runner
  design/                the picture scroll: logo, characters, scenery, cherry trees, page frame
  design/motion/         opening scene, page transition, smooth scroll, scroll-linked motion
  pages/                 home, about, owner, guardian, beneficiary, connect
  styles/                the app's controls; styles/scroll/ holds the picture scroll's tokens and scenes
```

## Run it

Requirements: Node 20+, pnpm 9, a Stellar wallet extension such as [Freighter](https://freighter.app) set to testnet.

```bash
pnpm install
cp .env.example .env   # points at the current testnet contract
pnpm dev
```

Fund a testnet account with [Friendbot](https://developers.stellar.org/docs/learn/fundamentals/networks#friendbot), open `/owner`, connect, and register with a two-minute threshold.

```bash
pnpm typecheck   # TypeScript
pnpm test        # vitest: formatting and the state machine
pnpm build       # production bundle in dist/
```

## The contract

Requirements: Rust stable with the `wasm32v1-none` target, and the [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/stellar-cli).

```bash
cd contracts
cargo test --package afterlife
```

Deploy to testnet with a key held in the Stellar CLI keystore (nothing secret touches the repo):

```bash
stellar keys generate deployer --network testnet --fund
scripts/deploy.sh deployer testnet
```

The script builds the wasm, deploys it with the native XLM token and the treasury as constructor arguments, and writes the new IDs into `.env`.

### API

| Function | Caller | Notes |
| --- | --- | --- |
| `__constructor(native_token, platform_wallet)` | deployer | runs once, at deploy |
| `register(caller, threshold_ledgers)` | owner | threshold of at least 24 ledgers |
| `prove_life(caller)` | owner | resets the clock, clears votes, revives inside the grace window |
| `update_threshold(caller, ledgers)` | owner | also counts as proof of life |
| `deposit` / `withdraw(caller, amount)` | owner | stroops; refused while death is declared |
| `add_guardian(caller, name, wallet)` | owner | at most 10, never the owner |
| `remove_guardian` / `set_guardian_fixed` | owner | fixed guardians cannot be removed |
| `add_beneficiary(caller, name, wallet, bps, vesting, ledgers)` | owner | at most 20, total at most 10,000 bps |
| `remove_beneficiary(caller, wallet)` | owner | |
| `confirm_inactivity(guardian, owner)` | guardian | one vote per round; strict majority declares death |
| `claim(caller, owner)` | heir | pays the vested amount minus the 10% fee |
| `get_protocol`, `get_guardians`, `get_beneficiaries`, `get_balance`, `is_registered`, `get_claimable`, `get_revive_status`, `get_vote_status`, `get_config` | anyone | read-only |

### What changed from the previous build

The V2 rebuild keeps the function signatures the frontend uses, so the app also works against the contract currently deployed at `CBTAWNMZ…QW27T`. These changes take effect once the new wasm is deployed:

- **Constructor instead of `initialize`.** Anyone could call the old `initialize` first after a deploy and point the fee at their own wallet.
- **Instance TTL is extended on every call.** The old build never extended it, so the token and treasury config could expire and lock every vault.
- **Guardian majority vote**, as the PRD specifies. One guardian alone could declare death before.
- **A dead vault is frozen:** no deposits, guardian or heir changes, or threshold changes until revival.
- **The owner cannot list themselves as an heir.**
- **The revival boundary is consistent** between `prove_life` and `get_revive_status`.
- **The tests run.** `test.rs` was never declared as a module, so CI compiled zero contract tests.

Frontend fixes in the same rebuild: XLM amounts are parsed with BigInt instead of `parseFloat`; the vesting type decodes correctly (every heir used to show as Cliff); transaction results decode on current ledger meta; the event log is read from the chain instead of browser memory.

## Design

The site is a samurai picture scroll: persimmon paper, sumi ink, cherry blossom and a plain red sun, in 2D (CSS, SVG, a little canvas and WebGL). The logo is a cherry blossom with a keyhole at its heart, and the first visit in a session opens through that keyhole; `/?opening` plays it again. Loops pause off screen, and under reduced motion the opening, the page transition and the scroll effects do not run.

The wallet kit and the Stellar SDK are most of the code. They load only on the pages that use them, so keep imports of `lib/contract`, `lib/soroban` and `lib/address` out of Home, About, the nav and `components/ui.tsx`.

Product facts for design work live in [PRODUCT.md](PRODUCT.md), read by [Impeccable](https://impeccable.style). To get its skill and design checks in Claude Code, run `npx impeccable install --providers=claude --scope=project --yes` and then `npx impeccable hooks on`.

## Licence

MIT.
