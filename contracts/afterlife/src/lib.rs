#![no_std]

mod errors;
mod storage;
mod types;

pub use errors::Error;
pub use types::*;

use soroban_sdk::{
    contract, contractimpl, panic_with_error, symbol_short, token, Address, Env, String, Vec,
};

// ---------------------------------------------------------------------------
// Constants (testnet values: small so a full cycle fits in minutes)
// ---------------------------------------------------------------------------

/// Maximum guardians per protocol
pub const MAX_GUARDIANS: u32 = 10;
/// Maximum beneficiaries per protocol
pub const MAX_BENEFICIARIES: u32 = 20;
/// Platform fee on every claim: 10%
pub const PLATFORM_FEE_BPS: i128 = 1_000;
/// Revival window after a death declaration: 120 ledgers, about 10 minutes
pub const REVIVE_GRACE_LEDGERS: u32 = 120;
/// Minimum inactivity threshold: 24 ledgers, about 2 minutes
pub const MIN_THRESHOLD_LEDGERS: u32 = 24;
/// Basis points in 100%
const BPS: u32 = 10_000;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

fn load(env: &Env, owner: &Address) -> Protocol {
    storage::get_protocol(env, owner).unwrap_or_else(|| panic_with_error!(env, Error::NotRegistered))
}

/// Loads the caller's protocol and refuses while death is declared: a dead
/// vault's configuration is frozen until the owner revives it.
fn load_alive(env: &Env, owner: &Address) -> Protocol {
    let p = load(env, owner);
    if p.is_dead {
        panic_with_error!(env, Error::ProtocolDead);
    }
    p
}

/// The ledger after which guardians may start voting.
fn deadline(p: &Protocol) -> u32 {
    p.last_heartbeat_ledger
        .saturating_add(p.inactivity_threshold_ledgers)
}

/// End of the revival window (exclusive).
fn grace_end(p: &Protocol) -> u32 {
    p.death_declaration_ledger
        .saturating_add(REVIVE_GRACE_LEDGERS)
}

// ---------------------------------------------------------------------------
// Contract
// ---------------------------------------------------------------------------

#[contract]
pub struct AfterLifeContract;

#[contractimpl]
impl AfterLifeContract {
    // -----------------------------------------------------------------------
    // Construction (runs once, atomically with deployment)
    // -----------------------------------------------------------------------

    /// Stores the native XLM token and the platform treasury. Running at
    /// deploy time closes the V1 gap where anyone could call `initialize`
    /// first and point the fee at their own wallet.
    pub fn __constructor(env: Env, native_token: Address, platform_wallet: Address) {
        if storage::is_initialized(&env) {
            panic_with_error!(&env, Error::AlreadyInitialized);
        }
        storage::set_config(&env, &native_token, &platform_wallet);
    }

    // -----------------------------------------------------------------------
    // Owner: registration and configuration
    // -----------------------------------------------------------------------

    /// Registers a protocol for `caller` with an inactivity threshold in ledgers.
    pub fn register(env: Env, caller: Address, threshold_ledgers: u32) {
        caller.require_auth();
        storage::bump_instance(&env);

        if threshold_ledgers < MIN_THRESHOLD_LEDGERS {
            panic_with_error!(&env, Error::ThresholdTooShort);
        }
        if storage::has_protocol(&env, &caller) {
            panic_with_error!(&env, Error::AlreadyRegistered);
        }

        let protocol = Protocol {
            is_registered: true,
            last_heartbeat_ledger: env.ledger().sequence(),
            inactivity_threshold_ledgers: threshold_ledgers,
            is_dead: false,
            initial_vault_balance: 0,
            vesting_start_ledger: 0,
            total_allocation_bps: 0,
            death_declaration_ledger: 0,
        };

        storage::set_protocol(&env, &caller, &protocol);
        storage::set_guardians(&env, &caller, &Vec::new(&env));
        storage::set_beneficiaries(&env, &caller, &Vec::new(&env));
        storage::set_balance(&env, &caller, &0i128);

        env.events()
            .publish((symbol_short!("register"), caller), threshold_ledgers);
    }

    /// Changes the inactivity threshold. Counts as a heartbeat, since only a
    /// living owner can sign it.
    pub fn update_threshold(env: Env, caller: Address, new_threshold: u32) {
        caller.require_auth();
        storage::bump_instance(&env);

        if new_threshold < MIN_THRESHOLD_LEDGERS {
            panic_with_error!(&env, Error::ThresholdTooShort);
        }
        let mut protocol = load_alive(&env, &caller);
        protocol.inactivity_threshold_ledgers = new_threshold;
        protocol.last_heartbeat_ledger = env.ledger().sequence();
        storage::set_protocol(&env, &caller, &protocol);
        storage::clear_votes(&env, &caller);

        env.events()
            .publish((symbol_short!("threshold"), caller), new_threshold);
    }

    // -----------------------------------------------------------------------
    // Owner: heartbeat and revival
    // -----------------------------------------------------------------------

    /// Proof of life. Resets the inactivity timer and clears any pending
    /// guardian votes. After a death declaration it revives the protocol,
    /// but only inside the grace window.
    pub fn prove_life(env: Env, caller: Address) {
        caller.require_auth();
        storage::bump_instance(&env);

        let mut protocol = load(&env, &caller);
        let now = env.ledger().sequence();

        if protocol.is_dead {
            if now >= grace_end(&protocol) {
                panic_with_error!(&env, Error::GracePeriodExpired);
            }

            protocol.is_dead = false;
            protocol.vesting_start_ledger = 0;
            protocol.initial_vault_balance = 0;
            protocol.death_declaration_ledger = 0;
            protocol.last_heartbeat_ledger = now;

            // The next declaration snapshots the (possibly reduced) balance
            // again, so claimed counters restart from zero.
            let mut beneficiaries = storage::get_beneficiaries(&env, &caller);
            for i in 0..beneficiaries.len() {
                let mut b = beneficiaries.get(i).unwrap();
                b.amount_claimed = 0;
                beneficiaries.set(i, b);
            }
            storage::set_beneficiaries(&env, &caller, &beneficiaries);

            env.events()
                .publish((symbol_short!("revived"), caller.clone()), now);
        } else {
            protocol.last_heartbeat_ledger = now;
            env.events()
                .publish((symbol_short!("pulse"), caller.clone()), now);
        }

        storage::set_protocol(&env, &caller, &protocol);
        storage::clear_votes(&env, &caller);
    }
}
