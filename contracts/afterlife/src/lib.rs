#![no_std]

mod errors;
mod storage;
mod types;

#[cfg(test)]
mod test;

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

/// Votes needed to declare death: a strict majority of current guardians.
fn required_votes(guardian_count: u32) -> u32 {
    guardian_count / 2 + 1
}

/// The current round's votes, keeping only wallets that are still guardians.
fn live_votes(env: &Env, owner: &Address, guardians: &Vec<Guardian>) -> Vec<Address> {
    let mut out = Vec::new(env);
    for v in storage::get_votes(env, owner).iter() {
        if guardians.iter().any(|g| g.wallet == v) {
            out.push_back(v);
        }
    }
    out
}

/// (total entitlement, vested so far) for a beneficiary at ledger `now`.
/// Shared by `claim` and `get_claimable` so the two can never disagree.
fn vesting(p: &Protocol, b: &Beneficiary, now: u32) -> (i128, i128) {
    let entitlement = (p.initial_vault_balance * b.allocation_bps as i128) / BPS as i128;
    let elapsed = now.saturating_sub(p.vesting_start_ledger);
    let vested = if elapsed >= b.vesting_duration_ledgers {
        entitlement
    } else {
        match b.vesting_type {
            VestingType::Cliff => 0,
            VestingType::Linear => {
                (entitlement * elapsed as i128) / b.vesting_duration_ledgers as i128
            }
        }
    };
    (entitlement, vested)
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

    // -----------------------------------------------------------------------
    // Owner: guardians
    // -----------------------------------------------------------------------

    pub fn add_guardian(env: Env, caller: Address, name: String, wallet: Address) {
        caller.require_auth();
        storage::bump_instance(&env);
        load_alive(&env, &caller);

        if wallet == caller {
            panic_with_error!(&env, Error::CannotBeSelf);
        }

        let mut guardians = storage::get_guardians(&env, &caller);
        if guardians.len() >= MAX_GUARDIANS {
            panic_with_error!(&env, Error::TooManyGuardians);
        }
        for g in guardians.iter() {
            if g.wallet == wallet {
                panic_with_error!(&env, Error::GuardianExists);
            }
        }

        guardians.push_back(Guardian {
            name,
            wallet: wallet.clone(),
            is_fixed: false,
        });
        storage::set_guardians(&env, &caller, &guardians);

        env.events()
            .publish((symbol_short!("g_add"), caller), wallet);
    }

    pub fn remove_guardian(env: Env, caller: Address, wallet: Address) {
        caller.require_auth();
        storage::bump_instance(&env);
        load_alive(&env, &caller);

        let mut guardians = storage::get_guardians(&env, &caller);
        let idx = guardians
            .iter()
            .position(|g| g.wallet == wallet)
            .unwrap_or_else(|| panic_with_error!(&env, Error::GuardianNotFound)) as u32;

        if guardians.get(idx).unwrap().is_fixed {
            panic_with_error!(&env, Error::FixedGuardian);
        }

        guardians.remove(idx);
        storage::set_guardians(&env, &caller, &guardians);

        env.events()
            .publish((symbol_short!("g_rm"), caller), wallet);
    }

    /// Locks or unlocks a guardian against removal.
    pub fn set_guardian_fixed(env: Env, caller: Address, wallet: Address, fixed: bool) {
        caller.require_auth();
        storage::bump_instance(&env);
        load_alive(&env, &caller);

        let mut guardians = storage::get_guardians(&env, &caller);
        let idx = guardians
            .iter()
            .position(|g| g.wallet == wallet)
            .unwrap_or_else(|| panic_with_error!(&env, Error::GuardianNotFound)) as u32;

        let mut g = guardians.get(idx).unwrap();
        g.is_fixed = fixed;
        guardians.set(idx, g);
        storage::set_guardians(&env, &caller, &guardians);
    }

    // -----------------------------------------------------------------------
    // Owner: beneficiaries
    // -----------------------------------------------------------------------

    pub fn add_beneficiary(
        env: Env,
        caller: Address,
        name: String,
        wallet: Address,
        allocation_bps: u32,
        vesting_type: VestingType,
        duration_ledgers: u32,
    ) {
        caller.require_auth();
        storage::bump_instance(&env);
        let mut protocol = load_alive(&env, &caller);

        if wallet == caller {
            panic_with_error!(&env, Error::CannotBeSelf);
        }
        if allocation_bps == 0 {
            panic_with_error!(&env, Error::ZeroAllocation);
        }
        if duration_ledgers == 0 {
            panic_with_error!(&env, Error::ZeroDuration);
        }
        if allocation_bps > BPS || protocol.total_allocation_bps + allocation_bps > BPS {
            panic_with_error!(&env, Error::AllocationExceeds100);
        }

        let mut beneficiaries = storage::get_beneficiaries(&env, &caller);
        if beneficiaries.len() >= MAX_BENEFICIARIES {
            panic_with_error!(&env, Error::TooManyBeneficiaries);
        }
        for b in beneficiaries.iter() {
            if b.wallet == wallet {
                panic_with_error!(&env, Error::BeneficiaryExists);
            }
        }

        beneficiaries.push_back(Beneficiary {
            name,
            wallet: wallet.clone(),
            allocation_bps,
            amount_claimed: 0,
            vesting_type,
            vesting_duration_ledgers: duration_ledgers,
        });
        protocol.total_allocation_bps += allocation_bps;

        storage::set_beneficiaries(&env, &caller, &beneficiaries);
        storage::set_protocol(&env, &caller, &protocol);

        env.events()
            .publish((symbol_short!("b_add"), caller), wallet);
    }

    pub fn remove_beneficiary(env: Env, caller: Address, wallet: Address) {
        caller.require_auth();
        storage::bump_instance(&env);
        let mut protocol = load_alive(&env, &caller);

        let mut beneficiaries = storage::get_beneficiaries(&env, &caller);
        let idx = beneficiaries
            .iter()
            .position(|b| b.wallet == wallet)
            .unwrap_or_else(|| panic_with_error!(&env, Error::BeneficiaryNotFound)) as u32;

        let allocation = beneficiaries.get(idx).unwrap().allocation_bps;
        beneficiaries.remove(idx);
        protocol.total_allocation_bps -= allocation;

        storage::set_beneficiaries(&env, &caller, &beneficiaries);
        storage::set_protocol(&env, &caller, &protocol);

        env.events()
            .publish((symbol_short!("b_rm"), caller), wallet);
    }

    // -----------------------------------------------------------------------
    // Owner: vault (native XLM, in stroops)
    // -----------------------------------------------------------------------

    /// Moves `amount` stroops of XLM from the owner into the vault.
    pub fn deposit(env: Env, caller: Address, amount: i128) {
        caller.require_auth();
        storage::bump_instance(&env);

        if amount <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        // After a declaration the vesting base is fixed; a late deposit
        // would sit outside every beneficiary's entitlement.
        load_alive(&env, &caller);

        token::Client::new(&env, &storage::native_token(&env)).transfer(
            &caller,
            &env.current_contract_address(),
            &amount,
        );

        let bal = storage::get_balance(&env, &caller);
        storage::set_balance(&env, &caller, &(bal + amount));

        env.events()
            .publish((symbol_short!("deposit"), caller), amount);
    }

    /// Returns `amount` stroops to the owner. Only while alive.
    pub fn withdraw(env: Env, caller: Address, amount: i128) {
        caller.require_auth();
        storage::bump_instance(&env);

        if amount <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        load_alive(&env, &caller);

        let bal = storage::get_balance(&env, &caller);
        if bal < amount {
            panic_with_error!(&env, Error::InsufficientBalance);
        }

        // Effects before the interaction
        storage::set_balance(&env, &caller, &(bal - amount));
        token::Client::new(&env, &storage::native_token(&env)).transfer(
            &env.current_contract_address(),
            &caller,
            &amount,
        );

        env.events()
            .publish((symbol_short!("withdraw"), caller), amount);
    }

    // -----------------------------------------------------------------------
    // Guardian: inactivity vote
    // -----------------------------------------------------------------------

    /// A guardian confirms that `owner` has passed their inactivity threshold.
    /// Death is declared once a strict majority of current guardians agree;
    /// until then the protocol is pending. A heartbeat clears the round.
    pub fn confirm_inactivity(env: Env, guardian: Address, owner: Address) {
        guardian.require_auth();
        storage::bump_instance(&env);

        let mut protocol = load(&env, &owner);
        if protocol.is_dead {
            panic_with_error!(&env, Error::AlreadyDead);
        }

        let guardians = storage::get_guardians(&env, &owner);
        if !guardians.iter().any(|g| g.wallet == guardian) {
            panic_with_error!(&env, Error::NotGuardian);
        }

        let now = env.ledger().sequence();
        if now <= deadline(&protocol) {
            panic_with_error!(&env, Error::OwnerStillActive);
        }

        let mut votes = live_votes(&env, &owner, &guardians);
        if votes.iter().any(|v| v == guardian) {
            panic_with_error!(&env, Error::AlreadyVoted);
        }
        votes.push_back(guardian.clone());
        env.events()
            .publish((symbol_short!("vote"), owner.clone()), guardian);

        if votes.len() < required_votes(guardians.len()) {
            storage::set_votes(&env, &owner, &votes);
            return;
        }

        // Majority reached: declare death and start vesting
        protocol.is_dead = true;
        protocol.vesting_start_ledger = now;
        protocol.death_declaration_ledger = now;
        protocol.initial_vault_balance = storage::get_balance(&env, &owner);
        storage::set_protocol(&env, &owner, &protocol);
        storage::clear_votes(&env, &owner);

        env.events()
            .publish((symbol_short!("dead"), owner), now);
    }

    // -----------------------------------------------------------------------
    // Beneficiary: claim
    // -----------------------------------------------------------------------

    /// Claims everything vested so far from `owner`'s vault. 10% goes to the
    /// platform treasury, the rest to the beneficiary.
    pub fn claim(env: Env, caller: Address, owner: Address) {
        caller.require_auth();
        storage::bump_instance(&env);

        let protocol = load(&env, &owner);
        if !protocol.is_dead {
            panic_with_error!(&env, Error::ProtocolActive);
        }
        if protocol.vesting_start_ledger == 0 {
            panic_with_error!(&env, Error::VestingNotStarted);
        }

        let mut beneficiaries = storage::get_beneficiaries(&env, &owner);
        let idx = beneficiaries
            .iter()
            .position(|b| b.wallet == caller)
            .unwrap_or_else(|| panic_with_error!(&env, Error::NotBeneficiary)) as u32;
        let mut b = beneficiaries.get(idx).unwrap();

        let (_, vested) = vesting(&protocol, &b, env.ledger().sequence());
        if vested <= b.amount_claimed {
            panic_with_error!(&env, Error::NothingToClaim);
        }
        let claimable = vested - b.amount_claimed;

        let balance = storage::get_balance(&env, &owner);
        if balance < claimable {
            panic_with_error!(&env, Error::VaultInsolvency);
        }

        let fee = (claimable * PLATFORM_FEE_BPS) / BPS as i128;
        let payout = claimable - fee;

        // Effects before interactions
        b.amount_claimed += claimable;
        beneficiaries.set(idx, b);
        storage::set_beneficiaries(&env, &owner, &beneficiaries);
        storage::set_balance(&env, &owner, &(balance - claimable));

        let xlm = token::Client::new(&env, &storage::native_token(&env));
        let vault = env.current_contract_address();
        xlm.transfer(&vault, &caller, &payout);
        if fee > 0 {
            xlm.transfer(&vault, &storage::platform_wallet(&env), &fee);
        }

        env.events()
            .publish((symbol_short!("claim"), owner, caller), claimable);
    }

    // -----------------------------------------------------------------------
    // Views (read-only; simulate them, no signature needed)
    // -----------------------------------------------------------------------

    pub fn get_protocol(env: Env, owner: Address) -> Option<Protocol> {
        storage::get_protocol(&env, &owner)
    }

    pub fn get_guardians(env: Env, owner: Address) -> Vec<Guardian> {
        storage::get_guardians(&env, &owner)
    }

    pub fn get_beneficiaries(env: Env, owner: Address) -> Vec<Beneficiary> {
        storage::get_beneficiaries(&env, &owner)
    }

    pub fn get_balance(env: Env, owner: Address) -> i128 {
        storage::get_balance(&env, &owner)
    }

    pub fn is_registered(env: Env, owner: Address) -> bool {
        storage::get_protocol(&env, &owner)
            .map(|p| p.is_registered)
            .unwrap_or(false)
    }

    pub fn get_claimable(env: Env, owner: Address, beneficiary: Address) -> ClaimInfo {
        let empty = ClaimInfo {
            claimable: 0,
            total_entitlement: 0,
            already_claimed: 0,
            vested_amount: 0,
        };
        let protocol = match storage::get_protocol(&env, &owner) {
            Some(p) if p.is_dead && p.vesting_start_ledger != 0 => p,
            _ => return empty,
        };

        match storage::get_beneficiaries(&env, &owner)
            .iter()
            .find(|b| b.wallet == beneficiary)
        {
            Some(b) => {
                let (entitlement, vested) = vesting(&protocol, &b, env.ledger().sequence());
                ClaimInfo {
                    claimable: if vested > b.amount_claimed { vested - b.amount_claimed } else { 0 },
                    total_entitlement: entitlement,
                    already_claimed: b.amount_claimed,
                    vested_amount: vested,
                }
            }
            None => empty,
        }
    }

    /// (can revive, ledgers left in the window). Same boundary as prove_life.
    pub fn get_revive_status(env: Env, owner: Address) -> (bool, u32) {
        match storage::get_protocol(&env, &owner) {
            Some(p) if p.is_dead => {
                let now = env.ledger().sequence();
                let end = grace_end(&p);
                if now < end { (true, end - now) } else { (false, 0) }
            }
            _ => (false, 0),
        }
    }

    /// The current inactivity vote round.
    pub fn get_vote_status(env: Env, owner: Address) -> VoteStatus {
        let guardians = storage::get_guardians(&env, &owner);
        VoteStatus {
            voters: live_votes(&env, &owner, &guardians),
            required: required_votes(guardians.len()),
        }
    }

    /// (native token, platform wallet)
    pub fn get_config(env: Env) -> (Address, Address) {
        storage::bump_instance(&env);
        (storage::native_token(&env), storage::platform_wallet(&env))
    }
}
