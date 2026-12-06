import type { Frame, Page } from "playwright-core";
import {
  clickConsentButton,
  consentStillVisible,
  hideConsentLayers,
  type ConsentWords,
} from "./consentInPage.js";

export type ConsentAction = "rejected" | "accepted" | "hidden" | "none";

export interface ConsentOutcome {
  action: ConsentAction;
  mayStillShow: boolean;
}

const container =
  "cookie-?(banner|consent|notice|bar|law|dialog|popup|wall|modal|overlay)|consent|gdpr|onetrust|didomi|truste|cookiebot|usercentrics|sp_message|qc-cmp|fc-consent|fc-dialog|osano|cky-consent|cmplz|klaro|termly|cmp-?(container|banner|box|dialog|root|wrapper)";

const text =
  "\\b(we|this site|this website|our site) uses? cookies\\b|\\bcookie (settings|preferences|policy|notice|consent)\\b|\\bconsent\\b|\\baccept (all )?cookies\\b|\\byour privacy\\b|\\bprivacy (choices|settings|preferences)\\b|\\bmanage (cookies|preferences|options)\\b";

const rejectButtons = [
  "^reject( all)?( cookies)?$",
  "^decline( all)?( cookies)?$",
  "^(use )?(only )?(strictly )?(necessary|essential)( cookies)?( only)?$",
  "^accept (only )?(necessary|essential)( cookies)?( only)?$",
  "^refuse( all)?$",
  "^deny( all)?$",
  "^continue without (accepting|agreeing)$",
];

const acceptButtons = [
  "^accept( all)?( cookies)?$",
  "^accept (&|and) (close|continue)$",
  "^(i )?agree( to all)?$",
  "^allow( all)?( cookies)?$",
  "^got it$",
  "^ok(ay)?$",
  "^consent$",
  "^continue$",
];

const consentFrame = new RegExp(container, "i");

function wordsWith(buttons: string[]): ConsentWords {
  return { container, text, buttons };
}

async function clickIn(options: {
  frames: Frame[];
  buttons: string[];
  mainFrame: Frame;
}): Promise<boolean> {
  for (const frame of options.frames) {
    const insideConsentFrame =
      frame !== options.mainFrame &&
      consentFrame.test(`${frame.url()} ${frame.name()}`);
    if (frame !== options.mainFrame && !insideConsentFrame) continue;
    const clicked = await frame
      .evaluate(clickConsentButton, {
        words: wordsWith(options.buttons),
        insideConsentFrame,
      })
      .catch(() => false);
    if (clicked) return true;
  }
  return false;
}

async function settle(page: Page): Promise<void> {
  await page
    .waitForLoadState("networkidle", { timeout: 5_000 })
    .catch(() => undefined);
  await page.waitForTimeout(500);
}

export async function dismissConsent(page: Page): Promise<ConsentOutcome> {
  const hidden = await page.evaluate(hideConsentLayers, wordsWith([]));
  const stillVisible = () => page.evaluate(consentStillVisible, wordsWith([]));
  const consentFrameShown = page
    .frames()
    .some(
      (frame) =>
        frame !== page.mainFrame() &&
        consentFrame.test(`${frame.url()} ${frame.name()}`),
    );
  if (!(await stillVisible()) && !(hidden === 0 && consentFrameShown)) {
    return { action: hidden > 0 ? "hidden" : "none", mayStillShow: false };
  }
  const frames = page.frames();
  const mainFrame = page.mainFrame();
  let action: ConsentAction = hidden > 0 ? "hidden" : "none";
  if (await clickIn({ frames, buttons: rejectButtons, mainFrame })) {
    action = "rejected";
  } else if (await clickIn({ frames, buttons: acceptButtons, mainFrame })) {
    action = "accepted";
  }
  if (action === "rejected" || action === "accepted") {
    await settle(page);
    await page.evaluate(hideConsentLayers, wordsWith([]));
  }
  return { action, mayStillShow: await stillVisible() };
}
