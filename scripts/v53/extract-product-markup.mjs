#!/usr/bin/env node
/**
 * Pull the approved v5.3 product graphics and the six hero scenes out of the
 * homepage markup, and write content/v53/product-markup.json for the product hub
 * and detail pages. zh-hans is converted from the Traditional markup.
 */
import fs from "node:fs";
import * as OpenCC from "opencc-js";

const toHans = OpenCC.Converter({ from: "hk", to: "cn" });

const root = new URL("../..", import.meta.url);
const read = (name) => fs.readFileSync(new URL(`content/v53/${name}`, root), "utf8");

const GRAPHIC_KEYS = ["geo", "web", "studio", "calendar", "ads", "listening", "crm", "ops", "platform", "gtm", "sme", "creator"];
const SCENE_KEYS = ["geo", "listening", "studio", "crm", "adcopilot", "platform"];

function cards(html) {
  const out = {};
  for (const key of GRAPHIC_KEYS) {
    const start = html.indexOf(`data-product="${key}"`);
    if (start < 0) throw new Error(`missing card ${key}`);
    const slice = html.slice(start, html.indexOf("</article>", start));
    const gfx = slice.match(/<div class="gfx">([\s\S]*?)<\/div><div class="steps"/);
    const title = slice.match(/<h3 class="mini-title">([^<]+)<\/h3>/);
    const desc = slice.match(/<p class="mini-desc">([^<]+)<\/p>/);
    const cat = slice.match(/<div class="mini-cat">([^<]+)<\/div>/);
    if (!gfx || !title || !desc) throw new Error(`incomplete card ${key}`);
    out[key] = { gfx: gfx[1], title: title[1], desc: desc[1], cat: cat?.[1] ?? "" };
  }
  return out;
}

function scenes(html) {
  const out = {};
  for (const key of SCENE_KEYS) {
    const open = `<div class="hfs-mv is-active" data-mv="${key}">`;
    const alt = `<div class="hfs-mv" data-mv="${key}">`;
    const start = html.includes(open) ? html.indexOf(open) : html.indexOf(alt);
    if (start < 0) throw new Error(`missing scene ${key}`);
    const tag = html.startsWith(open, start) ? open : alt;
    let i = start + tag.length;
    let depth = 1;
    while (i < html.length && depth > 0) {
      const nextOpen = html.indexOf("<div", i);
      const nextClose = html.indexOf("</div>", i);
      if (nextClose < 0) throw new Error(`unclosed scene ${key}`);
      if (nextOpen >= 0 && nextOpen < nextClose) {
        depth += 1;
        i = nextOpen + 4;
      } else {
        depth -= 1;
        i = nextClose + 6;
      }
    }
    out[key] = html.slice(start + tag.length, i - 6).trim();
  }
  return out;
}

const en = { cards: cards(read("home-en.html")), scenes: scenes(read("home-en.html")) };
const hant = { cards: cards(read("home-zh-hant.html")), scenes: scenes(read("home-zh-hant.html")) };
const hans = JSON.parse(toHans(JSON.stringify(hant)));
// Product pages use the scheduled wording already on the Traditional scene.
en.scenes.geo = en.scenes.geo.replace(">To confirm<", ">Scheduled<");

const payload = { en, "zh-hant": hant, "zh-hans": hans };
const dest = new URL("content/v53/product-markup.json", root);
fs.writeFileSync(dest, `${JSON.stringify(payload)}\n`);
console.log(`wrote ${dest.pathname}`);
