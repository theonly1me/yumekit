import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { capturePage } from "../index.js";
import { decodePng } from "../testing/decodePng.js";

const article = `<main style="height:1600px;background:#ffffff;font:20px sans-serif"><h1>News of the day</h1></main>`;

function returningBanner(buttons: string): string {
  return `<!doctype html><html><head><title>Banner page</title></head>
<body style="margin:0">${article}
<div id="cookie-notice" style="position:fixed;left:0;right:0;bottom:0;height:300px;background:#ff0000">
<p>We use cookies to improve the site.</p>${buttons}</div>
<script>const banner = document.getElementById("cookie-notice"); new MutationObserver(() => { if (banner.style.display === "none") banner.style.display = "block"; }).observe(banner, { attributes: true });</script>
</body></html>`;
}

const close = (label: string) =>
  `<button onclick="document.title='${label}';this.parentElement.remove()">${label}</button>`;

const bannerWithoutButtons = `<!doctype html><html><head><title>Locked page</title></head>
<body style="margin:0;overflow:hidden">${article}
<div style="position:fixed;inset:0;background:#00000088"></div>
<div style="position:fixed;left:0;right:0;bottom:0;height:300px;background:#ff0000">
<p>This website uses cookies. Read the cookie policy.</p>
<button onclick="document.title='Clicked'">Accept all</button></div></body></html>`;

const bannerInFrame = `<!doctype html><html><head><title>Frame page</title></head>
<body style="margin:0">${article}
<iframe name="sp_message_iframe_7" style="position:fixed;left:0;bottom:0;width:100%;height:300px;border:0;background:#ff0000"
srcdoc="<body style='background:#ff0000'><button onclick='parent.document.querySelector(&quot;iframe&quot;).remove()'>Accept</button></body>"></iframe>
</body></html>`;

async function capture(html: string) {
  const folder = await mkdtemp(join(tmpdir(), "consent-"));
  const pageFile = join(folder, "page.html");
  await writeFile(pageFile, html);
  const captured = await capturePage({
    url: pathToFileURL(pageFile).href,
    destination: join(folder, "page.png"),
    widthCssPixels: 400,
    widthPixels: 400,
    findTexts: [],
    waitSeconds: 0,
    maxHeightPixels: 4000,
  });
  if (!captured.ok) throw new Error(captured.failure.message);
  const picture = await decodePng(await readFile(captured.value.file));
  return {
    page: captured.value,
    bannerPixel: picture.pixelAt({ x: 200, y: 650 }),
  };
}

describe("capturePage and consent banners", () => {
  it("closes a banner that comes back after it is hidden with its reject button", async () => {
    const { page, bannerPixel } = await capture(
      returningBanner(`${close("Accept all")}${close("Reject all")}`),
    );

    expect(page.consent).toEqual({ action: "rejected", mayStillShow: false });
    expect(page.title).toBe("Reject all");
    expect(bannerPixel).toEqual([255, 255, 255]);
  });

  it("hides a banner, its dark cover, and the scroll lock without a click", async () => {
    const { page, bannerPixel } = await capture(bannerWithoutButtons);

    expect(page.consent).toEqual({ action: "hidden", mayStillShow: false });
    expect(page.title).toBe("Locked page");
    expect(bannerPixel).toEqual([255, 255, 255]);
  });

  it("accepts a banner that comes back when it has only an accept button", async () => {
    const { page, bannerPixel } = await capture(
      returningBanner(close("Accept")),
    );

    expect(page.consent).toEqual({ action: "accepted", mayStillShow: false });
    expect(bannerPixel).toEqual([255, 255, 255]);
  });

  it("hides a banner in a consent frame", async () => {
    const { page, bannerPixel } = await capture(bannerInFrame);

    expect(page.consent).toEqual({ action: "hidden", mayStillShow: false });
    expect(bannerPixel).toEqual([255, 255, 255]);
  });

  it("reports no banner on a page without one", async () => {
    const { page } = await capture(
      `<!doctype html><html><head><title>Plain</title></head><body style="margin:0">${article}</body></html>`,
    );

    expect(page.consent).toEqual({ action: "none", mayStillShow: false });
  });
});
