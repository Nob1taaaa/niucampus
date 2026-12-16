import assert from "node:assert/strict";
import { stickers, getSticker, stickerFor, postSticker } from "../src/lib/stickers.ts";
import {existsSync} from "node:fs";
assert.equal(stickers.length,80);
assert.equal(new Set(stickers.map(s=>s.id)).size,80);
for(const s of stickers){
  assert.equal(getSticker(s.id),s);
  assert.ok(existsSync(new URL("../public/"+s.file+".webp",import.meta.url)));
}
for(const [title,id] of Object.entries({
  "DSA textbook":"books","Laptop charger":"borrow","Football jersey":"jersey",
  "Bluetooth earbuds":"earbuds","Casio calculator":"calculator","green backpack":"backpack",
  "Guitar jam":"music","Open Mic Night":"mic","Biology notes":"notes","Lost ID card":"id card",
  "Basketball":"basketball","Blue water bottle":"bottle","Game controller":"gaming",
  "Badminton match":"badminton","Design workshop":"design","Notebook":"notes","unknown":"other"
})) assert.equal(stickerFor(title,"other"),id,title);
assert.equal(postSticker("ride","NIU → KP-II Metro"),"metro");
assert.equal(postSticker("food","Lunch at Maggi Point","Maggi Point"),"noodles");
assert.equal(postSticker("food","Pizza","Main Canteen","coffee"),"coffee");
assert.equal(postSticker("food","Pizza","Main Canteen","invalid"),"pizza");
assert.equal(postSticker("food","Lunch at Main Canteen","Main Canteen"),"sandwich");
console.log("Sticker checks passed");
