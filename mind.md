# 🧠 AfterLife V2 — Mind Map & Living Brain

> *This document is the central living knowledge base for the AfterLife V2 rebuild. It captures architecture decisions, context, key insights, blockers, and lessons learned as development progresses.*

---

## 📌 Project Identity

| Attribute | Value |
|---|---|
| **Project Name** | AfterLife — Temporal Asset Protocol |
| **Version** | V2 (Complete Rebuild) |
| **Core Concept** | Decentralized "Dead Man's Switch" for crypto inheritance |
| **Target Chain** | Stellar (Soroban) — Testnet initially |
| **Contract Language** | Rust (soroban-sdk → compiled to WebAssembly) |
| **Frontend Stack** | React 18 + TypeScript + Vite + GSAP |
| **Wallet Integration** | Varial (formerly Freighter), Albedo, xBull via Stellar Wallets Kit |
| **GitHub Repo** | https://github.com/Mrinmoy-programmer07/AfterLife..git |
| **Testnet contract** | `CBH7MXBVFTBCCS4UI43W3D4YS4NS3NNYORLYVHDQ3R4NJZO3B7HELGHU` |

---

## 🔁 Why V1 → V2? (Migration Context)

**V1 Tech Stack:** Solidity (EVM), deployed on Arbitrum Sepolia + Mantle Sepolia
- Used `wagmi` + `viem` + RainbowKit for wallet connection
- EVM timestamps (`block.timestamp`) for inactivity logic
- Hardhat for contract dev/deployment

**V2 Philosophy:**
- Full migration to **Stellar's Soroban** smart contract platform
- Replace EVM timestamps with **ledger sequence numbers** (Stellar's native time unit)
- Replace ETH with **XLM** as the native asset in the vault
- Replace wagmi/viem with **Stellar Wallets Kit** (universal Stellar wallet interface)
- Keep all business logic identical — only the blockchain layer changes
- **No multi-chain** in V2 — focus on Stellar exclusively and do it properly

---

## 🏛️ Core Architecture

### Roles (Unchanged from V1)

```
OWNER      → Registers, deposits XLM, manages guardians/beneficiaries, proves life
GUARDIAN   → Trusted oracle; confirms inactivity (no fund access)
BENEFICIARY → Claims allocated XLM after vesting begins
```

### State Machine

```
ACTIVE → WARNING → PENDING → EXECUTING → COMPLETED
   ↑_____________________________________________|
         (Owner can revive within 120 ledgers of the declaration)
```

| State | Trigger |
|---|---|
| `ACTIVE` | Default; owner heartbeat is fresh |
| `WARNING` | Inactivity reaches 70% of ledger threshold |
| `PENDING` | Threshold passed and at least one guardian has voted with `confirm_inactivity()` |
| `EXECUTING` | Strict majority of guardians voted; vesting clock starts; beneficiaries may claim |
| `COMPLETED` | All beneficiaries have fully claimed |

---

## 🔧 Soroban Contract Architecture

### Key Design Decisions

1. **Ledger Sequences instead of Timestamps**
   - Stellar produces ~1 ledger every 5 seconds
   - `inactivity_threshold` is stored in **ledger counts**
   - Example: 30 days ≈ 518,400 ledgers
   - UI converts days → ledger count for user friendliness

2. **Storage Model**
   - `Instance` storage for the contract's config (token, treasury); lifetime extended on every call
   - `Persistent` storage per owner: protocol, guardians, beneficiaries, balance, votes
   - Owner address is the primary key for all mappings

3. **Asset Handling**
   - Native XLM via `token::Client` or `stellar_sdk` token interface
   - 10% platform fee on every claim (sent to treasury address)
   - Pull-pattern for claims (beneficiary calls `claim()`)

4. **Vesting Types**
   - `Linear`: proportional unlock over time
   - `Cliff`: 100% unlocks after full duration passes

### Contract Functions (Soroban)

The full list, with who may call each one, is in the README under "Contract API".

### Constants

```rust
MAX_GUARDIANS = 10
MAX_BENEFICIARIES = 20
PLATFORM_FEE_BPS = 1000  // 10%
REVIVE_GRACE_LEDGERS = 120       // ~10 min (testnet value; mainnet target 120_960, ~7 days)
MIN_THRESHOLD_LEDGERS = 24       // ~2 min  (testnet value; mainnet target 17_280, ~1 day)
```

---

## 🎨 Frontend Architecture

### Pages / Views

```
/              → Home
/about         → How it works
/owner         → Owner desk (clock, proof of life, vault, guardians, heirs)
/guardian      → Guardian desk (check on an owner, vote)
/beneficiary   → Heir desk (vesting, claims)
/connect       → Connect a wallet and choose a role (/app and unknown paths land here)
```

### Key Tech Choices

| Concern | Solution |
|---|---|
| Stellar wallet connection | `@creit.tech/stellar-wallets-kit`, loaded only when needed |
| Contract invocation | `@stellar/stellar-sdk` 17 (Soroban RPC simulation + submission) |
| Server state | TanStack Query |
| Routing | React Router 7 |
| Animation and scrolling | GSAP + ScrollTrigger, Lenis |

### Design: the picture scroll

Japanese samurai manga: orange paper, a giant red sun, cherry blossom and ink. Each role has its own
character (Owner, Guardian, Beneficiary). All 2D; the scenes live in `src/design` and `src/styles/scroll`.

---

## 🖼️ Logo & Branding

- **Logo**: a cherry blossom with a keyhole at its heart (`public/logo.svg`)

---

## 🧪 Testing Strategy

### Contract Tests (Rust)
- Unit tests in `contracts/afterlife/src/test.rs`
- Test all state transitions
- Test edge cases: claim before vesting, double claim, revival after grace period
- Use `soroban-sdk` test harness with mock ledger environment

### Frontend Tests
- Vitest unit tests for formatting and the state machine (`pnpm test`)
- Manual testing flow for each role (Owner, Guardian, Beneficiary)
- End-to-end on Stellar Testnet 

---

## 🚀 Deployment Plan

| Stage | Network | Notes |
|---|---|---|
| Dev | `soroban-env` local | `stellar contract deploy --network local` |
| Testing | Stellar Testnet | Varial configured for testnet |
| Production | Stellar Mainnet | After full audit |

---

## 📝 Dev Log (Ongoing)

### 2026-04-24 — Project Kickoff
- Read AfterLife V2 PRD in full
- Existing codebase is EVM/Solidity-based (V1)
- Decision: Full clean rebuild — new Soroban contract + new frontend
- Retaining: Business logic, state machine, role model, vesting types, 10% fee
- Removing: Wagmi, Viem, RainbowKit, Hardhat, Solidity, EVM dependencies, multi-chain
- Adding: Stellar SDK, Stellar Wallets Kit, Soroban SDK (Rust)
- Created `mind.md`, `todo.md`, implementation plan

### 2026-12-22 — V2.1 rebuild, step by step
- Contract: constructor replaces the open `initialize`; instance TTL bumped on every call;
  guardian strict-majority vote (`Votes(owner)` key, `get_vote_status`); dead vaults frozen;
  owner cannot be their own heir; one `vesting()` for claim and view; tests now compile
  (`mod test;` was missing, so CI ran zero contract tests).
- Public ABI kept: the new frontend also runs against builds from before the vote, and falls
  back to single-guardian rules when `get_vote_status` is missing.
- Frontend: SDK `rpc.Server` pipeline, typed client, client-side five-state machine with tests,
  TanStack Query hooks, Stellar Wallets Kit, on-chain event log.
- Design (since replaced by the picture scroll): Hallmark, theme Kiln (Boska over Geist, ember accent, heat ramp = inactivity heat).
  3D: hourglass (inactivity timer), strongbox (owner: deposit, clock, check-in), lanterns and padlock (guardian vote), coin tube and tray (heir: vesting and claims), stars + ember dust; all share one studio (Studio.tsx) and materials (materials.tsx).
- Redeployed to testnet with `scripts/deploy.sh`: `CA4N2DMPCWZ4FQR56FKHTYQ7CRD37RGWIGYFRICKO7FRI5Z223W2UJCS`,
  replacing `CD7RLGB56JISA45WJMFCGFASGO2CTZBFUPEPWDH62WWHBIMQHUFFPNRA`.
- Redeployed again, same code, so the 10% fee goes to the admin wallet
  `GDC347XD3YFOE4V53HZUEEXCBRL3AUAASZE7U6WPBFKHVXWRZBXI2YY5`: `CBH7MXBVFTBCCS4UI43W3D4YS4NS3NNYORLYVHDQ3R4NJZO3B7HELGHU`.
- To do: raise MIN_THRESHOLD / GRACE before mainnet; audit.

---

## 🔴 Known Risks & Blockers

| Risk | Mitigation |
|---|---|
| Soroban storage auto-expiry | Use `extend_ttl()` on critical storage entries |
| Ledger count drift | Document conversion: 1 day ≈ 17,280 ledgers |
| Varial wallet availability | Fallback prompts for Albedo/xBull |
| Large state on-chain | Use `Persistent` storage wisely; avoid storing full arrays |

---

## 💡 Key Lessons from V1

1. Never hardcode EVM timestamps — use ledger-native time units
2. Multi-chain adds complexity early on — solve single-chain first
3. The `confirm_inactivity` guard (threshold check) MUST be on-chain, not UI-side
4. Pull-over-push for asset transfers prevents batch-revert attacks
5. A 3D background (Three.js) was expensive — V2 now paints its scenes in 2D

---

*Last updated: 2026-12-22*
