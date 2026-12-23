import { config, explorerLink, isContractConfigured } from '@/config/network';

export const REPO = 'https://github.com/Mrinmoy-programmer07/AfterLife.';

/** The closing band: one brush line, the outside links and the testnet notice. */
export function SiteFooter() {
  return (
    <footer className="al-footer al-ink">
      <div className="al-wrap">
        <p className="al-footer__line">Check in, or your guardians will</p>
        <ul className="al-footer__links">
          <li><a href={REPO} target="_blank" rel="noreferrer">Source on GitHub</a></li>
          {isContractConfigured && (
            <li><a href={explorerLink.contract(config.contractId)} target="_blank" rel="noreferrer">Contract on Stellar Expert</a></li>
          )}
          <li><a href="https://forms.gle/PqcBEm5bqUFACZWr6" target="_blank" rel="noreferrer">Send feedback</a></li>
        </ul>
        <p className="al-footer__legal">MIT licence. Testnet software, not audited: do not store real value.</p>
      </div>
    </footer>
  );
}
