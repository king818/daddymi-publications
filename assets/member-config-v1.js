/* daddymi777.com — membership / preview wall configuration (Phase 1).
 *
 * ONE switch for the whole site: DADDYMI_MEMBER.wallEnabled.
 *   false (DEFAULT, Phase 1) — public pages behave exactly as before;
 *           the wall engine loads and does nothing for ordinary visitors.
 *   true  (flip day, boss-approved) — on pages whose players carry
 *           data-memberwall, public visitors get the 45 s preview and
 *           signed-in members get the full version.
 *
 * Demonstration without flipping the site: append ?wall=on to any wired
 * page URL (session-scoped), ?wall=off clears it. Member state in the
 * Phase 1 demo is localStorage "daddymi-member" = "active", set from
 * the /members/ page. Production enforcement is server-side — see
 * docs/membership-architecture-v1.md §4. A static page cannot truly
 * protect a fetchable media URL; Phase 1 demonstrates the UX states.
 *
 * Prices and track counts are NEVER hardcoded in page copy (site rule):
 * pricing lives in Stripe and is decided by the boss at flip time.
 */
window.DADDYMI_MEMBER = {
  wallEnabled: false,
  previewSeconds: 45,
  memberKey: "daddymi-member",
  membersPath: "/members/",
  checkoutEnabled: false, /* Stripe checkout stays DISABLED in Phase 1 */
  strings: {
    "zh-Hans": {
      note: "您正在收听 45 秒试听 · 完整版为会员专享",
      cta: "成为会员 / 会员登录",
      member: "会员 · 完整版"
    },
    "zh-Hant": {
      note: "您正在收聽 45 秒試聽 · 完整版為會員專享",
      cta: "成為會員 / 會員登入",
      member: "會員 · 完整版"
    },
    "en": {
      note: "You are hearing a 45-second preview · The full version is for members",
      cta: "Join / Member sign-in",
      member: "Member · Full version"
    },
    "ja": {
      note: "45秒の試聴中です · フルバージョンは会員限定です",
      cta: "会員登録 / ログイン",
      member: "会員 · フルバージョン"
    },
    "ko": {
      note: "45초 미리듣기 중입니다 · 전체 버전은 회원 전용입니다",
      cta: "회원 가입 / 로그인",
      member: "회원 · 전체 버전"
    }
  }
};
