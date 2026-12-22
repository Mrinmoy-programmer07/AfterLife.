#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, Env, String,
};

const XLM: i128 = 10_000_000; // stroops

struct Ctx<'a> {
    env: Env,
    client: AfterLifeContractClient<'a>,
    token: TokenClient<'a>,
    platform: Address,
    owner: Address,
}

fn setup() -> Ctx<'static> {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(admin);
    let token_id = sac.address();
    let platform = Address::generate(&env);

    let id = env.register(AfterLifeContract, (token_id.clone(), platform.clone()));
    let client = AfterLifeContractClient::new(&env, &id);
    let token = TokenClient::new(&env, &token_id);

    let owner = Address::generate(&env);
    StellarAssetClient::new(&env, &token_id).mint(&owner, &(1_000 * XLM));

    Ctx { env, client, token, platform, owner }
}

fn advance(env: &Env, by: u32) {
    env.ledger().with_mut(|l| l.sequence_number += by);
}

/// What a `try_` call returns when the contract refuses with `e`.
fn refused<T>(e: Error) -> Result<T, Result<soroban_sdk::Error, soroban_sdk::InvokeError>> {
    Err(Ok(e.into()))
}

fn name(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

/// Registered owner (threshold 24) with `n` guardians.
fn with_guardians(c: &Ctx, n: u32) -> std::vec::Vec<Address> {
    c.client.register(&c.owner, &24);
    (0..n)
        .map(|_| {
            let g = Address::generate(&c.env);
            c.client.add_guardian(&c.owner, &name(&c.env, "guardian"), &g);
            g
        })
        .collect()
}

// ---------------------------------------------------------------------------
// Construction and registration
// ---------------------------------------------------------------------------

#[test]
fn constructor_stores_config() {
    let c = setup();
    let (token, platform) = c.client.get_config();
    assert_eq!(token, c.token.address);
    assert_eq!(platform, c.platform);
}

#[test]
fn register_creates_an_active_protocol() {
    let c = setup();
    c.client.register(&c.owner, &24);
    let p = c.client.get_protocol(&c.owner).unwrap();
    assert!(p.is_registered && !p.is_dead);
    assert_eq!(p.inactivity_threshold_ledgers, 24);
    assert!(c.client.is_registered(&c.owner));
}

#[test]
fn register_rejects_short_threshold_and_duplicates() {
    let c = setup();
    assert_eq!(c.client.try_register(&c.owner, &23), refused(Error::ThresholdTooShort));
    c.client.register(&c.owner, &24);
    assert_eq!(c.client.try_register(&c.owner, &24), refused(Error::AlreadyRegistered));
}

#[test]
fn unregistered_owner_is_refused() {
    let c = setup();
    assert_eq!(c.client.try_prove_life(&c.owner), refused(Error::NotRegistered));
    assert!(c.client.get_protocol(&c.owner).is_none());
}

// ---------------------------------------------------------------------------
// Guardians and beneficiaries
// ---------------------------------------------------------------------------

#[test]
fn guardian_add_remove_and_fix() {
    let c = setup();
    let gs = with_guardians(&c, 2);
    assert_eq!(c.client.get_guardians(&c.owner).len(), 2);

    assert_eq!(
        c.client.try_add_guardian(&c.owner, &name(&c.env, "dup"), &gs[0]),
        refused(Error::GuardianExists)
    );
    assert_eq!(
        c.client.try_add_guardian(&c.owner, &name(&c.env, "me"), &c.owner),
        refused(Error::CannotBeSelf)
    );

    c.client.set_guardian_fixed(&c.owner, &gs[0], &true);
    assert_eq!(c.client.try_remove_guardian(&c.owner, &gs[0]), refused(Error::FixedGuardian));
    c.client.remove_guardian(&c.owner, &gs[1]);
    assert_eq!(c.client.get_guardians(&c.owner).len(), 1);
}

#[test]
fn guardian_limit_is_ten() {
    let c = setup();
    with_guardians(&c, MAX_GUARDIANS);
    let extra = Address::generate(&c.env);
    assert_eq!(
        c.client.try_add_guardian(&c.owner, &name(&c.env, "x"), &extra),
        refused(Error::TooManyGuardians)
    );
}

#[test]
fn beneficiary_allocation_rules() {
    let c = setup();
    c.client.register(&c.owner, &24);
    let a = Address::generate(&c.env);
    let b = Address::generate(&c.env);

    c.client.add_beneficiary(&c.owner, &name(&c.env, "A"), &a, &6_000, &VestingType::Linear, &100);
    assert_eq!(
        c.client.try_add_beneficiary(&c.owner, &name(&c.env, "B"), &b, &5_000, &VestingType::Cliff, &100),
        refused(Error::AllocationExceeds100)
    );
    assert_eq!(
        c.client.try_add_beneficiary(&c.owner, &name(&c.env, "B"), &b, &0, &VestingType::Cliff, &100),
        refused(Error::ZeroAllocation)
    );
    assert_eq!(
        c.client.try_add_beneficiary(&c.owner, &name(&c.env, "B"), &b, &100, &VestingType::Cliff, &0),
        refused(Error::ZeroDuration)
    );
    assert_eq!(
        c.client.try_add_beneficiary(&c.owner, &name(&c.env, "me"), &c.owner, &100, &VestingType::Cliff, &10),
        refused(Error::CannotBeSelf)
    );

    c.client.remove_beneficiary(&c.owner, &a);
    assert_eq!(c.client.get_protocol(&c.owner).unwrap().total_allocation_bps, 0);
    c.client.add_beneficiary(&c.owner, &name(&c.env, "B"), &b, &10_000, &VestingType::Cliff, &100);
}

// ---------------------------------------------------------------------------
// Vault
// ---------------------------------------------------------------------------

#[test]
fn deposit_and_withdraw_move_real_xlm() {
    let c = setup();
    c.client.register(&c.owner, &24);
    c.client.deposit(&c.owner, &(100 * XLM));
    assert_eq!(c.client.get_balance(&c.owner), 100 * XLM);
    assert_eq!(c.token.balance(&c.client.address), 100 * XLM);

    c.client.withdraw(&c.owner, &(40 * XLM));
    assert_eq!(c.client.get_balance(&c.owner), 60 * XLM);
    assert_eq!(c.token.balance(&c.owner), 940 * XLM);

    assert_eq!(c.client.try_withdraw(&c.owner, &(61 * XLM)), refused(Error::InsufficientBalance));
    assert_eq!(c.client.try_deposit(&c.owner, &0), refused(Error::InvalidAmount));
}

// ---------------------------------------------------------------------------
// Heartbeat and the inactivity vote
// ---------------------------------------------------------------------------

#[test]
fn guardian_cannot_vote_before_the_threshold() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    advance(&c.env, 24);
    assert_eq!(c.client.try_confirm_inactivity(&gs[0], &c.owner), refused(Error::OwnerStillActive));
}

#[test]
fn stranger_cannot_vote() {
    let c = setup();
    with_guardians(&c, 1);
    advance(&c.env, 25);
    let stranger = Address::generate(&c.env);
    assert_eq!(c.client.try_confirm_inactivity(&stranger, &c.owner), refused(Error::NotGuardian));
}

#[test]
fn single_guardian_declares_death() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    c.client.deposit(&c.owner, &(50 * XLM));
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);

    let p = c.client.get_protocol(&c.owner).unwrap();
    assert!(p.is_dead);
    assert_eq!(p.initial_vault_balance, 50 * XLM);
    assert_eq!(c.client.try_confirm_inactivity(&gs[0], &c.owner), refused(Error::AlreadyDead));
}

#[test]
fn three_guardians_need_two_votes() {
    let c = setup();
    let gs = with_guardians(&c, 3);
    advance(&c.env, 25);

    c.client.confirm_inactivity(&gs[0], &c.owner);
    assert!(!c.client.get_protocol(&c.owner).unwrap().is_dead);
    let vs = c.client.get_vote_status(&c.owner);
    assert_eq!((vs.voters.len(), vs.required), (1, 2));

    assert_eq!(c.client.try_confirm_inactivity(&gs[0], &c.owner), refused(Error::AlreadyVoted));

    c.client.confirm_inactivity(&gs[1], &c.owner);
    assert!(c.client.get_protocol(&c.owner).unwrap().is_dead);
    assert_eq!(c.client.get_vote_status(&c.owner).voters.len(), 0);
}

#[test]
fn heartbeat_clears_votes_and_resets_the_clock() {
    let c = setup();
    let gs = with_guardians(&c, 3);
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);

    c.client.prove_life(&c.owner);
    assert_eq!(c.client.get_vote_status(&c.owner).voters.len(), 0);
    assert_eq!(
        c.client.get_protocol(&c.owner).unwrap().last_heartbeat_ledger,
        c.env.ledger().sequence()
    );
    assert_eq!(c.client.try_confirm_inactivity(&gs[1], &c.owner), refused(Error::OwnerStillActive));
}

#[test]
fn removed_guardian_vote_no_longer_counts() {
    let c = setup();
    let gs = with_guardians(&c, 3);
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);
    c.client.remove_guardian(&c.owner, &gs[0]);
    // 2 guardians left: majority is 2, and the removed vote is gone
    let vs = c.client.get_vote_status(&c.owner);
    assert_eq!((vs.voters.len(), vs.required), (0, 2));
}

// ---------------------------------------------------------------------------
// Death freezes the vault's plan
// ---------------------------------------------------------------------------

#[test]
fn dead_vault_is_frozen() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    c.client.deposit(&c.owner, &(10 * XLM));
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);

    assert_eq!(c.client.try_deposit(&c.owner, &XLM), refused(Error::ProtocolDead));
    assert_eq!(c.client.try_withdraw(&c.owner, &XLM), refused(Error::ProtocolDead));
    let g = Address::generate(&c.env);
    assert_eq!(
        c.client.try_add_guardian(&c.owner, &name(&c.env, "late"), &g),
        refused(Error::ProtocolDead)
    );
    assert_eq!(c.client.try_remove_guardian(&c.owner, &gs[0]), refused(Error::ProtocolDead));
    assert_eq!(c.client.try_update_threshold(&c.owner, &100), refused(Error::ProtocolDead));
}

// ---------------------------------------------------------------------------
// Claims
// ---------------------------------------------------------------------------

#[test]
fn linear_claim_pays_vested_share_minus_fee() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    let heir = Address::generate(&c.env);
    c.client.add_beneficiary(&c.owner, &name(&c.env, "heir"), &heir, &5_000, &VestingType::Linear, &100);
    c.client.deposit(&c.owner, &(200 * XLM));

    assert_eq!(c.client.try_claim(&heir, &c.owner), refused(Error::ProtocolActive));

    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);
    advance(&c.env, 50); // half the vesting duration

    let info = c.client.get_claimable(&c.owner, &heir);
    assert_eq!(info.total_entitlement, 100 * XLM);
    assert_eq!(info.claimable, 50 * XLM);

    c.client.claim(&heir, &c.owner);
    assert_eq!(c.token.balance(&heir), 45 * XLM); // 50 minus 10%
    assert_eq!(c.token.balance(&c.platform), 5 * XLM);
    assert_eq!(c.client.get_balance(&c.owner), 150 * XLM);
    assert_eq!(c.client.try_claim(&heir, &c.owner), refused(Error::NothingToClaim));

    advance(&c.env, 100); // fully vested
    c.client.claim(&heir, &c.owner);
    assert_eq!(c.token.balance(&heir), 90 * XLM);
    assert_eq!(c.client.get_claimable(&c.owner, &heir).already_claimed, 100 * XLM);
}

#[test]
fn cliff_claim_waits_for_the_full_duration() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    let heir = Address::generate(&c.env);
    c.client.add_beneficiary(&c.owner, &name(&c.env, "heir"), &heir, &10_000, &VestingType::Cliff, &60);
    c.client.deposit(&c.owner, &(10 * XLM));
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);

    advance(&c.env, 59);
    assert_eq!(c.client.try_claim(&heir, &c.owner), refused(Error::NothingToClaim));
    advance(&c.env, 1);
    c.client.claim(&heir, &c.owner);
    assert_eq!(c.token.balance(&heir), 9 * XLM);
    assert_eq!(c.client.get_balance(&c.owner), 0);
}

#[test]
fn non_beneficiary_cannot_claim() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);
    let stranger = Address::generate(&c.env);
    assert_eq!(c.client.try_claim(&stranger, &c.owner), refused(Error::NotBeneficiary));
}

// ---------------------------------------------------------------------------
// Revival
// ---------------------------------------------------------------------------

#[test]
fn owner_revives_inside_the_grace_window() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    let heir = Address::generate(&c.env);
    c.client.add_beneficiary(&c.owner, &name(&c.env, "heir"), &heir, &10_000, &VestingType::Linear, &10);
    c.client.deposit(&c.owner, &(10 * XLM));
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);
    advance(&c.env, 10);
    c.client.claim(&heir, &c.owner);

    assert_eq!(c.client.get_revive_status(&c.owner), (true, REVIVE_GRACE_LEDGERS - 10));
    c.client.prove_life(&c.owner);

    let p = c.client.get_protocol(&c.owner).unwrap();
    assert!(!p.is_dead);
    assert_eq!(c.client.get_beneficiaries(&c.owner).get(0).unwrap().amount_claimed, 0);
    assert_eq!(c.client.get_balance(&c.owner), 0);
    assert_eq!(c.client.get_revive_status(&c.owner), (false, 0));
}

#[test]
fn revival_fails_once_the_window_closes() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    advance(&c.env, 25);
    c.client.confirm_inactivity(&gs[0], &c.owner);

    advance(&c.env, REVIVE_GRACE_LEDGERS - 1);
    assert_eq!(c.client.get_revive_status(&c.owner), (true, 1));
    advance(&c.env, 1);
    assert_eq!(c.client.get_revive_status(&c.owner), (false, 0));
    assert_eq!(c.client.try_prove_life(&c.owner), refused(Error::GracePeriodExpired));
}

#[test]
fn update_threshold_counts_as_a_heartbeat() {
    let c = setup();
    let gs = with_guardians(&c, 1);
    advance(&c.env, 25);
    c.client.update_threshold(&c.owner, &48);
    assert_eq!(c.client.try_confirm_inactivity(&gs[0], &c.owner), refused(Error::OwnerStillActive));
    assert_eq!(c.client.try_update_threshold(&c.owner, &5), refused(Error::ThresholdTooShort));
}
