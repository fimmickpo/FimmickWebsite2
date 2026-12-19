#!/usr/bin/env python3
"""Integrate the approved 12 product graphics into the v5.3 preview homepage.

The graphic draft and v5.3 prototypes stay read-only. This script rewrites only
the generated /zh-hant and /en product section, heading, and all-items filter.
"""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UPLOADS = Path("/home/ubuntu/.cursor/projects/agent-repos-FimmickWebsite2/uploads")
DRAFT = UPLOADS / "fimmick-12-product-graphics-draft_94a0.html"
DRAFT_SHA = "d8c5952a2abb14d1ebb7f2c8e0962ab4312641e9fd8f75e721c780bef83ea99d"
DRAFT_BYTES = 42482

COPY = {
    "zh-hant": {
        "heading_before": "十二項產品收斂圖示，配搭四項旗艦影片位",
        "heading_after": "十二項官方 AI 產品，涵蓋四項旗艦核心方案",
        "filter_before": "全部 12 項產品圖示",
        "filter_after": "全部 12 項產品",
        "lead_before": "將滑鼠移至任一卡片，即時體驗各項產品如何協助團隊準備工作、更快起步。",
        "lead_after": "點擊任一卡片，即可查看產品詳情，了解各項產品如何協助團隊準備工作、更快起步。",
        "flagship": "旗艦",
        "video": "預留影片位",
        "steps_label": "01 · PREPARE、02 · GATE、03 · DECIDE",
    },
    "en": {
        "heading_before": "Twelve condensed product graphics, plus four flagship video slots",
        "heading_after": "Twelve official AI products, including four flagship solutions",
        "filter_before": "All 12 product graphics",
        "filter_after": "All 12 products",
        "lead_before": "Hover over any card to see how each product helps your team prepare work and get started faster.",
        "lead_after": "Click any card to view product details and see how each product helps your team prepare work and get started faster.",
        "flagship": "Flagship",
        "video": "Video slot ready",
        "steps_label": "01 · PREPARE, 02 · GATE, 03 · DECIDE",
    },
}

# Homepage filters are growth / brand / ops. Flagships follow the same groups as the
# existing cards in those chrome families: Get found → growth, Create content → brand,
# Sales and operations → ops.
CAT = {
    "geo": "growth",
    "web": "growth",
    "studio": "brand",
    "calendar": "brand",
    "ads": "growth",
    "listening": "brand",
    "crm": "ops",
    "ops": "ops",
    "platform": "ops",
    "gtm": "growth",
    "sme": "ops",
    "creator": "brand",
}

SLUG = {
    "geo": "geo",
    "web": "ai-website",
    "studio": "content-studio",
    "calendar": "content-calendar",
    "ads": "ad-copilot",
    "listening": "social-listening",
    "crm": "crm-ops",
    "ops": "ai-ops",
    "platform": "aip",
    "gtm": "ai-gtm-os",
    "sme": "ai-sme-solution",
    "creator": "ai-creator-studio",
}

PRODUCTS = {
    "zh-hant": [
        {"id": "geo", "flag": True, "cat": "旗艦", "name": "GEO / AI SEO", "desc": "檢視 AI 搜尋就緒程度，整備清晰可信的官方內容結構"},
        {"id": "web", "cat": "客源與轉換", "name": "AI Website / AI eCommerce Site", "desc": "以結構化元件與清晰資訊架構構建品牌網站及電商體驗，兼顧訪客轉換動線與搜尋引擎可讀性。"},
        {"id": "studio", "flag": True, "cat": "旗艦", "name": "AI Content Studio", "desc": "貼合品牌語調的多格式內容草稿協作"},
        {"id": "calendar", "flag": True, "cat": "旗艦", "name": "AI Content Calendar", "desc": "跨平台內容排程與發佈審批治理"},
        {"id": "ads", "cat": "廣告協作", "name": "AI Ad Copilot", "desc": "協助整理 Meta 與 Google Ads 的多渠道素材變體、表現分析與優化建議，讓投放團隊更快看清重點，掌握每一次調整決定。"},
        {"id": "listening", "cat": "公開社媒洞察", "name": "AI Social Listening / Insight Discovery", "desc": "從 Facebook、Instagram 及 Threads 的公開討論中歸納主題與聲譽變化，協助團隊及早掌握市場動向與內容機會。"},
        {"id": "crm", "flag": True, "cat": "旗艦", "name": "AI CRM", "desc": "客戶互動脈絡整理與跟進提醒"},
        {"id": "ops", "cat": "營運自動化", "name": "AI Ops", "desc": "將日常查詢、內部交接與例行任務自動分類並推送至對應負責人，減少重複人手搬運。"},
        {"id": "platform", "cat": "統一管治中樞", "name": "FIMMICK AI Platform", "desc": "在單一平台上集中管理知識庫、角色權限與人手審批規則，讓各部門在同一套規則下順暢協作。"},
        {"id": "gtm", "cat": "跨區市場拓展", "name": "AI GTM OS", "desc": "以香港為起點，協助團隊規劃本地與海外市場推廣節奏，同步籌備多語言溝通素材與銷售觸點。"},
        {"id": "sme", "cat": "中小企快軌", "name": "AI SME Solution", "desc": "專為成長型團隊設計的精簡開箱套裝，快速啟動內容協作、查詢整理與基礎客戶跟進。"},
        {"id": "creator", "cat": "創作者與社群協作", "name": "AI Creator Studio", "sub": "品牌端 KOC 計劃管理工作室", "desc": "協助品牌端管理 KOC 計劃：起草活動簡報、集中審閱創作者稿件與修改追蹤，並掌握發佈排期進度。"},
    ],
    "en": [
        {"id": "geo", "flag": True, "cat": "Flagship", "name": "GEO / AI SEO", "desc": "Assess AI search readiness and prepare clear, credible official content structures"},
        {"id": "web", "cat": "Leads & Conversion", "name": "AI Website / AI eCommerce Site", "desc": "Builds brand websites and eCommerce experiences with structured components and clear information architecture, balancing visitor conversion paths with search-engine readability."},
        {"id": "studio", "flag": True, "cat": "Flagship", "name": "AI Content Studio", "desc": "Multi-format content draft collaboration in your brand voice"},
        {"id": "calendar", "flag": True, "cat": "Flagship", "name": "AI Content Calendar", "desc": "Cross-platform content scheduling with publishing approvals"},
        {"id": "ads", "cat": "Ad Collaboration", "name": "AI Ad Copilot", "desc": "Organises multi-channel creative variants, performance analysis and optimisation suggestions across Meta and Google Ads, so your media team sees what matters faster and stays in control of every adjustment."},
        {"id": "listening", "cat": "Public Social Insights", "name": "AI Social Listening / Insight Discovery", "desc": "Distils themes and reputation shifts from public discussions on Facebook, Instagram and Threads, helping your team spot market moves and content opportunities early."},
        {"id": "crm", "flag": True, "cat": "Flagship", "name": "AI CRM", "desc": "Customer interaction context and follow-up reminders"},
        {"id": "ops", "cat": "Operations Automation", "name": "AI Ops", "desc": "Automatically sorts everyday enquiries, internal handovers and routine tasks and sends them to the right owner, cutting repetitive manual handling."},
        {"id": "platform", "cat": "Unified Governance Hub", "name": "FIMMICK AI Platform", "desc": "Manages knowledge bases, role permissions and human approval rules on a single platform, so every department works smoothly under the same rules."},
        {"id": "gtm", "cat": "Multi-Market Expansion", "name": "AI GTM OS", "desc": "Starting from Hong Kong, helps your team plan campaign timing for local and overseas markets while preparing multilingual communication assets and sales touchpoints."},
        {"id": "sme", "cat": "SME Fast Track", "name": "AI SME Solution", "desc": "A lean, ready-to-launch kit for growing teams, quickly starting content collaboration, enquiry organisation and basic customer follow-up."},
        {"id": "creator", "cat": "Creator & Community Collaboration", "name": "AI Creator Studio", "sub": "KOC programme studio for brand teams", "desc": "Helps brand teams run KOC programmes: drafting campaign briefs, reviewing creator submissions and tracking revisions in one place, and keeping publishing schedules on track."},
    ],
}

LOCK = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="5.2" width="8" height="5.6" rx="1.3" fill="#C4007A"/><path d="M3.8 5.2V3.9a2.2 2.2 0 0 1 4.4 0v1.3" fill="none" stroke="#C4007A" stroke-width="1.3"/></svg>'
PLAY = '<svg viewBox="0 0 9 10" aria-hidden="true"><path d="M1 1.2v7.6L8 5z" fill="#C4007A"/></svg>'
CAL = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.2" y="2.2" width="9.6" height="8.4" rx="1.4" fill="none" stroke="#C4007A" stroke-width="1.1"/><path d="M1.2 5h9.6M4 1.2v2M8 1.2v2" stroke="#C4007A" stroke-width="1.1"/></svg>'
STEPS = (
    '<div class="steps" aria-hidden="true">'
    '<span class="st"><i></i>01 · PREPARE</span>'
    '<svg class="arr" viewBox="0 0 14 8"><path d="M0 4h12M9 1l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
    '<span class="st gate"><i></i>02 · GATE</span>'
    '<svg class="arr" viewBox="0 0 14 8"><path d="M0 4h12M9 1l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
    '<span class="st dec"><i></i>03 · DECIDE</span>'
    "</div>"
)

VARS = {
    "--bg": "#FFFFFF",
    "--surface": "#F5F5F4",
    "--paper": "#FAFAF9",
    "--ink": "#111111",
    "--body": "#343434",
    "--muted": "#6B6B6A",
    "--line": "#E6E6E4",
    "--line-strong": "#CFCFCC",
    "--accent": "#C4007A",
    "--tint": "#FDE6F3",
    "--green": "#7FB53A",
    "--green-wash": "#EAF5DC",
    "--green-ink": "#2F6B12",
    "--shadow": "0 1px 2px rgba(17,17,17,.04), 0 10px 28px rgba(17,17,17,.04)",
    "--sans": '"Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", sans-serif',
    "--mono": '"JetBrains Mono", ui-monospace, Menlo, monospace',
}


def verify_draft() -> str:
    data = DRAFT.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if digest != DRAFT_SHA or len(data) != DRAFT_BYTES:
        raise SystemExit(f"graphic draft hash/size mismatch: {digest} {len(data)}")
    return data.decode("utf-8")


def radar() -> str:
    return (
        '<svg class="radar" viewBox="0 0 118 118" aria-hidden="true">'
        '<circle cx="59" cy="59" r="54" fill="#fff" stroke="#E6E6E4"/>'
        '<circle cx="59" cy="59" r="37" fill="none" stroke="#E6E6E4"/>'
        '<circle cx="59" cy="59" r="20" fill="none" stroke="#E6E6E4"/>'
        '<path d="M5 59h108M59 5v108" stroke="#E6E6E4"/>'
        '<path d="M59 59 L59 5 A54 54 0 0 1 105.8 32 Z" fill="#FDE6F3" opacity=".9"/>'
        '<path d="M59 59 L105.8 32" stroke="#C4007A" stroke-width="1.5"/>'
        '<circle cx="84" cy="33" r="4" fill="#C4007A"/>'
        '<circle cx="38" cy="44" r="3.5" fill="#7FB53A"/>'
        '<circle cx="72" cy="80" r="3.5" fill="#BDBDBA"/>'
        '<circle cx="40" cy="76" r="3" fill="#BDBDBA"/>'
        '<circle cx="59" cy="59" r="3" fill="#111111"/>'
        "</svg>"
    )


def iso() -> str:
    def layer(y: int, stroke: str, fill: str, marks: str) -> str:
        return (
            f'<g transform="translate(0,{y})">'
            f'<path d="M100 8 L190 50 L100 92 L10 50 Z" fill="{fill}" stroke="{stroke}" stroke-width="1.3" stroke-linejoin="round"/>'
            f"{marks}</g>"
        )

    kb = '<rect x="76" y="44" width="48" height="4" rx="2" fill="#D6D6D3"/><rect x="84" y="53" width="32" height="4" rx="2" fill="#E3E3E0"/>'
    rb = '<circle cx="80" cy="50" r="5" fill="#C4007A"/><circle cx="100" cy="50" r="5" fill="#FDE6F3" stroke="#C4007A" stroke-width="1.3"/><circle cx="120" cy="50" r="5" fill="#FDE6F3" stroke="#C4007A" stroke-width="1.3"/>'
    ap = '<path d="M88 50 l7 7 l15 -15" fill="none" stroke="#2F6B12" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    return (
        '<svg class="iso" viewBox="0 0 200 186" aria-hidden="true">'
        '<path d="M100 50 V150" stroke="#CFCFCC" stroke-dasharray="3 3"/>'
        + layer(86, "#D6EBBB", "#EAF5DC", ap)
        + layer(44, "#F6CBE4", "#FFF6FB", rb)
        + layer(2, "#CFCFCC", "#FFFFFF", kb)
        + "</svg>"
    )


def gtm_map() -> str:
    return (
        '<svg class="map" viewBox="0 0 400 196" preserveAspectRatio="none" aria-hidden="true">'
        '<defs><pattern id="gtmdots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.1" fill="#DEDEDB"/></pattern></defs>'
        '<rect width="400" height="196" fill="url(#gtmdots)"/>'
        '<path d="M92 140 C 170 140, 190 40, 232 36" fill="none" stroke="#C4007A" stroke-width="1.6"/>'
        '<path d="M92 140 C 190 140, 210 100, 232 98" fill="none" stroke="#C4007A" stroke-width="1.6" stroke-dasharray="5 4"/>'
        '<path d="M92 140 C 190 142, 210 160, 232 162" fill="none" stroke="#C4007A" stroke-width="1.6" stroke-dasharray="2 4" stroke-linecap="round"/>'
        '<circle cx="232" cy="36" r="4.5" fill="#fff" stroke="#111" stroke-width="1.4"/>'
        '<circle cx="232" cy="98" r="4.5" fill="#fff" stroke="#111" stroke-width="1.4"/>'
        '<circle cx="232" cy="162" r="4.5" fill="#fff" stroke="#111" stroke-width="1.4"/>'
        "</svg>"
    )


def gfx(locale: str, product_id: str) -> str:
    zh = locale == "zh-hant"
    if product_id == "geo":
        rows = [
            ("官方事實核對" if zh else "Official Fact Check", "已對照" if zh else "Verified", "ok", "g", "86%"),
            ("結構化標記" if zh else "Structured Markup", "Schema 草稿" if zh else "Schema Draft", "mg", "m", "72%"),
            ("IT × 市場排期" if zh else "IT × Marketing", "排期中" if zh else "Scheduled", "nt", "u", "54%"),
        ]
        body = "".join(
            f'<div class="geo-row"><div class="geo-top"><span class="lab">{lab}</span><span class="chip {chip}">{status}</span></div>'
            f'<span class="bar"><span class="{tone}" style="width:{width}"></span></span></div>'
            for lab, status, chip, tone, width in rows
        )
        return f'<div class="geo"><div class="panel">{body}</div></div>'
    if product_id == "web":
        visit, modules, convert = ("瀏覽", "模組頁", "轉換") if zh else ("Visit", "Modules", "Convert")
        return (
            '<div class="web"><div class="browser"><div class="bchrome"><i></i><i></i><i></i><span class="burl"></span></div>'
            '<div class="bpage"><div class="bhero"><span class="skel" style="width:80%"></span><span class="skel" style="width:55%"></span><span class="cta"></span></div>'
            '<div class="bgrid"><div><span></span></div><div><span></span></div><div><span></span></div></div>'
            '<div class="bcta"><span></span></div></div></div>'
            f'<div class="path"><span class="pn"><i></i><span>{visit}</span></span><span class="pl"></span>'
            f'<span class="pn mid"><i></i><span>{modules}</span></span><span class="pl g"></span>'
            f'<span class="pn end"><i></i><span>{convert}</span></span></div></div>'
        )
    if product_id == "studio":
        tone = "品牌語氣鎖定" if zh else "Brand Tone Locked"
        drafts = [
            ("LinkedIn 貼文" if zh else "LinkedIn", "草稿" if zh else "Draft", "nt"),
            ("EDM 專訊" if zh else "EDM", "審閱中" if zh else "In Review", "mg"),
            ("新聞稿草稿" if zh else "Press Draft", "草稿" if zh else "Draft", "nt"),
        ]
        cards = "".join(
            f'<div class="draft"><span class="fmt">{fmt}</span><span class="skel"></span><span class="skel"></span><span class="chip {chip}">{status}</span></div>'
            for fmt, status, chip in drafts
        )
        return f'<div class="stu"><span class="tone">{LOCK}<span>{tone}</span></span><div class="drafts">{cards}</div></div>'
    if product_id == "calendar":
        days = ["週一", "週二", "週三", "週四"] if zh else ["Mon", "Tue", "Wed", "Thu"]
        draft, review, scheduled = ("草稿", "待審", "已排期") if zh else ("Draft", "In Review", "Scheduled")
        cells = [
            f'<span class="chip ok">{scheduled}</span>',
            f'<span class="chip nt">{draft}</span>',
            f'<span class="chip mg">{review}</span><span class="chip ok">{scheduled}</span>',
            f'<span class="chip nt">{draft}</span>',
            f'<span class="chip mg">{review}</span>',
            f'<span class="chip ok">{scheduled}</span><span class="chip nt">{draft}</span>',
            "",
            f'<span class="chip ok">{scheduled}</span>',
        ]
        head = "".join(f'<div class="dh">{day}</div>' for day in days)
        grid = "".join(f'<div class="dc">{cell}</div>' for cell in cells)
        return (
            '<div class="cal"><div class="cal-head"><span class="cal-legend">'
            f'<span class="chip nt">{draft}</span><span class="chip mg">{review}</span><span class="chip ok">{scheduled}</span>'
            f'</span></div><div class="cal-grid">{head}{grid}</div></div>'
        )
    if product_id == "ads":
        def bars(values: list[tuple[int, str]]) -> str:
            return "".join(f'<i class="{cls}" style="height:{height}%"></i>' for height, cls in values)

        launch = "團隊審閱後投放" if zh else "Team-reviewed launch"
        return (
            '<div class="ads"><div class="ads-rows">'
            f'<div class="ads-ch"><span class="chip">Meta</span></div><div class="bars">{bars([(45, ""), (70, "hi"), (55, ""), (88, "hi"), (38, ""), (62, "")])}</div>'
            f'<div class="ads-ch"><span class="chip">Google Ads</span></div><div class="bars">{bars([(60, ""), (35, ""), (78, "hi"), (50, ""), (66, ""), (42, "")])}</div>'
            f'</div><span class="chip ok">{launch}</span></div>'
        )
    if product_id == "listening":
        src = "FB · IG · Threads 公開" if zh else "FB · IG · Threads Public"
        chips = [("聲譽動向", "Reputation", "mg"), ("熱門主題", "Topics", "nt"), ("內容選題", "Content Ideas", "ok")]
        rows = "".join(
            f'<div class="row"><span class="ln"></span><span class="chip {chip}">{zh_label if zh else en_label}</span></div>'
            for zh_label, en_label, chip in chips
        )
        return f'<div class="lis"><span class="src"><i></i><span>{src}</span></span><div class="lis-mid">{radar()}<div class="sig">{rows}</div></div></div>'
    if product_id == "crm":
        inquiry = "第一方查詢脈絡" if zh else "First-party Inquiry"
        follow = "跟進建議草稿" if zh else "Suggested Follow-up Draft"
        return (
            f'<div class="crm"><div class="inq"><div class="inq-h"><span class="chip">{inquiry}</span></div>'
            '<div class="tl"><i class="on"></i><b></b><i class="on"></i><b></b><i></i><b></b><i></i></div><span class="skel"></span></div>'
            f'<div class="fu"><div class="fu-h"><span class="t">{follow}</span><span class="chip mg">AI Review</span></div>'
            '<span class="skel" style="width:88%"></span><span class="skel" style="width:62%"></span></div></div>'
        )
    if product_id == "ops":
        left = [("查詢", "Enquiry"), ("交接", "Handover"), ("例行任務", "Routine")]
        route = "分流" if zh else "Route"
        owners = [("負責人 A", "Owner A"), ("負責人 B", "Owner B")]
        queries = "".join(f'<span class="qn"><i></i><span>{a if zh else b}</span></span>' for a, b in left)
        owner_html = "".join(f'<span class="on"><i></i><span>{a if zh else b}</span></span>' for a, b in owners)
        return f'<div class="ops"><div class="q">{queries}</div><div class="gate-col"><span class="vl"></span><span class="gk">{route}</span></div><div class="own">{owner_html}</div></div>'
    if product_id == "platform":
        roles_label = "RBAC 角色" if zh else "RBAC Roles"
        roles = [("管理員", "Admin", "mg"), ("審批", "Approver", "mg"), ("成員", "Member", "nt")]
        trail = "版本留痕" if zh else "Version Trail"
        rules = "審批規則" if zh else "Approval Rules"
        role_html = "".join(f'<span class="chip {chip}">{a if zh else b}</span>' for a, b, chip in roles)
        return (
            f'<div class="plt">{iso()}<div class="plt-side"><div class="grp"><span class="gl">{roles_label}</span><div class="roles">{role_html}</div></div>'
            f'<div class="grp"><span class="gl">{trail}</span><span class="chip nt">v1 → v2</span></div>'
            f'<div class="grp"><span class="chip ok">{rules}</span></div></div></div>'
        )
    if product_id == "gtm":
        dest = [("亞太", "APAC", "18.4%"), ("海外", "Global", "50%"), ("多語言觸點", "Multilingual", "82.6%")]
        nodes = "".join(
            f'<span class="node dest" style="left:58%;top:{top}"><i></i><span>{a if zh else b}</span></span>'
            for a, b, top in dest
        )
        return f'<div class="gtm">{gtm_map()}<span class="node hk" style="left:6%;top:71.5%">HK</span>{nodes}</div>'
    if product_id == "sme":
        title = "輕量工作區" if zh else "Starter Workspace"
        tiles = [("內容", "Content"), ("查詢", "Enquiries"), ("跟進", "Follow-up")]
        icons = [
            '<svg viewBox="0 0 14 14"><rect x="2.5" y="1.8" width="9" height="10.4" rx="1.4" fill="none" stroke="#C4007A" stroke-width="1.2"/><path d="M4.8 5h4.4M4.8 7.2h4.4M4.8 9.4h2.6" stroke="#C4007A" stroke-width="1.1"/></svg>',
            '<svg viewBox="0 0 14 14"><path d="M2 3.2h10v6.2H6.4L3.8 11.4V9.4H2z" fill="none" stroke="#C4007A" stroke-width="1.2" stroke-linejoin="round"/></svg>',
            '<svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5" fill="none" stroke="#2F6B12" stroke-width="1.2"/><path d="M4.7 7.1l1.6 1.6 3-3.2" fill="none" stroke="#2F6B12" stroke-width="1.2" stroke-linecap="round"/></svg>',
        ]
        tile_html = "".join(
            f'<div class="tile"><span class="ic">{icon}</span><span class="t">{a if zh else b}</span><span class="skel"></span><span class="skel s"></span></div>'
            for (a, b), icon in zip(tiles, icons)
        )
        return f'<div class="sme"><div class="sme-h"><span class="tgl"></span><span class="t">{title}</span></div><div class="sme-b">{tile_html}</div></div>'
    if product_id == "creator":
        brief = "活動簡報" if zh else "Campaign Brief"
        schedule = "排期" if zh else "Schedule"
        review = "稿件審閱" if zh else "In Review"
        approved = "已核准" if zh else "Approved"
        return (
            f'<div class="cre"><div class="brief"><span class="t">{brief}</span><span class="sch">{CAL}<span>{schedule}</span></span></div>'
            '<div class="kocs">'
            f'<div class="koc"><span class="av"></span><span class="skel"></span><span class="chip mg">{review}</span></div>'
            f'<div class="koc"><span class="av"></span><span class="skel"></span><span class="chip ok">{approved}</span></div>'
            f'<div class="koc"><span class="av"></span><span class="skel"></span><span class="chip mg">{review}</span></div>'
            "</div></div>"
        )
    raise SystemExit(f"unknown product {product_id}")


def card_html(locale: str, index: int, product: dict) -> str:
    copy = COPY[locale]
    cat_attr = f' data-cat="{CAT[product["id"]]}"'
    flag_attr = ' data-flagship="1"' if product.get("flag") else ""
    href = f'/{locale}/products/{SLUG[product["id"]]}'
    badge = (
        f'<span class="vbadge">{PLAY}<span>{copy["video"]}</span></span>'
        if product.get("flag")
        else ""
    )
    sub = f'<p class="mini-sub">{product["sub"]}</p>' if product.get("sub") else ""
    n = f"{index:02d}"
    return (
        f'<article class="bento-card" data-product="{product["id"]}"{cat_attr}{flag_attr}>'
        f'<a class="bento-link" href="{href}">'
        f'<div class="pg"><div class="vp"><div class="vp-top"><span class="idx">{n} / 12</span>{badge}</div>'
        f'<div class="gfx">{gfx(locale, product["id"])}</div>{STEPS}</div></div>'
        f'<div class="mini-body"><div class="mini-cat">{product["cat"]}</div>'
        f'<h3 class="mini-title">{product["name"]}</h3>{sub}'
        f'<p class="mini-desc">{product["desc"]}</p></div></a></article>'
    )


def products_section(locale: str, html: str) -> str:
    copy = COPY[locale]
    if copy["heading_before"] not in html and copy["heading_after"] not in html:
        raise SystemExit(f"{locale} product heading missing")
    html = html.replace(copy["heading_before"], copy["heading_after"])
    html = html.replace(copy["filter_before"], copy["filter_after"])
    html = html.replace(copy["lead_before"], copy["lead_after"])
    if copy["heading_after"] not in html or copy["filter_after"] not in html or copy["lead_after"] not in html:
        raise SystemExit(f"{locale} product copy was not updated")
    cards = "\n        ".join(card_html(locale, i, product) for i, product in enumerate(PRODUCTS[locale], start=1))
    replacement = (
        '      <div class="bento-grid">\n        '
        + cards
        + "\n      </div>"
    )
    start = html.find('      <div class="bento-grid">')
    products_at = html.find('<section id="products"')
    approval_at = html.find('<section id="approval"')
    if start < 0 or products_at < 0 or approval_at < 0 or not (products_at < start < approval_at):
        raise SystemExit(f"{locale} product grid missing")
    flagship_at = html.find('      <div class="flagship-strip"', start)
    if 0 <= flagship_at < approval_at:
        end = html.find("\n    </div>\n  </section>", flagship_at)
    else:
        end = html.find("\n    </div>\n  </section>", start)
    if end < 0 or end > approval_at:
        raise SystemExit(f"{locale} product section end missing")
    next_html = html[:start] + replacement + html[end:]
    if "mini-canvas" in next_html or "flagship-strip" in next_html:
        raise SystemExit(f"{locale} old product demos remain")
    if "待確認" in next_html[next_html.find('id="products"') : next_html.find('id="approval"')]:
        raise SystemExit(f"{locale} product section contains 待確認")
    if locale == "zh-hant" and "排期中" not in next_html:
        raise SystemExit("GEO graphic missing 排期中")
    return next_html


def prefix_selector(selector: str) -> str:
    parts = []
    for raw in selector.split(","):
        sel = raw.strip()
        if not sel:
            continue
        parts.append(".v53-home .pg " + sel if not sel.startswith(".v53-home") else sel)
    return ", ".join(parts)


def graphic_css(draft: str) -> str:
    css = draft[draft.find("<style>") + 7 : draft.find("</style>")]
    start = css.find("/* ---------- Grid & card ---------- */")
    end = css.find("/* ---------- Notes ---------- */")
    block = css[start:end]
    # Drop review-page chrome and card text styles; the homepage keeps its own card body.
    drop = {".stage", ".grid", ".card", ".body", ".cat", ".title", ".sub", ".desc"}
    out: list[str] = ["/* BEGIN v53 product graphics */"]
    i = 0
    n = len(block)
    while i < n:
        while i < n and block[i].isspace():
            i += 1
        if i >= n:
            break
        if block.startswith("/*", i):
            j = block.find("*/", i)
            i = n if j < 0 else j + 2
            continue
        if block.startswith("@media", i):
            brace = block.find("{", i)
            depth = 0
            j = brace
            while j < n:
                if block[j] == "{":
                    depth += 1
                elif block[j] == "}":
                    depth -= 1
                    if depth == 0:
                        j += 1
                        break
                j += 1
            media = block[i:j]
            if ".grid" in media or ".gfx" in media or ".steps" in media or ".wrap" in media:
                # Keep only product-graphic responsive rules.
                inner_start = media.find("{")
                head = media[:inner_start]
                inner = media[inner_start + 1 : -1]
                kept = []
                for rule in re.finditer(r"([^{}]+)\{([^{}]*)\}", inner):
                    selector = rule.group(1).strip()
                    if selector in {".wrap", ".grid", "h1", ".lead", ".head", ".top-in", ".brand small", ".stage"}:
                        if selector == ".grid":
                            kept.append(".v53-home #products .bento-grid{" + rule.group(2).strip() + "}")
                        continue
                    kept.append(prefix_selector(selector) + "{" + rule.group(2).strip() + "}")
                if kept:
                    out.append(head + "{" + "".join(kept) + "}")
            i = j
            continue
        brace = block.find("{", i)
        close = block.find("}", brace)
        selector = block[i:brace].strip()
        body = block[brace : close + 1]
        i = close + 1
        if selector in drop or selector.startswith(".stage"):
            continue
        out.append(prefix_selector(selector) + body)
    css_text = "\n".join(out)
    for key, value in VARS.items():
        css_text = css_text.replace(f"var({key})", value)
    css_text += """
.v53-home #products .bento-grid{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px; }
.v53-home #products .bento-card{ min-width: 0; }
.v53-home #products .bento-link{ display: flex; flex-direction: column; height: 100%; color: inherit; text-decoration: none; }
.v53-home #products .bento-link:focus-visible{ outline: 2px solid #C4007A; outline-offset: 3px; }
.v53-home #products .bento-card.span-2{ grid-column: span 1; }
.v53-home .pg{ min-width: 0; }
.v53-home .pg svg{ display: block; max-width: 100%; }
.v53-home .pg .vp{ position: relative; background: #F5F5F4; border-bottom: 1px solid #E6E6E4; display: flex; flex-direction: column; }
/* Homepage cards are narrower than the draft sheet, so the step row uses the draft compact spacing. */
@media (min-width: 701px){
  .v53-home #products .pg .steps{ padding-left: 8px; padding-right: 8px; gap: 4px; }
}
@media (max-width: 1100px){
  .v53-home #products .bento-grid{ grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; }
}
@media (max-width: 1240px) and (min-width: 701px){
  .v53-home .pg .steps{padding:9px 8px;gap:3px}
  .v53-home .pg .steps .arr{display:none}
  .v53-home .pg .st.gate, .v53-home .pg .st.dec{padding:3px 7px}
}
@media (max-width: 700px){
  .v53-home #products .bento-grid{ grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .v53-home .pg .gfx{height:204px;padding:4px 14px 14px}
  .v53-home .pg .vp-top{padding:0 12px 0 14px}
  .v53-home .pg .steps{padding:9px 10px;gap:4px}
  .v53-home .pg .st{font-size:12px;letter-spacing:.01em;gap:5px}
  .v53-home .pg .st.gate, .v53-home .pg .st.dec{padding:3px 7px}
  .v53-home .pg .arr{width:10px}
  .v53-home .pg .lis-mid{grid-template-columns:110px minmax(0,1fr)}
  .v53-home .pg .radar{width:110px;height:110px}
}
/* END v53 product graphics */
"""
    return css_text


def apply_css(path: Path, css_block: str) -> None:
    css = path.read_text(encoding="utf-8")
    css = re.sub(r"/\* BEGIN v53 product graphics \*/[\s\S]*?/\* END v53 product graphics \*/\n?", "", css)
    path.write_text(css.rstrip() + "\n" + css_block, encoding="utf-8")


def apply() -> None:
    draft = verify_draft()
    css_block = graphic_css(draft)
    for locale in ("zh-hant", "en"):
        html_path = ROOT / "content" / "v53" / f"home-{locale}.html"
        html_path.write_text(products_section(locale, html_path.read_text(encoding="utf-8")), encoding="utf-8")
        apply_css(ROOT / "public" / "v53" / f"home-{locale}.css", css_block)
        print(f"applied graphics {locale}")


if __name__ == "__main__":
    apply()
