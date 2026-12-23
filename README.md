<div align="center">

<img src="public/logo.svg" alt="AfterLife logo: a cherry blossom with a keyhole at its heart" width="96" height="96">

# AfterLife

**A dead man's switch for XLM, on Stellar Soroban.**

Lock XLM in a vault, name the people you trust, and check in now and then.<br>
If you go silent, your guardians confirm it and your heirs receive what you set aside.

[![CI](../../actions/workflows/ci.yml/badge.svg?branch=main)](../../actions/workflows/ci.yml)

**[Open the app](https://after-life-delta.vercel.app)** · [Contract](#contract-addresses) · [Screenshots](#screenshots) · [System flow](#system-flow) · [Architecture](#architecture) · [Run it](#run-it) · [Contract API](#contract-api)

</div>

![The AfterLife home page: the owner, a samurai, stands before a red sun](docs/screenshots/home.webp)

**Live on testnet:** [after-life-delta.vercel.app](https://after-life-delta.vercel.app). Set your wallet to testnet before you connect.

> [!WARNING]
> Testnet software. The contract has not been audited. Do not store real value.

## Why

Self-custody has no next of kin. If the only person who can sign for a wallet is gone, so is everything in it. AfterLife hands it on without a lawyer, an exchange or any other custodian: a smart contract holds the XLM, and two separate checks must pass before anyone is paid.

1. **The clock runs out.** The owner has not proved they are alive within the period they chose.
2. **The guardians agree.** People the owner picked confirm it on chain. They can never touch the funds.

## Contract addresses

Network: **Stellar testnet** (`Test SDF Network ; September 2015`)

| Contract | Address |
| --- | --- |
| **AfterLife** | [`CBH7MXBVFTBCCS4UI43W3D4YS4NS3NNYORLYVHDQ3R4NJZO3B7HELGHU`](https://stellar.expert/explorer/testnet/contract/CBH7MXBVFTBCCS4UI43W3D4YS4NS3NNYORLYVHDQ3R4NJZO3B7HELGHU) |
| Native XLM (Stellar Asset Contract) | [`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`](https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC) |
| Admin wallet (receives the 10% claim fee) | [`GDC347XD3YFOE4V53HZUEEXCBRL3AUAASZE7U6WPBFKHVXWRZBXI2YY5`](https://stellar.expert/explorer/testnet/account/GDC347XD3YFOE4V53HZUEEXCBRL3AUAASZE7U6WPBFKHVXWRZBXI2YY5) |

The contract is built from the source in this repository and deployed with [`scripts/deploy.sh`](scripts/deploy.sh). Wasm SHA-256: `c4f4c52fd2e479b62e3528b31ffaa52caef01ce42e471a496167aedfd283e602`.

<details>
<summary>Opening a vault from the earlier deployment</summary>

The earlier contract is [`CD7RLGB56JISA45WJMFCGFASGO2CTZBFUPEPWDH62WWHBIMQHUFFPNRA`](https://stellar.expert/explorer/testnet/contract/CD7RLGB56JISA45WJMFCGFASGO2CTZBFUPEPWDH62WWHBIMQHUFFPNRA). Vaults do not move between contracts. To reach one there, for example to withdraw from it, set `VITE_CONTRACT_ID` to that address and restart the app. On that build a single guardian can declare death.

</details>

## Screenshots

| Owner | Guardian |
| --- | --- |
| ![Owner page](docs/screenshots/owner.webp) | ![Guardian page](docs/screenshots/guardian.webp) |
| **Beneficiary** | **Connect** |
| ![Beneficiary page](docs/screenshots/beneficiary.webp) | ![Connect page](docs/screenshots/connect.webp) |

**The owner's desk:** the clock, proof of life, and the vault, read live from testnet.

![The owner's clock beside the vault's balance and deposit form](docs/screenshots/owner-dashboard.webp)

<details>
<summary>About page and phone layout</summary>

![About page](docs/screenshots/about.webp)

<img src="docs/screenshots/home-phone.webp" alt="Home page on a phone" width="300">

</details>

## System flow

### From vault to heirs

```mermaid
sequenceDiagram
    actor O as Owner
    participant C as AfterLife contract
    actor G as Guardians
    actor H as Heir
    participant T as Treasury

    O->>C: register(threshold)
    O->>C: deposit(XLM)
    O->>C: add_guardian, add_beneficiary
    loop While the owner is around
        O->>C: prove_life()
        Note over C: Clock restarts, votes are cleared
    end
    Note over O,C: The threshold passes in silence
    G->>C: confirm_inactivity(owner)
    Note over C: Strict majority reached:<br/>death declared, vault frozen, vesting starts
    alt Owner returns within 120 ledgers
        O->>C: prove_life()
        Note over C: Revived, clock restarts
    else Owner stays silent
        H->>C: claim(owner)
        C->>H: 90% of what has vested
        C->>T: 10% platform fee
    end
```

### The five states

```mermaid
stateDiagram-v2
    [*] --> Active: register
    Active --> Warning: 70% of the threshold passes
    Warning --> Active: prove_life
    Warning --> Pending: threshold passes and a guardian votes
    Pending --> Active: prove_life clears the votes
    Pending --> Executing: strict majority of guardians
    Executing --> Active: prove_life within 120 ledgers
    Executing --> Completed: every heir has claimed in full
    Completed --> [*]
```

The contract stores ledger numbers, votes and claims; the app derives the state from them in [`protocolState.ts`](src/lib/protocolState.ts). If one vote is already a majority, a vault goes from Warning straight to Executing.

### Who can do what

| Role | Can | Cannot |
| --- | --- | --- |
| **Owner** | Deposit, withdraw, name up to 10 guardians and 20 heirs, change the threshold, prove life | Change anything while death is declared, except by proving life in time |
| **Guardian** | Confirm inactivity once the threshold has passed, one vote per round | Touch the funds, or vote early |
| **Heir** | Claim their share as it vests | Claim before death is declared, or more than has vested |

### Time and vesting

Time is counted in ledgers, about 5 seconds each. The limits are short on purpose, so a full cycle fits in minutes on testnet.

| Rule | Value |
| --- | --- |
| Minimum threshold | 24 ledgers (about 2 minutes) |
| Revival window after death is declared | 120 ledgers (about 10 minutes) |
| Linear vesting | Unlocks ledger by ledger over the chosen duration |
| Cliff vesting | Unlocks all at once when the duration ends |
| Platform fee | 10% of each claim |

## Architecture

There is no backend server and no database. The browser talks to Stellar directly, and the contract is the only source of truth.

```mermaid
flowchart LR
    subgraph Browser["Browser (React 18, TypeScript, Vite)"]
        Pages["Pages<br/>owner, guardian, beneficiary"]
        Hooks["Hooks<br/>TanStack Query, useTx"]
        State["protocolState.ts<br/>five-state machine"]
        Client["contract.ts<br/>typed client"]
        Pipe["soroban.ts<br/>simulate, submit, poll"]
        Kit["Stellar Wallets Kit"]
        Pages --> Hooks
        Hooks --> State
        Hooks --> Client
        Client --> Pipe
        Pipe -->|"sign request"| Kit
    end
    Wallet["Wallet<br/>Varial, Albedo, xBull..."]
    subgraph Stellar["Stellar testnet"]
        RPC["Soroban RPC"]
        Horizon["Horizon<br/>ledger close times"]
        Contract["AfterLife contract<br/>Rust, WebAssembly"]
        SAC["Native XLM<br/>asset contract"]
    end
    Kit <--> Wallet
    Pipe <--> RPC
    Hooks --> Horizon
    RPC <--> Contract
    Contract -->|"transfer"| SAC
```

### How a transaction travels

```mermaid
flowchart LR
    A["Action<br/>e.g. Prove life"] --> B["Simulate<br/>on Soroban RPC"]
    B --> C["Assemble<br/>fees and footprint"]
    C --> D["Sign<br/>in the wallet"]
    D --> E["Submit"]
    E --> F["Poll until the<br/>ledger closes"]
    F --> G["Refresh the<br/>vault queries"]
    B -.->|"contract error"| X["Readable message"]
```

Reads are simulations too, so viewing a vault needs no signature and costs nothing. Keys never leave the wallet.

### On-chain storage

| Storage | Keys | Lifetime |
| --- | --- | --- |
| Instance | `Initialized`, `NativeToken`, `PlatformWallet` | Extended to about 90 days by every state-changing call |
| Persistent, per owner | `Protocol`, `Guardians`, `Beneficiaries`, `Balance`, `Votes` | Extended to about 90 days when used in a transaction |

### Repository

```
contracts/afterlife/     Soroban contract (Rust)
  src/lib.rs             entry points: owner, guardian, heir, views
  src/storage.rs         storage keys and lifetimes
  src/types.rs           Protocol, Guardian, Beneficiary, ClaimInfo, VoteStatus
  src/errors.rs          stable error codes 1 to 28
  src/test.rs            unit tests against a real Stellar Asset Contract
scripts/deploy.sh        build, deploy with constructor arguments, write .env
src/
  config/network.ts      network presets and protocol constants
  lib/                   RPC pipeline, typed client, state machine, formatting
  wallet/                Stellar Wallets Kit provider
  hooks/                 vault queries, countdown, transaction runner
  pages/                 home, about, owner, guardian, beneficiary, connect
  design/                the picture scroll: characters, scenery, motion, page frame
  styles/                control styles; styles/scroll/ holds the scenes
docs/screenshots/        the pictures in this README
```

## Run it

You need Node 22, pnpm 9, and a Stellar wallet such as [Varial](https://varialwallet.com) (formerly Freighter) set to testnet.

```bash
git clone https://github.com/Mrinmoy-programmer07/AfterLife..git afterlife
cd afterlife
pnpm install
cp .env.example .env   # points at the testnet contract above
pnpm dev
```

Then fund a testnet account with [Friendbot](https://developers.stellar.org/docs/learn/fundamentals/networks#friendbot), open `/owner`, connect your wallet, and register with a two-minute threshold.

| Command | Does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit tests: formatting and the state machine |
| `pnpm build` | Production bundle in `dist/` |

### Configuration

Every value is public. Never put a secret key in `.env`.

| Variable | Purpose |
| --- | --- |
| `VITE_STELLAR_NETWORK` | `testnet` or `mainnet` |
| `VITE_CONTRACT_ID` | The AfterLife contract the app talks to |
| `VITE_SOROBAN_RPC_URL`, `VITE_HORIZON_URL` | Optional endpoint overrides |
| `VITE_NATIVE_TOKEN_ID`, `VITE_PLATFORM_WALLET` | A record of what the contract was deployed with; the app does not read them |

## Contract

You need stable Rust with the `wasm32v1-none` target and the [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/stellar-cli).

```bash
# test
cd contracts && cargo test --package afterlife && cd ..

# deploy: the key stays in the Stellar CLI's keystore
stellar keys generate deployer --network testnet --fund
# PLATFORM_WALLET receives the 10% fee and cannot be changed later; left out, it is the deployer
PLATFORM_WALLET=G... scripts/deploy.sh deployer testnet
```

The script builds the wasm, deploys it with the native XLM token and the treasury as constructor arguments, and writes the new addresses to `.env`.

### Contract API

| Function | Caller | Notes |
| --- | --- | --- |
| `__constructor(native_token, platform_wallet)` | Deployer | Runs once, at deploy |
| `register(caller, threshold_ledgers)` | Owner | At least 24 ledgers |
| `prove_life(caller)` | Owner | Restarts the clock, clears votes, revives inside the window |
| `update_threshold(caller, new_threshold)` | Owner | Also counts as proof of life |
| `deposit(caller, amount)`, `withdraw(caller, amount)` | Owner | In stroops; refused while death is declared |
| `add_guardian(caller, name, wallet)` | Owner | At most 10, never the owner |
| `remove_guardian(caller, wallet)` | Owner | Refused for a fixed guardian |
| `set_guardian_fixed(caller, wallet, fixed)` | Owner | Locks a guardian against removal |
| `add_beneficiary(caller, name, wallet, allocation_bps, vesting_type, duration_ledgers)` | Owner | At most 20, adding up to at most 10,000 bps |
| `remove_beneficiary(caller, wallet)` | Owner | |
| `confirm_inactivity(guardian, owner)` | Guardian | One vote per round; a strict majority declares death |
| `claim(caller, owner)` | Heir | Pays what has vested, less the 10% fee |
| `get_protocol`, `get_guardians`, `get_beneficiaries`, `get_balance`, `is_registered`, `get_claimable`, `get_revive_status`, `get_vote_status`, `get_config` | Anyone | Read-only |

## Security

- **Not audited.** The short time limits are testnet values and must be raised before any mainnet use.
- Every state-changing call requires the caller's own signature (`require_auth`).
- Balances are updated before XLM leaves the vault.
- Heirs claim for themselves, so one failed transfer cannot block the others.
- Any share the owner leaves unallocated stays in the vault after death is declared.

## Built with

Rust and soroban-sdk 22 · React 18, TypeScript, Vite 7 · Stellar SDK and Stellar Wallets Kit · TanStack Query · GSAP and Lenis

## Licence

MIT
