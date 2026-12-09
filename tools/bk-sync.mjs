// 📚 Kitob bazasi: shifrlangan fayllarni ochib, botga yuklaydi. Yopiq kalit CLOUDFLARE_API_TOKEN dan hosil bo'ladi (hech qayerda saqlanmaydi).
import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path";
const CF = process.env.CF || ""; if (!CF) { console.log("CF yo'q"); process.exit(1); }
const seed = crypto.createHash("sha256").update(CF + ":aok-bk-v1").digest();
const priv = crypto.createPrivateKey({key: Buffer.concat([Buffer.from("302e020100300506032b656e04220420", "hex"), seed]), format: "der", type: "pkcs8"});
const pub = crypto.createPublicKey(priv).export({format: "der", type: "spki"}).subarray(-32).toString("base64");
console.log("BK_PUB=" + pub); // ochiq kalit — sir emas
const RT = crypto.createHash("sha256").update(CF + ":aok-render-v1").digest("hex").slice(0, 40);
const W = "https://aok-checker.ozodbekadilov092.workers.dev";
const dir = "data/bk"; const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".enc")).sort() : [];
let total = 0;
for (const f of files) {
  const e = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const epk = crypto.createPublicKey({key: Buffer.concat([Buffer.from("302a300506032b656e032100", "hex"), Buffer.from(e.epk, "base64")]), format: "der", type: "spki"});
  const key = crypto.createHash("sha256").update(crypto.diffieHellman({privateKey: priv, publicKey: epk})).digest();
  const d = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(e.iv, "base64")); d.setAuthTag(Buffer.from(e.tag, "base64"));
  const json = Buffer.concat([d.update(Buffer.from(e.ct, "base64")), d.final()]).toString("utf8");
  const r = await fetch(`${W}/bk/import?rt=${encodeURIComponent(RT)}`, {method: "POST", headers: {"content-type": "application/json"}, body: json});
  const t = await r.text(); console.log(f, r.status, t.slice(0, 200)); if (!r.ok) process.exitCode = 1; else total++;
}
console.log("yuklandi:", total, "fayl");
