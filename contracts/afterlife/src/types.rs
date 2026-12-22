use soroban_sdk::{contracttype, Address, String, Vec};

/// Vesting schedule type
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum VestingType {
    /// Proportional unlock over the duration
    Linear,
    /// Full unlock once the duration has passed
    Cliff,
}

/// Per-owner protocol state.
///
/// Field names are part of the public ABI: the frontend decodes this struct
/// by name, so new state lives under its own storage key instead.
#[contracttype]
#[derive(Clone, Debug)]
pub struct Protocol {
    pub is_registered: bool,
    /// Ledger sequence of the last heartbeat
    pub last_heartbeat_ledger: u32,
    /// Ledgers of inactivity before guardians may vote
    pub inactivity_threshold_ledgers: u32,
    pub is_dead: bool,
    /// Vault balance snapshotted at the death declaration (vesting base)
    pub initial_vault_balance: i128,
    /// Ledger when vesting started (the death declaration ledger)
    pub vesting_start_ledger: u32,
    /// Sum of all beneficiary allocations in basis points (max 10_000)
    pub total_allocation_bps: u32,
    /// Ledger when death was declared (start of the revival grace period)
    pub death_declaration_ledger: u32,
}

/// A trusted guardian. Guardians vote on inactivity and never touch funds.
#[contracttype]
#[derive(Clone, Debug)]
pub struct Guardian {
    pub name: String,
    pub wallet: Address,
    /// Fixed guardians cannot be removed until the owner unfixes them
    pub is_fixed: bool,
}

/// A beneficiary with an allocation and a vesting schedule.
#[contracttype]
#[derive(Clone, Debug)]
pub struct Beneficiary {
    pub name: String,
    pub wallet: Address,
    /// Basis points: 5000 = 50%
    pub allocation_bps: u32,
    /// Total already claimed in stroops, platform fee included
    pub amount_claimed: i128,
    pub vesting_type: VestingType,
    /// Ledgers after the death declaration until vesting completes
    pub vesting_duration_ledgers: u32,
}

/// Returned by `get_claimable`.
#[contracttype]
#[derive(Clone, Debug)]
pub struct ClaimInfo {
    pub claimable: i128,
    pub total_entitlement: i128,
    pub already_claimed: i128,
    pub vested_amount: i128,
}

/// Returned by `get_vote_status`.
#[contracttype]
#[derive(Clone, Debug)]
pub struct VoteStatus {
    /// Current guardians that confirmed inactivity in this round
    pub voters: Vec<Address>,
    /// Votes needed to declare death: a strict majority of current guardians
    pub required: u32,
}
