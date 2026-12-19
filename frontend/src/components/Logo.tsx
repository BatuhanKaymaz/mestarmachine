import { SITE } from "@/lib/site";

/** Firmanın logosu: yıldız ve M. */
export const Logo = () => (
  <>
    <svg viewBox="0 38 837 917" width="34" height="37" aria-hidden="true"><path fill="#375ea6" d="M384 40L482 372L815 377L603 594L547 540L652 444L452 442L380 205L322 435L119 438L278 584L220 795L360 706V783L121 953L214 601L0 394V379L284 377Z"/><path fill="#1e2447" d="M376 392L600 621L834 393L835 935H744L743 630L607 757L473 632L469 935H376Z"/></svg>
    <span translate="no">{SITE.name}</span>
  </>
);
