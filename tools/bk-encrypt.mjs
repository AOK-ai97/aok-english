// Foydalanish: node tools/bk-encrypt.mjs baza.json data/bk/NOM.enc  — faqat OCHIQ kalit bilan shifrlaydi
import crypto from "node:crypto"; import fs from "node:fs";
const PUB = "28064/WeEnQJiUT0MCJt4/vLz4s3nRgFfGWw+J4h+D4=";
const [, , inp, out] = process.argv; const data = fs.readFileSync(inp);
JSON.parse(data); // to'g'ri JSON ekanini tekshirish
const pub = crypto.createPublicKey({key: Buffer.concat([Buffer.from("302a300506032b656e032100", "hex"), Buffer.from(PUB, "base64")]), format: "der", type: "spki"});
const eph = crypto.generateKeyPairSync("x25519");
const key = crypto.createHash("sha256").update(crypto.diffieHellman({privateKey: eph.privateKey, publicKey: pub})).digest();
const iv = crypto.randomBytes(12); const c = crypto.createCipheriv("aes-256-gcm", key, iv); const ct = Buffer.concat([c.update(data), c.final()]);
fs.writeFileSync(out, JSON.stringify({v: 1, epk: eph.publicKey.export({format: "der", type: "spki"}).subarray(-32).toString("base64"), iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), ct: ct.toString("base64")}));
console.log("shifrlandi:", out, data.length, "bayt");
