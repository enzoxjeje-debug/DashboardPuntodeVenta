"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Bell,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Download,
  FileText,
  Filter,
  LayoutDashboard,
  Moon,
  Package,
  Plus,
  Receipt,
  Search,
  Settings2,
  ShoppingBag,
  Sun,
  Trash2,
  TriangleAlert,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import "@fontsource-variable/manrope";

import {
  daysAgoISO,
  formatDate,
  invoiceSummary,
  money,
  moneyCompact,
  saveCsv,
  setCurrencyFormatting,
  sum,
  todayISO,
  type CurrencyCode,
  type Deposit,
  type Invoice,
  type InvoiceStatus,
  type Product,
  type Sale,
} from "@/lib/sales";
import { useSalesStore, type SalesStore } from "@/hooks/use-sales-store";
import {
  Badge,
  Counter,
  Metric,
  MixDonut,
  Panel,
  SalesLineChart,
  StackChart,
  formatCount,
  type BadgeTone,
  type ChartTone,
  type CountFormat,
} from "@/components/sales/charts";
import { DepositDialog, Dialog, InvoiceDialog, SaleDialog } from "@/components/sales/dialogs";

/** Sistema de ventas: panel, ventas, facturación y depósitos. Los datos viven en el navegador. */

export interface GlassyDashboardProps {
  backgroundImage?: string;
  backgroundCredit?: { label: string; href: string };
  workspaceName?: string;
  panelFrost?: number;
  initialTheme?: "light" | "dark";
}

const studioPhoto = "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1920&q=80";

const dashboardStyles = `
.gd-app {
  --gd-ink: #25201e;
  --gd-muted: #423731;
  --gd-line: rgb(74 49 33 / 15%);
  --gd-grid: rgb(74 49 33 / 19%);
  --gd-rim: rgb(255 253 246 / 51%);
  --gd-edge-light: rgb(255 254 247 / 84%);
  --gd-edge-shade: rgb(57 40 28 / 19%);
  --gd-gloss: rgb(255 251 242 / 45%);
  --gd-frame: rgb(247 234 219 / 23%);
  --gd-rail: rgb(241 222 206 / 48%);
  --gd-card: rgb(250 242 232 / 46%);
  --gd-card-light: rgb(255 251 245 / 34%);
  --gd-raised: rgb(255 249 243 / 81%);
  --gd-inner: rgb(255 250 245 / 37%);
  --gd-surface: #f6ece2;
  --gd-track: rgb(81 49 32 / 14%);
  --gd-primary: #261e1b;
  --gd-primary-ink: #fffaf5;
  --gd-pick: #fff9f3;
  --gd-pick-ink: #241b17;
  --gd-coral: #a43c27;
  --gd-teal: #09644f;
  --gd-ochre: #996300;
  --gd-graph-ink: #40332d;
  --gd-focus: #194b48;
  --gd-dark-shadow: 35 21 14;
  inline-size: 100%;
  min-inline-size: 0;
  flex: 1 1 100%;
  position: relative;
  isolation: isolate;
  min-block-size: 100svh;
  background: #ab8e76;
  color: var(--gd-ink);
  color-scheme: light;
  font-family: "Manrope Variable", Manrope, system-ui, sans-serif;
  font-size: 13px;
  font-weight: 550;
  font-variant-numeric: tabular-nums;
}
.gd-app[data-theme="dark"] {
  --gd-ink: #fff6e9;
  --gd-muted: #e5d5c7;
  --gd-line: rgb(243 221 198 / 19%);
  --gd-grid: rgb(243 221 198 / 19%);
  --gd-rim: rgb(255 236 212 / 31%);
  --gd-edge-light: rgb(255 242 225 / 49%);
  --gd-edge-shade: rgb(11 6 5 / 30%);
  --gd-gloss: rgb(255 237 213 / 13%);
  --gd-frame: rgb(42 31 29 / 52%);
  --gd-rail: rgb(45 32 30 / 59%);
  --gd-card: rgb(47 36 34 / 53%);
  --gd-card-light: rgb(106 88 81 / 30%);
  --gd-raised: rgb(80 67 61 / 82%);
  --gd-inner: rgb(78 61 56 / 49%);
  --gd-surface: #3b302c;
  --gd-track: rgb(245 226 212 / 16%);
  --gd-primary: #f3ddca;
  --gd-primary-ink: #231a16;
  --gd-pick: #f9eee0;
  --gd-pick-ink: #241b17;
  --gd-coral: #ff9177;
  --gd-teal: #75dac0;
  --gd-ochre: #f1be58;
  --gd-graph-ink: #e7d9cd;
  --gd-focus: #f9bf9b;
  --gd-dark-shadow: 10 4 3;
  background: #40322b;
  color-scheme: dark;
}

.gd-app *, .gd-app *::before, .gd-app *::after { box-sizing: border-box; }
.gd-app :where(button, input, select, textarea) { color: inherit; font: inherit; }
.gd-app :where(button, a, input, select, textarea):focus-visible { outline: 2px solid var(--gd-focus); outline-offset: 3px; }
.gd-app a { color: inherit; text-decoration: none; }
.gd-app button { cursor: pointer; }
.gd-app :where(h1, h2, h3, p, figure) { margin: 0; }
.gd-app svg { flex: none; }
.gd-app button:disabled { cursor: not-allowed; opacity: .45; }
.gd-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.gd-background, .gd-app::before {
  position: fixed;
  z-index: -2;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  pointer-events: none;
}
.gd-background {
  object-fit: cover;
  object-position: center 60%;
  filter: sepia(.22) saturate(.78) brightness(.86);
}
.gd-app::before {
  content: "";
  z-index: -1;
  background: linear-gradient(116deg, rgb(73 48 37 / 35%), transparent 43%, rgb(162 101 63 / 24%) 76%, transparent 100%),
    linear-gradient(0deg, rgb(53 33 25 / 34%), transparent 58%);
}
.gd-app[data-theme="dark"] .gd-background { filter: sepia(.15) saturate(.75) brightness(.61); }
.gd-surround {
  inline-size: min(calc(100% - 100px), 1380px);
  margin-inline: auto;
  padding-block: 24px 8px;
}
.gd-top, .gd-dock {
  border: 1px solid var(--gd-rim);
  background: linear-gradient(165deg, var(--gd-gloss), transparent 32% 73%, var(--gd-gloss)), var(--gd-rail);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade),
    inset 0 -2px 5px var(--gd-gloss), 0 7px 20px rgb(var(--gd-dark-shadow) / 17%);
  backdrop-filter: blur(15px) saturate(1.35);
  -webkit-backdrop-filter: blur(15px) saturate(1.35);
}
.gd-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 400px) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-block-size: 60px;
  border-radius: 999px;
  padding: 6px 9px 6px 13px;
}
.gd-brand { display: flex; align-items: center; gap: 10px; min-inline-size: 0; padding-inline-start: 3px; }
.gd-logo {
  inline-size: 35px; block-size: 35px; display: grid; place-items: center;
  border-radius: 50%; background: var(--gd-pick); color: var(--gd-pick-ink);
  box-shadow: inset 0 0 0 1px var(--gd-gloss), 0 2px 7px rgb(var(--gd-dark-shadow) / 12%);
}
.gd-logo svg { width: 22px; height: 22px; }
.gd-brand strong { display: block; font-size: 12px; letter-spacing: .17em; line-height: 1.1; font-weight: 850; }
.gd-brand small { display: block; margin-block-start: 3px; font-size: 10px; color: var(--gd-muted); }
.gd-ask {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-block-size: 43px;
  max-inline-size: 100%;
  border: 1px solid var(--gd-line);
  border-radius: 999px;
  background: var(--gd-inner);
  box-shadow: inset 0 1px 0 var(--gd-gloss);
  padding: 4px 13px 4px 9px;
  text-align: start;
}
.gd-ask:hover, .gd-icon-button:hover { background: var(--gd-raised); }
.gd-orb {
  flex: none;
  inline-size: 25px;
  block-size: 25px;
  border-radius: 50%;
  background:
    radial-gradient(ellipse at 32% 24%, #faf7fe 5%, #72ecf1 25%, transparent 58%),
    radial-gradient(ellipse at 67% 54%, #e1b7f9, #815add 55%, #353467 79%);
  box-shadow: inset 0 0 0 .75px rgb(246 245 255 / 75%), inset 0 -2px 5px #604db4, 0 0 0 3px rgb(91 70 115 / 13%), 0 2px 8px rgb(71 46 113 / 35%);
}
.gd-prompt {
  overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  font-size: 12px; font-weight: 750;
}
.gd-ask-search { margin-inline-start: auto; width: 15px; height: 15px; color: var(--gd-muted); }
.gd-top-actions { display: flex; justify-content: flex-end; gap: 6px; }
.gd-icon-button {
  position: relative; min-inline-size: 44px; min-block-size: 44px; display: inline-grid; place-items: center;
  border-radius: 999px; border: 1px solid var(--gd-line); padding: 0; background: var(--gd-inner);
}
.gd-icon-button svg { width: 17px; height: 17px; stroke-width: 1.75; }
.gd-icon-button.gd-small { min-inline-size: 32px; min-block-size: 32px; border-radius: 9px; }
.gd-icon-button.gd-small svg { width: 14px; height: 14px; }
.gd-notices { background: var(--gd-raised); }
.gd-notices i {
  position: absolute; block-size: 6px; inline-size: 6px; inset: 9px 9px auto auto; border-radius: 50%;
  background: var(--gd-coral); box-shadow: 0 0 0 2px var(--gd-surface);
}

.gd-stage-wrap { position: relative; margin-block: 11px 0; }
.gd-stage {
  color: var(--gd-ink);
  border: 1px solid var(--gd-rim);
  border-radius: 34px;
  background:
    linear-gradient(148deg, var(--gd-gloss), transparent 19% 77%, color-mix(in srgb, var(--gd-gloss) 48%, transparent)),
    var(--gd-frame);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade),
    inset 0 0 7px var(--gd-gloss),
    0 1px 3px rgb(var(--gd-dark-shadow) / 17%), 0 22px 72px rgb(var(--gd-dark-shadow) / 22%);
  backdrop-filter: blur(var(--gd-panel-frost, 12px)) saturate(1.24);
  -webkit-backdrop-filter: blur(var(--gd-panel-frost, 12px)) saturate(1.24);
}
.gd-stage-scroll {
  block-size: max(605px, min(865px, calc(100svh - 165px)));
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--gd-line) transparent;
  border-radius: inherit;
  padding: clamp(19px, 2.15vw, 35px) clamp(25px, 3.2vw, 49px) 41px;
}
.gd-view-head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 12px 22px;
  margin-block-end: 19px;
}
.gd-view-head h1 {
  font-size: clamp(29px, 3.35vw, 49px);
  font-weight: 760;
  line-height: 1.03;
  letter-spacing: -.062em;
}
.gd-view-head p { color: var(--gd-muted); font-size: 13px; margin-block-start: 8px; }
.gd-view-actions { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 7px; }
.gd-period {
  display: inline-flex; align-items: center; padding: 3px; border-radius: 999px;
  border: 1px solid var(--gd-rim); background: var(--gd-inner);
  box-shadow: inset 0 1px 0 var(--gd-gloss);
}
.gd-period button {
  min-block-size: 35px; min-inline-size: 56px; border: 0; border-radius: 999px; background: transparent;
  padding: 0 11px; font-size: 11px; font-weight: 750; white-space: nowrap;
}
.gd-period button[aria-pressed="true"] { background: var(--gd-primary); color: var(--gd-primary-ink); }
.gd-period button[aria-pressed="false"]:hover { background: var(--gd-inner); }

.gd-primary, .gd-secondary {
  display: inline-flex; justify-content: center; align-items: center; gap: 7px;
  min-block-size: 40px; padding: 7px 12px;
  font-size: 11.5px; font-weight: 790; line-height: 1.2; border-radius: 999px;
  border: 1px solid transparent;
}
.gd-primary { background: var(--gd-primary); color: var(--gd-primary-ink); }
.gd-secondary { background: var(--gd-raised); border-color: var(--gd-rim); color: var(--gd-ink); }
.gd-primary:hover { filter: brightness(1.17); }
.gd-secondary:hover { background: var(--gd-surface); }
.gd-primary svg, .gd-secondary svg { width: 14px; height: 14px; }
.gd-secondary.gd-mini { min-block-size: 30px; padding: 4px 9px; font-size: 10.5px; }
.gd-secondary.gd-danger { color: var(--gd-coral); border-color: color-mix(in srgb, var(--gd-coral) 38%, transparent); }
.gd-link {
  border: 0; background: transparent; padding: 2px; font-size: 11px; font-weight: 800;
  color: var(--gd-ink); text-decoration: underline; text-underline-offset: 3px;
}
.gd-danger-link { color: var(--gd-coral); }
.gd-content { min-inline-size: 0; }
.gd-analytics, .gd-command-grid, .gd-summary, .gd-metric-grid, .gd-analytics-grid, .gd-sales-grid, .gd-side-stack {
  display: grid; gap: 12px;
}
.gd-command-grid {
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 1fr) minmax(0, 1.06fr);
  grid-template-areas:
    "balance summary chart"
    "activity activity side";
  align-items: stretch;
}
.gd-balance { grid-area: balance; }
.gd-summary { grid-area: summary; }
.gd-command-chart { grid-area: chart; }
.gd-command-side { grid-area: side; display: grid; gap: 12px; align-content: start; }
.gd-activity { grid-area: activity; }
.gd-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; padding: 6px; }
.gd-analytics-grid { grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); }
.gd-sales-grid { grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); align-items: start; }
.gd-side-stack { align-content: start; }
.gd-metric-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }

.gd-panel, .gd-metric, .gd-summary {
  min-inline-size: 0;
  border: 1px solid var(--gd-rim);
  border-radius: 20px;
  background: linear-gradient(144deg, var(--gd-card-light), transparent 66%), var(--gd-card);
  box-shadow: inset 0 1px 1px var(--gd-edge-light), inset 0 -1px 1px var(--gd-edge-shade), 0 6px 18px rgb(var(--gd-dark-shadow) / 9%);
}
.gd-summary { border-radius: 20px; background: var(--gd-inner); }
.gd-summary .gd-metric { border-radius: 15px; }
.gd-panel { padding: 15px 16px; }
.gd-panel-head {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start;
  gap: 7px 12px; margin-block-end: 12px;
}
.gd-panel-head h2 { font-size: 14px; font-weight: 810; letter-spacing: -.024em; }
.gd-panel-head p { font-size: 11px; color: var(--gd-muted); margin-block-start: 3px; }
.gd-metric { display: flex; flex-direction: column; justify-content: space-between; min-block-size: 112px; padding: 11px 12px; }
.gd-metric[data-tone="teal"] {
  --gd-coral: #ffc8b8;
  --gd-teal: #b8f1dd;
  --gd-muted: #e4f5ef;
  color: #fff;
  border-color: rgb(196 248 231 / 55%);
  background: radial-gradient(ellipse at 5% -20%, #3a9381, transparent 68%), linear-gradient(145deg, #1e7461, #08443a);
  box-shadow: inset 0 1px 2px rgb(214 252 240 / 45%), 0 6px 14px rgb(19 78 64 / 17%);
}
.gd-metric-head { display: flex; justify-content: space-between; align-items: center; gap: 4px; min-inline-size: 0; font-size: 11px; font-weight: 740; }
.gd-metric-icon, .gd-list-icon {
  display: grid; place-items: center; flex: none; color: inherit;
  inline-size: 28px; block-size: 28px; border-radius: 10px;
  background: var(--gd-inner); box-shadow: inset 0 1px 0 var(--gd-gloss);
}
.gd-metric-icon svg, .gd-list-icon svg { width: 14px; height: 14px; }
.gd-metric[data-tone="teal"] .gd-metric-icon { background: rgb(235 255 247 / 16%); }
.gd-metric-value { display: block; font-size: clamp(20px, 1.9vw, 30px); line-height: 1.05; margin-block: 3px 7px; letter-spacing: -.052em; font-weight: 815; }
.gd-summary .gd-metric-value { font-size: clamp(17px, 1.6vw, 24px); }
.gd-metric-caption, .gd-balance-change { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; color: var(--gd-muted); font-size: 10px; font-weight: 680; }
.gd-delta {
  display: inline-flex; align-items: center; gap: 2px; color: var(--gd-teal); font-weight: 850;
  border-radius: 6px; padding: 2px 4px;
  background: color-mix(in srgb, var(--gd-teal) 12%, transparent);
}
.gd-delta[data-attention="true"] { color: var(--gd-coral); background: color-mix(in srgb, var(--gd-coral) 11%, transparent); }
.gd-delta svg { width: 11px; height: 11px; stroke-width: 2.4; }

.gd-balance .gd-panel-head { align-items: center; margin-block-end: 9px; }
.gd-unit { border-radius: 6px; padding: 4px 6px; background: var(--gd-raised); font-size: 10px; font-weight: 810; }
.gd-balance-number { font-size: clamp(24px, 3vw, 44px); font-weight: 820; letter-spacing: -.068em; line-height: 1.02; }
.gd-balance-change { margin-block-start: 7px; }
.gd-balance-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-block: 13px 12px; }
.gd-streams { display: flex; border-radius: 12px; background: var(--gd-inner); padding: 8px 2px; }
.gd-streams div { flex: 1; min-inline-size: 0; padding: 0 7px; }
.gd-streams div + div { border-inline-start: 1px solid var(--gd-line); }
.gd-streams span, .gd-streams strong { display: block; }
.gd-streams span { font-size: 9px; color: var(--gd-muted); }
.gd-streams strong { font-size: 11px; font-weight: 810; margin-block-start: 4px; }
.gd-capacity-track, .gd-mix-track, .gd-rank-track { display: block; height: 7px; border-radius: 999px; overflow: hidden; background: var(--gd-track); }
.gd-capacity-track .gd-fill, .gd-mix-track .gd-fill, .gd-rank-track .gd-fill {
  display: block; block-size: 100%; border-radius: inherit;
  background: var(--gd-series, var(--gd-teal)); transform-origin: left center;
}
.gd-capacity-label { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px; color: var(--gd-muted); font-size: 10px; margin-top: 8px; }
.gd-capacity-label strong { color: var(--gd-ink); }

.gd-alert {
  display: flex; align-items: center; gap: 8px; width: 100%; text-align: start;
  padding: 7px 8px; border-radius: 12px; border: 1px solid var(--gd-line);
  background: var(--gd-inner); margin-block-end: 6px;
}
.gd-alert:hover { background: var(--gd-raised); }
.gd-alert .gd-list-icon { inline-size: 32px; block-size: 32px; color: var(--gd-coral); background: color-mix(in srgb, var(--gd-coral) 11%, var(--gd-inner)); }
.gd-alert-body { flex: 1; min-inline-size: 0; display: grid; gap: 2px; }
.gd-alert-body strong { font-size: 11.5px; font-weight: 810; }
.gd-alert-body small { font-size: 10px; color: var(--gd-muted); }
.gd-alert-amount { font-size: 11px; font-weight: 850; }
.gd-rank { display: grid; gap: 4px; padding-block: 5px; }
.gd-rank-head { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; font-weight: 750; }
.gd-rank-head span:last-child { color: var(--gd-muted); white-space: nowrap; font-weight: 700; }
.gd-rank-track { height: 5px; }

.gd-table-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; max-inline-size: 100%; }
.gd-search, .gd-filter {
  display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--gd-line); border-radius: 10px;
  background: var(--gd-inner); min-block-size: 35px; padding: 0 8px;
}
.gd-search svg, .gd-filter svg { width: 13px; height: 13px; color: var(--gd-muted); }
.gd-search input { width: 120px; flex: 1; min-inline-size: 0; border: 0; background: transparent; min-block-size: 33px; }
.gd-search input::placeholder { color: var(--gd-muted); opacity: 1; }
.gd-search input, .gd-filter select { font-size: 11px; }
.gd-filter select { border: 0; background: transparent; padding: 5px 0; min-inline-size: 0; }
.gd-filter select option, .gd-field select option { color: var(--gd-ink); background: var(--gd-surface); }
.gd-search:focus-within, .gd-filter:focus-within { outline: 2px solid var(--gd-focus); }
.gd-app .gd-search input:focus-visible, .gd-app .gd-filter select:focus-visible { outline: none; }
.gd-table-scroll { max-inline-size: 100%; overflow: auto; scrollbar-width: thin; }
.gd-table-scroll table { inline-size: 100%; border-spacing: 0; text-align: start; }
.gd-table-scroll th, .gd-table-scroll td { padding: 9px 10px; text-align: start; }
.gd-table-scroll th { background: var(--gd-inner); font-size: 10px; color: var(--gd-muted); font-weight: 800; white-space: nowrap; }
.gd-table-scroll th:first-child { border-radius: 8px 0 0 8px; }
.gd-table-scroll th:last-child { border-radius: 0 8px 8px 0; }
.gd-table-scroll td { white-space: nowrap; font-size: 11px; }
.gd-table-scroll td:first-child { font-weight: 780; }
.gd-table-scroll tr + tr td { border-top: 1px solid var(--gd-line); }
.gd-table-scroll .gd-num, .gd-table-scroll th.gd-num { text-align: end; }
.gd-status {
  --gd-status-color: var(--gd-graph-ink);
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 6px; border-radius: 999px; font-size: 10px; font-weight: 790;
  background: color-mix(in srgb, var(--gd-status-color) 11%, var(--gd-inner));
  color: var(--gd-status-color); white-space: nowrap;
}
.gd-status[data-state="teal"] { --gd-status-color: var(--gd-teal); }
.gd-status[data-state="coral"] { --gd-status-color: var(--gd-coral); }
.gd-status[data-state="ochre"] { --gd-status-color: var(--gd-ochre); }
.gd-status[data-state="ink"] { --gd-status-color: var(--gd-graph-ink); }
.gd-status i { inline-size: 5px; block-size: 5px; border-radius: 50%; background: currentColor; }
.gd-empty { padding: 12px 3px; color: var(--gd-muted); font-size: 12px; }

.gd-app [data-tone="ink"] { --gd-series: var(--gd-graph-ink); }
.gd-app [data-tone="coral"] { --gd-series: var(--gd-coral); }
.gd-app [data-tone="teal"] { --gd-series: var(--gd-teal); }
.gd-app [data-tone="ochre"] { --gd-series: var(--gd-ochre); }
.gd-legend { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; color: var(--gd-muted); }
.gd-legend span, .gd-device-list button span:first-child { display: inline-flex; align-items: center; gap: 5px; font-size: 10px; font-weight: 740; }
.gd-legend i, .gd-device-list button span:first-child i { inline-size: 7px; block-size: 7px; border-radius: 50%; background: var(--gd-series); }
.gd-stack-meta { display: flex; justify-content: space-between; align-items: center; height: 20px; gap: 4px; }
.gd-chart-readout { font-size: 10px; font-weight: 830; white-space: nowrap; }
.gd-stack-plot { display: grid; grid-template-columns: repeat(var(--gd-series-count), minmax(0, 1fr)); gap: 4px; block-size: 194px; margin-top: 5px; }
.gd-command-chart .gd-stack-plot { block-size: 141px; }
.gd-stack-column { display: flex; flex-direction: column; align-items: center; min-inline-size: 0; border: 0; border-radius: 8px; background: transparent; padding: 3px 0 0; }
.gd-stack-column:is(:focus-visible, :hover, [aria-pressed="true"]) { background: var(--gd-inner); }
.gd-stack-track { display: flex; justify-content: center; align-items: end; flex: 1; inline-size: 100%; border-bottom: 1px solid var(--gd-line); }
.gd-stack-bar {
  display: flex; flex-direction: column; transform-origin: center bottom;
  inline-size: min(65%, 40px); min-inline-size: 6px; border-radius: 6px 6px 3px 3px; overflow: hidden;
}
.gd-stack-bar i { display: block; flex-basis: 0; background: var(--gd-series); min-block-size: 2px; }
.gd-stack-bar i:first-child { background: repeating-linear-gradient(138deg, var(--gd-series) 0 4px, color-mix(in srgb, var(--gd-series) 76%, white) 4px 6px); }
.gd-stack-label { font-size: 9px; color: var(--gd-muted); margin-top: 7px; white-space: nowrap; }

.gd-revenue-main { display: grid; grid-template-columns: 52px minmax(0, 1fr); }
.gd-chart-y { display: flex; flex-direction: column; justify-content: space-between; font-size: 10px; color: var(--gd-muted); }
.gd-line-plot { position: relative; min-inline-size: 0; block-size: 208px; }
.gd-line-plot svg { display: block; width: 100%; height: 100%; overflow: visible; }
.gd-grid-line { stroke: var(--gd-grid); stroke-dasharray: 3 4; vector-effect: non-scaling-stroke; }
.gd-chart-path { fill: none; stroke: var(--gd-series); stroke-width: 2.5; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.gd-line-cursor { stroke: var(--gd-muted); stroke-dasharray: 2 4; vector-effect: non-scaling-stroke; }
.gd-chart-zones { position: absolute; inset: 0; display: flex; align-items: stretch; }
.gd-chart-zones button { flex: 1; min-inline-size: 0; border: 0; background: transparent; padding: 0; border-radius: 2px; }
.gd-line-tooltip {
  pointer-events: none; position: absolute; top: 6px; left: clamp(70px, var(--gd-tooltip-x), calc(100% - 70px)); translate: -50% 0;
  display: grid; gap: 2px; min-inline-size: 150px; padding: 7px 8px; background: var(--gd-surface);
  border: 1px solid var(--gd-line); border-radius: 9px; font-size: 10px; box-shadow: 0 4px 10px rgb(var(--gd-dark-shadow) / 15%);
}
.gd-line-tooltip span { display: flex; justify-content: space-between; gap: 10px; }
.gd-chart-axis { display: flex; justify-content: space-between; margin: 9px 0 0 52px; font-size: 9px; color: var(--gd-muted); }

.gd-device { display: grid; gap: 8px; justify-items: stretch; }
.gd-device-ring { position: relative; inline-size: min(100%, 150px); aspect-ratio: 1; justify-self: center; }
.gd-device-ring svg { display: block; inline-size: 100%; block-size: 100%; }
.gd-device-segment { stroke: var(--gd-series); transition: opacity .2s ease; }
.gd-device-segment[data-muted="true"] { opacity: .29; }
.gd-device-total { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; pointer-events: none; }
.gd-device-total strong { font-size: 21px; line-height: 1.05; letter-spacing: -.05em; font-weight: 850; }
.gd-device-total > span { font-size: 10px; margin-top: 5px; color: var(--gd-muted); }
.gd-device-list { display: grid; gap: 2px; }
.gd-device-list button {
  display: grid; grid-template-columns: 82px minmax(0, 1fr) 34px; gap: 7px; align-items: center;
  min-block-size: 32px; text-align: start; background: transparent; border: 0; border-radius: 8px; padding: 3px 6px;
}
.gd-device-list button:is(:hover, [aria-pressed="true"]) { background: var(--gd-inner); }
.gd-device-list button strong { text-align: end; font-weight: 850; font-size: 11px; }
.gd-mix-track { height: 4px; }

.gd-dock {
  position: absolute; z-index: 3;
  display: flex; align-items: center; gap: 3px; padding: 4px; border-radius: 999px;
}
.gd-dock-side { flex-direction: column; left: -24px; top: clamp(66px, 16vh, 153px); }
.gd-dock a {
  z-index: 1; position: relative; display: flex; gap: 6px; justify-content: center; align-items: center;
  min-inline-size: 44px; min-block-size: 44px; border-radius: 999px;
  font-size: 11px; font-weight: 800; white-space: nowrap;
}
.gd-dock a svg { width: 16px; height: 16px; stroke-width: 1.9; }
.gd-dock a[aria-current="page"] { color: var(--gd-pick-ink); }
.gd-dock a:not([aria-current="page"]):hover { background: var(--gd-inner); }
.gd-dock-indicator {
  position: absolute; inset: 0 auto auto 0; pointer-events: none; visibility: hidden;
  border-radius: 999px; background: var(--gd-pick); box-shadow: inset 0 1px 0 white, 0 2px 7px rgb(var(--gd-dark-shadow) / 16%);
}
.gd-dock-indicator[data-ready="true"] { visibility: visible; transition: transform .36s cubic-bezier(.24, .89, .26, 1), width .36s cubic-bezier(.24, .89, .26, 1), height .36s cubic-bezier(.24, .89, .26, 1); }
.gd-dock-tip {
  display: none; position: absolute; left: calc(100% + 7px); z-index: 1; pointer-events: none;
  color: var(--gd-ink); background: var(--gd-surface); padding: 6px 9px; border: 1px solid var(--gd-rim);
  border-radius: 7px; box-shadow: 0 3px 8px rgb(var(--gd-dark-shadow) / 17%);
}
.gd-dock-side a:is(:hover, :focus-visible) .gd-dock-tip { display: inline; }
.gd-footer { padding: 33px 3px 1px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.gd-footer > span, .gd-footer .gd-link {
  border-radius: 999px; padding: 5px 8px; color: var(--gd-ink); font-size: 10px; font-weight: 740;
  background: var(--gd-raised); min-block-size: 24px; display: inline-flex; align-items: center; gap: 4px;
}
.gd-footer .gd-link { text-decoration: none; }

.gd-settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.gd-product-form { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) 110px 90px auto; gap: 8px; align-items: end; margin-top: 12px; }
.gd-inline-input {
  inline-size: 100%; min-inline-size: 70px; min-block-size: 32px; border-radius: 8px;
  border: 1px solid var(--gd-line); background: var(--gd-inner); padding: 0 7px; font-size: 11px;
}
.gd-inline-wide { min-inline-size: 170px; }

.gd-dialog {
  max-inline-size: min(calc(100% - 26px), 485px); inline-size: 100%;
  max-block-size: calc(100svh - 40px);
  border-radius: 23px; border: 1px solid var(--gd-rim); color: var(--gd-ink); padding: 0;
  background: var(--gd-surface); box-shadow: 0 20px 80px rgb(var(--gd-dark-shadow) / 38%);
}
.gd-dialog.gd-dialog-wide { max-inline-size: min(calc(100% - 26px), 640px); }
.gd-dialog::backdrop { background: rgb(30 21 17 / 43%); backdrop-filter: blur(5px); }
.gd-dialog-inner { padding: 18px; overflow: auto; max-block-size: inherit; }
.gd-dialog-inner > header { display: flex; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 13px; }
.gd-dialog-inner h2 { font-size: 24px; font-weight: 830; letter-spacing: -.045em; }
.gd-command-input { inline-size: 100%; margin-bottom: 8px; min-block-size: 44px; }
.gd-command-input input { min-block-size: 42px; font-size: 14px; }
.gd-quick-list { display: grid; gap: 5px; }
.gd-quick-list button {
  display: flex; align-items: center; gap: 9px; width: 100%; padding: 9px;
  text-align: start; border: 1px solid var(--gd-line); border-radius: 10px; background: var(--gd-inner);
}
.gd-quick-list button:hover { background: var(--gd-raised); }
.gd-quick-list button svg { width: 16px; height: 16px; color: var(--gd-muted); }
.gd-quick-list button div { flex: 1; min-inline-size: 0; }
.gd-quick-list strong, .gd-quick-list small { display: block; }
.gd-quick-list small { color: var(--gd-muted); margin-top: 2px; font-size: 11px; }

.gd-form { display: grid; gap: 10px; }
.gd-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.gd-field { display: grid; gap: 4px; min-inline-size: 0; }
.gd-field > span {
  font-size: 10px; font-weight: 800; color: var(--gd-muted);
  letter-spacing: .03em; text-transform: uppercase;
}
.gd-field input, .gd-field select {
  inline-size: 100%; min-block-size: 38px; border-radius: 10px; border: 1px solid var(--gd-line);
  background: var(--gd-inner); padding: 0 9px; font-size: 12px;
}
.gd-field input::placeholder { color: var(--gd-muted); }
.gd-hint { font-size: 10.5px; color: var(--gd-muted); margin-top: -4px; }
.gd-lines-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.gd-lines-head > span { font-size: 10px; font-weight: 800; color: var(--gd-muted); letter-spacing: .03em; text-transform: uppercase; }
.gd-lines { display: grid; gap: 6px; }
.gd-line { display: grid; grid-template-columns: minmax(0, 1fr) 62px 84px 32px; gap: 6px; align-items: center; }
.gd-line select, .gd-line input {
  inline-size: 100%; min-block-size: 36px; border-radius: 9px; border: 1px solid var(--gd-line);
  background: var(--gd-inner); padding: 0 7px; font-size: 11px;
}
.gd-line-total { font-size: 11px; font-weight: 800; text-align: end; }
.gd-total-box { display: grid; gap: 5px; border: 1px solid var(--gd-line); border-radius: 12px; padding: 10px; background: var(--gd-inner); }
.gd-total-row { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; color: var(--gd-muted); }
.gd-total-row strong { color: var(--gd-ink); font-size: 12px; }
.gd-total-row.grand {
  border-top: 1px solid var(--gd-line); padding-top: 6px; font-size: 13px;
  color: var(--gd-ink); font-weight: 800;
}
.gd-form-error { display: flex; align-items: center; gap: 6px; color: var(--gd-coral); font-size: 11px; font-weight: 750; }
.gd-form-error svg { width: 14px; height: 14px; }
.gd-dialog-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }
.gd-confirm { display: grid; gap: 7px; margin-top: 10px; border: 1px solid color-mix(in srgb, var(--gd-coral) 32%, transparent); border-radius: 12px; padding: 10px; }
.gd-confirm p { font-size: 11px; color: var(--gd-muted); }
.gd-confirm input {
  inline-size: 100%; min-block-size: 36px; border-radius: 9px; border: 1px solid var(--gd-line);
  background: var(--gd-inner); padding: 0 9px; font-size: 12px;
}

.gd-invoice {
  background: #fffaf3; color: #241b17; border-radius: 14px; padding: 16px;
  font-size: 11px; box-shadow: 0 4px 18px rgb(35 21 14 / 18%);
}
.gd-invoice-head { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px dashed #d8c6b4; padding-bottom: 10px; }
.gd-invoice h3 { font-size: 16px; font-weight: 850; letter-spacing: .16em; }
.gd-invoice-head p { font-size: 10px; color: #6b5a4c; margin-top: 3px; }
.gd-invoice-meta { display: grid; gap: 2px; text-align: end; font-size: 10px; color: #6b5a4c; }
.gd-invoice-meta strong { font-size: 10px; letter-spacing: .12em; color: #241b17; }
.gd-invoice-meta span:nth-child(2) { font-size: 14px; font-weight: 850; color: #241b17; }
.gd-invoice dl { display: grid; grid-template-columns: auto 1fr; gap: 3px 12px; margin: 10px 0; }
.gd-invoice dt { color: #6b5a4c; }
.gd-invoice dd { margin: 0; font-weight: 700; }
.gd-invoice table { width: 100%; border-collapse: collapse; margin-block: 6px; }
.gd-invoice th, .gd-invoice td { padding: 5px 4px; text-align: start; border-bottom: 1px solid #e8dbcd; }
.gd-invoice th { font-size: 9px; text-transform: uppercase; letter-spacing: .05em; color: #6b5a4c; }
.gd-invoice td:last-child, .gd-invoice th:last-child { text-align: end; }
.gd-invoice-totals { display: grid; gap: 3px; justify-items: end; font-size: 11px; color: #6b5a4c; }
.gd-invoice-totals b { color: #241b17; }
.gd-invoice-total {
  display: flex; justify-content: space-between; align-items: center; gap: 10px;
  border-top: 2px solid #241b17; margin-top: 8px; padding-top: 8px;
  font-size: 15px; font-weight: 850;
}
.gd-invoice-foot { margin-top: 8px; color: #6b5a4c; font-size: 10px; }
.gd-invoice-cancelled { margin-top: 8px; font-weight: 800; color: #a43c27; }

.gd-toast {
  position: fixed; z-index: 20; left: 50%; top: 18px; translate: -50% 0;
  display: flex; align-items: center; gap: 8px; max-inline-size: min(calc(100% - 32px), 480px);
  padding: 10px 14px; border-radius: 999px; background: var(--gd-surface);
  border: 1px solid var(--gd-rim); box-shadow: 0 10px 30px rgb(var(--gd-dark-shadow) / 30%);
  font-size: 12px; font-weight: 760; color: var(--gd-ink);
}
.gd-toast svg { width: 15px; height: 15px; color: var(--gd-teal); }

@media (max-width: 1060px) {
  .gd-surround { inline-size: calc(100% - 74px); }
  .gd-stage-scroll { padding-inline: 29px; }
  .gd-command-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas:
      "balance summary"
      "chart chart"
      "activity side";
  }
  .gd-sales-grid, .gd-analytics-grid, .gd-settings-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 760px) {
  .gd-surround { padding-top: 11px; padding-bottom: 11px; inline-size: calc(100% - 24px); }
  .gd-top { grid-template-columns: minmax(0, 1fr) auto; padding: 7px 9px; gap: 6px 12px; border-radius: 21px; }
  .gd-ask { grid-area: 2 / 1 / 3 / -1; min-block-size: 41px; }
  .gd-top-actions { grid-area: 1 / 2; }
  .gd-top-actions .gd-icon-button { width: 41px; min-inline-size: 41px; min-block-size: 41px; }
  .gd-stage { border-radius: 23px; }
  .gd-stage-scroll { block-size: auto; padding: 15px 13px 17px 58px; overflow: visible; }
  .gd-view-head { align-items: flex-start; flex-direction: column; gap: 10px; margin-bottom: 14px; }
  .gd-view-head p { font-size: 12px; margin-top: 6px; }
  .gd-view-actions { justify-content: flex-start; }
  .gd-command-grid {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "balance" "summary" "chart" "activity" "side";
  }
  .gd-metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gd-dock-side { position: fixed; left: 6px; top: 50%; translate: 0 -50%; }
  .gd-dock-side a { min-inline-size: 42px; min-block-size: 42px; }
  .gd-footer { padding-top: 9px; }
  .gd-period button { min-block-size: 41px; }
  .gd-primary, .gd-secondary { min-block-size: 44px; }
  .gd-line { grid-template-columns: minmax(0, 1fr) 54px 72px 32px; }
  .gd-product-form { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gd-product-form .gd-primary { grid-column: 1 / -1; }
  .gd-chart-axis { margin-left: 46px; }
  .gd-revenue-main { grid-template-columns: 46px minmax(0, 1fr); }
}
@media (max-width: 460px) {
  .gd-panel { padding: 12px; }
  .gd-metric { padding: 9px; }
  .gd-summary { gap: 5px; padding: 5px; }
  .gd-form-grid { grid-template-columns: minmax(0, 1fr); }
  .gd-line { grid-template-columns: minmax(0, 1fr) 46px 62px 30px; gap: 4px; }
  .gd-line select, .gd-line input { font-size: 10px; }
  .gd-chart-axis span:nth-child(even) { visibility: hidden; }
  .gd-chart-y { font-size: 9px; }
  .gd-stack-label { font-size: 8px; }
  .gd-table-scroll table { min-inline-size: 520px; }
  .gd-table-scroll th, .gd-table-scroll td { padding-inline: 6px; }
  .gd-invoice { padding: 12px; }
  .gd-invoice-head { flex-direction: column; }
  .gd-invoice-meta { text-align: start; }
}
@media (prefers-reduced-motion: reduce) {
  .gd-app *, .gd-app *::before, .gd-app *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active) {
  .gd-top, .gd-stage, .gd-dock, .gd-panel, .gd-metric, .gd-summary { background: var(--gd-surface); backdrop-filter: none; -webkit-backdrop-filter: none; }
  .gd-metric[data-tone="teal"] { background: var(--gd-surface); color: var(--gd-ink); --gd-muted: var(--gd-ink); --gd-teal: var(--gd-ink); }
}
@media (forced-colors: active) {
  .gd-app { --gd-ink: CanvasText; --gd-muted: CanvasText; --gd-focus: Highlight; --gd-coral: LinkText; --gd-teal: Highlight; --gd-graph-ink: CanvasText; --gd-surface: Canvas; }
  .gd-app :is(.gd-metric, .gd-panel, .gd-dock, button, .gd-stage) { border: 1px solid CanvasText; }
  .gd-dock a[aria-current="page"] { border: 2px solid Highlight; }
}
@media print {
  .gd-app, .gd-app * { visibility: hidden !important; }
  .gd-invoice, .gd-invoice * { visibility: visible !important; }
  .gd-invoice {
    position: absolute; inset: 0; margin: 0; inline-size: 100%;
    border-radius: 0; box-shadow: none; background: #fffaf3; color: #241b17;
  }
  .gd-dialog, .gd-dialog-inner { max-block-size: none; border: 0; box-shadow: none; background: transparent; }
  .gd-dialog::backdrop { display: none; }
  .gd-no-print { display: none !important; }
  body { background: #fff; }
}
`;

const periods = ["7 días", "30 días", "90 días"] as const;
type Period = (typeof periods)[number];
const periodDays: Record<Period, number> = { "7 días": 7, "30 días": 30, "90 días": 90 };

const views = [
  {
    id: "panel",
    label: "Panel",
    icon: LayoutDashboard,
    description: "Resumen de ventas, cobranza y depósitos del periodo.",
    prompt: "¿Cómo van las ventas de este periodo?",
  },
  {
    id: "ventas",
    label: "Ventas",
    icon: ShoppingBag,
    description: "Registra cada operación y emite su factura al instante.",
    prompt: "Muéstrame las ventas recientes.",
  },
  {
    id: "facturacion",
    label: "Facturación",
    icon: Receipt,
    description: "Da seguimiento a facturas emitidas, saldos y vencimientos.",
    prompt: "¿Qué facturas están pendientes de cobro?",
  },
  {
    id: "depositos",
    label: "Depósitos",
    icon: Wallet,
    description: "Controla cobros, abonos y anticipos recibidos.",
    prompt: "Resume los depósitos del periodo.",
  },
  {
    id: "ajustes",
    label: "Ajustes",
    icon: Settings2,
    description: "Configura tu local, la moneda, los impuestos y el catálogo.",
    prompt: "Configura tu negocio y tu catálogo.",
  },
] as const;

type View = (typeof views)[number]["id"];

function routeFromHash(): View {
  if (typeof location === "undefined") return "panel";
  const id = location.hash.slice(1);
  return views.find((view) => view.id === id)?.id ?? "panel";
}

type Bucket = { label: string; sold: number; collected: number; cash: number; credit: number };

function buildBuckets(days: number, sales: Sale[], deposits: Deposit[]): Bucket[] {
  const today = todayISO();
  const todayTime = new Date(`${today}T00:00:00`).getTime();
  const buckets: Bucket[] = Array.from({ length: 7 }, (_, index) => {
    const centerAge = days - ((index + 0.5) * days) / 7;
    const labelDate = daysAgoISO(Math.min(days - 1, Math.max(0, Math.round(centerAge))));
    return { label: formatDate(labelDate), sold: 0, collected: 0, cash: 0, credit: 0 };
  });

  const apply = (iso: string, update: (bucket: Bucket) => void) => {
    const age = Math.round((todayTime - new Date(`${iso}T00:00:00`).getTime()) / 86400000);
    if (age < 0 || age >= days) return;
    const slot = 6 - Math.min(6, Math.floor((age / days) * 7));
    update(buckets[slot]);
  };

  for (const sale of sales) {
    apply(sale.date, (bucket) => {
      bucket.sold += sale.total;
      if (sale.method === "Crédito") bucket.credit += sale.total;
      else bucket.cash += sale.total;
    });
  }
  for (const deposit of deposits) {
    apply(deposit.date, (bucket) => {
      bucket.collected += deposit.amount;
    });
  }
  return buckets;
}

function saleStatus(sale: Sale) {
  if (sale.cancelled) return "Anulada";
  return sale.method === "Crédito" ? "Crédito" : "Pagada";
}

function saleTone(status: string): BadgeTone {
  if (status === "Pagada") return "teal";
  if (status === "Crédito") return "ochre";
  return "ink";
}

function invoiceTone(status: InvoiceStatus): BadgeTone {
  if (status === "Pagada") return "teal";
  if (status === "Vencida") return "coral";
  if (status === "Parcial") return "ochre";
  return "ink";
}

type InvoiceRow = { invoice: Invoice; paid: number; balance: number; status: InvoiceStatus };

type Derived = {
  revenue: number;
  revenueChange: number;
  ticket: number;
  salesCount: number;
  units: number;
  clients: number;
  cashRevenue: number;
  creditRevenue: number;
  collected: number;
  depositCount: number;
  depositAverage: number;
  unapplied: Deposit[];
  unappliedTotal: number;
  receivable: number;
  overdue: InvoiceRow[];
  invoiceRows: InvoiceRow[];
  invoiced: number;
  collectionRate: number;
  buckets: Bucket[];
  topProducts: { name: string; qty: number; total: number }[];
  lowStock: Product[];
  depositMix: { label: string; value: number; tone: ChartTone }[];
  recentSales: Sale[];
  threshold: number;
};

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Dock({ active, select }: { active: View; select: (view: View) => void }) {
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = nav.current;
    const indicator = marker.current;
    if (!container || !indicator) return;
    const adjust = () => {
      const current = container.querySelector<HTMLElement>('[aria-current="page"]');
      if (!current) return;
      indicator.style.width = `${current.offsetWidth}px`;
      indicator.style.height = `${current.offsetHeight}px`;
      indicator.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
      indicator.dataset.ready = "true";
    };
    const observer = new ResizeObserver(adjust);
    observer.observe(container);
    container.querySelectorAll("a").forEach((link) => observer.observe(link));
    adjust();
    return () => observer.disconnect();
  }, [active]);

  return (
    <nav
      ref={nav}
      className="gd-dock gd-dock-side"
      aria-label="Secciones del sistema"
    >
      <span ref={marker} className="gd-dock-indicator" aria-hidden="true" />
      {views.map(({ id, label, icon: Icon }) => (
        <a
          href={`#${id}`}
          key={id}
          aria-label={label}
          aria-current={active === id ? "page" : undefined}
          onClick={(event) => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            select(id);
          }}
        >
          <Icon aria-hidden="true" />
          <span className="gd-dock-tip" aria-hidden="true">{label}</span>
        </a>
      ))}
    </nav>
  );
}

function QuickSearch({
  workspaceName,
  close,
  select,
  action,
}: {
  workspaceName: string;
  close: () => void;
  select: (view: View) => void;
  action: (kind: "sale" | "deposit") => void;
}) {
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = views.filter((view) =>
    terms.every((term) => `${view.label} ${view.description} ${view.prompt}`.toLowerCase().includes(term)),
  );

  return (
    <Dialog title={`Buscar en ${workspaceName}`} close={close}>
      <label className="gd-search gd-command-input">
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label="Buscar una sección o acción"
          placeholder="Buscar sección o acción"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="gd-quick-list">
        {results.map(({ id, label, description, icon: Icon }) => (
          <button
            type="button"
            key={id}
            onClick={() => {
              close();
              select(id);
            }}
          >
            <Icon aria-hidden="true" />
            <div><strong>{label}</strong><small>{description}</small></div>
            <ChevronRight aria-hidden="true" />
          </button>
        ))}
        <button type="button" onClick={() => { close(); action("sale"); }}>
          <Plus aria-hidden="true" />
          <div><strong>Nueva venta</strong><small>Registra una operación y emite su factura.</small></div>
          <ChevronRight aria-hidden="true" />
        </button>
        <button type="button" onClick={() => { close(); action("deposit"); }}>
          <Banknote aria-hidden="true" />
          <div><strong>Registrar depósito</strong><small>Aplica un cobro a una factura o como anticipo.</small></div>
          <ChevronRight aria-hidden="true" />
        </button>
        {results.length === 0 && query && <p className="gd-empty" role="status">Sin coincidencias.</p>}
      </div>
    </Dialog>
  );
}

function PanelView({
  data,
  currency,
  onNewSale,
  onOpenInvoice,
  go,
}: {
  data: Derived;
  currency: string;
  onNewSale: () => void;
  onOpenInvoice: (invoiceId: string) => void;
  go: (view: View) => void;
}) {
  return (
    <div className="gd-command-grid">
      <Panel title="Ingresos del periodo" className="gd-balance" action={<span className="gd-unit">{currency}</span>}>
        <div className="gd-balance-number"><Counter value={data.revenue} format="money" /></div>
        <div className="gd-balance-change">
          <span className="gd-delta" data-attention={data.revenueChange < 0}>
            {data.revenueChange < 0 ? <ArrowDownRight aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
            {Math.abs(data.revenueChange).toFixed(1)}%
          </span>
          <span>vs periodo anterior</span>
        </div>
        <div className="gd-balance-actions">
          <button type="button" className="gd-primary" onClick={onNewSale}><Plus aria-hidden="true" />Nueva venta</button>
          <button type="button" className="gd-secondary" onClick={() => go("facturacion")}>
            Facturas <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <div className="gd-streams" aria-label="Composición de ingresos">
          <div><span>Contado</span><strong>{money(data.cashRevenue)}</strong></div>
          <div><span>Crédito</span><strong>{money(data.creditRevenue)}</strong></div>
          <div><span>Cobrado</span><strong>{money(data.collected)}</strong></div>
        </div>
      </Panel>

      <div className="gd-summary">
        <Metric title="Ventas" icon={<ShoppingBag />} value={data.salesCount} detail={`${data.units} artículos`} />
        <Metric title="Ticket promedio" icon={<CircleDollarSign />} value={data.ticket} format="money" tone="teal" />
        <Metric
          title="Por cobrar"
          icon={<Clock3 />}
          value={data.receivable}
          format="money"
          tone={data.overdue.length ? "coral" : undefined}
          detail={`${data.overdue.length} vencidas`}
        />
        <Metric title="Depósitos" icon={<Banknote />} value={data.collected} format="money" detail={`${data.depositCount} movimientos`} />
      </div>

      <Panel title="Ventas por día" subtitle="Contado y crédito del periodo" className="gd-command-chart">
        <StackChart
          items={data.buckets.map((bucket) => ({ label: bucket.label, lower: bucket.cash, upper: bucket.credit }))}
          labels={["Contado", "Crédito"]}
          tones={["ink", "coral"]}
          format={moneyCompact}
          title="Ventas por día"
        />
      </Panel>

      <div className="gd-command-side">
        <Panel title="Cobranza" subtitle="Cobros aplicados contra lo facturado">
          <div
            className="gd-capacity-track"
            role="meter"
            aria-label="Avance de cobranza"
            aria-valuenow={Math.round(data.collectionRate)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span className="gd-fill" style={{ width: `${Math.min(100, data.collectionRate)}%` }} />
          </div>
          <div className="gd-capacity-label">
            <span><strong>{money(data.collected)}</strong> cobrado</span>
            <span>{money(data.invoiced)} facturado</span>
          </div>
        </Panel>
        <Panel
          title="Facturas vencidas"
          subtitle="Requieren seguimiento"
          action={data.overdue.length > 0
            ? <button type="button" className="gd-link" onClick={() => go("facturacion")}>Ver todas</button>
            : undefined}
        >
          {data.overdue.slice(0, 3).map((row) => (
            <button type="button" className="gd-alert" key={row.invoice.id} onClick={() => onOpenInvoice(row.invoice.id)}>
              <span className="gd-list-icon"><TriangleAlert aria-hidden="true" /></span>
              <span className="gd-alert-body">
                <strong>{row.invoice.customerName}</strong>
                <small>{row.invoice.number} · vence {formatDate(row.invoice.dueDate)}</small>
              </span>
              <span className="gd-alert-amount">{money(row.balance)}</span>
            </button>
          ))}
          {data.overdue.length === 0 && <p className="gd-empty">Sin facturas vencidas.</p>}
        </Panel>
      </div>

      <Panel
        title="Últimas ventas"
        className="gd-activity"
        action={<button type="button" className="gd-link" onClick={() => go("ventas")}>Ver todas</button>}
      >
        <div className="gd-table-scroll">
          <table>
            <thead>
              <tr><th scope="col">Folio</th><th scope="col">Cliente</th><th scope="col">Fecha</th><th scope="col" className="gd-num">Total</th><th scope="col">Estado</th></tr>
            </thead>
            <tbody>
              {data.recentSales.map((sale) => (
                <tr key={sale.id}>
                  <td>{sale.number}</td>
                  <td>{sale.customerName}</td>
                  <td>{formatDate(sale.date)}</td>
                  <td className="gd-num">{money(sale.total)}</td>
                  <td><Badge label={saleStatus(sale)} tone={saleTone(saleStatus(sale))} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.recentSales.length === 0 && <p className="gd-empty">Aún no hay ventas registradas.</p>}
      </Panel>
    </div>
  );
}

function SalesView({
  data,
  store,
  onOpenInvoice,
  onNewSale,
  notify,
}: {
  data: Derived;
  store: SalesStore;
  onOpenInvoice: (invoiceId: string) => void;
  onNewSale: () => void;
  notify: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todas");

  const sorted = useMemo(
    () =>
      [...store.state.sales].sort((a, b) =>
        a.date === b.date ? b.number.localeCompare(a.number) : a.date < b.date ? 1 : -1,
      ),
    [store.state.sales],
  );
  const invoiceBySale = useMemo(
    () => new Map(store.state.invoices.map((invoice) => [invoice.saleId, invoice])),
    [store.state.invoices],
  );
  const rows = sorted.filter((sale) => {
    const text = `${sale.number} ${sale.customerName} ${sale.method}`.toLowerCase();
    const matchesQuery = text.includes(query.trim().toLowerCase());
    return matchesQuery && (status === "Todas" || saleStatus(sale) === status);
  });

  const maxQty = Math.max(1, ...data.topProducts.map((item) => item.qty));

  const exportCsv = () => {
    saveCsv("ventas-nexo.csv", [
      ["Folio", "Cliente", "Fecha", "Método", "Artículos", "Subtotal", "IVA", "Total", "Estado"],
      ...rows.map((sale) => [
        sale.number,
        sale.customerName,
        sale.date,
        sale.method,
        sale.items.reduce((acc, item) => acc + item.qty, 0),
        sale.subtotal,
        sale.tax,
        sale.total,
        saleStatus(sale),
      ]),
    ]);
    notify("Exportación de ventas generada.");
  };

  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric title="Ventas del periodo" icon={<ShoppingBag />} value={data.salesCount} detail="operaciones" />
        <Metric title="Ingresos" icon={<CircleDollarSign />} value={data.revenue} format="money" change={data.revenueChange} tone="teal" />
        <Metric title="Artículos vendidos" icon={<Package />} value={data.units} detail="piezas" />
        <Metric title="Clientes atendidos" icon={<Users />} value={data.clients} detail="en el periodo" />
      </div>

      <div className="gd-sales-grid">
        <Panel
          title="Ventas registradas"
          subtitle="Cada venta genera su factura automáticamente"
          action={
            <div className="gd-table-tools">
              <label className="gd-search">
                <Search aria-hidden="true" />
                <input type="search" placeholder="Buscar venta" aria-label="Buscar venta" value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <label className="gd-filter">
                <Filter aria-hidden="true" />
                <select aria-label="Filtrar ventas" value={status} onChange={(event) => setStatus(event.target.value)}>
                  {["Todas", "Pagada", "Crédito", "Anulada"].map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
              <button type="button" className="gd-secondary gd-mini" onClick={exportCsv}>
                <Download aria-hidden="true" />CSV
              </button>
            </div>
          }
        >
          <div className="gd-table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Folio</th><th scope="col">Cliente</th><th scope="col">Fecha</th>
                  <th scope="col" className="gd-num">Arts.</th><th scope="col">Método</th>
                  <th scope="col" className="gd-num">Total</th><th scope="col">Estado</th><th scope="col">Factura</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((sale) => {
                  const invoice = invoiceBySale.get(sale.id);
                  return (
                    <tr key={sale.id}>
                      <td>{sale.number}</td>
                      <td>{sale.customerName}</td>
                      <td>{formatDate(sale.date)}</td>
                      <td className="gd-num">{sale.items.reduce((acc, item) => acc + item.qty, 0)}</td>
                      <td>{sale.method}</td>
                      <td className="gd-num">{money(sale.total)}</td>
                      <td><Badge label={saleStatus(sale)} tone={saleTone(saleStatus(sale))} /></td>
                      <td>
                        {invoice && (
                          <button
                            type="button"
                            className="gd-icon-button gd-small"
                            aria-label={`Ver factura ${invoice.number}`}
                            onClick={() => onOpenInvoice(invoice.id)}
                          >
                            <FileText aria-hidden="true" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length === 0 && <p className="gd-empty" role="status">No hay ventas que coincidan con el filtro.</p>}
        </Panel>

        <div className="gd-side-stack">
          <Panel title="Más vendidos" subtitle="Por piezas del periodo">
            {data.topProducts.map((item) => (
              <div className="gd-rank" key={item.name}>
                <div className="gd-rank-head"><span>{item.name}</span><span>{item.qty} pzas · {money(item.total)}</span></div>
                <div className="gd-rank-track"><span className="gd-fill" style={{ width: `${(item.qty / maxQty) * 100}%` }} /></div>
              </div>
            ))}
            {data.topProducts.length === 0 && <p className="gd-empty">Sin ventas en el periodo.</p>}
          </Panel>
          <Panel title="Stock bajo" subtitle={`${data.threshold} piezas o menos`} action={<button type="button" className="gd-link" onClick={onNewSale}>Vender</button>}>
            {data.lowStock.map((product) => (
              <div className="gd-rank" key={product.id}>
                <div className="gd-rank-head"><span>{product.name}</span><span>{product.stock} pzas</span></div>
                <div className="gd-rank-track">
                  <span
                    className="gd-fill"
                    data-tone={product.stock <= 10 ? "coral" : "ochre"}
                    style={{ width: `${Math.min(100, (product.stock / 40) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            {data.lowStock.length === 0 && <p className="gd-empty">Inventario saludable.</p>}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function InvoicesView({
  data,
  onOpenInvoice,
  onDeposit,
}: {
  data: Derived;
  onOpenInvoice: (invoiceId: string) => void;
  onDeposit: (invoiceId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todas");

  const rows = useMemo(
    () =>
      [...data.invoiceRows].sort((a, b) =>
        a.invoice.date === b.invoice.date ? b.invoice.number.localeCompare(a.invoice.number) : a.invoice.date < b.invoice.date ? 1 : -1,
      ),
    [data.invoiceRows],
  );
  const filtered = rows.filter((row) => {
    const text = `${row.invoice.number} ${row.invoice.customerName} ${row.status}`.toLowerCase();
    return text.includes(query.trim().toLowerCase()) && (status === "Todas" || row.status === status);
  });

  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric title="Facturado" icon={<Receipt />} value={data.invoiced} format="money" detail="en el periodo" />
        <Metric title="Cobrado" icon={<Banknote />} value={data.collected} format="money" detail="depósitos del periodo" tone="teal" />
        <Metric title="Saldo por cobrar" icon={<Clock3 />} value={data.receivable} format="money" detail="cartera abierta" />
        <Metric title="Facturas vencidas" icon={<TriangleAlert />} value={data.overdue.length} detail="requieren gestión" tone={data.overdue.length ? "coral" : undefined} />
      </div>

      <Panel
        title="Facturas emitidas"
        subtitle="La factura se emite con la venta y se liquida con depósitos"
        action={
          <div className="gd-table-tools">
            <label className="gd-search">
              <Search aria-hidden="true" />
              <input type="search" placeholder="Buscar factura" aria-label="Buscar factura" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <label className="gd-filter">
              <Filter aria-hidden="true" />
              <select aria-label="Filtrar facturas" value={status} onChange={(event) => setStatus(event.target.value)}>
                {["Todas", "Pagada", "Parcial", "Pendiente", "Vencida", "Anulada"].map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
          </div>
        }
      >
        <div className="gd-table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Folio</th><th scope="col">Cliente</th><th scope="col">Emitida</th>
                <th scope="col">Vence</th><th scope="col" className="gd-num">Total</th>
                <th scope="col" className="gd-num">Pagado</th><th scope="col" className="gd-num">Saldo</th>
                <th scope="col">Estado</th><th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.invoice.id}>
                  <td>{row.invoice.number}</td>
                  <td>{row.invoice.customerName}</td>
                  <td>{formatDate(row.invoice.date)}</td>
                  <td>{formatDate(row.invoice.dueDate)}</td>
                  <td className="gd-num">{money(row.invoice.total)}</td>
                  <td className="gd-num">{money(row.paid)}</td>
                  <td className="gd-num">{money(row.balance)}</td>
                  <td><Badge label={row.status} tone={invoiceTone(row.status)} /></td>
                  <td>
                    <div className="gd-row-actions">
                      <button
                        type="button"
                        className="gd-icon-button gd-small"
                        aria-label={`Ver factura ${row.invoice.number}`}
                        onClick={() => onOpenInvoice(row.invoice.id)}
                      >
                        <FileText aria-hidden="true" />
                      </button>
                      {row.status !== "Anulada" && row.balance > 0 && (
                        <button
                          type="button"
                          className="gd-icon-button gd-small"
                          aria-label={`Registrar pago de ${row.invoice.number}`}
                          onClick={() => onDeposit(row.invoice.id)}
                        >
                          <Banknote aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="gd-empty" role="status">No hay facturas que coincidan con el filtro.</p>}
      </Panel>

      <Panel title="Ventas vs cobros" subtitle="Evolución del periodo seleccionado">
        <SalesLineChart
          points={data.buckets.map((bucket) => ({ label: bucket.label, sold: bucket.sold, collected: bucket.collected }))}
        />
      </Panel>
    </div>
  );
}

function DepositsView({
  data,
  store,
  onOpenInvoice,
  onNewDeposit,
  notify,
}: {
  data: Derived;
  store: SalesStore;
  onOpenInvoice: (invoiceId: string) => void;
  onNewDeposit: () => void;
  notify: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const invoices = useMemo(() => new Map(store.state.invoices.map((invoice) => [invoice.id, invoice])), [store.state.invoices]);

  const sorted = useMemo(
    () =>
      [...store.state.deposits].sort((a, b) =>
        a.date === b.date ? b.number.localeCompare(a.number) : a.date < b.date ? 1 : -1,
      ),
    [store.state.deposits],
  );
  const rows = sorted.filter((deposit) => {
    const invoice = deposit.invoiceId ? invoices.get(deposit.invoiceId) : undefined;
    const text = `${deposit.number} ${deposit.reference} ${deposit.method} ${invoice?.number ?? ""} ${invoice?.customerName ?? "anticipo"}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  });

  const liveTotal = sum(
    rows
      .filter((deposit) => {
        const invoice = deposit.invoiceId ? invoices.get(deposit.invoiceId) : undefined;
        return !invoice?.cancelled;
      })
      .map((deposit) => deposit.amount),
  );

  const exportCsv = () => {
    saveCsv("depositos-nexo.csv", [
      ["Folio", "Fecha", "Factura", "Cliente", "Método", "Referencia", "Monto", "Estado"],
      ...rows.map((deposit) => {
        const invoice = deposit.invoiceId ? invoices.get(deposit.invoiceId) : undefined;
        return [
          deposit.number,
          deposit.date,
          invoice?.number ?? "Anticipo",
          invoice?.customerName ?? "—",
          deposit.method,
          deposit.reference,
          deposit.amount,
          invoice?.cancelled ? "Anulada" : "Vigente",
        ];
      }),
    ]);
    notify("Exportación de depósitos generada.");
  };

  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric title="Depositado" icon={<Wallet />} value={data.collected} format="money" detail={`${money(liveTotal)} en la lista`} tone="teal" />
        <Metric title="Movimientos" icon={<Banknote />} value={data.depositCount} detail="cobros registrados" />
        <Metric title="Promedio por depósito" icon={<CircleDollarSign />} value={data.depositAverage} format="money" detail="ticket de cobro" />
        <Metric title="Anticipos sin aplicar" icon={<Clock3 />} value={data.unappliedTotal} format="money" detail="pendientes de factura" />
      </div>

      <div className="gd-sales-grid">
        <Panel
          title="Depósitos registrados"
          subtitle="Cobros de contado, abonos y anticipos"
          action={
            <div className="gd-table-tools">
              <label className="gd-search">
                <Search aria-hidden="true" />
                <input type="search" placeholder="Buscar depósito" aria-label="Buscar depósito" value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <button type="button" className="gd-secondary gd-mini" onClick={exportCsv}>
                <Download aria-hidden="true" />CSV
              </button>
              <button type="button" className="gd-secondary gd-mini" onClick={onNewDeposit}>
                <Plus aria-hidden="true" />Registrar
              </button>
            </div>
          }
        >
          <div className="gd-table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Folio</th><th scope="col">Fecha</th><th scope="col">Factura</th>
                  <th scope="col">Cliente</th><th scope="col">Método</th><th scope="col">Referencia</th>
                  <th scope="col" className="gd-num">Monto</th><th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((deposit) => {
                  const invoice = deposit.invoiceId ? invoices.get(deposit.invoiceId) : undefined;
                  return (
                    <tr key={deposit.id}>
                      <td>{deposit.number}</td>
                      <td>{formatDate(deposit.date)}</td>
                      <td>
                        {invoice ? (
                          <button type="button" className="gd-link" onClick={() => onOpenInvoice(invoice.id)}>{invoice.number}</button>
                        ) : "Anticipo"}
                      </td>
                      <td>{invoice?.customerName ?? "Sin aplicar"}</td>
                      <td>{deposit.method}</td>
                      <td>{deposit.reference}</td>
                      <td className="gd-num">{money(deposit.amount)}</td>
                      <td>
                        <Badge label={invoice?.cancelled ? "Anulada" : "Vigente"} tone={invoice?.cancelled ? "coral" : "teal"} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length === 0 && <p className="gd-empty" role="status">Aún no hay depósitos registrados.</p>}
        </Panel>

        <div className="gd-side-stack">
          <Panel title="Mezcla por método" subtitle="Depósitos vigentes del periodo">
            <MixDonut
              slices={data.depositMix}
              caption="Depósitos por método de pago"
              centerValue={data.collected}
            />
          </Panel>
          <Panel title="Anticipos sin aplicar" subtitle="Dinero recibido sin factura">
            {data.unapplied.slice(0, 4).map((deposit) => (
              <div className="gd-rank" key={deposit.id}>
                <div className="gd-rank-head">
                  <span>{deposit.reference}</span>
                  <span>{formatDate(deposit.date)} · {money(deposit.amount)}</span>
                </div>
              </div>
            ))}
            {data.unapplied.length === 0 && <p className="gd-empty">Todos los depósitos están aplicados.</p>}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function SettingsView({ store, notify }: { store: SalesStore; notify: (message: string) => void }) {
  const { settings, products } = store.state;
  const [draft, setDraft] = useState({ name: "", sku: "", price: "", stock: "" });
  const [error, setError] = useState<string | null>(null);

  const submitProduct = (event: FormEvent) => {
    event.preventDefault();
    const price = Number(draft.price);
    const stock = Number(draft.stock || 0);
    if (!draft.name.trim()) {
      setError("Escribe el nombre del producto.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError("El precio debe ser mayor a cero.");
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setError("El stock no puede ser negativo.");
      return;
    }
    store.addProduct({ name: draft.name.trim(), sku: draft.sku.trim(), price, stock });
    setDraft({ name: "", sku: "", price: "", stock: "" });
    setError(null);
    notify("Producto agregado al catálogo.");
  };

  const removeProduct = (id: string, name: string) => {
    if (!window.confirm(`¿Eliminar "${name}" del catálogo?`)) return;
    store.removeProduct(id);
    notify("Producto eliminado del catálogo.");
  };

  const taxPercent = Math.round(settings.taxRate * 1000) / 10;

  return (
    <div className="gd-analytics">
      <div className="gd-settings-grid">
        <Panel title="Datos del local" subtitle="Se muestran en cada factura">
          <div className="gd-form">
            <label className="gd-field">
              <span>Nombre del local</span>
              <input value={settings.businessName} onChange={(event) => store.updateSettings({ businessName: event.target.value })} />
            </label>
            <label className="gd-field">
              <span>Identificación fiscal</span>
              <input value={settings.businessTaxId} onChange={(event) => store.updateSettings({ businessTaxId: event.target.value })} />
            </label>
            <label className="gd-field">
              <span>Dirección</span>
              <input value={settings.businessAddress} onChange={(event) => store.updateSettings({ businessAddress: event.target.value })} />
            </label>
          </div>
        </Panel>

        <Panel title="Moneda e impuestos" subtitle="Aplican a los importes y a las nuevas ventas">
          <div className="gd-form">
            <label className="gd-field">
              <span>Moneda</span>
              <select
                value={settings.currency}
                onChange={(event) => store.updateSettings({ currency: event.target.value as CurrencyCode })}
              >
                <option value="ARS">Peso argentino (ARS)</option>
                <option value="MXN">Peso mexicano (MXN)</option>
                <option value="USD">Dólar estadounidense (USD)</option>
                <option value="EUR">Euro (EUR)</option>
              </select>
            </label>
            <div className="gd-form-grid">
              <label className="gd-field">
                <span>Nombre del impuesto</span>
                <input value={settings.taxLabel} onChange={(event) => store.updateSettings({ taxLabel: event.target.value })} />
              </label>
              <label className="gd-field">
                <span>{settings.taxLabel || "Impuesto"} (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={taxPercent}
                  onChange={(event) =>
                    store.updateSettings({ taxRate: Math.min(1, Math.max(0, Number(event.target.value) / 100)) })
                  }
                />
              </label>
            </div>
            <div className="gd-form-grid">
              <label className="gd-field">
                <span>Días de crédito</span>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={settings.creditDays}
                  onChange={(event) => store.updateSettings({ creditDays: Math.max(0, Math.floor(Number(event.target.value))) })}
                />
              </label>
              <label className="gd-field">
                <span>Umbral de stock bajo</span>
                <input
                  type="number"
                  min={0}
                  value={settings.lowStockThreshold}
                  onChange={(event) => store.updateSettings({ lowStockThreshold: Math.max(0, Math.floor(Number(event.target.value))) })}
                />
              </label>
            </div>
            <p className="gd-hint">La moneda cambia el formato de todos los importes; no convierte los valores existentes.</p>
          </div>
        </Panel>
      </div>

      <Panel
        title="Catálogo de productos"
        subtitle="Carga los productos que vendes habitualmente"
        action={<span className="gd-unit">{products.length} productos</span>}
      >
        <div className="gd-table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">SKU</th><th scope="col">Producto</th>
                <th scope="col" className="gd-num">Precio</th><th scope="col" className="gd-num">Stock</th>
                <th scope="col">Quitar</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <input
                      className="gd-inline-input"
                      value={product.sku}
                      aria-label={`SKU de ${product.name}`}
                      onChange={(event) => store.updateProduct(product.id, { sku: event.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="gd-inline-input gd-inline-wide"
                      value={product.name}
                      aria-label={`Nombre de ${product.name}`}
                      onChange={(event) => store.updateProduct(product.id, { name: event.target.value })}
                    />
                  </td>
                  <td className="gd-num">
                    <input
                      className="gd-inline-input"
                      type="number"
                      min={0}
                      step="0.01"
                      value={product.price}
                      aria-label={`Precio de ${product.name}`}
                      onChange={(event) => store.updateProduct(product.id, { price: Math.max(0, Number(event.target.value) || 0) })}
                    />
                  </td>
                  <td className="gd-num">
                    <input
                      className="gd-inline-input"
                      type="number"
                      min={0}
                      value={product.stock}
                      aria-label={`Stock de ${product.name}`}
                      onChange={(event) => store.updateProduct(product.id, { stock: Math.max(0, Math.floor(Number(event.target.value) || 0)) })}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="gd-icon-button gd-small"
                      aria-label={`Eliminar ${product.name}`}
                      onClick={() => removeProduct(product.id, product.name)}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="gd-product-form" onSubmit={submitProduct}>
          <label className="gd-field">
            <span>Nuevo producto</span>
            <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Nombre" />
          </label>
          <label className="gd-field">
            <span>SKU</span>
            <input value={draft.sku} onChange={(event) => setDraft({ ...draft, sku: event.target.value })} placeholder="Opcional" />
          </label>
          <label className="gd-field">
            <span>Precio</span>
            <input type="number" min={0} step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} placeholder="0.00" />
          </label>
          <label className="gd-field">
            <span>Stock</span>
            <input type="number" min={0} value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: event.target.value })} placeholder="0" />
          </label>
          <button type="submit" className="gd-primary"><Plus aria-hidden="true" />Agregar</button>
        </form>
        {error && <p className="gd-form-error" role="alert"><TriangleAlert aria-hidden="true" />{error}</p>}
      </Panel>
    </div>
  );
}

type DialogState =
  | null
  | { kind: "sale" }
  | { kind: "deposit"; invoiceId: string | null }
  | { kind: "invoice"; invoiceId: string }
  | { kind: "search" }
  | { kind: "notifications" };

export function GlassyDashboard({
  backgroundImage = studioPhoto,
  backgroundCredit = { label: "Foto de Unsplash", href: "https://unsplash.com" },
  workspaceName = "NEXO",
  panelFrost = 12,
  initialTheme = "light",
}: GlassyDashboardProps = {}) {
  const store = useSalesStore();
  const { products, sales, invoices, deposits, settings } = store.state;
  setCurrencyFormatting(settings.currency);

  const [view, setView] = useState<View>(routeFromHash);
  const [active, setActive] = useState<View>(view);
  const [period, setPeriod] = useState<Period>("30 días");
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [readNotices, setReadNotices] = useState(false);

  const scrollArea = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => setTheme(initialTheme), [initialTheme]);

  const changeView = useCallback((next: View) => {
    setActive(next);
    setView(next);
  }, []);

  const selectView = useCallback(
    (next: View) => {
      if (typeof location !== "undefined" && location.hash !== `#${next}`) history.pushState(null, "", `#${next}`);
      changeView(next);
    },
    [changeView],
  );

  useEffect(() => {
    const restore = () => changeView(routeFromHash());
    addEventListener("popstate", restore);
    addEventListener("hashchange", restore);
    return () => {
      removeEventListener("popstate", restore);
      removeEventListener("hashchange", restore);
    };
  }, [changeView]);

  useEffect(() => {
    scrollArea.current?.scrollTo({ top: 0 });
  }, [view]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const data = useMemo<Derived>(() => {
    const today = todayISO();
    const days = periodDays[period];
    const periodStart = daysAgoISO(days - 1);
    const previousStart = daysAgoISO(days * 2 - 1);
    const previousEnd = daysAgoISO(days);

    const activeSales = sales.filter((sale) => !sale.cancelled);
    const inPeriod = activeSales.filter((sale) => sale.date >= periodStart);
    const previous = activeSales.filter((sale) => sale.date >= previousStart && sale.date <= previousEnd);

    const revenue = sum(inPeriod.map((sale) => sale.total));
    const previousRevenue = sum(previous.map((sale) => sale.total));
    const revenueChange = previousRevenue > 0 ? ((revenue - previousRevenue) / previousRevenue) * 100 : 0;
    const cashRevenue = sum(inPeriod.filter((sale) => sale.method !== "Crédito").map((sale) => sale.total));
    const creditRevenue = sum(inPeriod.filter((sale) => sale.method === "Crédito").map((sale) => sale.total));
    const units = sum(inPeriod.flatMap((sale) => sale.items.map((item) => item.qty)));

    const invoiceRows: InvoiceRow[] = invoices.map((invoice) => ({
      invoice,
      ...invoiceSummary(invoice, deposits, today),
    }));
    const openRows = invoiceRows.filter((row) => row.status !== "Anulada" && row.balance > 0);
    const overdue = invoiceRows
      .filter((row) => row.status === "Vencida")
      .sort((a, b) => (a.invoice.dueDate < b.invoice.dueDate ? -1 : 1));

    const cancelledInvoices = new Set(invoices.filter((invoice) => invoice.cancelled).map((invoice) => invoice.id));
    const isLiveDeposit = (deposit: Deposit) => !deposit.invoiceId || !cancelledInvoices.has(deposit.invoiceId);
    const periodDeposits = deposits.filter((deposit) => deposit.date >= periodStart && isLiveDeposit(deposit));
    const collected = sum(periodDeposits.map((deposit) => deposit.amount));
    const invoiced = sum(
      invoices.filter((invoice) => !invoice.cancelled && invoice.date >= periodStart).map((invoice) => invoice.total),
    );
    const unapplied = deposits.filter((deposit) => deposit.invoiceId === null);

    const productTotals = new Map<string, { name: string; qty: number; total: number }>();
    for (const sale of inPeriod) {
      for (const item of sale.items) {
        const current = productTotals.get(item.productId) ?? { name: item.name, qty: 0, total: 0 };
        current.qty += item.qty;
        current.total += item.price * item.qty;
        productTotals.set(item.productId, current);
      }
    }

    const depositMix = (["Transferencia", "Tarjeta", "Efectivo", "Cheque"] as const).map((label, index) => ({
      label,
      value: sum(periodDeposits.filter((deposit) => deposit.method === label).map((deposit) => deposit.amount)),
      tone: (["teal", "coral", "ink", "ochre"] as ChartTone[])[index],
    }));

    return {
      revenue,
      revenueChange,
      ticket: inPeriod.length ? revenue / inPeriod.length : 0,
      salesCount: inPeriod.length,
      units,
      clients: new Set(inPeriod.map((sale) => sale.customerId)).size,
      cashRevenue,
      creditRevenue,
      collected,
      depositCount: periodDeposits.length,
      depositAverage: periodDeposits.length ? collected / periodDeposits.length : 0,
      unapplied,
      unappliedTotal: sum(unapplied.map((deposit) => deposit.amount)),
      receivable: sum(openRows.map((row) => row.balance)),
      overdue,
      invoiceRows,
      invoiced,
      collectionRate: invoiced > 0 ? Math.min(100, (collected / invoiced) * 100) : 0,
      buckets: buildBuckets(days, activeSales, deposits),
      topProducts: [...productTotals.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      lowStock: products
        .filter((product) => product.stock <= settings.lowStockThreshold)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 5),
      depositMix,
      recentSales: [...sales]
        .sort((a, b) => (a.date === b.date ? b.number.localeCompare(a.number) : a.date < b.date ? 1 : -1))
        .slice(0, 5),
      threshold: settings.lowStockThreshold,
    };
  }, [sales, invoices, deposits, products, period, settings.lowStockThreshold]);

  useGSAP(
    () => {
      const layer = content.current;
      if (!layer) return;
      const counts = layer.querySelectorAll<HTMLElement>("[data-gd-count]");
      gsap.set(layer, { clearProps: "opacity,filter" });
      if (reduced) {
        counts.forEach((element) => {
          const format = formatCount[element.dataset.format as CountFormat];
          element.textContent = format(Number(element.dataset.gdCount));
        });
        return;
      }
      const animate = gsap.timeline({ defaults: { ease: "power3.out" } });
      animate.fromTo(layer, { opacity: 0.55, filter: "blur(5px)" }, { opacity: 1, filter: "blur(0px)", clearProps: "opacity,filter", duration: 0.32 }, 0);
      animate.from("[data-gd-enter]", { y: 18, opacity: 0, stagger: 0.045, duration: 0.5, clearProps: "transform,opacity" }, 0.035);
      const bars = layer.querySelectorAll(".gd-stack-bar");
      const line = layer.querySelector(".gd-line-reveal");
      const ring = layer.querySelector(".gd-donut-draw");
      const meters = layer.querySelectorAll(".gd-fill");
      if (bars.length) animate.from(bars, { scaleY: 0, stagger: 0.034, duration: 0.46, clearProps: "transform" }, 0.17);
      if (line) animate.fromTo(line, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.74, clearProps: "clipPath" }, 0.14);
      if (ring) animate.fromTo(ring, { attr: { "stroke-dasharray": "0 100" } }, { attr: { "stroke-dasharray": "100 0" }, duration: 0.76 }, 0.16);
      if (meters.length) animate.from(meters, { scaleX: 0, duration: 0.58, stagger: 0.045, clearProps: "transform" }, 0.18);
      counts.forEach((element, index) => {
        const value = Number(element.dataset.gdCount);
        const format = formatCount[element.dataset.format as CountFormat];
        const counter = { value: 0 };
        animate.to(counter, { value, duration: 0.75, onUpdate: () => { element.textContent = format(counter.value); } }, 0.09 + index * 0.02);
      });
    },
    { scope: content, dependencies: [view, period, sales.length, deposits.length, reduced], revertOnUpdate: true },
  );

  const current = views.find((item) => item.id === view) ?? views[0];
  const dialogInvoice = dialog?.kind === "invoice" ? invoices.find((invoice) => invoice.id === dialog.invoiceId) : undefined;
  const notify = (message: string) => setToast(message);

  const exportInvoices = () => {
    const rows: (string | number)[][] = [
      ["Factura", "Cliente", "Identificación fiscal", "Emitida", "Vence", "Producto", "Cantidad", "Precio unitario", "Importe", "Total factura", "Pagado", "Saldo", "Estado"],
    ];
    for (const row of data.invoiceRows) {
      const customer = store.state.customers.find((item) => item.id === row.invoice.customerId);
      const sale = sales.find((item) => item.id === row.invoice.saleId);
      const items = sale?.items ?? [];
      if (items.length === 0) {
        rows.push([
          row.invoice.number, row.invoice.customerName, customer?.taxId ?? "", row.invoice.date, row.invoice.dueDate,
          "—", 0, 0, 0, row.invoice.total, row.paid, row.balance, row.status,
        ]);
        continue;
      }
      items.forEach((item, index) => {
        rows.push([
          index === 0 ? row.invoice.number : "",
          index === 0 ? row.invoice.customerName : "",
          index === 0 ? customer?.taxId ?? "" : "",
          index === 0 ? row.invoice.date : "",
          index === 0 ? row.invoice.dueDate : "",
          item.name,
          item.qty,
          item.price,
          item.price * item.qty,
          index === 0 ? row.invoice.total : "",
          index === 0 ? row.paid : "",
          index === 0 ? row.balance : "",
          index === 0 ? row.status : "",
        ]);
      });
    }
    saveCsv("facturas-nexo.csv", rows);
    notify(`Se exportaron ${data.invoiceRows.length} facturas.`);
  };

  const headerActions = (
    <>
      <div className="gd-period" role="group" aria-label="Periodo de análisis">
        {periods.map((option) => (
          <button type="button" key={option} aria-pressed={option === period} onClick={() => setPeriod(option)}>
            {option}
          </button>
        ))}
      </div>
      {(view === "panel" || view === "ventas") && (
        <button type="button" className="gd-primary" onClick={() => setDialog({ kind: "sale" })}>
          <Plus aria-hidden="true" />Nueva venta
        </button>
      )}
      {view === "depositos" && (
        <button type="button" className="gd-primary" onClick={() => setDialog({ kind: "deposit", invoiceId: null })}>
          <Plus aria-hidden="true" />Registrar depósito
        </button>
      )}
      {view === "facturacion" && (
        <button type="button" className="gd-secondary" onClick={exportInvoices}>
          <Download aria-hidden="true" />Exportar facturas
        </button>
      )}
    </>
  );

  return (
    <div className="gd-app" data-theme={theme} style={{ "--gd-panel-frost": `${Math.max(0, Math.min(36, panelFrost))}px` } as CSSProperties}>
      <style>{dashboardStyles}</style>
      <img className="gd-background" src={backgroundImage} alt="" aria-hidden="true" fetchPriority="high" />

      <div className="gd-surround">
        <header className="gd-top">
          <div className="gd-brand">
            <span className="gd-logo" aria-hidden="true">
              <svg viewBox="0 0 28 28" fill="none">
                <path d="m5 22 7.4-16h3.2L23 22h-4l-5-11.4L9 22H5Z" fill="currentColor" />
                <path d="M10 18h8l1.4 3h-10.8l1.4-3Z" fill="currentColor" />
              </svg>
            </span>
            <div>
              <strong>{settings.businessName || workspaceName}</strong>
              <small>Ventas & Facturación</small>
            </div>
          </div>

          <button
            type="button"
            className="gd-ask"
            aria-label={`Buscar en ${workspaceName}`}
            onClick={() => setDialog({ kind: "search" })}
          >
            <span className="gd-orb" aria-hidden="true" />
            <span className="gd-prompt" key={view}>{current.prompt}</span>
            <Search aria-hidden="true" className="gd-ask-search" />
          </button>

          <div className="gd-top-actions">
            <button
              title={theme === "light" ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
              type="button"
              className="gd-icon-button"
              aria-label={theme === "light" ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="gd-icon-button gd-notices"
              aria-label="Notificaciones"
              onClick={() => {
                setReadNotices(true);
                setDialog({ kind: "notifications" });
              }}
            >
              <Bell aria-hidden="true" />
              {!readNotices && data.overdue.length > 0 && <i aria-hidden="true" />}
            </button>
          </div>
        </header>

        <div className="gd-stage-wrap">
          <Dock active={active} select={selectView} />
          <main className="gd-stage">
            <div className="gd-stage-scroll" ref={scrollArea}>
              <header className="gd-view-head">
                <div>
                  <h1>{current.label}</h1>
                  <p>{current.description}</p>
                </div>
                <div className="gd-view-actions">{headerActions}</div>
              </header>

              <div className="gd-content" ref={content} key={view} data-view={view}>
                {view === "panel" && (
                  <PanelView
                    data={data}
                    currency={settings.currency}
                    onNewSale={() => setDialog({ kind: "sale" })}
                    onOpenInvoice={(invoiceId) => setDialog({ kind: "invoice", invoiceId })}
                    go={selectView}
                  />
                )}
                {view === "ventas" && (
                  <SalesView
                    data={data}
                    store={store}
                    onOpenInvoice={(invoiceId) => setDialog({ kind: "invoice", invoiceId })}
                    onNewSale={() => setDialog({ kind: "sale" })}
                    notify={notify}
                  />
                )}
                {view === "facturacion" && (
                  <InvoicesView
                    data={data}
                    onOpenInvoice={(invoiceId) => setDialog({ kind: "invoice", invoiceId })}
                    onDeposit={(invoiceId) => setDialog({ kind: "deposit", invoiceId })}
                  />
                )}
                {view === "depositos" && (
                  <DepositsView
                    data={data}
                    store={store}
                    onOpenInvoice={(invoiceId) => setDialog({ kind: "invoice", invoiceId })}
                    onNewDeposit={() => setDialog({ kind: "deposit", invoiceId: null })}
                    notify={notify}
                  />
                )}
                {view === "ajustes" && <SettingsView store={store} notify={notify} />}
              </div>
            </div>
          </main>
        </div>

        <footer className="gd-footer">
          <span>Datos guardados en este navegador</span>
          <button
            type="button"
            className="gd-link"
            onClick={() => {
              store.resetDemo();
              notify("Datos de ejemplo restablecidos.");
            }}
          >
            Restablecer datos de ejemplo
          </button>
          {backgroundCredit && (
            <a href={backgroundCredit.href} target="_blank" rel="noreferrer">{backgroundCredit.label}</a>
          )}
        </footer>
      </div>

      {dialog?.kind === "search" && (
        <QuickSearch
          workspaceName={workspaceName}
          close={() => setDialog(null)}
          select={selectView}
          action={(kind) => setDialog(kind === "sale" ? { kind: "sale" } : { kind: "deposit", invoiceId: null })}
        />
      )}

      {dialog?.kind === "notifications" && (
        <Dialog title="Notificaciones" close={() => setDialog(null)}>
          <div className="gd-quick-list">
            {data.overdue.map((row) => (
              <button
                type="button"
                key={row.invoice.id}
                onClick={() => setDialog({ kind: "invoice", invoiceId: row.invoice.id })}
              >
                <TriangleAlert aria-hidden="true" />
                <div>
                  <strong>{row.invoice.number} · {row.invoice.customerName}</strong>
                  <small>Saldo {money(row.balance)} · venció {formatDate(row.invoice.dueDate)}</small>
                </div>
                <ArrowRight aria-hidden="true" />
              </button>
            ))}
            {data.overdue.length === 0 && <p className="gd-empty">Todo en orden: sin facturas vencidas.</p>}
          </div>
        </Dialog>
      )}

      {dialog?.kind === "sale" && <SaleDialog store={store} close={() => setDialog(null)} notify={notify} />}
      {dialog?.kind === "deposit" && (
        <DepositDialog store={store} invoiceId={dialog.invoiceId} close={() => setDialog(null)} notify={notify} />
      )}
      {dialog?.kind === "invoice" && dialogInvoice && (
        <InvoiceDialog
          store={store}
          invoice={dialogInvoice}
          close={() => setDialog(null)}
          onDeposit={(invoiceId) => setDialog({ kind: "deposit", invoiceId })}
          notify={notify}
        />
      )}

      {toast && (
        <div className="gd-toast" role="status">
          <CircleDollarSign aria-hidden="true" />
          {toast}
          <button type="button" className="gd-icon-button gd-small gd-no-print" aria-label="Cerrar aviso" onClick={() => setToast(null)}>
            <X aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default GlassyDashboard;
