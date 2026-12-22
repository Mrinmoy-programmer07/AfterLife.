use crate::types::{Beneficiary, Guardian, Protocol};
use soroban_sdk::{contracttype, Address, Env, Vec};

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

#[contracttype]
pub enum DataKey {
    /// Contract initialized flag (instance)
    Initialized,
    /// Native XLM token contract address (instance)
    NativeToken,
    /// Platform treasury wallet (instance)
    PlatformWallet,
    /// Protocol state for an owner (persistent)
    Protocol(Address),
    /// Guardians of an owner (persistent)
    Guardians(Address),
    /// Beneficiaries of an owner (persistent)
    Beneficiaries(Address),
    /// XLM balance in stroops held for an owner (persistent)
    Balance(Address),
    /// Guardians that confirmed inactivity in the current round (persistent)
    Votes(Address),
}

// ---------------------------------------------------------------------------
// TTL: persistent entries live ~90 days and are bumped on every touch.
// The instance (config) is bumped on every call so it can never expire.
// ---------------------------------------------------------------------------

const BUMP_AMOUNT: u32 = 1_555_200; // ~90 days in ledgers
const LIFETIME_THRESHOLD: u32 = 777_600; // ~45 days

fn bump(env: &Env, key: &DataKey) {
    env.storage()
        .persistent()
        .extend_ttl(key, LIFETIME_THRESHOLD, BUMP_AMOUNT);
}

pub fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(LIFETIME_THRESHOLD, BUMP_AMOUNT);
}

fn get_or<V>(env: &Env, key: DataKey, default: V) -> V
where
    V: soroban_sdk::TryFromVal<Env, soroban_sdk::Val>,
{
    match env.storage().persistent().get::<DataKey, V>(&key) {
        Some(v) => {
            bump(env, &key);
            v
        }
        None => default,
    }
}

fn put<V>(env: &Env, key: DataKey, value: &V)
where
    V: soroban_sdk::IntoVal<Env, soroban_sdk::Val>,
{
    env.storage().persistent().set(&key, value);
    bump(env, &key);
}

// ---------------------------------------------------------------------------
// Config (instance)
// ---------------------------------------------------------------------------

pub fn is_initialized(env: &Env) -> bool {
    env.storage().instance().has(&DataKey::Initialized)
}

pub fn set_config(env: &Env, native_token: &Address, platform_wallet: &Address) {
    let s = env.storage().instance();
    s.set(&DataKey::NativeToken, native_token);
    s.set(&DataKey::PlatformWallet, platform_wallet);
    s.set(&DataKey::Initialized, &true);
    bump_instance(env);
}

pub fn native_token(env: &Env) -> Address {
    env.storage().instance().get(&DataKey::NativeToken).unwrap()
}

pub fn platform_wallet(env: &Env) -> Address {
    env.storage()
        .instance()
        .get(&DataKey::PlatformWallet)
        .unwrap()
}

// ---------------------------------------------------------------------------
// Protocol
// ---------------------------------------------------------------------------

pub fn has_protocol(env: &Env, owner: &Address) -> bool {
    env.storage()
        .persistent()
        .has(&DataKey::Protocol(owner.clone()))
}

pub fn get_protocol(env: &Env, owner: &Address) -> Option<Protocol> {
    let key = DataKey::Protocol(owner.clone());
    let val = env.storage().persistent().get::<DataKey, Protocol>(&key);
    if val.is_some() {
        bump(env, &key);
    }
    val
}

pub fn set_protocol(env: &Env, owner: &Address, protocol: &Protocol) {
    put(env, DataKey::Protocol(owner.clone()), protocol);
}

// ---------------------------------------------------------------------------
// Guardians, beneficiaries, balance, votes
// ---------------------------------------------------------------------------

pub fn get_guardians(env: &Env, owner: &Address) -> Vec<Guardian> {
    get_or(env, DataKey::Guardians(owner.clone()), Vec::new(env))
}

pub fn set_guardians(env: &Env, owner: &Address, guardians: &Vec<Guardian>) {
    put(env, DataKey::Guardians(owner.clone()), guardians);
}

pub fn get_beneficiaries(env: &Env, owner: &Address) -> Vec<Beneficiary> {
    get_or(env, DataKey::Beneficiaries(owner.clone()), Vec::new(env))
}

pub fn set_beneficiaries(env: &Env, owner: &Address, beneficiaries: &Vec<Beneficiary>) {
    put(env, DataKey::Beneficiaries(owner.clone()), beneficiaries);
}

pub fn get_balance(env: &Env, owner: &Address) -> i128 {
    get_or(env, DataKey::Balance(owner.clone()), 0i128)
}

pub fn set_balance(env: &Env, owner: &Address, balance: &i128) {
    put(env, DataKey::Balance(owner.clone()), balance);
}

pub fn get_votes(env: &Env, owner: &Address) -> Vec<Address> {
    get_or(env, DataKey::Votes(owner.clone()), Vec::new(env))
}

pub fn set_votes(env: &Env, owner: &Address, votes: &Vec<Address>) {
    put(env, DataKey::Votes(owner.clone()), votes);
}

pub fn clear_votes(env: &Env, owner: &Address) {
    env.storage()
        .persistent()
        .remove(&DataKey::Votes(owner.clone()));
}
