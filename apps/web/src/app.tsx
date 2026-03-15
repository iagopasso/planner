// @ts-nocheck
import {
  FormEvent,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams
} from "react-router-dom";

import { ApiError, deleteJson, getJson, patchJson, postJson } from "./api";

const NAV_ITEMS = [
  { path: "/dashboard", label: "Home", shortLabel: "Inicio" },
  { path: "/planejamento", label: "Planejamento", shortLabel: "Planejamento" },
  { path: "/controle-financeiro", label: "Controle Financeiro", shortLabel: "Controle" },
  { path: "/endividamento", label: "Endividamento", shortLabel: "Dividas" },
  { path: "/metas-financeiras", label: "Metas Financeiras", shortLabel: "Metas" },
  { path: "/investimentos", label: "Investimentos", shortLabel: "Investimentos" },
  { path: "/lista-de-compras", label: "Lista de Compras", shortLabel: "Compras" },
  { path: "/extras", label: "Extras", shortLabel: "Extras" },
  { path: "/ajuda", label: "Ajuda", shortLabel: "Ajuda" },
  { path: "/receitas", label: "Receitas", shortLabel: "Receitas" },
  { path: "/fixas", label: "Fixas", shortLabel: "Fixas" },
  { path: "/variaveis", label: "Variaveis", shortLabel: "Gastos" },
  { path: "/parcelamentos", label: "Parcelamentos", shortLabel: "Parcelas" },
  { path: "/cartoes", label: "Cartoes", shortLabel: "Cartoes" },
  { path: "/dividas", label: "Dividas", shortLabel: "Dividas" },
  { path: "/metas", label: "Metas", shortLabel: "Metas" },
  { path: "/limites", label: "Limites", shortLabel: "Limites" },
  { path: "/calendario", label: "Calendario", shortLabel: "Agenda" },
  { path: "/relatorios", label: "Relatorios", shortLabel: "Relatorios" },
  { path: "/alertas", label: "Alertas", shortLabel: "Alertas" },
  { path: "/pessoas", label: "Proteção", shortLabel: "Proteção" },
  { path: "/configuracoes", label: "Configuracoes", shortLabel: "Perfil" }
];

const DEBT_OVERVIEW_MONTH_LABELS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

const NAV_ICONS = {
  "/dashboard": "home",
  "/planejamento": "scale",
  "/controle-financeiro": "coin",
  "/endividamento": "bag",
  "/metas-financeiras": "target",
  "/investimentos": "chart",
  "/lista-de-compras": "list",
  "/extras": "book",
  "/ajuda": "question",
  "/receitas": "wallet",
  "/fixas": "calendar",
  "/variaveis": "activity",
  "/parcelamentos": "stack",
  "/cartoes": "card",
  "/dividas": "bolt",
  "/metas": "target",
  "/limites": "chart",
  "/calendario": "date",
  "/relatorios": "bars",
  "/alertas": "bell",
  "/pessoas": "shield",
  "/configuracoes": "settings"
};

const SIDEBAR_ITEMS = NAV_ITEMS.filter((item) =>
  [
    "/dashboard",
    "/planejamento",
    "/controle-financeiro",
    "/endividamento",
    "/metas-financeiras",
    "/investimentos",
    "/lista-de-compras"
  ].includes(item.path)
);

const SIDEBAR_FOOTER_ITEMS = NAV_ITEMS.filter((item) =>
  ["/extras", "/ajuda", "/configuracoes"].includes(item.path)
);

const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) =>
  ["/dashboard", "/controle-financeiro", "/endividamento"].includes(item.path)
);

const HEADER_TABS = [
  { path: "/dashboard", label: "Gerais" },
  { path: "/receitas", label: "Ganhos" },
  { path: "/fixas", label: "Fixas" },
  { path: "/variaveis", label: "Variaveis" },
  { path: "/dividas", label: "Dividas" },
  { path: "/metas", label: "Economias" }
];

const DASHBOARD_ACTIONS = [
  { key: "income", label: "Adicionar ganho", route: "/receitas" },
  { key: "expense", label: "Adicionar despesa", route: "/variaveis" },
  { key: "debt", label: "Adicionar divida", route: "/dividas" },
  { key: "goal", label: "Adicionar economia", route: "/metas" }
];

const IMMERSIVE_ROUTES = new Set([
  "/dashboard",
  "/planejamento",
  "/controle-financeiro",
  "/endividamento",
  "/metas-financeiras",
  "/investimentos",
  "/lista-de-compras",
  "/pessoas"
]);

const PLANNING_CANVAS_ROUTES = new Set([
  "/planejamento",
  "/controle-financeiro",
  "/endividamento",
  "/metas-financeiras",
  "/investimentos",
  "/lista-de-compras",
  "/pessoas"
]);

const CHART_COLORS = ["#f05ec9", "#f1c85c", "#9ed36a", "#6fc6e6", "#8e7cf8", "#f49a76"];

const PLANNING_CATEGORY_ICONS = [
  { value: "🏠", label: "Casa" },
  { value: "📚", label: "Educacao" },
  { value: "👤", label: "Pessoa" },
  { value: "🚗", label: "Carro" },
  { value: "🏖️", label: "Viagem" },
  { value: "👶", label: "Bebe" },
  { value: "💊", label: "Saude" },
  { value: "🍔", label: "Comida" },
  { value: "👕", label: "Vestuario" },
  { value: "🎁", label: "Presente" },
  { value: "🎨", label: "Lazer" },
  { value: "🎉", label: "Festa" },
  { value: "🛍️", label: "Compras" },
  { value: "🍽️", label: "Restaurante" },
  { value: "▶️", label: "Assinatura" },
  { value: "🎮", label: "Games" },
  { value: "🛠️", label: "Ferramentas" },
  { value: "🐾", label: "Pets" },
  { value: "💄", label: "Beleza" },
  { value: "🛒", label: "Mercado" },
  { value: "⚽", label: "Esporte" },
  { value: "➕", label: "Outro" }
];

const PLANNING_EMOJI_GROUPS = [
  {
    key: "smileys",
    label: "Carinhas",
    symbol: "☺",
    emojis: [
      "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🙂", "😉", "😊", "😍", "😘",
      "😜", "🤩", "🤔", "😐", "😶", "😌", "😏", "🥳", "😴", "🤯", "😭", "😡",
      "🤗", "🤫", "🫠", "🥲", "😎", "😇", "🤠", "🤪", "😵", "🥺", "😬", "🙃"
    ]
  },
  {
    key: "people",
    label: "Pessoas",
    symbol: "👤",
    emojis: [
      "👶", "🧒", "👧", "🧑", "👩", "🧔", "👨", "👵", "👴", "🧓", "🤰", "🤱",
      "🙋", "🙇", "🙆", "💁", "🙎", "🙍", "🤦", "🤷", "🙌", "👏", "🤝", "🙏",
      "💪", "🫶", "👊", "🫱", "🫲", "🧠", "👀", "👣", "🦶", "👂", "👃", "🫀"
    ]
  },
  {
    key: "food",
    label: "Comida",
    symbol: "🍔",
    emojis: [
      "🍔", "🍟", "🍕", "🌭", "🥪", "🌮", "🥗", "🍝", "🍜", "🍣", "🍛", "🍲",
      "🍞", "🥐", "🍳", "🥚", "🥓", "🍗", "🧀", "🍎", "🍌", "🍉", "🍓", "🍇",
      "🍍", "🥥", "🥑", "🍋", "🥕", "🌽", "🍰", "🧁", "🍩", "🍫", "☕", "🧃"
    ]
  },
  {
    key: "nature",
    label: "Animais e Natureza",
    symbol: "🐾",
    emojis: [
      "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🦁", "🐮", "🐷",
      "🐵", "🐔", "🐧", "🐦", "🦆", "🦅", "🦉", "🐢", "🐟", "🐬", "🦋", "🐝",
      "🐞", "🪲", "🌱", "🌿", "🍀", "🌵", "🌴", "🌸", "🌻", "🌼", "🌙", "⭐"
    ]
  },
  {
    key: "activities",
    label: "Atividades",
    symbol: "⚽",
    emojis: [
      "⚽", "🏀", "🏈", "🎾", "🏐", "🏓", "🥊", "🏋️", "🏊", "🚴", "🧘", "🎯",
      "🎮", "🎲", "♟️", "🎹", "🎸", "🎤", "🎧", "🎬", "📚", "🛍️", "✈️", "🚗",
      "⛽", "🧾", "💼", "🧰", "🧹", "🧽", "🏠", "📱", "💻", "🧳", "🎁", "🪙"
    ]
  }
];

const PLANNING_CATEGORY_COLORS = [
  "#e7c1dd",
  "#efdab4",
  "#e1e9b5",
  "#cadba2",
  "#a9c4e9",
  "#d1a4ea",
  "#e397cd",
  "#f0c67b",
  "#dcea6d",
  "#c7df8d",
  "#9db9e3",
  "#c685df",
  "#d58bc1",
  "#e4b158",
  "#becd62",
  "#b0c27f",
  "#87a1d0",
  "#b565de"
];

const LOGO_ASSET_BY_DOMAIN = {
  "agibank.com.br": "/logos/banks/agibank.png",
  "americanexpress.com": "/logos/card-brands/american-express.png",
  "aura.com.br": "/logos/card-brands/aura.png",
  "bancobmg.com.br": "/logos/banks/bmg.png",
  "bancopan.com.br": "/logos/banks/pan.png",
  "banrisul.com.br": "/logos/banks/banrisul.png",
  "bb.com.br": "/logos/banks/banco-do-brasil.png",
  "bradesco.com.br": "/logos/banks/bradesco.png",
  "btgpactual.com": "/logos/banks/btg-pactual.png",
  "c6bank.com.br": "/logos/banks/c6-bank.png",
  "cabal.com.ar": "/logos/card-brands/cabal.png",
  "caixa.gov.br": "/logos/banks/caixa.png",
  "digio.com.br": "/logos/banks/digio.png",
  "dinersclub.com": "/logos/card-brands/diners.png",
  "discover.com": "/logos/card-brands/discover.png",
  "elo.com.br": "/logos/card-brands/elo.png",
  "hipercard.com.br": "/logos/card-brands/hipercard.png",
  "inter.co": "/logos/banks/inter.png",
  "itau.com.br": "/logos/banks/itau.png",
  "jcbcard.com": "/logos/card-brands/jcb.png",
  "mastercard.com": "/logos/card-brands/mastercard.png",
  "mercadopago.com.br": "/logos/banks/mercado-pago.png",
  "neon.com.br": "/logos/banks/neon.png",
  "next.me": "/logos/banks/next.png",
  "nubank.com.br": "/logos/banks/nubank.png",
  "original.com.br": "/logos/banks/original.png",
  "pagbank.com.br": "/logos/banks/pagbank.png",
  "picpay.com": "/logos/banks/picpay.png",
  "safra.com.br": "/logos/banks/safra.png",
  "santander.com.br": "/logos/banks/santander.png",
  "sicoob.com.br": "/logos/banks/sicoob.png",
  "sicredi.com.br": "/logos/banks/sicredi.png",
  "sofisa.com.br": "/logos/banks/sofisa.png",
  "stone.com.br": "/logos/banks/stone.png",
  "unionpayintl.com": "/logos/card-brands/unionpay.png",
  "visa.com": "/logos/card-brands/visa.png",
  "willbank.com.br": "/logos/banks/will-bank.png",
  "xp.com.br": "/logos/banks/xp.png"
};

const brandLogoUrl = (domain) => LOGO_ASSET_BY_DOMAIN[domain];

const BANK_INSTITUTION_OPTIONS = [
  { value: "agibank", label: "Agibank", mark: "AG", logoUrl: brandLogoUrl("agibank.com.br"), background: "linear-gradient(180deg, #ecf2ff 0%, #d8e4ff 100%)", foreground: "#1f3f8a" },
  { value: "banco-do-brasil", label: "Banco do Brasil", mark: "BB", logoUrl: brandLogoUrl("bb.com.br"), background: "linear-gradient(180deg, #f5dc46 0%, #e6ce30 100%)", foreground: "#17357b" },
  { value: "banrisul", label: "Banrisul", mark: "BR", logoUrl: brandLogoUrl("banrisul.com.br"), background: "linear-gradient(180deg, #d7efff 0%, #c2e4ff 100%)", foreground: "#005aa3" },
  { value: "bmg", label: "BMG", mark: "BM", logoUrl: brandLogoUrl("bancobmg.com.br"), background: "linear-gradient(180deg, #fff0c7 0%, #ffe59e 100%)", foreground: "#8a5b00" },
  { value: "bradesco", label: "Bradesco", mark: "BR", logoUrl: brandLogoUrl("bradesco.com.br"), background: "linear-gradient(180deg, #ffe2e6 0%, #ffd0d8 100%)", foreground: "#b01733" },
  { value: "btg-pactual", label: "BTG Pactual", mark: "BT", logoUrl: brandLogoUrl("btgpactual.com"), background: "linear-gradient(180deg, #e4ecfb 0%, #ccd9f5 100%)", foreground: "#15406f" },
  { value: "c6-bank", label: "C6 Bank", mark: "C6", logoUrl: brandLogoUrl("c6bank.com.br"), background: "linear-gradient(180deg, #f1f2f5 0%, #e2e4e8 100%)", foreground: "#1f2329" },
  { value: "caixa", label: "Caixa", mark: "CX", logoUrl: brandLogoUrl("caixa.gov.br"), background: "linear-gradient(180deg, #e4f0ff 0%, #d5e6ff 100%)", foreground: "#0a4ea9" },
  { value: "digio", label: "Digio", mark: "DG", logoUrl: brandLogoUrl("digio.com.br"), background: "linear-gradient(180deg, #f4ecff 0%, #eadcff 100%)", foreground: "#6a39a8" },
  { value: "inter", label: "Inter", mark: "IN", logoUrl: brandLogoUrl("inter.co"), background: "linear-gradient(180deg, #ffe8d8 0%, #ffd7bc 100%)", foreground: "#d85600" },
  { value: "itau", label: "Itaú", mark: "IT", logoUrl: brandLogoUrl("itau.com.br"), background: "linear-gradient(180deg, #ffeacc 0%, #ffddae 100%)", foreground: "#d05a00" },
  { value: "mercado-pago", label: "Mercado Pago", mark: "MP", logoUrl: brandLogoUrl("mercadopago.com.br"), background: "linear-gradient(180deg, #dbecff 0%, #c8e1ff 100%)", foreground: "#1267d4" },
  { value: "next", label: "Next", mark: "NX", logoUrl: brandLogoUrl("next.me"), background: "linear-gradient(180deg, #ddffef 0%, #c7f8de 100%)", foreground: "#00a870" },
  { value: "neon", label: "Neon", mark: "NE", logoUrl: brandLogoUrl("neon.com.br"), background: "linear-gradient(180deg, #dff6ff 0%, #c8ecfb 100%)", foreground: "#0d89bd" },
  { value: "nubank", label: "Nubank", mark: "NU", logoUrl: brandLogoUrl("nubank.com.br"), background: "linear-gradient(180deg, #efe2ff 0%, #e2d1ff 100%)", foreground: "#7a37c5" },
  { value: "original", label: "Original", mark: "OR", logoUrl: brandLogoUrl("original.com.br"), background: "linear-gradient(180deg, #e0fff5 0%, #c9f6e8 100%)", foreground: "#138164" },
  { value: "pagbank", label: "PagBank", mark: "PG", logoUrl: brandLogoUrl("pagbank.com.br"), background: "linear-gradient(180deg, #fff7dc 0%, #ffeebf 100%)", foreground: "#7e5a05" },
  { value: "pan", label: "Banco PAN", mark: "PA", logoUrl: brandLogoUrl("bancopan.com.br"), background: "linear-gradient(180deg, #e9f7ff 0%, #d8efff 100%)", foreground: "#00a0e4" },
  { value: "picpay", label: "PicPay", mark: "PP", logoUrl: brandLogoUrl("picpay.com"), background: "linear-gradient(180deg, #e2ffe9 0%, #cbf9d6 100%)", foreground: "#118c47" },
  { value: "safra", label: "Safra", mark: "SF", logoUrl: brandLogoUrl("safra.com.br"), background: "linear-gradient(180deg, #ece8ff 0%, #ddd6ff 100%)", foreground: "#3f2f8d" },
  { value: "santander", label: "Santander", mark: "ST", logoUrl: brandLogoUrl("santander.com.br"), background: "linear-gradient(180deg, #ffe3df 0%, #ffd3cc 100%)", foreground: "#c1272d" },
  { value: "sicoob", label: "Sicoob", mark: "SC", logoUrl: brandLogoUrl("sicoob.com.br"), background: "linear-gradient(180deg, #e5fff6 0%, #cdf7e8 100%)", foreground: "#0d7f58" },
  { value: "sicredi", label: "Sicredi", mark: "SI", logoUrl: brandLogoUrl("sicredi.com.br"), background: "linear-gradient(180deg, #eaffdf 0%, #d6f6bf 100%)", foreground: "#4c8a16" },
  { value: "sofisa", label: "Sofisa", mark: "SO", logoUrl: brandLogoUrl("sofisa.com.br"), background: "linear-gradient(180deg, #ecf4ff 0%, #dae8fb 100%)", foreground: "#254f7f" },
  { value: "stone", label: "Stone", mark: "ST", logoUrl: brandLogoUrl("stone.com.br"), background: "linear-gradient(180deg, #ecfff6 0%, #daf7ea 100%)", foreground: "#0f7c51" },
  { value: "will-bank", label: "Will Bank", mark: "WL", logoUrl: brandLogoUrl("willbank.com.br"), background: "linear-gradient(180deg, #fff1dd 0%, #ffe4c4 100%)", foreground: "#8f5600" },
  { value: "xp", label: "XP", mark: "XP", logoUrl: brandLogoUrl("xp.com.br"), background: "linear-gradient(180deg, #f0f2f5 0%, #e2e5ea 100%)", foreground: "#2f3338" }
];

const CARD_DETAIL_THEME_BY_BANK = {
  agibank: { background: "#24439B", foreground: "#ffffff" },
  "banco-do-brasil": { background: "#F4D22E", foreground: "#17357B" },
  banrisul: { background: "#0D5CA6", foreground: "#ffffff" },
  bmg: { background: "#F37021", foreground: "#ffffff" },
  bradesco: { background: "#CC092F", foreground: "#ffffff" },
  "btg-pactual": { background: "#184D86", foreground: "#ffffff" },
  "c6-bank": { background: "#101114", foreground: "#ffffff" },
  caixa: { background: "#005CA9", foreground: "#ffffff" },
  digio: { background: "#5C2D91", foreground: "#ffffff" },
  inter: { background: "#FF7A00", foreground: "#ffffff" },
  itau: { background: "#FF6200", foreground: "#ffffff" },
  "mercado-pago": { background: "#009EE3", foreground: "#ffffff" },
  next: { background: "#00A870", foreground: "#ffffff" },
  neon: { background: "#00A8E0", foreground: "#ffffff" },
  nubank: { background: "#820AD1", foreground: "#ffffff" },
  original: { background: "#00A870", foreground: "#ffffff" },
  pagbank: { background: "#0F4C97", foreground: "#ffffff" },
  pan: { background: "#00A0E4", foreground: "#ffffff" },
  picpay: { background: "#11C76F", foreground: "#ffffff" },
  safra: { background: "#2D2F8C", foreground: "#ffffff" },
  santander: { background: "#EC0000", foreground: "#ffffff" },
  sicoob: { background: "#008D62", foreground: "#ffffff" },
  sicredi: { background: "#65B32E", foreground: "#ffffff" },
  sofisa: { background: "#2D5B90", foreground: "#ffffff" },
  stone: { background: "#00A868", foreground: "#ffffff" },
  "will-bank": { background: "#F4B43A", foreground: "#22252A" },
  xp: { background: "#111315", foreground: "#ffffff" }
} as const;

const CARD_DETAIL_LOGO_BY_BANK = {
  agibank: "/logos/banks/agibank-detail.avif",
  "banco-do-brasil": "/logos/banks/banco-do-brasil-detail-v2.avif",
  bmg: "/logos/banks/bmg-detail.avif",
  caixa: "/logos/banks/caixa-detail.avif",
  inter: "/logos/banks/inter-detail.avif",
  "mercado-pago": "/logos/banks/mercado-pago-detail.avif",
  nubank: "/logos/banks/nubank-detail.avif",
  pagbank: "/logos/banks/pagbank-detail.avif",
  picpay: "/logos/banks/picpay-detail.avif",
  xp: "/logos/banks/xp-detail.avif"
} as const;

const CREDIT_CARD_BRAND_OPTIONS = [
  { value: "visa", label: "Visa", mark: "V", logoUrl: brandLogoUrl("visa.com"), background: "linear-gradient(180deg, #ebf2ff 0%, #dbe7ff 100%)", foreground: "#1434cb" },
  { value: "mastercard", label: "Mastercard", mark: "MC", logoUrl: brandLogoUrl("mastercard.com"), background: "linear-gradient(180deg, #fff0e8 0%, #ffe0d1 100%)", foreground: "#d14b0a" },
  { value: "elo", label: "Elo", mark: "EL", logoUrl: brandLogoUrl("elo.com.br"), background: "linear-gradient(180deg, #f3edff 0%, #e6dcff 100%)", foreground: "#5f40c1" },
  { value: "american-express", label: "American Express", mark: "AX", logoUrl: brandLogoUrl("americanexpress.com"), background: "linear-gradient(180deg, #e3f4ff 0%, #cde9ff 100%)", foreground: "#147bb7" },
  { value: "hipercard", label: "Hipercard", mark: "HP", logoUrl: brandLogoUrl("hipercard.com.br"), background: "linear-gradient(180deg, #ffe4e7 0%, #ffd3d9 100%)", foreground: "#d01b3b" },
  { value: "diners", label: "Diners Club", mark: "DC", logoUrl: brandLogoUrl("dinersclub.com"), background: "linear-gradient(180deg, #edf3ff 0%, #dde8fb 100%)", foreground: "#2d4f8e" },
  { value: "cabal", label: "Cabal", mark: "CB", logoUrl: brandLogoUrl("cabal.com.ar"), background: "linear-gradient(180deg, #eaf7ff 0%, #d7efff 100%)", foreground: "#036f96" },
  { value: "discover", label: "Discover", mark: "DS", logoUrl: brandLogoUrl("discover.com"), background: "linear-gradient(180deg, #fff3e8 0%, #ffe6d4 100%)", foreground: "#cb5e00" },
  { value: "jcb", label: "JCB", mark: "JC", logoUrl: brandLogoUrl("jcbcard.com"), background: "linear-gradient(180deg, #edfff4 0%, #daf8e7 100%)", foreground: "#007f49" },
  { value: "unionpay", label: "UnionPay", mark: "UP", logoUrl: brandLogoUrl("unionpayintl.com"), background: "linear-gradient(180deg, #ffe9e9 0%, #ffd7d7 100%)", foreground: "#b52b2f" },
  { value: "aura", label: "Aura", mark: "AU", logoUrl: brandLogoUrl("aura.com.br"), background: "linear-gradient(180deg, #f6f0ff 0%, #e8dcff 100%)", foreground: "#7344b4" },
  { value: "sorocred", label: "Sorocred", mark: "SR", logoUrl: brandLogoUrl("sorocred.com.br"), background: "linear-gradient(180deg, #eef2f9 0%, #dfe6f2 100%)", foreground: "#364d72" }
];

const PLANNING_ICON_FALLBACKS = {
  home: "🏠",
  book: "📚",
  users: "👤",
  car: "🚗",
  heart: "💊",
  utensils: "🍽️",
  party: "🎉",
  play: "▶️",
  shield: "🛡️",
  alert: "⚠️",
  dots: "➕",
  wallet: "💼",
  sparkles: "✨",
  "arrow-down": "⬇️",
  chart: "📈",
  plus: "➕",
  target: "🎯",
  bolt: "⚡",
  coin: "🪙",
  card: "💳"
};

const QUICK_TYPES = [
  { key: "expense", label: "Despesa rapida" },
  { key: "income", label: "Receita rapida" }
];

const PROTECTION_PROVIDER_OPTIONS = ["Bradesco", "SulAmérica", "Porto Seguro", "Unimed", "Amil", "Notredame", "Caixa", "Itaú", "Banco do Brasil"];
const PROTECTION_PROPERTY_TYPE_OPTIONS = ["Casa", "Apartamento", "Comercial", "Terreno"];
const PROTECTION_TAX_OPTIONS = ["Regressiva", "Progressiva"];
const PROTECTION_MODALITY_OPTIONS = ["VGBL", "PGBL", "Tradicional"];

const PROTECTION_TYPES = [
  {
    key: "auto",
    label: "Automóvel",
    icon: "car",
    modalTitle: "Adicionar Automóvel",
    fields: [
      { name: "insuredName", label: "Nome do Segurado", placeholder: "Insira aqui", span: 3 },
      { name: "provider", label: "Seguradora", type: "select", options: PROTECTION_PROVIDER_OPTIONS, span: 3 },
      { name: "vehicleModel", label: "Modelo do Veículo", placeholder: "Insira aqui", span: 2 },
      { name: "vehiclePlate", label: "Placa do Veículo", placeholder: "Insira aqui", span: 2 },
      { name: "policy", label: "Apólice", placeholder: "000.000.000.000-00", span: 2 },
      { name: "monthlyValue", label: "Valor Mensal", placeholder: "R$ 0,00", span: 2 },
      { name: "contractedAt", label: "Contratado em", placeholder: "mm.dd.yyyy", span: 2 },
      { name: "expiresAt", label: "Expira em", placeholder: "mm.dd.yyyy", span: 2 }
    ]
  },
  {
    key: "home",
    label: "Residencial",
    icon: "home",
    modalTitle: "Adicionar Residencial",
    fields: [
      { name: "insuredName", label: "Nome do Segurado", placeholder: "Insira aqui", span: 3 },
      { name: "provider", label: "Seguradora", type: "select", options: PROTECTION_PROVIDER_OPTIONS, span: 3 },
      { name: "address", label: "Endereço", placeholder: "Insira aqui", span: 2 },
      { name: "propertyType", label: "Tipo de Imóvel", type: "select", options: PROTECTION_PROPERTY_TYPE_OPTIONS, span: 2 },
      { name: "policy", label: "Apólice", placeholder: "000.000.000.000-00", span: 2 },
      { name: "monthlyValue", label: "Valor Mensal", placeholder: "R$ 0,00", span: 2 },
      { name: "contractedAt", label: "Contratado em", placeholder: "mm.dd.yyyy", span: 2 },
      { name: "expiresAt", label: "Expira em", placeholder: "mm.dd.yyyy", span: 2 }
    ]
  },
  {
    key: "dental",
    label: "Dental",
    icon: "tooth",
    modalTitle: "Adicionar Dental",
    fields: [
      { name: "insuredName", label: "Nome do Segurado", placeholder: "Insira aqui", span: 3 },
      { name: "provider", label: "Seguradora", type: "select", options: PROTECTION_PROVIDER_OPTIONS, span: 3 },
      { name: "plan", label: "Plano", placeholder: "Insira aqui", span: 2 },
      { name: "coverage", label: "Cobertura", placeholder: "Insira aqui", span: 2 },
      { name: "policy", label: "Apólice", placeholder: "000.000.000.000-00", span: 2 },
      { name: "monthlyValue", label: "Valor Mensal", placeholder: "R$ 0,00", span: 2 },
      { name: "contractedAt", label: "Contratado em", placeholder: "mm.dd.yyyy", span: 2 },
      { name: "expiresAt", label: "Expira em", placeholder: "mm.dd.yyyy", span: 2 }
    ]
  },
  {
    key: "life",
    label: "Vida",
    icon: "users",
    modalTitle: "Adicionar Vida",
    fields: [
      { name: "insuredName", label: "Nome do Segurado", placeholder: "Insira aqui", span: 3 },
      { name: "provider", label: "Seguradora", type: "select", options: PROTECTION_PROVIDER_OPTIONS, span: 3 },
      { name: "plan", label: "Plano", placeholder: "Insira aqui", span: 2 },
      { name: "beneficiary", label: "Beneficiário", placeholder: "Insira aqui", span: 2 },
      { name: "policy", label: "Apólice", placeholder: "000.000.000.000-00", span: 2 },
      { name: "monthlyValue", label: "Valor Mensal", placeholder: "R$ 0,00", span: 2 },
      { name: "contractedAt", label: "Contratado em", placeholder: "mm.dd.yyyy", span: 2 },
      { name: "expiresAt", label: "Expira em", placeholder: "mm.dd.yyyy", span: 2 }
    ]
  },
  {
    key: "health",
    label: "Saúde",
    icon: "pulse",
    modalTitle: "Adicionar Saúde",
    fields: [
      { name: "insuredName", label: "Nome do Segurado", placeholder: "Insira aqui", span: 3 },
      { name: "provider", label: "Convênio", type: "select", options: PROTECTION_PROVIDER_OPTIONS, span: 3 },
      { name: "plan", label: "Plano", placeholder: "Insira aqui", span: 3 },
      { name: "policy", label: "Apólice", placeholder: "000.000.000.000-00", span: 3 },
      { name: "monthlyValue", label: "Valor Mensal", placeholder: "R$ 0,00", span: 2 },
      { name: "contractedAt", label: "Contratado em", placeholder: "mm.dd.yyyy", span: 2 },
      { name: "expiresAt", label: "Expira em", placeholder: "mm.dd.yyyy", span: 2 }
    ]
  },
  {
    key: "retirement",
    label: "Previdência",
    icon: "person",
    modalTitle: "Adicionar Previdência",
    fields: [
      { name: "insuredName", label: "Nome do Segurado", placeholder: "Insira aqui", span: 3 },
      { name: "provider", label: "Seguradora", type: "select", options: PROTECTION_PROVIDER_OPTIONS, span: 3 },
      { name: "plan", label: "Plano", placeholder: "Insira aqui", span: 2 },
      { name: "taxation", label: "Tributação", type: "select", options: PROTECTION_TAX_OPTIONS, span: 2 },
      { name: "modality", label: "Modalidade", type: "select", options: PROTECTION_MODALITY_OPTIONS, span: 2 },
      { name: "policy", label: "Apólice", placeholder: "000.000.000.000-00", span: 6 },
      { name: "monthlyValue", label: "Valor Mensal", placeholder: "R$ 0,00", span: 2 },
      { name: "currentValue", label: "Valor Atual", placeholder: "R$ 0,00", span: 2 },
      { name: "contractedAt", label: "Contratado em", placeholder: "mm.dd.yyyy", span: 2 },
      { name: "expiresAt", label: "Expira em", placeholder: "mm.dd.yyyy", span: 6 }
    ]
  }
];

const GOAL_META_PREFIX = "planner_goal_meta::";
const GOAL_STATUS_OPTIONS = [
  { key: "done", label: "Concluido" },
  { key: "in_progress", label: "Em Progresso" },
  { key: "paused", label: "Parado" },
  { key: "not_started", label: "Nao Iniciado" }
];

const GOAL_TIMEFRAME_OPTIONS = [
  { key: "short", label: "Curto Prazo", months: 6 },
  { key: "medium", label: "Medio Prazo", months: 18 },
  { key: "long", label: "Longo Prazo", months: 36 }
];

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function currentYear() {
  return new Date().toISOString().slice(0, 4);
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function asCurrency(amountCents, locale = "pt-BR", currency = "BRL") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format((amountCents ?? 0) / 100);
}

function asPercent(value) {
  return `${Math.round((value ?? 0) * 100)}%`;
}

function classNames(...names) {
  return names.filter(Boolean).join(" ");
}

function openNativePicker(element) {
  if (!element) {
    return;
  }

  if (typeof element.focus === "function") {
    try {
      element.focus({ preventScroll: true });
    } catch {
      element.focus();
    }
  }

  if (typeof element.showPicker === "function") {
    try {
      element.showPicker();
      return;
    } catch {
      // Keep fallback for browsers without allowed picker opening.
    }
  }

  if (typeof element.click === "function") {
    try {
      element.click();
    } catch {
      // noop
    }
  }
}

function InlineAutoPickerSelect({ children, disabled, ...props }) {
  const selectRef = useRef(null);

  useEffect(() => {
    if (disabled) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      openNativePicker(selectRef.current);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [disabled]);

  return (
    <select ref={selectRef} {...props}>
      {children}
    </select>
  );
}

function InlinePopoverMenu({
  className,
  disabled,
  open = true,
  onClose,
  onSelect,
  optionClassName,
  options,
  panelClassName,
  renderInPortal = false,
  value,
  valueLabel,
  valueClassName
}) {
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  const [portalStyle, setPortalStyle] = useState(null);
  const normalizedValue = String(value ?? "");
  const selectedOption = options.find((option) => String(option.value ?? "") === normalizedValue) ?? null;

  useEffect(() => {
    if (disabled || !open) {
      return;
    }

    const handlePointerDown = (event) => {
      if (!rootRef.current) {
        return;
      }

      if (rootRef.current.contains(event.target)) {
        return;
      }

      if (renderInPortal && panelRef.current && panelRef.current.contains(event.target)) {
        return;
      }

      if (!rootRef.current.contains(event.target)) {
        onClose?.();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [disabled, onClose, open, renderInPortal]);

  useEffect(() => {
    if (!open || !renderInPortal) {
      setPortalStyle(null);
      return;
    }

    const updatePortalPosition = () => {
      if (!rootRef.current) {
        return;
      }

      const anchorRect = rootRef.current.getBoundingClientRect();
      const estimatedHeight = panelRef.current?.offsetHeight ?? 220;
      const panelMinWidth = Math.max(anchorRect.width + 24, 184);
      let left = anchorRect.left - 12;
      if (left + panelMinWidth > window.innerWidth - 8) {
        left = window.innerWidth - panelMinWidth - 8;
      }
      left = Math.max(8, left);

      const preferredTop = anchorRect.bottom + 8;
      const top =
        preferredTop + estimatedHeight > window.innerHeight - 8
          ? Math.max(8, anchorRect.top - estimatedHeight - 8)
          : preferredTop;

      setPortalStyle({
        left,
        minWidth: panelMinWidth,
        position: "fixed",
        top,
        zIndex: 120
      });
    };

    const frame = window.requestAnimationFrame(updatePortalPosition);
    window.addEventListener("resize", updatePortalPosition);
    window.addEventListener("scroll", updatePortalPosition, true);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePortalPosition);
      window.removeEventListener("scroll", updatePortalPosition, true);
    };
  }, [open, renderInPortal, value]);

  const panelNode = open ? (
    <div
      className={classNames("finance-control-inline-menu__panel", panelClassName)}
      ref={panelRef}
      role="listbox"
      style={renderInPortal ? portalStyle ?? undefined : undefined}
    >
      {options.map((option) => {
        const optionValue = String(option.value ?? "");
        const active = optionValue === normalizedValue;
        return (
          <button
            className={classNames(
              "finance-control-inline-menu__option",
              optionClassName,
              option.optionClassName,
              active && "finance-control-inline-menu__option-active"
            )}
            disabled={disabled}
            key={optionValue || option.label}
            onClick={() => {
              onSelect(option.value);
            }}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <div
      className={classNames(
        "finance-control-inline-menu",
        open && "finance-control-inline-menu-open",
        disabled && "finance-control-inline-menu-disabled",
        className
      )}
      onClick={(event) => {
        if (open) {
          event.stopPropagation();
        }
      }}
      ref={rootRef}
    >
      <span className={classNames("finance-control-inline-menu__value", valueClassName, selectedOption?.valueClassName)}>
        {valueLabel ?? selectedOption?.label ?? "-"}
      </span>
      {open
        ? renderInPortal && typeof document !== "undefined"
          ? createPortal(panelNode, document.body)
          : panelNode
        : null}
    </div>
  );
}

function InlineAutoPickerDateInput({ disabled, ...props }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (disabled) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      openNativePicker(inputRef.current);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [disabled]);

  return <input ref={inputRef} {...props} />;
}

function InlineDatePickerTrigger({
  autoFocus,
  className,
  disabled,
  displayValue,
  onCommit,
  onDismiss,
  value
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (!autoFocus || disabled) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      openNativePicker(inputRef.current);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [autoFocus, disabled, value]);

  return (
    <span className={classNames("finance-control-inline-static", "finance-control-inline-static-center", "finance-control-inline-date-trigger", className)}>
      {displayValue || "-"}
      <input
        className="finance-control-inline-date-native"
        defaultValue={value || ""}
        disabled={disabled}
        onBlur={() => {
          onDismiss?.();
        }}
        onChange={(event) => {
          const nextDate = event.target.value;
          if (nextDate) {
            onCommit?.(nextDate);
          }
          onDismiss?.();
        }}
        ref={inputRef}
        type="date"
      />
    </span>
  );
}

function InlineCurrencyInput({
  autoFocus,
  className,
  currency = "BRL",
  disabled,
  initialCents = 0,
  locale = "pt-BR",
  onCommit
}) {
  const inputRef = useRef(null);
  const ignoreNextBeforeInputDeleteRef = useRef(false);
  const normalizeCents = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return 0;
    }
    return Math.max(0, Math.round(numeric));
  };
  const [draftCents, setDraftCents] = useState(() => normalizeCents(initialCents));
  const [draftText, setDraftText] = useState(() => asCurrency(normalizeCents(initialCents), locale, currency));

  useEffect(() => {
    const normalized = normalizeCents(initialCents);
    setDraftCents(normalized);
    setDraftText(asCurrency(normalized, locale, currency));
  }, [currency, initialCents, locale]);

  useEffect(() => {
    if (!autoFocus || disabled || !inputRef.current) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) {
        return;
      }
      const end = input.value.length;
      input.setSelectionRange(end, end);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [autoFocus, disabled, draftText]);

  const placeCaretByDigitsRight = (digitsRight, text) => {
    const input = inputRef.current;
    if (!input) {
      return;
    }

    let caret = text.length;
    let remainingDigits = Math.max(0, digitsRight);

    while (caret > 0 && remainingDigits > 0) {
      caret -= 1;
      if (/\d/.test(text[caret])) {
        remainingDigits -= 1;
      }
    }

    input.setSelectionRange(caret, caret);
  };

  const handleChange = (event) => {
    const rawValue = String(event.target.value ?? "");
    const selectionStart = event.target.selectionStart ?? rawValue.length;
    const digitsRight = rawValue.slice(selectionStart).replace(/\D/g, "").length;
    const digits = rawValue.replace(/\D/g, "");
    const nextCents = digits ? Number(digits) : 0;
    const normalized = normalizeCents(nextCents);
    const nextText = asCurrency(normalized, locale, currency);

    setDraftCents(normalized);
    setDraftText(nextText);

    window.requestAnimationFrame(() => {
      placeCaretByDigitsRight(digitsRight, nextText);
    });
  };

  const commitValue = () => {
    onCommit?.(toMoneyInput(draftCents));
  };

  const applyDeleteDigit = () => {
    const nextCents = Math.floor(Math.max(0, draftCents) / 10);
    const nextText = asCurrency(nextCents, locale, currency);

    setDraftCents(nextCents);
    setDraftText(nextText);

    window.requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) {
        return;
      }
      const end = nextText.length;
      input.setSelectionRange(end, end);
    });
  };

  return (
    <input
      autoFocus={autoFocus}
      className={className}
      disabled={disabled}
      inputMode="numeric"
      onBeforeInput={(event) => {
        const inputType = event?.nativeEvent?.inputType;
        if (inputType !== "deleteContentBackward" && inputType !== "deleteContentForward") {
          return;
        }

        event.preventDefault();

        if (ignoreNextBeforeInputDeleteRef.current) {
          ignoreNextBeforeInputDeleteRef.current = false;
          return;
        }

        applyDeleteDigit();
      }}
      onBlur={commitValue}
      onChange={handleChange}
      onKeyDown={(event) => {
        if (event.key === "Backspace" || event.key === "Delete") {
          event.preventDefault();
          ignoreNextBeforeInputDeleteRef.current = true;
          applyDeleteDigit();
          return;
        }

        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      ref={inputRef}
      type="text"
      value={draftText}
    />
  );
}

function isDesktopViewport() {
  return typeof window !== "undefined" && window.innerWidth >= 1100;
}

function getHeaderTabs(pathname) {
  const tabs = [...HEADER_TABS];

  if (!tabs.some((item) => item.path === pathname)) {
    const current = NAV_ITEMS.find((item) => item.path === pathname);

    if (current) {
      tabs.push({ path: current.path, label: current.shortLabel });
    }
  }

  return tabs;
}

function formatMonthLabel(month, locale = "pt-BR") {
  if (!month) {
    return "";
  }

  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric"
  }).format(new Date(`${month}-01T12:00:00`));
}

function formatMonthChip(month) {
  if (!month) {
    return "";
  }

  const [year, monthNumber] = month.split("-");
  const monthIndex = Math.max(Number(monthNumber ?? "1") - 1, 0);
  const labels = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${labels[monthIndex] ?? labels[0]}/${String(year ?? "").slice(-2)}`;
}

function monthRangeInclusive(startMonth, endMonth) {
  if (!startMonth && !endMonth) {
    return [];
  }

  const startValue = startMonth || endMonth;
  const endValue = endMonth || startMonth;
  const [startYear, startMonthValue] = String(startValue).split("-");
  const [endYear, endMonthValue] = String(endValue).split("-");
  const startDate = new Date(Date.UTC(Number(startYear), Math.max(Number(startMonthValue || "1") - 1, 0), 1));
  const endDate = new Date(Date.UTC(Number(endYear), Math.max(Number(endMonthValue || "1") - 1, 0), 1));
  const from = startDate <= endDate ? startDate : endDate;
  const to = startDate <= endDate ? endDate : startDate;
  const months = [];
  const cursor = new Date(from);

  while (cursor <= to) {
    months.push(`${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}`);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  return months;
}

function formatBudgetMonthRange(periodMonth) {
  if (!periodMonth) {
    return "";
  }

  const [year, month] = String(periodMonth).split("-");
  const numericYear = Number(year);
  const numericMonth = Math.max(Number(month || "1"), 1) - 1;
  const startDate = new Date(Date.UTC(numericYear, numericMonth, 1));
  const endDate = new Date(Date.UTC(numericYear, numericMonth + 1, 0));
  const dayLabel = (date) => `${String(date.getUTCDate()).padStart(2, "0")} ${formatMonthChip(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`)}`;

  return `${dayLabel(startDate)} - ${dayLabel(endDate)}`;
}

function formatShortDate(dateValue, locale = "pt-BR") {
  if (!dateValue) {
    return "";
  }

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short"
  }).format(new Date(`${dateValue}T12:00:00`));
}

function formatLongDate(dateValue, locale = "pt-BR") {
  if (!dateValue) {
    return "";
  }

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(`${dateValue}T12:00:00`));
}

function isYearMatch(dateValue, month) {
  return Boolean(dateValue && month && String(dateValue).startsWith(String(month).slice(0, 4)));
}

function compareDate(leftDate, rightDate) {
  return String(leftDate ?? "").localeCompare(String(rightDate ?? ""));
}

function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function findCatalogOption<T extends { label: string; value: string }>(options: T[], ...terms: Array<string | null | undefined>): T | null {
  const normalizedTerms = terms.map((term) => normalizeSearchText(term)).filter(Boolean);
  if (normalizedTerms.length === 0) {
    return null;
  }

  return (
    options.find((option) => {
      const optionLabel = normalizeSearchText(option.label);
      const optionValue = normalizeSearchText(option.value);
      return normalizedTerms.some((term) => {
        return (
          term === optionLabel ||
          term === optionValue ||
          optionLabel.includes(term) ||
          optionValue.includes(term) ||
          term.includes(optionLabel) ||
          term.includes(optionValue)
        );
      });
    }) ?? null
  );
}

function resolveCardFinalDigits(card) {
  const configured = String(card?.lastFour ?? "").replace(/\D/g, "");
  if (configured.length >= 4) {
    return configured.slice(-4);
  }

  const numericDigits = String(card?.id ?? "").replace(/\D/g, "").slice(-4);
  if (numericDigits) {
    return numericDigits;
  }

  const fallbackDigits = String(card?.id ?? "")
    .replace(/[^a-z0-9]/gi, "")
    .slice(-4)
    .toUpperCase();
  return fallbackDigits || "0000";
}

function matchesPlanningPeriod(dateValue, selectedMonth, mode) {
  return mode === "annual" ? isYearMatch(dateValue, selectedMonth) : isMonthMatch(dateValue, selectedMonth);
}

function resolveCategoryGlyph(icon, fallbackName = "") {
  if (icon && PLANNING_ICON_FALLBACKS[icon]) {
    return PLANNING_ICON_FALLBACKS[icon];
  }

  if (icon && /[^a-z0-9-]/i.test(icon)) {
    return icon;
  }

  return fallbackName ? fallbackName.trim()[0]?.toUpperCase() ?? "•" : "•";
}

function isPlanningCustomCategory(icon) {
  return Boolean(icon && /[^a-z0-9-]/i.test(icon));
}

function isMonthMatch(dateValue, month) {
  return Boolean(dateValue && month && String(dateValue).startsWith(month));
}

function sumAmount(items = [], matcher) {
  return items.reduce((sum, item) => sum + (matcher(item) ? item.amountCents ?? 0 : 0), 0);
}

function toCents(value) {
  const compact = String(value ?? "")
    .trim()
    .replace(/\u00a0/g, "")
    .replace(/\s+/g, "")
    .replace(/R\$/gi, "")
    .replace(/[^\d,.-]/g, "");
  const signal = compact.startsWith("-") ? "-" : "";
  const unsigned = compact.replace(/-/g, "");
  const lastComma = unsigned.lastIndexOf(",");
  const lastDot = unsigned.lastIndexOf(".");
  const decimalIndex = Math.max(lastComma, lastDot);

  let normalized = "";
  if (decimalIndex === -1) {
    const digitsOnly = unsigned.replace(/[^\d]/g, "");
    normalized = digitsOnly ? `${signal}${digitsOnly}` : "";
  } else {
    const decimalDigits = unsigned.slice(decimalIndex + 1).replace(/[^\d]/g, "");
    if (decimalDigits.length === 0 || decimalDigits.length > 2) {
      const digitsOnly = unsigned.replace(/[^\d]/g, "");
      normalized = digitsOnly ? `${signal}${digitsOnly}` : "";
    } else {
      const integerDigits = unsigned.slice(0, decimalIndex).replace(/[^\d]/g, "");
      normalized = `${signal}${integerDigits || "0"}.${decimalDigits}`;
    }
  }

  const parsed = Number(normalized);

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.round(parsed * 100);
}

function toMoneyInput(cents) {
  return ((cents ?? 0) / 100).toFixed(2).replace(".", ",");
}

function buildMonthGrid(days, month, weekStartsOn = 1) {
  const firstDay = new Date(`${month}-01T12:00:00`);
  const offset = (firstDay.getDay() - weekStartsOn + 7) % 7;
  const cells = Array.from({ length: offset }, () => null);

  return cells.concat(days);
}

function getWeekdayLabels(locale = "pt-BR", weekStartsOn = 1) {
  const baseSunday = new Date("2026-03-01T12:00:00");

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(baseSunday);
    date.setDate(baseSunday.getDate() + ((weekStartsOn + index) % 7));

    return new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(date).slice(0, 1);
  });
}

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function combineQuickNotes(...parts) {
  return parts
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join("\n\n");
}

function parseContributionQuickNotes(notes, fallbackTitle = "Deposito") {
  const raw = String(notes ?? "");
  const lines = raw.split(/\r?\n/);
  const firstLineIndex = lines.findIndex((line) => line.trim().length > 0);

  if (firstLineIndex === -1) {
    return {
      title: fallbackTitle,
      details: ""
    };
  }

  return {
    title: lines[firstLineIndex].trim() || fallbackTitle,
    details: lines
      .slice(firstLineIndex + 1)
      .join("\n")
      .trim()
  };
}

function parseGoalNotes(notes) {
  const raw = String(notes ?? "");
  const firstBreak = raw.indexOf("\n");
  const firstLine = firstBreak === -1 ? raw : raw.slice(0, firstBreak);
  const remaining = firstBreak === -1 ? "" : raw.slice(firstBreak + 1).trim();

  if (!firstLine.startsWith(GOAL_META_PREFIX)) {
    return { meta: {}, text: raw.trim() };
  }

  try {
    const parsed = JSON.parse(firstLine.slice(GOAL_META_PREFIX.length));
    return {
      meta: typeof parsed === "object" && parsed !== null ? parsed : {},
      text: remaining
    };
  } catch {
    return { meta: {}, text: remaining || raw.trim() };
  }
}

function buildGoalNotes(meta, text = "") {
  const encoded = `${GOAL_META_PREFIX}${JSON.stringify(meta ?? {})}`;
  const clean = String(text ?? "").trim();
  return clean ? `${encoded}\n${clean}` : encoded;
}

function inferGoalTimeframe(goal) {
  const dueDate = new Date(`${goal?.dueDate ?? todayDate()}T12:00:00`);
  const now = new Date(`${todayDate()}T12:00:00`);
  const months = (dueDate.getUTCFullYear() - now.getUTCFullYear()) * 12 + dueDate.getUTCMonth() - now.getUTCMonth();
  if (months <= 6) {
    return "short";
  }
  if (months <= 18) {
    return "medium";
  }
  return "long";
}

function inferGoalStatus(goal) {
  if ((goal?.progress ?? 0) >= 1) {
    return "done";
  }
  if ((goal?.accumulatedAmountCents ?? 0) <= 0) {
    return "not_started";
  }
  return "in_progress";
}

function resolveGoalTimeframe(goal) {
  const parsed = parseGoalNotes(goal?.notes);
  const candidate = String(parsed.meta?.timeframe ?? "");
  if (GOAL_TIMEFRAME_OPTIONS.some((item) => item.key === candidate)) {
    return candidate;
  }
  return inferGoalTimeframe(goal);
}

function resolveGoalStatus(goal) {
  const parsed = parseGoalNotes(goal?.notes);
  const candidate = String(parsed.meta?.status ?? "");
  if (GOAL_STATUS_OPTIONS.some((item) => item.key === candidate)) {
    return candidate;
  }
  return inferGoalStatus(goal);
}

function resolveGoalCover(goal) {
  const parsed = parseGoalNotes(goal?.notes);
  return typeof parsed.meta?.coverImage === "string" ? parsed.meta.coverImage : "";
}

function getSavingsStreak(evolution = []) {
  const reversed = [...evolution].reverse();
  let streak = 0;

  for (const item of reversed) {
    if ((item?.balanceCents ?? 0) <= 0) {
      break;
    }

    streak += 1;
  }

  return streak;
}

function normalizeHexColor(value) {
  const raw = String(value ?? "").trim();
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toLowerCase();
  }
  if (/^#[0-9a-f]{6}$/i.test(raw)) {
    return raw.toLowerCase();
  }
  return "";
}

function blendHexColor(baseColor, targetColor, amount = 0) {
  const base = normalizeHexColor(baseColor);
  const target = normalizeHexColor(targetColor);
  if (!base || !target) {
    return baseColor;
  }

  const ratio = clamp(Number.isFinite(amount) ? Number(amount) : 0, 0, 1);
  const channels = [0, 2, 4].map((offset) => {
    const from = Number.parseInt(base.slice(1 + offset, 3 + offset), 16);
    const to = Number.parseInt(target.slice(1 + offset, 3 + offset), 16);
    const mixed = Math.round(from + (to - from) * ratio);
    return mixed.toString(16).padStart(2, "0");
  });

  return `#${channels.join("")}`;
}

function lightenHexColor(color, amount = 0.12) {
  return blendHexColor(color, "#ffffff", amount);
}

function darkenHexColor(color, amount = 0.14) {
  return blendHexColor(color, "#000000", amount);
}

function createDonutBackground(segments) {
  const normalizedSegments = segments
    .map((segment) => ({
      ...segment,
      share: Number.isFinite(segment?.share) ? Math.max(0, Number(segment.share)) : 0
    }))
    .filter((segment) => segment.share > 0);

  if (!normalizedSegments.length) {
    return "conic-gradient(#d7dece 0deg 360deg)";
  }

  if (normalizedSegments.length === 1) {
    return normalizedSegments[0].color;
  }

  const totalShare = normalizedSegments.reduce((sum, segment) => sum + segment.share, 0);
  if (totalShare <= 0) {
    return "conic-gradient(#d7dece 0deg 360deg)";
  }

  let start = 0;
  const stops = normalizedSegments.map((segment, index) => {
    const normalizedShare = index === normalizedSegments.length - 1 ? Math.max(0, 1 - start / 360) : segment.share / totalShare;
    const sweep = normalizedShare * 360;
    const end = start + sweep;
    const stop = `${segment.color} ${start}deg ${end}deg`;
    start = end;
    return stop;
  });

  return `conic-gradient(${stops.join(", ")})`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function resolveTooltipPosition(event, options = {}) {
  const container = options.container ?? null;
  const marginX = options.marginX ?? 18;
  const marginY = options.marginY ?? 18;
  const minX = options.minX ?? marginX;
  const minY = options.minY ?? marginY;
  const rect = container?.getBoundingClientRect?.() ?? event.currentTarget.getBoundingClientRect();

  const relativeX = event.clientX - rect.left;
  const relativeY = event.clientY - rect.top;
  const maxX = Math.max(minX, rect.width - marginX);
  const maxY = Math.max(minY, rect.height - marginY);

  return {
    x: clamp(relativeX, minX, maxX),
    y: clamp(relativeY, minY, maxY)
  };
}

function AppIcon({ name }) {
  switch (name) {
    case "home":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
        </svg>
      );
    case "scale":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 4v16M7 7h10M12 7l-4 7H4l4-7M12 7l4 7h4l-4-7M9 20h6" />
        </svg>
      );
    case "car":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="m4 13 1.2-3.4A2.5 2.5 0 0 1 7.6 8h8.8a2.5 2.5 0 0 1 2.4 1.6L20 13" />
          <path d="M4 13h16v4a2 2 0 0 1-2 2h-1v-2H7v2H6a2 2 0 0 1-2-2z" />
          <path d="M7.5 15h.01M16.5 15h.01" />
        </svg>
      );
    case "coin":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 5c-3.9 0-7 1.6-7 3.5S8.1 12 12 12s7-1.6 7-3.5S15.9 5 12 5z" />
          <path d="M5 8.5V12c0 1.9 3.1 3.5 7 3.5s7-1.6 7-3.5V8.5M12 9v6" />
        </svg>
      );
    case "bank":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 9 12 5l8 4M5 10h14M6 10v7M10 10v7M14 10v7M18 10v7M4 19h16" />
        </svg>
      );
    case "wallet":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v1h-9a3 3 0 0 0 0 6h9v3a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5z" />
          <path d="M20 9.5h-9a1.5 1.5 0 0 0 0 3h9z" />
        </svg>
      );
    case "calendar":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M7 3v3M17 3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2" />
        </svg>
      );
    case "activity":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 14h4l2.2-5 3.6 9 2.2-5H20" />
        </svg>
      );
    case "stack":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="m12 4 8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4" />
        </svg>
      );
    case "card":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" />
          <path d="M4 10h16M7.5 15h3" />
        </svg>
      );
    case "bolt":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M13 3 6 13h4l-1 8 7-10h-4z" />
        </svg>
      );
    case "bag":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M7 9h10l1 10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" />
          <path d="M9 9a3 3 0 0 1 6 0M12 12v5M10.5 13.5h3" />
        </svg>
      );
    case "target":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 4a8 8 0 1 0 8 8M12 8a4 4 0 1 0 4 4" />
          <path d="M20 4 12 12" />
        </svg>
      );
    case "chart":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M5 19V9M12 19V5M19 19v-7" />
        </svg>
      );
    case "date":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M7 3v3M17 3v3M5 8h14M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2" />
          <path d="M9 13h2M13 13h2M9 16h2" />
        </svg>
      );
    case "bars":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M6 19V9M12 19V5M18 19v-8" />
        </svg>
      );
    case "bell":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M8 18h8M9 18V11a3 3 0 1 1 6 0v7l2 2H7z" />
        </svg>
      );
    case "users":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M8.5 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16.5 13a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5" />
          <path d="M4 19a4.5 4.5 0 0 1 9 0M14 19a3.5 3.5 0 0 1 6 0" />
        </svg>
      );
    case "shield":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 4 5 7v5c0 4.2 2.7 7.4 7 8 4.3-.6 7-3.8 7-8V7z" />
          <path d="m9.5 12.5 1.8 1.8 3.2-3.2" />
        </svg>
      );
    case "person":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case "tooth":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M9.2 5c1.2 0 1.8.7 2.8.7S13.6 5 14.8 5c2.2 0 3.9 1.8 3.9 4 0 3.3-1.8 8.8-3.8 8.8-1.1 0-1.3-2.2-2.9-2.2s-1.8 2.2-2.9 2.2c-2 0-3.8-5.5-3.8-8.8 0-2.2 1.7-4 3.9-4z" />
        </svg>
      );
    case "pulse":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 13h4l2-4 3.5 8L16 13h4" />
          <path d="M12 20a8 8 0 1 1 0-16" />
        </svg>
      );
    case "settings":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7" />
          <path d="m19 12 1.6-1.2-1.4-2.4-1.9.3a6.9 6.9 0 0 0-1.6-.9L15.2 6h-2.8l-.5 1.8a6.9 6.9 0 0 0-1.6.9l-1.9-.3-1.4 2.4L5 12l1.6 1.2-1.4 2.4 1.9.3c.5.4 1 .7 1.6.9l.5 1.8h2.8l.5-1.8c.6-.2 1.1-.5 1.6-.9l1.9.3 1.4-2.4z" />
        </svg>
      );
    case "question":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M9.1 9a3 3 0 1 1 5.8 1c-.4.9-1.3 1.4-2.1 1.9-.8.5-1.3 1-1.3 2.1" />
          <path d="M12 17h.01" />
          <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18" />
        </svg>
      );
    case "bulb":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M9 18h6M10 21h4M8.5 10a3.5 3.5 0 1 1 7 0c0 1.3-.5 2-1.4 2.9-.8.8-1.1 1.4-1.1 2.1h-2c0-.7-.3-1.3-1.1-2.1C9 12 8.5 11.3 8.5 10z" />
        </svg>
      );
    case "arrow-left":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="m14 6-6 6 6 6" />
          <path d="M9 12h8" />
        </svg>
      );
    case "list":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01" />
        </svg>
      );
    case "book":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H11v16H6.5A2.5 2.5 0 0 0 4 22zM20 6.5A2.5 2.5 0 0 0 17.5 4H13v16h4.5A2.5 2.5 0 0 1 20 22z" />
        </svg>
      );
    case "logout":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M15 17l5-5-5-5" />
          <path d="M20 12H9" />
          <path d="M11 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6" />
        </svg>
      );
    case "close":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case "trash":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 7h16M9 7V5h6v2M8 7l.8 12.2a1 1 0 0 0 1 .8h4.4a1 1 0 0 0 1-.8L16 7" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      );
    case "plus":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "menu":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M5 7h14M5 12h14M5 17h14" />
        </svg>
      );
    case "upload":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M12 4v10" />
          <path d="m8.5 7.5 3.5-3.5 3.5 3.5" />
          <path d="M5 14.5v3A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-3" />
        </svg>
      );
    case "file":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M8 4h6l4 4v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
          <path d="M14 4v4h4M9 13h6M9 17h4" />
        </svg>
      );
    case "filter":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 7h5M13 7h7M4 12h9M17 12h3M4 17h3M11 17h9" />
          <circle cx="10" cy="7" r="2" />
          <circle cx="14" cy="12" r="2" />
          <circle cx="8" cy="17" r="2" />
        </svg>
      );
    case "link":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M10 13.5 8.5 15a3 3 0 0 1-4.2-4.2L7 8.1a3 3 0 0 1 4.2 0" />
          <path d="m14 10.5 1.5-1.5a3 3 0 0 1 4.2 4.2L17 15.9a3 3 0 0 1-4.2 0" />
          <path d="m9 15 6-6" />
        </svg>
      );
    case "status":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="5" strokeDasharray="1.6 2.4" />
          <path d="M12 12h.01" />
        </svg>
      );
    case "pencil":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="m4 20 4.6-1 10-10a2 2 0 0 0-2.8-2.8l-10 10z" />
          <path d="m13.5 6.5 4 4" />
        </svg>
      );
    default:
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="7" />
        </svg>
      );
  }
}

function PageHeader({ eyebrow, title, description, actions }) {
  const location = useLocation();
  const tabs = getHeaderTabs(location.pathname);

  return (
    <section className="page-header">
      <div className="page-header__hero">
        <div className="page-header__identity">
          <span className="page-header__icon">
            <AppIcon name={NAV_ICONS[location.pathname] ?? "home"} />
          </span>
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            {description ? <p className="page-description">{description}</p> : null}
            <span className="page-header__accent" />
          </div>
        </div>
      </div>

      <div className="page-header__toolbar">
        <nav className="page-header__tabs">
          {tabs.map((item) => (
            <NavLink
              key={item.path}
              className={({ isActive }) => classNames("page-header__tab", isActive && "page-header__tab-active")}
              to={item.path}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        {actions ? <div className="page-actions">{actions}</div> : null}
      </div>
    </section>
  );
}

function StatCard({ label, value, tone = "neutral", helper }) {
  return (
    <article className={classNames("stat-card", `tone-${tone}`)}>
      <span>{label}</span>
      <strong>{value}</strong>
      {helper ? <small>{helper}</small> : null}
    </article>
  );
}

function SectionCard({ title, subtitle, actions, children, className }) {
  return (
    <section className={classNames("section-card", className)}>
      <div className="section-card__header">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {actions ? <div>{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

function Badge({ children, tone = "neutral" }) {
  return <span className={classNames("badge", `badge-${tone}`)}>{children}</span>;
}

function ProgressBar({ value, tone = "positive" }) {
  const width = Math.max(0, Math.min((value ?? 0) * 100, 100));
  return (
    <div className="progress">
      <div className={classNames("progress__bar", `progress__bar-${tone}`)} style={{ width: `${width}%` }} />
    </div>
  );
}

function RowAction({ onClick, children, tone = "neutral", type = "button" }) {
  return (
    <button className={classNames("ghost-button", `ghost-${tone}`)} onClick={onClick} type={type}>
      {children}
    </button>
  );
}

function StatusBadge({ status }) {
  const tone =
    status === "received" || status === "paid" || status === "settled"
      ? "positive"
      : status === "overdue"
        ? "danger"
        : status === "warning"
          ? "warning"
          : "neutral";
  return <Badge tone={tone}>{status}</Badge>;
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function CompactForm({ children, onSubmit, submitLabel }) {
  return (
    <form
      className="compact-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(event);
      }}
    >
      <div className="compact-form__grid">{children}</div>
      <button className="primary-button" type="submit">
        {submitLabel}
      </button>
    </form>
  );
}

function LoadingScreen({ label = "Carregando produto..." }) {
  return (
    <div className="fullscreen-center">
      <div className="loader-card">
        <div className="spinner" />
        <p>{label}</p>
      </div>
    </div>
  );
}

function AppShellBackground() {
  return (
    <>
      <div className="backdrop backdrop-a" />
      <div className="backdrop backdrop-b" />
      <div className="grid-glow" />
    </>
  );
}

function extractForm(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());
  return { form, payload };
}

function useSessionState() {
  const [state, setState] = useState({
    loading: true,
    user: null,
    bootstrap: null,
    error: ""
  });

  useEffect(() => {
    let active = true;

    getJson("/api/auth/session")
      .then((payload) => {
        if (!active) {
          return;
        }

        setState({
          loading: false,
          user: payload.user,
          bootstrap: payload.bootstrap,
          error: ""
        });
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          setState({
            loading: false,
            user: null,
            bootstrap: null,
            error: ""
          });
          return;
        }

        setState({
          loading: false,
          user: null,
          bootstrap: null,
          error: error.message
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    state,
    setSession(next) {
      setState({
        loading: false,
        user: next.user,
        bootstrap: next.bootstrap,
        error: ""
      });
    },
    clearSession() {
      setState({
        loading: false,
        user: null,
        bootstrap: null,
        error: ""
      });
    },
    patchBootstrap(nextBootstrap) {
      setState((current) => ({
        ...current,
        bootstrap: nextBootstrap
      }));
    }
  };
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetToken, setResetToken] = useState("");

  async function submit(path, payload) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await postJson(path, payload);
      if (path === "/api/auth/forgot-password") {
        setMode("reset");
        setResetToken(result.reset?.token ?? "");
        setNotice("Link seguro de recuperacao gerado. Cole o token para redefinir a senha.");
        return;
      }

      onAuthenticated(result);
    } catch (submissionError) {
      setError(submissionError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <AppShellBackground />
      <div className="auth-panel">
        <div className="auth-copy">
          <Badge tone="positive">Planner Financeiro</Badge>
          <h1>Controle de caixa, limites, metas e alertas num fluxo unico.</h1>
          <p>
            Produto full-stack com autenticação, persistência real, calendário financeiro e visão consolidada por pessoa.
          </p>
          <div className="auth-highlights">
            <div>
              <strong>Saldo real</strong>
              <span>Recebido menos pago, sem maquiagem.</span>
            </div>
            <div>
              <strong>Saldo previsto</strong>
              <span>Receitas previstas contra saídas já comprometidas.</span>
            </div>
            <div>
              <strong>Poucos toques</strong>
              <span>Lançar, pagar e receber sem navegar por telas vazias.</span>
            </div>
          </div>
        </div>
        <div className="auth-card">
          <div className="auth-tabs">
            {[
              ["login", "Entrar"],
              ["register", "Criar conta"],
              ["forgot", "Recuperar"],
              ["reset", "Nova senha"]
            ].map(([key, label]) => (
              <button
                key={key}
                className={classNames("auth-tab", mode === key && "auth-tab-active")}
                onClick={() => {
                  setMode(key);
                  setError("");
                  setNotice("");
                }}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>

          {error ? <div className="message message-danger">{error}</div> : null}
          {notice ? <div className="message message-info">{notice}</div> : null}

          {mode === "login" ? (
            <form
              className="auth-form"
              onSubmit={async (event) => {
                const { payload } = extractForm(event);
                await submit("/api/auth/login", payload);
              }}
            >
              <Field label="Email">
                <input name="email" placeholder="voce@dominio.com" type="email" required />
              </Field>
              <Field label="Senha">
                <input name="password" placeholder="Sua senha" type="password" required />
              </Field>
              <button className="primary-button" disabled={busy} type="submit">
                {busy ? "Entrando..." : "Entrar"}
              </button>
            </form>
          ) : null}

          {mode === "register" ? (
            <form
              className="auth-form"
              onSubmit={async (event) => {
                const { payload } = extractForm(event);
                await submit("/api/auth/register", payload);
              }}
            >
              <Field label="Nome">
                <input name="name" placeholder="Seu nome" required />
              </Field>
              <Field label="Email">
                <input name="email" placeholder="voce@dominio.com" type="email" required />
              </Field>
              <Field label="Senha">
                <input name="password" placeholder="No minimo 8 caracteres" type="password" required />
              </Field>
              <button className="primary-button" disabled={busy} type="submit">
                {busy ? "Criando..." : "Criar conta"}
              </button>
            </form>
          ) : null}

          {mode === "forgot" ? (
            <form
              className="auth-form"
              onSubmit={async (event) => {
                const { payload } = extractForm(event);
                await submit("/api/auth/forgot-password", payload);
              }}
            >
              <Field label="Email cadastrado">
                <input name="email" placeholder="voce@dominio.com" type="email" required />
              </Field>
              <button className="primary-button" disabled={busy} type="submit">
                {busy ? "Gerando..." : "Gerar token de recuperacao"}
              </button>
            </form>
          ) : null}

          {mode === "reset" ? (
            <form
              className="auth-form"
              onSubmit={async (event) => {
                const { payload } = extractForm(event);
                await submit("/api/auth/reset-password", payload);
              }}
            >
              <Field label="Token">
                <input defaultValue={resetToken} name="token" placeholder="Cole o token seguro" required />
              </Field>
              <Field label="Nova senha">
                <input name="password" placeholder="Nova senha" type="password" required />
              </Field>
              <button className="primary-button" disabled={busy} type="submit">
                {busy ? "Atualizando..." : "Salvar nova senha"}
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function OnboardingScreen({ bootstrap, onComplete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="auth-shell">
      <AppShellBackground />
      <div className="auth-panel auth-panel-single">
        <div className="auth-card onboarding-card">
          <Badge tone="info">Onboarding minimo</Badge>
          <h1>Deixe a base pronta para o uso diario.</h1>
          <p>Um nome de lar, moeda e pessoa principal bastam para liberar o sistema.</p>
          {error ? <div className="message message-danger">{error}</div> : null}
          <form
            className="auth-form"
            onSubmit={async (event) => {
              const { payload } = extractForm(event);
              setBusy(true);
              setError("");

              try {
                const result = await postJson("/api/onboarding", payload);
                onComplete(result);
              } catch (submissionError) {
                setError(submissionError.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Nome do lar ou conta">
              <input defaultValue={bootstrap?.preferences?.householdName ?? ""} name="householdName" required />
            </Field>
            <Field label="Moeda">
              <select defaultValue={bootstrap?.preferences?.currency ?? "BRL"} name="currency">
                <option value="BRL">BRL</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </Field>
            <Field label="Locale">
              <select defaultValue={bootstrap?.preferences?.locale ?? "pt-BR"} name="locale">
                <option value="pt-BR">pt-BR</option>
                <option value="en-US">en-US</option>
                <option value="es-AR">es-AR</option>
              </select>
            </Field>
            <Field label="Pessoa principal">
              <input defaultValue={bootstrap?.user?.name ?? ""} name="firstPersonName" required />
            </Field>
            <button className="primary-button" disabled={busy} type="submit">
              {busy ? "Salvando..." : "Entrar no produto"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function useFinanceWorkspace(activeBootstrap) {
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const [state, setState] = useState({
    loading: true,
    syncing: false,
    error: "",
    dashboard: null,
    alerts: [],
    finance: null,
    calendar: null,
    reports: null
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;

    if (!activeBootstrap) {
      return;
    }

    const query = selectedPersonId ? `?personId=${selectedPersonId}` : "";
    const reportQuery = `${selectedPersonId ? `personId=${selectedPersonId}&` : ""}month=${selectedMonth}&year=${selectedMonth.slice(0, 4)}`;
    const calendarQuery = `${selectedPersonId ? `personId=${selectedPersonId}&` : ""}month=${selectedMonth}`;

    setState((current) => ({
      ...current,
      loading: current.finance === null,
      syncing: current.finance !== null,
      error: ""
    }));

    Promise.all([
      getJson(`/api/dashboard${query}`),
      getJson(`/api/alerts${query}`),
      getJson(`/api/finance${query}`),
      getJson(`/api/calendar?${calendarQuery}`),
      getJson(`/api/reports?${reportQuery}`)
    ])
      .then(([dashboard, alerts, finance, calendar, reports]) => {
        if (!active) {
          return;
        }

        startTransition(() => {
          setState({
            loading: false,
            syncing: false,
            error: "",
            dashboard,
            alerts,
            finance,
            calendar,
            reports
          });
        });
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        setState((current) => ({
          ...current,
          loading: false,
          syncing: false,
          error: error.message
        }));
      });

    return () => {
      active = false;
    };
  }, [activeBootstrap, selectedPersonId, selectedMonth, tick]);

  return {
    ...state,
    selectedPersonId,
    selectedMonth,
    setSelectedPersonId,
    setSelectedMonth,
    refresh() {
      startTransition(() => {
        setTick((value) => value + 1);
      });
    }
  };
}

function QuickActionSheet({ open, bootstrap, onClose, onSuccess }) {
  const [mode, setMode] = useState("expense");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const incomeCategories = bootstrap?.categories?.filter((item) => item.type === "income") ?? [];
  const expenseCategories = bootstrap?.categories?.filter((item) => item.type === "expense") ?? [];

  if (!open) {
    return null;
  }

  return (
    <div className="modal-root" onClick={onClose}>
      <div className="modal-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="modal-sheet__header">
          <div>
            <p className="eyebrow">Lancar agora</p>
            <h2>Poucos toques, dados reais</h2>
          </div>
          <button className="ghost-button" onClick={onClose} type="button">
            Fechar
          </button>
        </div>

        <div className="quick-switch">
          {QUICK_TYPES.map((item) => (
            <button
              key={item.key}
              className={classNames("quick-switch__item", mode === item.key && "quick-switch__item-active")}
              onClick={() => setMode(item.key)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        {mode === "expense" ? (
          <form
            className="quick-form"
            onSubmit={async (event) => {
              const { form, payload } = extractForm(event);
              setBusy(true);
              setError("");

              try {
                await postJson("/api/variable-expenses", {
                  ...payload,
                  tags: String(payload.tags ?? "")
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                });
                form.reset();
                onSuccess();
                onClose();
              } catch (submissionError) {
                setError(submissionError.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Descricao">
              <input name="title" placeholder="Mercado, farmacia, uber..." required />
            </Field>
            <Field label="Valor">
              <input inputMode="decimal" name="amount" placeholder="0,00" required />
            </Field>
            <Field label="Data">
              <input defaultValue={todayDate()} name="spentDate" type="date" required />
            </Field>
            <Field label="Categoria">
              <select name="categoryId" required>
                {expenseCategories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Pagamento">
              <select name="paymentMethod" required>
                <option value="pix">Pix</option>
                <option value="debit">Debito</option>
                <option value="cash">Dinheiro</option>
                <option value="bank_transfer">Transferencia</option>
                <option value="credit_card">Cartao de credito</option>
              </select>
            </Field>
            <Field label="Cartao (se necessario)">
              <select defaultValue="" name="creditCardId">
                <option value="">Nenhum</option>
                {bootstrap?.cards?.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Parcelas no cartao">
              <input defaultValue="1" min="1" name="installmentCount" type="number" />
            </Field>
            <Field label="Pessoa">
              <select defaultValue="" name="personId">
                <option value="">Sem responsavel</option>
                {bootstrap?.people?.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tags">
              <input name="tags" placeholder="casa, urgente" />
            </Field>
            <Field label="Observacoes">
              <textarea name="notes" placeholder="Detalhes opcionais" rows={3} />
            </Field>
            <button className="primary-button" disabled={busy} type="submit">
              {busy ? "Salvando..." : "Salvar despesa"}
            </button>
          </form>
        ) : null}

        {mode === "income" ? (
          <form
            className="quick-form"
            onSubmit={async (event) => {
              const { form, payload } = extractForm(event);
              setBusy(true);
              setError("");

              try {
                await postJson("/api/incomes", payload);
                form.reset();
                onSuccess();
                onClose();
              } catch (submissionError) {
                setError(submissionError.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Origem">
              <input name="origin" placeholder="Salario, freela, venda..." required />
            </Field>
            <Field label="Valor">
              <input inputMode="decimal" name="amount" placeholder="0,00" required />
            </Field>
            <Field label="Data prevista">
              <input defaultValue={todayDate()} name="expectedDate" type="date" required />
            </Field>
            <Field label="Categoria">
              <select name="categoryId">
                <option value="">Sem categoria</option>
                {incomeCategories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Pessoa">
              <select defaultValue="" name="personId">
                <option value="">Sem responsavel</option>
                {bootstrap?.people?.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Observacoes">
              <textarea name="notes" rows={3} />
            </Field>
            <button className="primary-button" disabled={busy} type="submit">
              {busy ? "Salvando..." : "Salvar receita"}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}

function HomeIncomeSheet({ open, bootstrap, onClose, onSuccess }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [expectedDate, setExpectedDate] = useState(todayDate());
  const [status, setStatus] = useState("pending");
  const [repeat, setRepeat] = useState(false);
  const [personId, setPersonId] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }

    setBusy(false);
    setError("");
    setTitle("");
    setAmount("");
    setExpectedDate(todayDate());
    setStatus("pending");
    setRepeat(false);
    setPersonId("");
    setNotes("");
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header">
          <div />
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        <form
          className="income-sheet__form"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");

            try {
              await postJson("/api/incomes", {
                origin: title,
                amount,
                expectedDate,
                receivedDate: status === "received" ? expectedDate : undefined,
                personId: personId || undefined,
                notes
              });
              onSuccess();
              onClose();
            } catch (submissionError) {
              setError(submissionError.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            className="income-sheet__title"
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Titulo do Ganho"
            required
            value={title}
          />

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="coin" />
              <span>Valor</span>
            </span>
            <input onChange={(event) => setAmount(event.target.value)} placeholder="Ex.: R$ 1.000,00" required value={amount} />
          </label>

          <div className="income-sheet__field income-sheet__field-static">
            <span className="income-sheet__field-label">
              <AppIcon name="bank" />
              <span>Conta Bancaria</span>
            </span>
            <span className="income-sheet__field-value">()</span>
          </div>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="date" />
              <span>Recebido em</span>
            </span>
            <input onChange={(event) => setExpectedDate(event.target.value)} type="date" value={expectedDate} />
          </label>

          <div className="income-sheet__field income-sheet__field-stack">
            <span className="income-sheet__field-label">
              <AppIcon name="question" />
              <span>Status</span>
            </span>
            <div className="income-sheet__status">
              <button
                className={classNames("income-sheet__status-chip", status === "pending" && "income-sheet__status-chip-active")}
                onClick={() => setStatus("pending")}
                type="button"
              >
                A receber
              </button>
              <button
                className={classNames("income-sheet__status-chip", status === "received" && "income-sheet__status-chip-active")}
                onClick={() => setStatus("received")}
                type="button"
              >
                Recebido
              </button>
            </div>
          </div>

          <div className="income-sheet__toggle-row">
            <button
              aria-pressed={repeat}
              className={classNames("income-sheet__toggle", repeat && "income-sheet__toggle-active")}
              onClick={() => setRepeat((value) => !value)}
              type="button"
            >
              <span className="income-sheet__toggle-thumb" />
            </button>
            <span>Esse ganho se repete?</span>
          </div>

          {repeat ? <p className="income-sheet__helper">Recorrencia ainda nao esta disponivel neste atalho rapido.</p> : null}

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="users" />
              <span>Corresponde</span>
            </span>
            <select onChange={(event) => setPersonId(event.target.value)} value={personId}>
              <option value="">Selecione</option>
              {bootstrap?.people?.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>

          <label className="income-sheet__field income-sheet__field-notes">
            <span className="income-sheet__field-label">
              <AppIcon name="card" />
              <span>Anotacao</span>
            </span>
            <textarea onChange={(event) => setNotes(event.target.value)} placeholder="Digite aqui..." rows={7} value={notes} />
          </label>

          <div className="income-sheet__footer">
            <button className="income-sheet__submit" disabled={busy} type="submit">
              {busy ? "Adicionando..." : "Adicionar"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

function focusAndOpenPicker(element) {
  if (!element) {
    return;
  }

  element.focus();

  if (typeof element.showPicker === "function") {
    requestAnimationFrame(() => {
      try {
        element.showPicker();
      } catch {
        // no-op
      }
    });
    return;
  }

  requestAnimationFrame(() => {
    try {
      element.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowDown",
          code: "ArrowDown",
          bubbles: true
        })
      );
    } catch {
      // no-op
    }
  });
}

function InlineActivatedTextInput({ className, defaultValue, disabled, onBlur, onKeyDown, type = "text", inputMode }) {
  const ref = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (disabled) {
      return;
    }

    const field = ref.current;
    if (!field) {
      return;
    }

    field.focus();
    field.select();
  }, [disabled]);

  return (
    <input
      className={className}
      defaultValue={defaultValue}
      disabled={disabled}
      inputMode={inputMode}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      ref={ref}
      type={type}
    />
  );
}

function InlineActivatedDateInput({ className, defaultValue, disabled, onBlur }) {
  const ref = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (disabled) {
      return;
    }
    focusAndOpenPicker(ref.current);
  }, [disabled]);

  return <input className={className} defaultValue={defaultValue} disabled={disabled} onBlur={onBlur} ref={ref} type="date" />;
}

function InlineActivatedSelect({ className, defaultValue, disabled, onBlur, onChange, children }) {
  const ref = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    if (disabled) {
      return;
    }
    focusAndOpenPicker(ref.current);
  }, [disabled]);

  return (
    <select className={className} defaultValue={defaultValue} disabled={disabled} onBlur={onBlur} onChange={onChange} ref={ref}>
      {children}
    </select>
  );
}

function FinanceIncomeEditSheet({
  open,
  draft,
  people,
  bankAccountOptions,
  busy,
  error,
  onClose,
  onDraftChange,
  onSubmit
}) {
  if (!open || !draft) {
    return null;
  }

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet income-sheet-edit" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header">
          <div />
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        <form className="income-sheet__form" onSubmit={onSubmit}>
          <input
            className="income-sheet__title"
            onChange={(event) => onDraftChange((current) => ({ ...current, title: event.target.value }))}
            placeholder="Titulo do Ganho"
            required
            value={draft.title}
          />

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="coin" />
              <span>Valor</span>
            </span>
            <input
              onChange={(event) => onDraftChange((current) => ({ ...current, amount: event.target.value }))}
              placeholder="Ex.: R$ 1.000,00"
              required
              value={draft.amount}
            />
          </label>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="bank" />
              <span>Conta Bancaria</span>
            </span>
            <select
              onChange={(event) => onDraftChange((current) => ({ ...current, bankAccount: event.target.value }))}
              value={draft.bankAccount}
            >
              {bankAccountOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="date" />
              <span>Recebido em</span>
            </span>
            <input
              onChange={(event) => onDraftChange((current) => ({ ...current, date: event.target.value }))}
              type="date"
              value={draft.date}
            />
          </label>

          <div className="income-sheet__field income-sheet__field-stack">
            <span className="income-sheet__field-label">
              <AppIcon name="question" />
              <span>Status</span>
            </span>
            <div className="income-sheet__status">
              <button
                className={classNames("income-sheet__status-chip", draft.status === "pending" && "income-sheet__status-chip-active")}
                onClick={() => onDraftChange((current) => ({ ...current, status: "pending" }))}
                type="button"
              >
                A receber
              </button>
              <button
                className={classNames("income-sheet__status-chip", draft.status === "received" && "income-sheet__status-chip-active")}
                onClick={() => onDraftChange((current) => ({ ...current, status: "received" }))}
                type="button"
              >
                Recebido
              </button>
            </div>
          </div>

          <div className="income-sheet__toggle-row">
            <button
              aria-pressed={draft.repeat}
              className={classNames("income-sheet__toggle", draft.repeat && "income-sheet__toggle-active")}
              onClick={() => onDraftChange((current) => ({ ...current, repeat: !current.repeat }))}
              type="button"
            >
              <span className="income-sheet__toggle-thumb" />
            </button>
            <span>Esse ganho se repete?</span>
          </div>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="users" />
              <span>Corresponde</span>
            </span>
            <select
              onChange={(event) => onDraftChange((current) => ({ ...current, personId: event.target.value }))}
              value={draft.personId}
            >
              <option value="">Selecione</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>

          <label className="income-sheet__field income-sheet__field-notes">
            <span className="income-sheet__field-label">
              <AppIcon name="card" />
              <span>Anotacao</span>
            </span>
            <textarea
              onChange={(event) => onDraftChange((current) => ({ ...current, notes: event.target.value }))}
              placeholder="Digite aqui..."
              rows={7}
              value={draft.notes}
            />
          </label>

          <div className="income-sheet__footer">
            <button className="income-sheet__submit" disabled={busy} type="submit">
              {busy ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

function HomeGoalSheet({ open, bootstrap, finance, onClose, onSuccess, preferredGoalId = "", lockGoal = false }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(todayDate());
  const [goalId, setGoalId] = useState("");
  const [notes, setNotes] = useState("");
  const goals = finance?.goals ?? [];

  useEffect(() => {
    if (!open) {
      return;
    }

    const preferred =
      preferredGoalId && goals.some((goal) => goal.id === preferredGoalId) ? preferredGoalId : goals[0]?.id ?? "";

    setBusy(false);
    setError("");
    setTitle("");
    setAmount("");
    setDueDate(todayDate());
    setGoalId(preferred);
    setNotes("");
  }, [goals, open, preferredGoalId]);

  if (!open) {
    return null;
  }

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header">
          <div />
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        {goals.length === 0 ? (
          <div className="income-sheet__empty">
            <strong>Nenhuma meta encontrada</strong>
            <p>Cadastre uma meta para registrar a economia deste mes.</p>
            <button
              className="income-sheet__submit"
              onClick={() => {
                onClose();
                navigate("/metas-financeiras");
              }}
              type="button"
            >
              Ir para metas
            </button>
          </div>
        ) : (
          <form
            className="income-sheet__form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError("");

              try {
                await postJson(`/api/goals/${goalId}/contributions`, {
                  amount,
                  contributedDate: dueDate,
                  notes: combineQuickNotes(title, notes) || undefined
                });
                onSuccess();
                onClose();
              } catch (submissionError) {
                setError(submissionError.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <input
              className="income-sheet__title"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Titulo da Economia"
              required
              value={title}
            />

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="coin" />
                <span>Valor</span>
              </span>
              <input onChange={(event) => setAmount(event.target.value)} placeholder="Ex.: R$ 1.000,00" required value={amount} />
            </label>

            <div className="income-sheet__field income-sheet__field-static">
              <span className="income-sheet__field-label">
                <AppIcon name="bank" />
                <span>Conta Bancaria</span>
              </span>
              <span className="income-sheet__field-value">0</span>
            </div>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="date" />
                <span>Vencimento</span>
              </span>
              <input onChange={(event) => setDueDate(event.target.value)} type="date" value={dueDate} />
            </label>

            <div className="income-sheet__field income-sheet__field-static">
              <span className="income-sheet__field-label">
                <AppIcon name="wallet" />
                <span>Acao</span>
              </span>
              <span className="income-sheet__field-value">Deposito</span>
            </div>

            <div className="income-sheet__field income-sheet__field-static">
              <span className="income-sheet__field-label">
                <AppIcon name="target" />
                <span>Qual economia?</span>
              </span>
              <span className="income-sheet__field-value">Metas</span>
            </div>

            {lockGoal ? (
              <div className="income-sheet__field income-sheet__field-static">
                <span className="income-sheet__field-label">
                  <AppIcon name="target" />
                  <span>Destino</span>
                </span>
                <span className="income-sheet__field-value">{goals.find((goal) => goal.id === goalId)?.name || "-"}</span>
              </div>
            ) : (
              <label className="income-sheet__field">
                <span className="income-sheet__field-label">
                  <AppIcon name="target" />
                  <span>Destino</span>
                </span>
                <select onChange={(event) => setGoalId(event.target.value)} value={goalId}>
                  {goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="income-sheet__field income-sheet__field-notes">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Anotacao</span>
              </span>
              <textarea onChange={(event) => setNotes(event.target.value)} placeholder="Digite aqui..." rows={7} value={notes} />
            </label>

            <div className="income-sheet__footer">
              <button className="income-sheet__submit" disabled={busy} type="submit">
                {busy ? "Adicionando..." : "Adicionar"}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

function HomeDebtSheet({ open, bootstrap, onClose, onSuccess }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [creditor, setCreditor] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [installmentNumber, setInstallmentNumber] = useState("");
  const [installmentTotal, setInstallmentTotal] = useState("");
  const [personId, setPersonId] = useState("");
  const [debtTable, setDebtTable] = useState("");
  const [monthlyRate, setMonthlyRate] = useState("");
  const [indexer, setIndexer] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }

    setBusy(false);
    setError("");
    setTitle("");
    setCreditor("");
    setTotalAmount("");
    setPaidAmount("");
    setInstallmentNumber("");
    setInstallmentTotal("");
    setPersonId("");
    setDebtTable("");
    setMonthlyRate("");
    setIndexer("");
    setNotes("");
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header">
          <div />
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        <form
          className="income-sheet__form"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");

            const originalCents = Math.max(toCents(totalAmount), 0);
            const paidCents = Math.max(toCents(paidAmount), 0);
            const currentBalanceCents = Math.max(originalCents - paidCents, 0);

            if (originalCents <= 0) {
              setError("Informe o valor total da divida.");
              setBusy(false);
              return;
            }

            try {
              await postJson("/api/debts", {
                creditor: creditor || title || "Divida",
                originalAmount: toMoneyInput(originalCents),
                currentBalance: toMoneyInput(currentBalanceCents),
                interestRate: monthlyRate || "0",
                dueDate: todayDate(),
                priority: "medium",
                personId: personId || undefined,
                notes:
                  combineQuickNotes(
                    title ? `Titulo: ${title}` : "",
                    installmentNumber || installmentTotal ? `Parcela ${installmentNumber || "?"} de ${installmentTotal || "?"}` : "",
                    debtTable ? `Tabela da divida: ${debtTable}` : "",
                    indexer ? `Indexador: ${indexer}` : "",
                    notes
                  ) || undefined
              });
              onSuccess();
              onClose();
            } catch (submissionError) {
              setError(submissionError.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            className="income-sheet__title"
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Titulo da Divida"
            required
            value={title}
          />

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="bank" />
              <span>Para Quem Devo?</span>
            </span>
            <input onChange={(event) => setCreditor(event.target.value)} placeholder="Ex.: Nubank" required value={creditor} />
          </label>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="coin" />
              <span>Divida Total</span>
            </span>
            <input inputMode="decimal" onChange={(event) => setTotalAmount(event.target.value)} placeholder="R$ 0,00" required value={totalAmount} />
          </label>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="wallet" />
              <span>Quanto Paguei</span>
            </span>
            <input inputMode="decimal" onChange={(event) => setPaidAmount(event.target.value)} placeholder="R$ 0,00" value={paidAmount} />
          </label>

          <div className="income-sheet__field income-sheet__field-split">
            <span className="income-sheet__field-label">
              <AppIcon name="stack" />
              <span>Parcelas</span>
            </span>
            <div className="income-sheet__split-inputs">
              <input inputMode="numeric" onChange={(event) => setInstallmentNumber(event.target.value)} placeholder="Ex.: 3" value={installmentNumber} />
              <span>de</span>
              <input inputMode="numeric" onChange={(event) => setInstallmentTotal(event.target.value)} placeholder="Ex.: 24" value={installmentTotal} />
            </div>
          </div>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="users" />
              <span>Corresponde</span>
            </span>
            <select onChange={(event) => setPersonId(event.target.value)} value={personId}>
              <option value="">Selecione</option>
              {bootstrap?.people?.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>

          <h3 className="income-sheet__section-title">Adicionais</h3>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="card" />
              <span>Tabela da Divida</span>
            </span>
            <select onChange={(event) => setDebtTable(event.target.value)} value={debtTable}>
              <option value="">Selecione</option>
              <option value="price">Price</option>
              <option value="sac">SAC</option>
              <option value="americana">Americana</option>
            </select>
          </label>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="percent" />
              <span>Taxa Mensal</span>
            </span>
            <input inputMode="decimal" onChange={(event) => setMonthlyRate(event.target.value)} placeholder="R$ 0,00" value={monthlyRate} />
          </label>

          <label className="income-sheet__field">
            <span className="income-sheet__field-label">
              <AppIcon name="activity" />
              <span>Indexador</span>
            </span>
            <input onChange={(event) => setIndexer(event.target.value)} placeholder="N/A" value={indexer} />
          </label>

          <label className="income-sheet__field income-sheet__field-notes">
            <span className="income-sheet__field-label">
              <AppIcon name="card" />
              <span>Anotacao</span>
            </span>
            <textarea onChange={(event) => setNotes(event.target.value)} placeholder="Digite aqui..." rows={7} value={notes} />
          </label>

          <div className="income-sheet__footer">
            <button className="income-sheet__submit" disabled={busy} type="submit">
              {busy ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

function HomeDebtPaymentSheet({ open, bootstrap, finance, onClose, onSuccess }) {
  const navigate = useNavigate();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [debtId, setDebtId] = useState("");
  const [amount, setAmount] = useState("");
  const [paidDate, setPaidDate] = useState(todayDate());
  const [installmentNumber, setInstallmentNumber] = useState("");
  const [installmentTotal, setInstallmentTotal] = useState("");
  const [paymentType, setPaymentType] = useState("monthly");
  const [status, setStatus] = useState("pending");
  const [repeat, setRepeat] = useState(false);
  const [periodicity, setPeriodicity] = useState("monthly");
  const [repeatCount, setRepeatCount] = useState("");
  const [notes, setNotes] = useState("");
  const [debtMenuOpen, setDebtMenuOpen] = useState(false);
  const [paymentTypeMenuOpen, setPaymentTypeMenuOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [periodicityMenuOpen, setPeriodicityMenuOpen] = useState(false);
  const [createDebtOpen, setCreateDebtOpen] = useState(false);
  const debtMenuRef = useRef(null);
  const pendingCreatedDebtIdsRef = useRef(null);
  const debts = finance?.debts ?? [];
  const selectedDebt = debts.find((item) => item.id === debtId) ?? null;

  const paymentTypeOptions = [
    { value: "monthly", label: "Pagamento Mensal" },
    { value: "amortization", label: "Amortizacao" }
  ];
  const periodicityOptions = [
    { value: "monthly", label: "Mensal", intervalMonths: 1, cadenceLabel: "mensalmente" },
    { value: "bimonthly", label: "Bimestral", intervalMonths: 2, cadenceLabel: "a cada 2 meses" },
    { value: "quarterly", label: "Trimestral", intervalMonths: 3, cadenceLabel: "a cada 3 meses" },
    { value: "semiannual", label: "Semestral", intervalMonths: 6, cadenceLabel: "a cada 6 meses" },
    { value: "annual", label: "Anual", intervalMonths: 12, cadenceLabel: "anualmente" }
  ];
  const statusOptions = [
    {
      value: "overdue",
      label: "Em atraso",
      optionClassName: "finance-control-inline-menu__option-status-overdue",
      valueClassName: "finance-control-inline-menu__value-status-overdue"
    },
    {
      value: "paid",
      label: "Pago",
      optionClassName: "finance-control-inline-menu__option-status-received",
      valueClassName: "finance-control-inline-menu__value-status-received"
    },
    {
      value: "pending",
      label: "A pagar",
      optionClassName: "finance-control-inline-menu__option-status-pending",
      valueClassName: "finance-control-inline-menu__value-status-pending"
    }
  ];

  const selectedPaymentType = paymentTypeOptions.find((item) => item.value === paymentType) ?? paymentTypeOptions[0];
  const selectedPeriodicity = periodicityOptions.find((item) => item.value === periodicity) ?? periodicityOptions[0];
  const selectedStatusOption = statusOptions.find((item) => item.value === status) ?? statusOptions[2];

  const closeAllMenus = () => {
    setDebtMenuOpen(false);
    setPaymentTypeMenuOpen(false);
    setStatusMenuOpen(false);
    setPeriodicityMenuOpen(false);
  };

  const addMonthsToDate = (dateValue, monthsToAdd) => {
    const [year, month, day] = String(dateValue || "").split("-").map((part) => Number(part));
    if (!year || !month || !day) {
      return todayDate();
    }

    const date = new Date(Date.UTC(year, month - 1, 1));
    date.setUTCMonth(date.getUTCMonth() + monthsToAdd);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, lastDay));
    return date.toISOString().slice(0, 10);
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    setBusy(false);
    setError("");
    setDebtId(debts[0]?.id ?? "");
    setAmount("");
    setPaidDate(debts[0]?.dueDate ?? todayDate());
    setInstallmentNumber("");
    setInstallmentTotal("");
    setPaymentType("monthly");
    setStatus("pending");
    setRepeat(false);
    setPeriodicity("monthly");
    setRepeatCount("");
    setNotes("");
    closeAllMenus();
  }, [debts, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!debtId && debts.length > 0) {
      setDebtId(debts[0].id);
      if (debts[0].dueDate) {
        setPaidDate(debts[0].dueDate);
      }
    }
  }, [debtId, debts, open]);

  useEffect(() => {
    if (!open || !debtMenuOpen) {
      return;
    }

    const handlePointerDown = (event) => {
      if (!debtMenuRef.current || debtMenuRef.current.contains(event.target)) {
        return;
      }
      setDebtMenuOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setDebtMenuOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [debtMenuOpen, open]);

  useEffect(() => {
    const previousIds = pendingCreatedDebtIdsRef.current;
    if (!previousIds || debts.length === 0) {
      return;
    }

    const createdDebt = debts.find((item) => !previousIds.has(item.id));
    if (createdDebt) {
      setDebtId(createdDebt.id);
      if (createdDebt.dueDate) {
        setPaidDate(createdDebt.dueDate);
      }
    }
    pendingCreatedDebtIdsRef.current = null;
  }, [debts]);

  if (!open) {
    return null;
  }

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet income-sheet-debt-payment" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header income-sheet-debt-payment__header">
          <div className="income-sheet-debt-payment__title-row">
            <strong className="income-sheet-debt-payment__title">{selectedDebt?.creditor ?? "Pagamento"}</strong>
            <div className="income-sheet-debt-payment__title-select" ref={debtMenuRef}>
              <button
                className="income-sheet-debt-payment__title-select-trigger"
                onClick={() => {
                  closeAllMenus();
                  setDebtMenuOpen((value) => !value);
                }}
                type="button"
              >
                <span aria-hidden="true">▾</span>
              </button>
              {debtMenuOpen ? (
                <div className="income-sheet-debt-payment__title-menu">
                  <button
                    className="income-sheet-debt-payment__title-menu-option income-sheet-debt-payment__title-menu-option-create"
                    onClick={() => {
                      pendingCreatedDebtIdsRef.current = new Set(debts.map((item) => item.id));
                      setDebtMenuOpen(false);
                      setCreateDebtOpen(true);
                    }}
                    type="button"
                  >
                    + Nova Divida
                  </button>
                  {debts.map((debt) => (
                    <button
                      className={classNames(
                        "income-sheet-debt-payment__title-menu-option",
                        debt.id === debtId && "income-sheet-debt-payment__title-menu-option-active"
                      )}
                      key={debt.id}
                      onClick={() => {
                        setDebtId(debt.id);
                        if (debt.dueDate) {
                          setPaidDate(debt.dueDate);
                        }
                        setDebtMenuOpen(false);
                      }}
                      type="button"
                    >
                      {debt.creditor}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        {debts.length === 0 ? (
          <div className="income-sheet__empty">
            <strong>Nenhuma divida encontrada</strong>
            <p>Cadastre ao menos uma divida para registrar pagamentos por aqui.</p>
            <button
              className="income-sheet__submit"
              onClick={() => {
                onClose();
                navigate("/dividas");
              }}
              type="button"
            >
              Ir para dividas
            </button>
          </div>
        ) : (
          <form
            className="income-sheet__form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError("");

              try {
                if (!debtId) {
                  throw new Error("Selecione a divida.");
                }
                const totalRepeats = repeat ? Math.min(Math.max(Number(repeatCount || "1"), 1), 12) : 1;
                if (repeat && (!Number.isFinite(totalRepeats) || totalRepeats <= 0)) {
                  throw new Error("Informe uma quantidade valida para repeticao.");
                }

                const baseDate = paidDate || selectedDebt?.dueDate || todayDate();
                const cadenceMonths = repeat ? selectedPeriodicity.intervalMonths : 1;
                const baseNotes =
                  combineQuickNotes(
                    `Tipo: ${selectedPaymentType.label}`,
                    installmentNumber || installmentTotal ? `Parcela ${installmentNumber || "?"} de ${installmentTotal || "?"}` : "",
                    repeat ? `Recorrencia: ${selectedPeriodicity.label} (${totalRepeats}x)` : "",
                    notes
                  ) || undefined;

                for (let index = 0; index < totalRepeats; index += 1) {
                  const occurrenceDate = addMonthsToDate(baseDate, index * cadenceMonths);
                  const repeatNote =
                    totalRepeats > 1 ? combineQuickNotes(baseNotes, `Repeticao ${index + 1} de ${totalRepeats}`) || undefined : baseNotes;

                  await postJson(`/api/debts/${debtId}/payments`, {
                    amount,
                    paidDate: occurrenceDate,
                    status,
                    notes: repeatNote
                  });
                }

                onSuccess();
                onClose();
              } catch (submissionError) {
                setError(submissionError.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="coin" />
                <span>Valor do Pagamento</span>
              </span>
              <input onChange={(event) => setAmount(event.target.value)} placeholder="Ex.: R$ 1.000,00" required value={amount} />
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="date" />
                <span>Vencimento</span>
              </span>
              <input onChange={(event) => setPaidDate(event.target.value)} type="date" value={paidDate} />
            </label>

            <div className="income-sheet__field income-sheet__field-static income-sheet-debt-payment__select-field">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Tipo de Pagamento</span>
              </span>
              {paymentTypeMenuOpen ? (
                <InlinePopoverMenu
                  className="income-sheet-debt-payment__menu"
                  onClose={() => setPaymentTypeMenuOpen(false)}
                  onSelect={(nextValue) => {
                    setPaymentType(String(nextValue ?? "monthly"));
                    setPaymentTypeMenuOpen(false);
                  }}
                  open={paymentTypeMenuOpen}
                  options={paymentTypeOptions}
                  panelClassName="income-sheet-debt-payment__panel"
                  value={selectedPaymentType.value}
                  valueClassName="income-sheet-debt-payment__menu-value"
                />
              ) : (
                <button
                  className="income-sheet-debt-payment__menu-trigger"
                  onClick={() => {
                    closeAllMenus();
                    setPaymentTypeMenuOpen(true);
                  }}
                  type="button"
                >
                  <span>{selectedPaymentType.label}</span>
                </button>
              )}
            </div>

            <div className="income-sheet__field income-sheet__field-split">
              <span className="income-sheet__field-label">
                <AppIcon name="stack" />
                <span>Parcela</span>
              </span>
              <div className="income-sheet__split-inputs">
                <input
                  inputMode="numeric"
                  onChange={(event) => setInstallmentNumber(event.target.value)}
                  placeholder="Ex.: 12"
                  value={installmentNumber}
                />
                <span>de</span>
                <input inputMode="numeric" onChange={(event) => setInstallmentTotal(event.target.value)} placeholder="12" value={installmentTotal} />
              </div>
            </div>

            <div className="income-sheet__field income-sheet-debt-payment__select-field">
              <span className="income-sheet__field-label">
                <AppIcon name="status" />
                <span>Status</span>
              </span>
              {statusMenuOpen ? (
                <InlinePopoverMenu
                  className="income-sheet-debt-payment__menu"
                  onClose={() => setStatusMenuOpen(false)}
                  onSelect={(nextValue) => {
                    setStatus(String(nextValue ?? "pending"));
                    setStatusMenuOpen(false);
                  }}
                  open={statusMenuOpen}
                  optionClassName="finance-control-inline-menu__option-status"
                  options={statusOptions}
                  panelClassName="finance-control-inline-menu__panel-status income-sheet-debt-payment__panel-status"
                  renderInPortal
                  value={selectedStatusOption.value}
                  valueClassName={classNames("finance-control-inline-menu__value-status", selectedStatusOption.valueClassName)}
                />
              ) : (
                <button
                  className="income-sheet-debt-payment__menu-trigger"
                  onClick={() => {
                    closeAllMenus();
                    setStatusMenuOpen(true);
                  }}
                  type="button"
                >
                  <span
                    className={classNames("finance-control-inline-menu__value-status", selectedStatusOption.valueClassName)}
                  >
                    {selectedStatusOption.label}
                  </span>
                </button>
              )}
            </div>

            <div className="income-sheet__toggle-row">
              <button
                aria-pressed={repeat}
                className={classNames("income-sheet__toggle", repeat && "income-sheet__toggle-active")}
                onClick={() => {
                  setRepeat((value) => !value);
                  closeAllMenus();
                }}
                type="button"
              >
                <span className="income-sheet__toggle-thumb" />
              </button>
              <span>Esse pagamento da divida se repete?</span>
            </div>

            {repeat ? (
              <>
                <div className="income-sheet__field income-sheet__field-static income-sheet-debt-payment__select-field">
                  <span className="income-sheet__field-label">
                    <AppIcon name="stack" />
                    <span>Periodicidade</span>
                  </span>
                  {periodicityMenuOpen ? (
                    <InlinePopoverMenu
                      className="income-sheet-debt-payment__menu"
                      onClose={() => setPeriodicityMenuOpen(false)}
                      onSelect={(nextValue) => {
                        setPeriodicity(String(nextValue ?? "monthly"));
                        setPeriodicityMenuOpen(false);
                      }}
                      open={periodicityMenuOpen}
                      options={periodicityOptions.map((item) => ({ value: item.value, label: item.label }))}
                      panelClassName="income-sheet-debt-payment__panel"
                      renderInPortal
                      value={selectedPeriodicity.value}
                      valueClassName="income-sheet-debt-payment__menu-value"
                    />
                  ) : (
                    <button
                      className="income-sheet-debt-payment__menu-trigger"
                      onClick={() => {
                        closeAllMenus();
                        setPeriodicityMenuOpen(true);
                      }}
                      type="button"
                    >
                      <span>{selectedPeriodicity.label}</span>
                    </button>
                  )}
                </div>

                <label className="income-sheet__field">
                  <span className="income-sheet__field-label">
                    <AppIcon name="coin" />
                    <span>Quantidade</span>
                  </span>
                  <input
                    inputMode="numeric"
                    max="12"
                    min="1"
                    onChange={(event) => setRepeatCount(event.target.value.replace(/[^\d]/g, "").slice(0, 2))}
                    placeholder="Ex.: 12"
                    value={repeatCount}
                  />
                </label>

                <p className="income-sheet__helper income-sheet-debt-payment__helper">
                  O numero maximo de repeticoes a serem criadas sao 12 para a periodicidade {selectedPeriodicity.label}. As repeticoes sao
                  criadas {selectedPeriodicity.cadenceLabel}.
                </p>
              </>
            ) : null}

            <label className="income-sheet__field income-sheet__field-notes">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Anotacao</span>
              </span>
              <textarea onChange={(event) => setNotes(event.target.value)} placeholder="Digite aqui..." rows={7} value={notes} />
            </label>

            <div className="income-sheet__footer">
              <button className="income-sheet__submit" disabled={busy} type="submit">
                {busy ? "Adicionando..." : "Adicionar"}
              </button>
            </div>
          </form>
        )}
      </aside>
      <HomeDebtSheet
        bootstrap={bootstrap}
        onClose={() => setCreateDebtOpen(false)}
        onSuccess={async () => {
          await Promise.resolve(onSuccess?.());
          setCreateDebtOpen(false);
        }}
        open={createDebtOpen}
      />
    </div>
  );
}

function FinanceControlRecordTypeSheet({ open, onClose, onSelect }) {
  if (!open) {
    return null;
  }

  const options = [
    { key: "income", label: "Novo ganho" },
    { key: "fixed", label: "Nova despesa fixa" },
    { key: "variable", label: "Nova despesa variavel" },
    { key: "debt", label: "Nova divida" },
    { key: "goal", label: "Nova economia" }
  ];

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet income-sheet-choice" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header">
          <div />
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        <section className="finance-control-choice-card">
          <h2>
            O que voce
            <br />
            deseja registrar?
          </h2>
          <div className="finance-control-choice-chips">
            {options.map((option) => (
              <button className="finance-control-choice-chip" key={option.key} onClick={() => onSelect(option.key)} type="button">
                {option.label}
              </button>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}

function FinanceControlFixedExpenseSheet({ open, bootstrap, finance, onClose, onSuccess }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("credit_card");
  const [creditCardId, setCreditCardId] = useState("");
  const [dueDate, setDueDate] = useState(todayDate());
  const [statementOffset, setStatementOffset] = useState("0");
  const [repeat, setRepeat] = useState(false);
  const [personId, setPersonId] = useState("");
  const [notes, setNotes] = useState("");
  const expenseCategories = bootstrap?.categories?.filter((item) => item.type === "expense") ?? [];
  const cards = finance?.cards ?? [];

  useEffect(() => {
    if (!open) {
      return;
    }

    setBusy(false);
    setError("");
    setTitle("");
    setAmount("");
    setCategoryId(expenseCategories[0]?.id ?? "");
    setPaymentMethod("credit_card");
    setCreditCardId(cards[0]?.id ?? "");
    setDueDate(todayDate());
    setStatementOffset("0");
    setRepeat(false);
    setPersonId("");
    setNotes("");
  }, [cards, expenseCategories, open]);

  if (!open) {
    return null;
  }

  const billingDate = new Date(`${dueDate || todayDate()}T12:00:00`);
  billingDate.setUTCMonth(billingDate.getUTCMonth() + Number(statementOffset || 0));
  const billingMonth = `${billingDate.getUTCFullYear()}-${String(billingDate.getUTCMonth() + 1).padStart(2, "0")}`;
  const billingLabel = formatMonthLabel(billingMonth, locale).replace(" de ", "/");
  const cardName = cards.find((item) => item.id === creditCardId)?.name ?? "";

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header">
          <div />
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        {expenseCategories.length === 0 ? (
          <div className="income-sheet__empty">
            <strong>Nenhuma categoria de despesa encontrada</strong>
            <p>Crie ao menos uma categoria para registrar despesas fixas por aqui.</p>
          </div>
        ) : (
          <form
            className="income-sheet__form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError("");

              try {
                await postJson("/api/fixed-expenses/rules", {
                  categoryId,
                  personId: personId || undefined,
                  title,
                  amount,
                  recurrence: "monthly",
                  startDate: dueDate,
                  endDate: repeat ? undefined : dueDate,
                  paymentMethod,
                  notes:
                    combineQuickNotes(
                      paymentMethod === "credit_card" && cardName ? `Cartao: ${cardName}` : "",
                      paymentMethod === "credit_card" ? `Fatura alvo: ${billingLabel}` : "",
                      notes
                    ) || undefined
                });
                onSuccess();
                onClose();
              } catch (submissionError) {
                setError(submissionError.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <input
              className="income-sheet__title"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Titulo da Despesa Fixa"
              required
              value={title}
            />

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="stack" />
                <span>Categoria</span>
              </span>
              <select onChange={(event) => setCategoryId(event.target.value)} required value={categoryId}>
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="coin" />
                <span>Valor</span>
              </span>
              <input onChange={(event) => setAmount(event.target.value)} placeholder="Ex.: R$ 1.000,00" required value={amount} />
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Forma de Pagamento</span>
              </span>
              <select onChange={(event) => setPaymentMethod(event.target.value)} value={paymentMethod}>
                <option value="credit_card">Credito</option>
                <option value="bank_transfer">Transferencia</option>
                <option value="pix">Pix</option>
                <option value="debit">Debito</option>
                <option value="cash">Dinheiro</option>
                <option value="boleto">Boleto</option>
              </select>
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Cartao</span>
              </span>
              <select
                disabled={paymentMethod !== "credit_card" || cards.length === 0}
                onChange={(event) => setCreditCardId(event.target.value)}
                value={creditCardId}
              >
                <option value="">{cards.length === 0 ? "Sem cartoes" : "Selecione"}</option>
                {cards.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="calendar" />
                <span>Vencimento</span>
              </span>
              <input onChange={(event) => setDueDate(event.target.value)} type="date" value={dueDate} />
            </label>

            {paymentMethod === "credit_card" ? (
              <>
                <div className="income-sheet__field income-sheet__field-stack finance-control-sheet-billing">
                  <span className="income-sheet__field-label">
                    <AppIcon name="calendar" />
                    <span>Fatura em</span>
                  </span>
                  <div className="finance-control-sheet-billing-options">
                    {[
                      { value: "0", label: "Mes da compra" },
                      { value: "1", label: "Mes seguinte" },
                      { value: "2", label: "2 meses" }
                    ].map((option) => (
                      <label key={option.value}>
                        <input
                          checked={statementOffset === option.value}
                          onChange={() => setStatementOffset(option.value)}
                          type="checkbox"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="finance-control-sheet-billing-hint">Cobrando em: Fatura de {billingLabel}</div>
              </>
            ) : null}

            <div className="income-sheet__field income-sheet__field-stack">
              <span className="income-sheet__field-label">
                <AppIcon name="question" />
                <span>Status</span>
              </span>
              <div className="income-sheet__status">
                <span className="income-sheet__status-chip income-sheet__status-chip-active">A pagar</span>
              </div>
            </div>

            <div className="income-sheet__toggle-row">
              <button
                aria-pressed={repeat}
                className={classNames("income-sheet__toggle", repeat && "income-sheet__toggle-active")}
                onClick={() => setRepeat((value) => !value)}
                type="button"
              >
                <span className="income-sheet__toggle-thumb" />
              </button>
              <span>Essa despesa fixa se repete?</span>
            </div>

            {!repeat ? <p className="income-sheet__helper">Sem repeticao, sera criada apenas para este vencimento.</p> : null}

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="users" />
                <span>Corresponde</span>
              </span>
              <select onChange={(event) => setPersonId(event.target.value)} value={personId}>
                <option value="">Selecione</option>
                {bootstrap?.people?.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="income-sheet__field income-sheet__field-notes">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Anotacao</span>
              </span>
              <textarea onChange={(event) => setNotes(event.target.value)} placeholder="Digite aqui..." rows={7} value={notes} />
            </label>

            <div className="income-sheet__footer">
              <button className="income-sheet__submit" disabled={busy} type="submit">
                {busy ? "Adicionando..." : "Adicionar"}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

function FinanceControlVariableExpenseSheet({ open, bootstrap, finance, onClose, onSuccess }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("credit_card");
  const [creditCardId, setCreditCardId] = useState("");
  const [spentDate, setSpentDate] = useState(todayDate());
  const [statementOffset, setStatementOffset] = useState("0");
  const [installment, setInstallment] = useState(false);
  const [installmentCount, setInstallmentCount] = useState("2");
  const [personId, setPersonId] = useState("");
  const [notes, setNotes] = useState("");
  const expenseCategories = bootstrap?.categories?.filter((item) => item.type === "expense") ?? [];
  const cards = finance?.cards ?? [];

  useEffect(() => {
    if (!open) {
      return;
    }

    setBusy(false);
    setError("");
    setTitle("");
    setAmount("");
    setCategoryId(expenseCategories[0]?.id ?? "");
    setPaymentMethod("credit_card");
    setCreditCardId(cards[0]?.id ?? "");
    setSpentDate(todayDate());
    setStatementOffset("0");
    setInstallment(false);
    setInstallmentCount("2");
    setPersonId("");
    setNotes("");
  }, [cards, expenseCategories, open]);

  if (!open) {
    return null;
  }

  const billingDate = new Date(`${spentDate || todayDate()}T12:00:00`);
  billingDate.setUTCMonth(billingDate.getUTCMonth() + Number(statementOffset || 0));
  const billingMonth = `${billingDate.getUTCFullYear()}-${String(billingDate.getUTCMonth() + 1).padStart(2, "0")}`;
  const billingLabel = formatMonthLabel(billingMonth, locale).replace(" de ", "/");
  const cardName = cards.find((item) => item.id === creditCardId)?.name ?? "";

  return (
    <div className="income-sheet-root" onClick={onClose}>
      <aside className="income-sheet" onClick={(event) => event.stopPropagation()}>
        <div className="income-sheet__header">
          <div />
          <button className="income-sheet__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        {expenseCategories.length === 0 ? (
          <div className="income-sheet__empty">
            <strong>Nenhuma categoria de despesa encontrada</strong>
            <p>Crie ao menos uma categoria para registrar despesas variaveis por aqui.</p>
          </div>
        ) : (
          <form
            className="income-sheet__form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError("");

              try {
                await postJson("/api/variable-expenses", {
                  categoryId,
                  personId: personId || undefined,
                  title,
                  amount,
                  spentDate,
                  paymentMethod,
                  creditCardId: paymentMethod === "credit_card" ? creditCardId || undefined : undefined,
                  installmentCount: paymentMethod === "credit_card" && installment ? Math.max(Number(installmentCount || "2"), 2) : 1,
                  tags: [],
                  notes:
                    combineQuickNotes(
                      paymentMethod === "credit_card" && cardName ? `Cartao: ${cardName}` : "",
                      paymentMethod === "credit_card" ? `Fatura alvo: ${billingLabel}` : "",
                      paymentMethod === "credit_card" && installment ? `Parcelamento: ${installmentCount}x` : "",
                      notes
                    ) || undefined
                });
                onSuccess();
                onClose();
              } catch (submissionError) {
                setError(submissionError.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <input
              className="income-sheet__title"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Titulo da Despesa Variavel"
              required
              value={title}
            />

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="stack" />
                <span>Categoria</span>
              </span>
              <select onChange={(event) => setCategoryId(event.target.value)} required value={categoryId}>
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="coin" />
                <span>Valor</span>
              </span>
              <input onChange={(event) => setAmount(event.target.value)} placeholder="Ex.: R$ 1.000,00" required value={amount} />
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Forma de Pagamento</span>
              </span>
              <select onChange={(event) => setPaymentMethod(event.target.value)} value={paymentMethod}>
                <option value="credit_card">Credito</option>
                <option value="pix">Pix</option>
                <option value="debit">Debito</option>
                <option value="cash">Dinheiro</option>
                <option value="bank_transfer">Transferencia</option>
              </select>
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Cartao</span>
              </span>
              <select
                disabled={paymentMethod !== "credit_card" || cards.length === 0}
                onChange={(event) => setCreditCardId(event.target.value)}
                value={creditCardId}
              >
                <option value="">{cards.length === 0 ? "Sem cartoes" : "Selecione"}</option>
                {cards.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="calendar" />
                <span>Data da compra</span>
              </span>
              <input onChange={(event) => setSpentDate(event.target.value)} type="date" value={spentDate} />
            </label>

            {paymentMethod === "credit_card" ? (
              <>
                <div className="income-sheet__field income-sheet__field-stack finance-control-sheet-billing">
                  <span className="income-sheet__field-label">
                    <AppIcon name="calendar" />
                    <span>Fatura em</span>
                  </span>
                  <div className="finance-control-sheet-billing-options">
                    {[
                      { value: "0", label: "Mes da compra" },
                      { value: "1", label: "Mes seguinte" },
                      { value: "2", label: "2 meses" }
                    ].map((option) => (
                      <label key={option.value}>
                        <input
                          checked={statementOffset === option.value}
                          onChange={() => setStatementOffset(option.value)}
                          type="checkbox"
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="finance-control-sheet-billing-hint">Cobrando em: Fatura de {billingLabel}</div>
              </>
            ) : null}

            <div className="income-sheet__toggle-row">
              <button
                aria-pressed={installment}
                className={classNames("income-sheet__toggle", installment && "income-sheet__toggle-active")}
                onClick={() => setInstallment((value) => !value)}
                type="button"
              >
                <span className="income-sheet__toggle-thumb" />
              </button>
              <span>Esta despesa e um parcelamento?</span>
            </div>

            {installment ? (
              <label className="income-sheet__field">
                <span className="income-sheet__field-label">
                  <AppIcon name="stack" />
                  <span>Parcelas</span>
                </span>
                <input
                  inputMode="numeric"
                  min="2"
                  onChange={(event) => setInstallmentCount(event.target.value)}
                  type="number"
                  value={installmentCount}
                />
              </label>
            ) : null}

            <label className="income-sheet__field">
              <span className="income-sheet__field-label">
                <AppIcon name="users" />
                <span>Corresponde</span>
              </span>
              <select onChange={(event) => setPersonId(event.target.value)} value={personId}>
                <option value="">Selecione</option>
                {bootstrap?.people?.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="income-sheet__field income-sheet__field-notes">
              <span className="income-sheet__field-label">
                <AppIcon name="card" />
                <span>Anotacao</span>
              </span>
              <textarea onChange={(event) => setNotes(event.target.value)} placeholder="Digite aqui..." rows={7} value={notes} />
            </label>

            <div className="income-sheet__footer">
              <button className="income-sheet__submit" disabled={busy} type="submit">
                {busy ? "Adicionando..." : "Adicionar"}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

function HomeExpenseTypeModal({ open, onClose, onSelect }) {
  if (!open) {
    return null;
  }

  return (
    <div className="summary-choice-root" onClick={onClose}>
      <div className="summary-choice-card" onClick={(event) => event.stopPropagation()}>
        <span className="summary-choice-card__icon">
          <AppIcon name="activity" />
        </span>
        <strong>Qual e o tipo de despesa?</strong>
        <p>Escolha uma das opcoes abaixo:</p>
        <div className="summary-choice-card__actions">
          <button onClick={() => onSelect("fixed")} type="button">
            Despesa Fixa
          </button>
          <button onClick={() => onSelect("variable")} type="button">
            Despesa Variavel
          </button>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ bootstrap, onLogout, open, onToggle, onClose }) {
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const closeIfMobile = () => {
    if (!isDesktopViewport()) {
      onClose();
    }
  };

  return (
    <>
      <aside className="planner-sidebar">
        <button
          aria-expanded={open}
          className="planner-sidebar__brand"
          onClick={open ? onClose : onToggle}
          title="Abrir menu"
          type="button"
        >
          <span className="planner-sidebar__brand-mark" />
        </button>

        <nav className="planner-sidebar__rail">
          {SIDEBAR_ITEMS.map((item) => (
            <NavLink
              aria-label={item.label}
              key={item.path}
              className={({ isActive }) => classNames("planner-sidebar__icon-link", isActive && "planner-sidebar__icon-link-active")}
              title={item.label}
              to={item.path}
            >
              <AppIcon name={NAV_ICONS[item.path]} />
            </NavLink>
          ))}
        </nav>

        <div className="planner-sidebar__rail-footer">
          {SIDEBAR_FOOTER_ITEMS.map((item) => (
            <NavLink
              aria-label={item.label}
              key={item.path}
              className={({ isActive }) => classNames("planner-sidebar__icon-link", isActive && "planner-sidebar__icon-link-active")}
              title={item.label}
              to={item.path}
            >
              <AppIcon name={NAV_ICONS[item.path]} />
            </NavLink>
          ))}
        </div>
      </aside>

      {open ? <button aria-label="Fechar menu" className="planner-sidebar__backdrop" onClick={onClose} type="button" /> : null}

      <aside className={classNames("planner-sidebar__panel", open && "planner-sidebar__panel-open")}>
        <div className="planner-sidebar__panel-header">
          <div className="planner-sidebar__profile">
            <div className="planner-sidebar__avatar">{getInitials(profileName) || "IP"}</div>
            <div>
              <strong>{profileName}</strong>
              <button className="planner-sidebar__logout" onClick={onLogout} type="button">
                <AppIcon name="logout" />
                <span>Sair da conta</span>
              </button>
            </div>
          </div>
          <button className="planner-sidebar__close" onClick={onClose} type="button">
            <AppIcon name="close" />
          </button>
        </div>

        <nav className="planner-sidebar__panel-nav">
          {SIDEBAR_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              className={({ isActive }) => classNames("planner-sidebar__panel-link", isActive && "planner-sidebar__panel-link-active")}
              onClick={closeIfMobile}
              to={item.path}
            >
              <span className="planner-sidebar__panel-icon">
                <AppIcon name={NAV_ICONS[item.path]} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="planner-sidebar__panel-footer">
          {SIDEBAR_FOOTER_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              className={({ isActive }) => classNames("planner-sidebar__panel-link", isActive && "planner-sidebar__panel-link-active")}
              onClick={closeIfMobile}
              to={item.path}
            >
              <span className="planner-sidebar__panel-icon">
                <AppIcon name={NAV_ICONS[item.path]} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </aside>
    </>
  );
}

function MobileBar({ onOpenMenu, onOpenQuick }) {
  const location = useLocation();

  return (
    <div className="mobile-bar">
      {MOBILE_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.path}
          className={({ isActive }) => classNames("mobile-bar__tab", isActive && "mobile-bar__tab-active")}
          to={item.path}
        >
          <AppIcon name={NAV_ICONS[item.path]} />
          <span>{item.shortLabel}</span>
        </NavLink>
      ))}
      <button className="mobile-bar__tab mobile-bar__tab-quick" onClick={onOpenQuick} type="button">
        <AppIcon name="plus" />
        <span>Novo</span>
      </button>
      <button
        className={classNames(
          "mobile-bar__tab",
          !MOBILE_NAV_ITEMS.some((item) => item.path === location.pathname) && "mobile-bar__tab-active"
        )}
        onClick={onOpenMenu}
        type="button"
      >
        <AppIcon name="menu" />
        <span>Menu</span>
      </button>
    </div>
  );
}

function DashboardPage({ dashboard, alerts, finance, bootstrap, reports, calendar, selectedMonth, onOpenQuick, onRefresh }) {
  const navigate = useNavigate();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const [gradientEnabled, setGradientEnabled] = useState(true);
  const [summaryChartAnimated, setSummaryChartAnimated] = useState(false);
  const [incomeSheetOpen, setIncomeSheetOpen] = useState(false);
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [debtSheetOpen, setDebtSheetOpen] = useState(false);
  const [expenseTypeOpen, setExpenseTypeOpen] = useState(false);
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Iago Passos";
  const incomeTotal = useMemo(
    () => sumAmount(finance.incomes, (item) => isMonthMatch(item.receivedDate ?? item.expectedDate, selectedMonth)),
    [finance.incomes, selectedMonth]
  );
  const fixedTotal = useMemo(() => {
    const recurring = sumAmount(finance.fixedOccurrences, (item) => isMonthMatch(item.dueDate, selectedMonth));
    const installments = finance.installmentPlans.reduce(
      (sum, plan) => sum + sumAmount(plan.occurrences, (item) => isMonthMatch(item.dueDate, selectedMonth)),
      0
    );
    return recurring + installments;
  }, [finance.fixedOccurrences, finance.installmentPlans, selectedMonth]);
  const variableTotal = useMemo(
    () => sumAmount(finance.variableExpenses, (item) => isMonthMatch(item.spentDate, selectedMonth)),
    [finance.variableExpenses, selectedMonth]
  );
  const debtTotal = useMemo(
    () =>
      finance.debts.reduce(
        (sum, debt) => sum + sumAmount(debt.payments, (payment) => isMonthMatch(payment.paidDate, selectedMonth)),
        0
      ),
    [finance.debts, selectedMonth]
  );
  const economyTotal = useMemo(
    () =>
      finance.goals.reduce(
        (sum, goal) => sum + sumAmount(goal.contributions, (contribution) => isMonthMatch(contribution.contributedDate, selectedMonth)),
        0
      ),
    [finance.goals, selectedMonth]
  );
  const expensesTotal = fixedTotal + variableTotal + debtTotal + economyTotal;
  const balanceTotal = incomeTotal - expensesTotal;
  const savingsStreak = Math.max(getSavingsStreak(reports?.evolution ?? []), balanceTotal > 0 ? 1 : 0);
  const summaryRows = [
    { label: "Fixos", amountCents: fixedTotal, tone: "home-progress__fill-fixed" },
    { label: "Variaveis", amountCents: variableTotal, tone: "home-progress__fill-variable" },
    { label: "Dividas", amountCents: debtTotal, tone: "home-progress__fill-debt" },
    { label: "Economias", amountCents: economyTotal, tone: "home-progress__fill-goal" }
  ];
  const maxRowAmount = Math.max(1, ...summaryRows.map((item) => item.amountCents));
  const debtRatio = incomeTotal > 0 ? debtTotal / incomeTotal : 0;
  const tipText =
    debtRatio > 0.35
      ? 'Dica: manter "Dividas" menor que 35% da renda mensal.'
      : economyTotal <= 0
        ? "Dica: registre uma economia no mes para acompanhar sua reserva."
        : "Dica: mantenha ganhos acima das saidas para reforcar o saldo do mes.";

  useEffect(() => {
    setSummaryChartAnimated(false);
    const timer = window.setTimeout(() => {
      setSummaryChartAnimated(true);
    }, 52);

    return () => window.clearTimeout(timer);
  }, [selectedMonth, fixedTotal, variableTotal, debtTotal, economyTotal]);

  return (
    <div className={classNames("home-page", !gradientEnabled && "home-page--flat")}>
      <div className="home-page__top">
        <div className="home-page__greeting">
          <h1>Oi, {profileName}!</h1>
          <p>{formatMonthLabel(selectedMonth, locale)}</p>
        </div>
        <button
          aria-pressed={gradientEnabled}
          className={classNames("home-gradient-toggle", gradientEnabled && "home-gradient-toggle-active")}
          onClick={() => setGradientEnabled((value) => !value)}
          type="button"
        >
          <span>Gradiente:</span>
          <span className="home-gradient-toggle__track">
            <span className="home-gradient-toggle__thumb" />
          </span>
        </button>
      </div>

      <div className="home-stat-grid">
        {[
          { label: "Ganhos", value: asCurrency(incomeTotal, locale, currency), accent: false },
          { label: "Saidas", value: asCurrency(expensesTotal, locale, currency), accent: false },
          { label: "Saldo do mes", value: asCurrency(balanceTotal, locale, currency), accent: true },
          { label: "Economizando ha", value: `${savingsStreak} ${savingsStreak === 1 ? "mes" : "meses"}`, accent: true }
        ].map((item) => (
          <article className={classNames("home-stat-card", item.accent && "home-stat-card-accent")} key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </div>

      <section className="home-summary-panel home-summary-panel--wide">
        <div className="home-section-header">
          <h2>Resumo do mes</h2>
        </div>

        <div className="home-summary-actions">
          {DASHBOARD_ACTIONS.map((action) => (
            <button
              className="home-summary-action"
              key={action.key}
              onClick={() => {
                if (action.key === "income") {
                  setIncomeSheetOpen(true);
                  return;
                }

                if (action.key === "goal") {
                  setGoalSheetOpen(true);
                  return;
                }

                if (action.key === "debt") {
                  setDebtSheetOpen(true);
                  return;
                }

                if (action.key === "expense") {
                  setExpenseTypeOpen(true);
                  return;
                }

                navigate(action.route);
              }}
              type="button"
            >
              <span className="home-summary-action__icon">
                <AppIcon name="plus" />
              </span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>

        <div className="home-progress-list">
          {summaryRows.map((row, rowIndex) => {
            const rowWidth = row.amountCents > 0 ? Math.max(10, (row.amountCents / maxRowAmount) * 100) : 0;
            return (
              <div className="home-progress-row" key={row.label}>
                <span>{row.label}</span>
                <div className="home-progress__track">
                  <div
                    className={classNames("home-progress__fill", row.tone)}
                    style={{
                      width: `${summaryChartAnimated ? rowWidth : 0}%`,
                      transitionDelay: `${rowIndex * 64}ms`
                    }}
                  />
                </div>
                <strong>{asCurrency(row.amountCents, locale, currency)}</strong>
              </div>
            );
          })}
        </div>

        <article className="home-tip-card">
          <span className="home-tip-card__icon">
            <AppIcon name="bulb" />
          </span>
          <p>{tipText}</p>
        </article>
      </section>

      <HomeIncomeSheet bootstrap={bootstrap} onClose={() => setIncomeSheetOpen(false)} onSuccess={onRefresh} open={incomeSheetOpen} />
      <HomeGoalSheet bootstrap={bootstrap} finance={finance} onClose={() => setGoalSheetOpen(false)} onSuccess={onRefresh} open={goalSheetOpen} />
      <HomeDebtPaymentSheet
        bootstrap={bootstrap}
        finance={finance}
        onClose={() => setDebtSheetOpen(false)}
        onSuccess={onRefresh}
        open={debtSheetOpen}
      />
      <HomeExpenseTypeModal
        onClose={() => setExpenseTypeOpen(false)}
        onSelect={(type) => {
          setExpenseTypeOpen(false);
          navigate(type === "fixed" ? "/fixas" : "/variaveis");
        }}
        open={expenseTypeOpen}
      />
    </div>
  );
}

function PlannerLinksPage({ eyebrow, title, description, items, stats = [] }) {
  const navigate = useNavigate();

  return (
    <div className="page-stack">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      {stats.length > 0 ? (
        <div className="stats-grid">
          {stats.map((item) => (
            <StatCard key={item.label} label={item.label} tone={item.tone} value={item.value} />
          ))}
        </div>
      ) : null}
      <SectionCard title="Atalhos" subtitle="Fluxos disponiveis neste planner">
        <div className="planner-link-grid">
          {items.map((item) => (
            <button className="planner-link-card" key={item.label} onClick={() => navigate(item.route)} type="button">
              <strong>{item.label}</strong>
              <p>{item.description}</p>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function IncomesPage({ finance, bootstrap, onRefresh }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const incomeCategories = bootstrap.categories.filter((item) => item.type === "income");

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Receitas" title="Entradas previstas e recebidas" description="Lance origem, valor, data prevista e marque quando o dinheiro cair." />
      <SectionCard title="Nova receita" subtitle="Cadastro rapido sem perder o contexto">
        <CompactForm
          submitLabel="Salvar receita"
          onSubmit={async (event) => {
            const { form, payload } = extractForm(event);
            await postJson("/api/incomes", payload);
            form.reset();
            onRefresh();
          }}
        >
          <Field label="Origem">
            <input name="origin" placeholder="Salario, venda, freela" required />
          </Field>
          <Field label="Valor">
            <input inputMode="decimal" name="amount" placeholder="0,00" required />
          </Field>
          <Field label="Data prevista">
            <input defaultValue={todayDate()} name="expectedDate" type="date" required />
          </Field>
          <Field label="Categoria">
            <select defaultValue="" name="categoryId">
              <option value="">Sem categoria</option>
              {incomeCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pessoa">
            <select defaultValue="" name="personId">
              <option value="">Sem responsavel</option>
              {bootstrap.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Observacoes">
            <input name="notes" placeholder="Opcional" />
          </Field>
        </CompactForm>
      </SectionCard>

      <SectionCard title="Fila de receitas" subtitle="Previsto, recebido ou atrasado automaticamente">
        {finance.incomes.length === 0 ? (
          <EmptyState title="Nenhuma receita registrada" description="As proximas entradas aparecem aqui com status automatico." />
        ) : (
          <div className="stack-list">
            {finance.incomes.map((income) => (
              <article className="list-row" key={income.id}>
                <div>
                  <strong>{income.origin || income.categoryName || "Receita"}</strong>
                  <p>
                    {income.expectedDate}
                    {income.personName ? ` • ${income.personName}` : ""}
                  </p>
                </div>
                <div className="list-row__right">
                  <StatusBadge status={income.status} />
                  <strong>{asCurrency(income.amountCents, locale, currency)}</strong>
                  {!income.receivedDate ? (
                    <RowAction
                      onClick={async () => {
                        await postJson(`/api/incomes/${income.id}/receive`, { receivedDate: todayDate() });
                        onRefresh();
                      }}
                      tone="positive"
                    >
                      Receber
                    </RowAction>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function FixedExpensesPage({ finance, bootstrap, onRefresh }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const categories = bootstrap.categories.filter((item) => item.type === "expense");

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Despesas fixas" title="Recorrencias com historico preservado" description="A regra gera ocorrencias automaticamente sem duplicar o passado." />
      <SectionCard title="Nova recorrencia" subtitle="Semanal, quinzenal, mensal ou anual">
        <CompactForm
          submitLabel="Criar regra"
          onSubmit={async (event) => {
            const { form, payload } = extractForm(event);
            await postJson("/api/fixed-expenses/rules", payload);
            form.reset();
            onRefresh();
          }}
        >
          <Field label="Titulo">
            <input name="title" placeholder="Aluguel, escola, internet" required />
          </Field>
          <Field label="Valor">
            <input inputMode="decimal" name="amount" placeholder="0,00" required />
          </Field>
          <Field label="Recorrencia">
            <select defaultValue="monthly" name="recurrence">
              <option value="weekly">Semanal</option>
              <option value="biweekly">Quinzenal</option>
              <option value="monthly">Mensal</option>
              <option value="annual">Anual</option>
            </select>
          </Field>
          <Field label="Inicio">
            <input defaultValue={todayDate()} name="startDate" type="date" required />
          </Field>
          <Field label="Categoria">
            <select name="categoryId" required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pagamento">
            <select defaultValue="bank_transfer" name="paymentMethod">
              <option value="bank_transfer">Transferencia</option>
              <option value="boleto">Boleto</option>
              <option value="pix">Pix</option>
              <option value="debit">Debito</option>
            </select>
          </Field>
          <Field label="Pessoa">
            <select defaultValue="" name="personId">
              <option value="">Sem responsavel</option>
              {bootstrap.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Fim opcional">
            <input name="endDate" type="date" />
          </Field>
          <Field label="Observacoes">
            <input name="notes" placeholder="Opcional" />
          </Field>
        </CompactForm>
      </SectionCard>

      <div className="split-grid">
        <SectionCard title="Regras ativas" subtitle="Pausa ou encerre sem corromper o historico">
          {finance.fixedRules.length === 0 ? (
            <EmptyState title="Nenhuma regra ainda" description="Cadastre contas recorrentes para gerar vencimentos automaticamente." />
          ) : (
            <div className="stack-list">
              {finance.fixedRules.map((rule) => (
                <article className="finance-card" key={rule.id}>
                  <div className="finance-card__title">
                    <strong>{rule.title}</strong>
                    <StatusBadge status={rule.isPaused ? "paused" : "active"} />
                  </div>
                  <p>
                    {rule.recurrence} • {rule.categoryName}
                  </p>
                  <strong>{asCurrency(rule.amountCents, locale, currency)}</strong>
                  <small>Proximo vencimento: {rule.nextDueDate || "sem ocorrencias"}</small>
                  <div className="row-actions">
                    <RowAction
                      onClick={async () => {
                        await patchJson(`/api/fixed-expenses/rules/${rule.id}`, { isPaused: !rule.isPaused });
                        onRefresh();
                      }}
                    >
                      {rule.isPaused ? "Retomar" : "Pausar"}
                    </RowAction>
                    <RowAction
                      onClick={async () => {
                        await patchJson(`/api/fixed-expenses/rules/${rule.id}`, { close: true });
                        onRefresh();
                      }}
                      tone="danger"
                    >
                      Encerrar
                    </RowAction>
                  </div>
                </article>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Ocorrencias" subtitle="Pendentes, pagas ou atrasadas">
          {finance.fixedOccurrences.length === 0 ? (
            <EmptyState title="Nenhuma ocorrencia" description="As contas geradas aparecem aqui." />
          ) : (
            <div className="stack-list">
              {finance.fixedOccurrences.slice(0, 16).map((occurrence) => (
                <article className="list-row" key={occurrence.id}>
                  <div>
                    <strong>{occurrence.title}</strong>
                    <p>{occurrence.dueDate}</p>
                  </div>
                  <div className="list-row__right">
                    <StatusBadge status={occurrence.status} />
                    <strong>{asCurrency(occurrence.amountCents, locale, currency)}</strong>
                    {!occurrence.paidDate ? (
                      <RowAction
                        onClick={async () => {
                          await postJson(`/api/fixed-expenses/occurrences/${occurrence.id}/pay`, { paidDate: todayDate() });
                          onRefresh();
                        }}
                        tone="positive"
                      >
                        Pagar
                      </RowAction>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function VariableExpensesPage({ finance, bootstrap, onRefresh }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const categories = bootstrap.categories.filter((item) => item.type === "expense");

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Despesas variaveis" title="Saidas por categoria, pessoa e forma de pagamento" description="Pix, debito, dinheiro ou cartao com parcelamento opcional." />
      <SectionCard title="Novo gasto" subtitle="Lancamento completo conectado ao backend">
        <CompactForm
          submitLabel="Salvar gasto"
          onSubmit={async (event) => {
            const { form, payload } = extractForm(event);
            await postJson("/api/variable-expenses", {
              ...payload,
              tags: String(payload.tags ?? "")
                .split(",")
                .map((value) => value.trim())
                .filter(Boolean)
            });
            form.reset();
            onRefresh();
          }}
        >
          <Field label="Descricao">
            <input name="title" placeholder="Mercado, farmacia, uber" required />
          </Field>
          <Field label="Valor">
            <input inputMode="decimal" name="amount" placeholder="0,00" required />
          </Field>
          <Field label="Data">
            <input defaultValue={todayDate()} name="spentDate" type="date" required />
          </Field>
          <Field label="Categoria">
            <select name="categoryId" required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pagamento">
            <select defaultValue="pix" name="paymentMethod">
              <option value="pix">Pix</option>
              <option value="debit">Debito</option>
              <option value="cash">Dinheiro</option>
              <option value="bank_transfer">Transferencia</option>
              <option value="credit_card">Cartao de credito</option>
            </select>
          </Field>
          <Field label="Cartao">
            <select defaultValue="" name="creditCardId">
              <option value="">Nenhum</option>
              {bootstrap.cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Parcelas se for cartao">
            <input defaultValue="1" min="1" name="installmentCount" type="number" />
          </Field>
          <Field label="Tags">
            <input name="tags" placeholder="casa, mercado, viagem" />
          </Field>
          <Field label="Pessoa">
            <select defaultValue="" name="personId">
              <option value="">Sem responsavel</option>
              {bootstrap.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Observacoes">
            <input name="notes" placeholder="Opcional" />
          </Field>
        </CompactForm>
      </SectionCard>

      <SectionCard title="Ultimos gastos" subtitle="Consumo por categoria e forma de pagamento">
        {finance.variableExpenses.length === 0 ? (
          <EmptyState title="Sem gastos variaveis" description="Os gastos do dia a dia aparecem aqui com categoria e pagamento." />
        ) : (
          <div className="stack-list">
            {finance.variableExpenses.map((expense) => (
              <article className="list-row" key={expense.id}>
                <div>
                  <strong>{expense.title}</strong>
                  <p>
                    {expense.spentDate} • {expense.categoryName} • {expense.paymentMethod}
                  </p>
                </div>
                <div className="list-row__right">
                  {expense.creditCardId ? <Badge tone="info">cartao</Badge> : <Badge tone="neutral">caixa</Badge>}
                  <strong>{asCurrency(expense.amountCents, locale, currency)}</strong>
                </div>
              </article>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function InstallmentsPage({ finance, bootstrap, onRefresh }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const categories = bootstrap.categories.filter((item) => item.type === "expense");

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Parcelamentos" title="Planos com matematica consistente" description="Saldo restante e impacto mensal recalculados a cada pagamento." />
      <SectionCard title="Novo parcelamento" subtitle="Gera todas as parcelas automaticamente">
        <CompactForm
          submitLabel="Criar parcelamento"
          onSubmit={async (event) => {
            const { form, payload } = extractForm(event);
            await postJson("/api/installments", payload);
            form.reset();
            onRefresh();
          }}
        >
          <Field label="Titulo">
            <input name="title" placeholder="Curso, viagem, notebook" required />
          </Field>
          <Field label="Valor total">
            <input inputMode="decimal" name="totalAmount" placeholder="0,00" required />
          </Field>
          <Field label="Quantidade">
            <input defaultValue="2" min="2" name="installmentCount" type="number" required />
          </Field>
          <Field label="Primeiro vencimento">
            <input defaultValue={todayDate()} name="firstDueDate" type="date" required />
          </Field>
          <Field label="Categoria">
            <select name="categoryId" required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pessoa">
            <select defaultValue="" name="personId">
              <option value="">Sem responsavel</option>
              {bootstrap.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Observacoes">
            <input name="notes" placeholder="Opcional" />
          </Field>
        </CompactForm>
      </SectionCard>

      <SectionCard title="Planos abertos" subtitle="Impacto mensal consolidado por compra">
        {finance.installmentPlans.length === 0 ? (
          <EmptyState title="Nenhum parcelamento" description="Crie planos parcelados para acompanhar saldo restante e vencimentos." />
        ) : (
          <div className="stack-list">
            {finance.installmentPlans.map((plan) => (
              <article className="finance-card" key={plan.id}>
                <div className="finance-card__title">
                  <strong>{plan.title}</strong>
                  <Badge tone={plan.remainingBalanceCents === 0 ? "positive" : "warning"}>
                    {plan.installmentCount}x
                  </Badge>
                </div>
                <p>{plan.categoryName}</p>
                <strong>{asCurrency(plan.totalAmountCents, locale, currency)}</strong>
                <p>
                  Restante {asCurrency(plan.remainingBalanceCents, locale, currency)} • impacto atual{" "}
                  {asCurrency(plan.monthlyImpactCents, locale, currency)}
                </p>
                <ProgressBar
                  value={(plan.totalAmountCents - plan.remainingBalanceCents) / plan.totalAmountCents}
                  tone={plan.remainingBalanceCents === 0 ? "positive" : "warning"}
                />
                <div className="stack-list compact">
                  {plan.occurrences.slice(0, 6).map((occurrence) => (
                    <article className="list-row" key={occurrence.id}>
                      <div>
                        <strong>
                          Parcela {occurrence.sequenceNumber}/{plan.installmentCount}
                        </strong>
                        <p>{occurrence.dueDate}</p>
                      </div>
                      <div className="list-row__right">
                        <StatusBadge status={occurrence.status} />
                        <strong>{asCurrency(occurrence.amountCents, locale, currency)}</strong>
                        {!occurrence.paidDate ? (
                          <RowAction
                            onClick={async () => {
                              await postJson(`/api/installments/occurrences/${occurrence.id}/pay`, { paidDate: todayDate() });
                              onRefresh();
                            }}
                            tone="positive"
                          >
                            Pagar
                          </RowAction>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function CardsPage({ finance, bootstrap, onRefresh }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const expenseCategories = bootstrap.categories.filter((item) => item.type === "expense");
  const [statementMonth, setStatementMonth] = useState(currentMonth());
  const [statementsModalOpen, setStatementsModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentDraft, setPaymentDraft] = useState({
    bankAccount: "",
    paidDate: todayDate(),
    paymentType: "integral",
    amountPaid: "0,00",
    penalty: "0,00"
  });
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingEditCard, setSavingEditCard] = useState(false);
  const [editError, setEditError] = useState("");
  const [editDraft, setEditDraft] = useState({
    name: "",
    lastFour: "",
    issuer: "",
    brand: "",
    limit: "",
    closingDay: "10",
    dueDay: "17",
    autoPay: false
  });
  const monthLabels = ["Janeiro", "Fevereiro", "Marco", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const cardThemes = [
    { background: "linear-gradient(180deg, #ef143d 0%, #db0f3a 100%)", foreground: "#fff3f2" },
    { background: "linear-gradient(180deg, #8e16e8 0%, #7312cf 100%)", foreground: "#f8f0ff" },
    { background: "linear-gradient(180deg, #ff7a00 0%, #f26700 100%)", foreground: "#fff7ef" },
    { background: "linear-gradient(180deg, #0f6dff 0%, #0f59d1 100%)", foreground: "#eef5ff" }
  ];
  const selectedCardId = searchParams.get("cardId") ?? "";
  const detailSource = searchParams.get("source") ?? "";
  const selectedCard = finance.cards.find((card) => card.id === selectedCardId) ?? null;
  const selectedCardIndex = selectedCard ? Math.max(finance.cards.findIndex((card) => card.id === selectedCard.id), 0) : 0;
  const selectedCardBankOption = selectedCard
    ? findCatalogOption(BANK_INSTITUTION_OPTIONS, selectedCard.issuer, selectedCard.name)
    : null;
  const selectedCardBrandOption = selectedCard ? findCatalogOption(CREDIT_CARD_BRAND_OPTIONS, selectedCard.brand) : null;
  const selectedCardTheme = cardThemes[selectedCardIndex % cardThemes.length];
  const selectedCardBankDetailTheme = selectedCardBankOption
    ? CARD_DETAIL_THEME_BY_BANK[selectedCardBankOption.value as keyof typeof CARD_DETAIL_THEME_BY_BANK] ?? null
    : null;
  const selectedCardBankDetailLogoUrl = selectedCardBankOption
    ? CARD_DETAIL_LOGO_BY_BANK[selectedCardBankOption.value as keyof typeof CARD_DETAIL_LOGO_BY_BANK] ?? selectedCardBankOption.logoUrl
    : "";
  const selectedCardBankDetailOption = selectedCardBankOption
    ? { ...selectedCardBankOption, logoUrl: selectedCardBankDetailLogoUrl || selectedCardBankOption.logoUrl }
    : null;
  const isCompactDetailLogoBank = selectedCardBankOption?.value === "nubank" || selectedCardBankOption?.value === "banco-do-brasil";
  const selectedCardVisualTheme = selectedCardBankOption
    ? {
        background: selectedCardBankDetailTheme?.background ?? selectedCardBankOption.background,
        foreground: selectedCardBankDetailTheme?.foreground ?? "#ffffff"
      }
    : { background: selectedCardTheme.background, foreground: selectedCardTheme.foreground };
  const selectedCardFinalDigits = selectedCard ? resolveCardFinalDigits(selectedCard) : "";
  const selectedCardMark = selectedCard
    ? (
        selectedCardBankOption?.mark ||
        selectedCardBrandOption?.mark ||
        (selectedCard.issuer || selectedCard.brand || selectedCard.name || "CC").replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() ||
        "CC"
      )
    : "CC";
  const hasPendingStatement = Boolean(selectedCard?.nextStatementDueDate && selectedCard?.nextStatementAmountCents > 0);

  useEffect(() => {
    if (!selectedCardId || selectedCard) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("cardId");
    nextParams.delete("source");
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, selectedCard, selectedCardId, setSearchParams]);

  const openCardDetails = (cardId) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("cardId", cardId);
    nextParams.delete("source");
    setSearchParams(nextParams);
  };

  const closeCardDetails = () => {
    if (detailSource === "planejamento") {
      navigate("/planejamento");
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("cardId");
    nextParams.delete("source");
    setSearchParams(nextParams);
  };

  const monthlyInstallments = useMemo(() => {
    if (!selectedCard) {
      return [];
    }

    return [...selectedCard.installments]
      .filter((installment) => installment.dueDate.slice(0, 7) === statementMonth)
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
  }, [selectedCard, statementMonth]);

  const statementEntries = useMemo(() => {
    if (!selectedCard) {
      return [];
    }

    const purchaseMap = new Map(selectedCard.purchases.map((purchase) => [purchase.id, purchase]));

    return monthlyInstallments.map((installment) => {
      const purchase = purchaseMap.get(installment.purchaseId);

      return {
        id: installment.id,
        title: purchase?.title || `Parcela ${installment.sequenceNumber}`,
        amountCents: installment.amountCents,
        dueDate: installment.dueDate,
        paidAt: installment.paidAt
      };
    });
  }, [monthlyInstallments, selectedCard]);

  const statementRowsByYear = useMemo(() => {
    if (!selectedCard) {
      return [];
    }

    const year = statementMonth.slice(0, 4);

    return monthLabels.map((label, monthIndex) => {
      const monthKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
      const installments = selectedCard.installments.filter(
        (installment) => (installment.statementMonth || installment.dueDate.slice(0, 7)) === monthKey
      );
      const amountCents = installments.reduce((sum, installment) => sum + installment.amountCents, 0);
      const pending = installments.some((installment) => !installment.paidAt);

      return {
        id: monthKey,
        label,
        amountCents,
        pending
      };
    });
  }, [monthLabels, selectedCard, statementMonth]);

  const monthlyAmountCents = statementEntries.reduce((sum, item) => sum + item.amountCents, 0);
  const limitRemainingCents = selectedCard ? Math.max(selectedCard.limitCents - monthlyAmountCents, 0) : 0;
  const parseMoneyToCents = (value) => {
    const normalized = Number(String(value ?? "").replace(/\./g, "").replace(",", "."));
    return Number.isFinite(normalized) ? Math.max(0, Math.round(normalized * 100)) : 0;
  };
  const paymentPenaltyCents = parseMoneyToCents(paymentDraft.penalty);
  const paymentInvoiceCents = selectedCard?.nextStatementAmountCents ?? 0;
  const paymentAmountCents = paymentDraft.paymentType === "parcial" ? parseMoneyToCents(paymentDraft.amountPaid) : paymentInvoiceCents;
  const paymentTotalCents = paymentAmountCents + paymentPenaltyCents;

  const openEditModal = () => {
    if (!selectedCard) {
      return;
    }

    const editBankOption = findCatalogOption(BANK_INSTITUTION_OPTIONS, selectedCard.issuer, selectedCard.name);
    const editBrandOption = findCatalogOption(CREDIT_CARD_BRAND_OPTIONS, selectedCard.brand);

    setEditDraft({
      name: selectedCard.name || "",
      lastFour: selectedCard.lastFour || selectedCardFinalDigits || "",
      issuer: editBankOption?.label || selectedCard.issuer || "",
      brand: editBrandOption?.label || selectedCard.brand || "",
      limit: ((selectedCard.limitCents ?? 0) / 100).toFixed(2).replace(".", ","),
      closingDay: String(selectedCard.closingDay ?? 10),
      dueDay: String(selectedCard.dueDay ?? 17),
      autoPay: false
    });
    setEditError("");
    setEditModalOpen(true);
  };

  const saveCardEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedCard) {
      return;
    }

    try {
      setSavingEditCard(true);
      setEditError("");
      await patchJson(`/api/cards/${selectedCard.id}`, {
        name: editDraft.name,
        lastFour: editDraft.lastFour,
        issuer: editDraft.issuer,
        brand: editDraft.brand,
        limit: editDraft.limit,
        closingDay: Number(editDraft.closingDay),
        dueDay: Number(editDraft.dueDay)
      });
      setEditModalOpen(false);
      await onRefresh();
    } catch (error) {
      setEditError(error instanceof ApiError ? error.message : "Nao foi possivel atualizar o cartao.");
    } finally {
      setSavingEditCard(false);
    }
  };

  const deleteCardAndClose = async () => {
    if (!selectedCard) {
      return;
    }

    const confirmed = window.confirm("Deseja excluir este cartao?");
    if (!confirmed) {
      return;
    }

    try {
      setSavingEditCard(true);
      setEditError("");
      await deleteJson(`/api/cards/${selectedCard.id}`);
      setEditModalOpen(false);
      closeCardDetails();
      await onRefresh();
    } catch (error) {
      setEditError(error instanceof ApiError ? error.message : "Nao foi possivel excluir o cartao.");
    } finally {
      setSavingEditCard(false);
    }
  };

  const openPaymentModal = () => {
    if (!selectedCard || !hasPendingStatement) {
      return;
    }

    setPaymentDraft({
      bankAccount: "",
      paidDate: todayDate(),
      paymentType: "integral",
      amountPaid: ((selectedCard.nextStatementAmountCents ?? 0) / 100).toFixed(2).replace(".", ","),
      penalty: "0,00"
    });
    setPaymentError("");
    setPaymentModalOpen(true);
  };

  const handlePendingStatementAction = () => {
    if (hasPendingStatement) {
      openPaymentModal();
      return;
    }

    setStatementsModalOpen(true);
  };

  const saveStatementPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedCard || !selectedCard.nextStatementDueDate) {
      return;
    }

    try {
      setSavingPayment(true);
      setPaymentError("");
      await postJson(`/api/cards/${selectedCard.id}/pay-statement`, {
        dueDate: selectedCard.nextStatementDueDate,
        paidDate: paymentDraft.paidDate,
        amountPaid: paymentDraft.paymentType === "parcial" ? paymentDraft.amountPaid : undefined
      });
      setPaymentModalOpen(false);
      await onRefresh();
    } catch (error) {
      setPaymentError(error instanceof ApiError ? error.message : "Nao foi possivel registrar o pagamento da fatura.");
    } finally {
      setSavingPayment(false);
    }
  };

  if (selectedCard) {
    return (
      <div className="page-stack cards-detail-page">
        <section className="cards-detail-head">
          <div className="cards-detail-head__title">
            <button className="cards-detail-head__back" onClick={closeCardDetails} type="button">
              <AppIcon name="arrow-left" />
            </button>
            <h1>Cartões - {selectedCard.name}</h1>
          </div>
          <div className="cards-detail-head__actions">
            <button className="cards-detail-head__icon" onClick={() => setStatementsModalOpen(true)} type="button">
              <AppIcon name="list" />
            </button>
            <button className="cards-detail-head__edit" onClick={openEditModal} type="button">
              Editar
            </button>
          </div>
        </section>

        <section className="cards-detail-layout">
          <div className="cards-detail-layout__left">
            <article className="cards-detail-panel">
              <div
                className={classNames("cards-detail-card", isCompactDetailLogoBank && "cards-detail-card-logo-compact")}
                style={{ background: selectedCardVisualTheme.background, color: selectedCardVisualTheme.foreground }}
              >
                <div className="cards-detail-card__top">
                  <div className="cards-detail-card__logo">
                    <PlanningLogoBadge
                      fallback={selectedCardMark}
                      large
                      option={selectedCardBankDetailOption || selectedCardBrandOption}
                      variant="watermark"
                    />
                  </div>
                  <div className="cards-detail-card__brand">
                    <PlanningLogoBadge fallback={(selectedCardBrandOption?.mark || selectedCard.brand || "CC").slice(0, 3)} option={selectedCardBrandOption} variant="watermark" />
                  </div>
                </div>
                <span aria-hidden="true" className="cards-detail-card__chip" />
                <div className="cards-detail-card__bottom">
                  <p>{selectedCard.name}</p>
                </div>
              </div>

              <div className="cards-detail-meta">
                <p>
                  Final {selectedCardFinalDigits} - {selectedCardBrandOption?.label || selectedCard.brand || "MasterCard"}
                </p>
                <strong>{selectedCardBankOption?.label || selectedCard.issuer || selectedCard.name}</strong>
              </div>

              <div className="cards-detail-limit">
                <div className="cards-detail-limit__row">
                  <strong>Limite: {asCurrency(selectedCard.limitCents, locale, currency)}</strong>
                  <button
                    className={classNames("cards-detail-limit__status", "cards-detail-limit__status-button")}
                    onClick={handlePendingStatementAction}
                    type="button"
                  >
                    <span
                      className={classNames(
                        "cards-detail-limit__status-flag",
                        hasPendingStatement && "cards-detail-limit__status-flag-active"
                      )}
                    />
                    <span>{hasPendingStatement ? "Fatura Pendente" : "Sem fatura"}</span>
                  </button>
                </div>
                <div className="cards-detail-limit__chip">
                  <AppIcon name="calendar" />
                  Fechamento: {selectedCard.closingDay}
                </div>
                <div className="cards-detail-limit__chip">
                  <AppIcon name="calendar" />
                  Vencimento: {selectedCard.dueDay}
                </div>
              </div>
            </article>

            <article className="cards-detail-panel cards-detail-summary">
              <h2>Resumo</h2>
              <div className="cards-detail-summary__box">
                <span>Valor Mensal</span>
                <strong>{asCurrency(monthlyAmountCents, locale, currency)}</strong>
                <small>Somatorio das despesas lancadas</small>
              </div>
              <div className="cards-detail-summary__box">
                <span>Limite Restante</span>
                <strong>{asCurrency(limitRemainingCents, locale, currency)}</strong>
                <small>Subtracao das despesas lancadas</small>
              </div>
            </article>
          </div>

          <article className="cards-detail-panel cards-detail-extract">
            <div className="cards-detail-extract__head">
              <h2>Extrato</h2>
              <label className="cards-detail-extract__month">
                <span>{formatMonthChip(statementMonth)}</span>
                <i aria-hidden="true">▾</i>
                <input className="planning-page__month-native" onChange={(event) => setStatementMonth(event.target.value)} type="month" value={statementMonth} />
              </label>
            </div>

            {statementEntries.length === 0 ? (
              <div className="cards-detail-extract__empty">
                <span>☺</span>
                <p>Nenhum lancamento neste mes.</p>
              </div>
            ) : (
              <div className="cards-detail-extract__list">
                {statementEntries.map((entry) => (
                  <article className="cards-detail-entry" key={entry.id}>
                    <span className="cards-detail-entry__icon">
                      <AppIcon name="card" />
                    </span>
                    <div className="cards-detail-entry__content">
                      <strong>{entry.title}</strong>
                      <p>{asCurrency(entry.amountCents, locale, currency)}</p>
                    </div>
                    <time>{new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${entry.dueDate}T12:00:00`))}</time>
                  </article>
                ))}
              </div>
            )}
          </article>
        </section>

        {statementsModalOpen ? (
          <div className="cards-modal-root" role="dialog">
            <div className="cards-modal cards-modal-statements">
              <div className="cards-modal__head">
                <h2>Faturas do cartao - {selectedCard.name}</h2>
                <button className="cards-modal__close" onClick={() => setStatementsModalOpen(false)} type="button">
                  <AppIcon name="close" />
                </button>
              </div>
              <p>Veja as faturas do cartao {selectedCard.name} e os seus respectivos pagamentos ao longo do ano.</p>
              <div className="cards-statements-list">
                {statementRowsByYear.map((row) => (
                  <article className="cards-statements-list__row" key={row.id}>
                    <span>{row.label}</span>
                    <div>
                      {row.pending && row.amountCents > 0 ? <small>Pendente Pagamento</small> : null}
                      <strong>{asCurrency(row.amountCents, locale, currency)}</strong>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {paymentModalOpen ? (
          <div className="cards-modal-root" role="dialog">
            <form className="cards-modal cards-modal-payment" onSubmit={saveStatementPayment}>
              <div className="cards-modal__head">
                <h2>Pagamento de Fatura</h2>
                <button className="cards-modal__close" onClick={() => setPaymentModalOpen(false)} type="button">
                  <AppIcon name="close" />
                </button>
              </div>

              <div className="cards-payment-grid">
                <label className="cards-payment-field">
                  <span>Conta Bancaria</span>
                  <select
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, bankAccount: event.target.value }))}
                    value={paymentDraft.bankAccount}
                  >
                    <option value="">Selecione</option>
                    <option value="principal">Conta principal</option>
                  </select>
                </label>

                <label className="cards-payment-field">
                  <span>Data de Pagamento</span>
                  <input
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, paidDate: event.target.value }))}
                    type="date"
                    value={paymentDraft.paidDate}
                  />
                </label>

                <label className="cards-payment-field">
                  <span>Pagamento</span>
                  <select
                    onChange={(event) =>
                      setPaymentDraft((current) => ({
                        ...current,
                        paymentType: event.target.value,
                        amountPaid:
                          event.target.value === "integral"
                            ? (paymentInvoiceCents / 100).toFixed(2).replace(".", ",")
                            : current.amountPaid
                      }))
                    }
                    value={paymentDraft.paymentType}
                  >
                    <option value="integral">Integral</option>
                    <option value="parcial">Parcial</option>
                  </select>
                </label>

                <label className="cards-payment-field">
                  <span>Valor pago</span>
                  <input
                    disabled={paymentDraft.paymentType !== "parcial"}
                    inputMode="decimal"
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, amountPaid: event.target.value }))}
                    placeholder="0,00"
                    type="text"
                    value={paymentDraft.amountPaid}
                  />
                </label>

                <label className="cards-payment-field">
                  <span>Valor da fatura</span>
                  <input readOnly type="text" value={asCurrency(paymentInvoiceCents, locale, currency)} />
                </label>

                <label className="cards-payment-field">
                  <span>Multa (opcional)</span>
                  <input
                    inputMode="decimal"
                    onChange={(event) => setPaymentDraft((current) => ({ ...current, penalty: event.target.value }))}
                    placeholder="0,00"
                    type="text"
                    value={paymentDraft.penalty}
                  />
                </label>

                <label className="cards-payment-field">
                  <span>Valor Total</span>
                  <input readOnly type="text" value={asCurrency(paymentTotalCents, locale, currency)} />
                </label>
              </div>

              {paymentError ? <p className="cards-edit-error">{paymentError}</p> : null}

              <div className="cards-edit-actions">
                <button onClick={() => setPaymentModalOpen(false)} type="button">
                  Cancelar
                </button>
                <button disabled={savingPayment} type="submit">
                  {savingPayment ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {editModalOpen ? (
          <div className="cards-modal-root" role="dialog">
            <form className="cards-modal cards-modal-edit" onSubmit={saveCardEdit}>
              <div className="cards-modal__head">
                <h2>Editar Cartão de Crédito</h2>
                <button
                  className="cards-modal__trash"
                  disabled={savingEditCard}
                  onClick={deleteCardAndClose}
                  title="Excluir cartao"
                  type="button"
                >
                  <AppIcon name="trash" />
                </button>
              </div>

              <div className="cards-edit-grid">
                <label className="cards-edit-field cards-edit-field--alias">
                  <span>Apelido</span>
                  <input
                    onChange={(event) => setEditDraft((current) => ({ ...current, name: event.target.value }))}
                    required
                    type="text"
                    value={editDraft.name}
                  />
                </label>
                <label className="cards-edit-field cards-edit-field--last-four">
                  <span>Final (4 dígitos)</span>
                  <input
                    inputMode="numeric"
                    maxLength={4}
                    onChange={(event) =>
                      setEditDraft((current) => ({ ...current, lastFour: event.target.value.replace(/\D/g, "").slice(-4) }))
                    }
                    placeholder="1234"
                    type="text"
                    value={editDraft.lastFour}
                  />
                </label>
                <label className="cards-edit-field cards-edit-field--half">
                  <span>Banco</span>
                  <select
                    onChange={(event) => setEditDraft((current) => ({ ...current, issuer: event.target.value }))}
                    value={editDraft.issuer}
                  >
                    <option value="">Selecione</option>
                    {editDraft.issuer &&
                    !BANK_INSTITUTION_OPTIONS.some((option) => option.label === editDraft.issuer || option.value === normalizeSearchText(editDraft.issuer)) ? (
                      <option value={editDraft.issuer}>{editDraft.issuer}</option>
                    ) : null}
                    {BANK_INSTITUTION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.label}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="cards-edit-field cards-edit-field--half">
                  <span>Bandeira</span>
                  <select
                    onChange={(event) => setEditDraft((current) => ({ ...current, brand: event.target.value }))}
                    value={editDraft.brand}
                  >
                    <option value="">Selecione</option>
                    {editDraft.brand &&
                    !CREDIT_CARD_BRAND_OPTIONS.some((option) => option.label === editDraft.brand || option.value === normalizeSearchText(editDraft.brand)) ? (
                      <option value={editDraft.brand}>{editDraft.brand}</option>
                    ) : null}
                    {CREDIT_CARD_BRAND_OPTIONS.map((option) => (
                      <option key={option.value} value={option.label}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="cards-edit-field cards-edit-field--third">
                  <span>Limite</span>
                  <input
                    inputMode="decimal"
                    onChange={(event) => setEditDraft((current) => ({ ...current, limit: event.target.value }))}
                    type="text"
                    value={editDraft.limit}
                  />
                </label>
                <label className="cards-edit-field cards-edit-field--third">
                  <span>Fechamento</span>
                  <input
                    max="28"
                    min="1"
                    onChange={(event) => setEditDraft((current) => ({ ...current, closingDay: event.target.value }))}
                    type="number"
                    value={editDraft.closingDay}
                  />
                </label>
                <label className="cards-edit-field cards-edit-field--third">
                  <span>Vencimento</span>
                  <input
                    max="28"
                    min="1"
                    onChange={(event) => setEditDraft((current) => ({ ...current, dueDay: event.target.value }))}
                    type="number"
                    value={editDraft.dueDay}
                  />
                </label>
              </div>

              <label className="cards-edit-toggle">
                <input
                  checked={editDraft.autoPay}
                  onChange={(event) => setEditDraft((current) => ({ ...current, autoPay: event.target.checked }))}
                  type="checkbox"
                />
                <span className="cards-edit-toggle__switch" />
                <span>Fatura paga em débito automático</span>
              </label>

              {editError ? <p className="cards-edit-error">{editError}</p> : null}

              <div className="cards-edit-actions">
                <button onClick={() => setEditModalOpen(false)} type="button">
                  Cancelar
                </button>
                <button disabled={savingEditCard} type="submit">
                  {savingEditCard ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Cartões"
        title="Gastos por Cartão de Crédito"
        description="Acompanhe limite, fechamento, vencimento e o peso de cada fatura em um painel único."
      />

      <section className="credit-showcase">
        {finance.cards.length === 0 ? (
          <EmptyState title="Nenhum cartão cadastrado" description="Cadastre os cartões para visualizar o portfólio nesse formato." />
        ) : (
          <div className="credit-card-grid">
            {finance.cards.map((card, index) => {
              const theme = cardThemes[index % cardThemes.length];
              const finalDigits = resolveCardFinalDigits(card);

              return (
                <article className="credit-card-showcase credit-card-showcase-clickable" key={card.id} onClick={() => openCardDetails(card.id)}>
                  <div className="credit-card-showcase__visual" style={{ background: theme.background, color: theme.foreground }}>
                    <span className="credit-card-showcase__visual-icon">
                      <AppIcon name="card" />
                    </span>
                    <div>
                      <strong>{card.issuer || card.brand || "Crédito"}</strong>
                      <p>{card.name}</p>
                    </div>
                  </div>

                  <div className="credit-card-showcase__body">
                    <div className="credit-card-showcase__body-head">
                      <div>
                        <strong>{card.name}</strong>
                        <p>
                          Final {finalDigits} • {card.brand || "MasterCard"}
                        </p>
                      </div>
                      <Badge tone={card.availableLimitCents / Math.max(card.limitCents, 1) < 0.2 ? "danger" : "info"}>
                        {asCurrency(card.availableLimitCents, locale, currency)} livre
                      </Badge>
                    </div>

                    <div className="credit-card-showcase__metric">
                      <span>Limite:</span>
                      <strong>{asCurrency(card.limitCents, locale, currency)}</strong>
                    </div>

                    <ProgressBar
                      tone={card.currentSpendCents / Math.max(card.limitCents, 1) > 0.85 ? "danger" : "info"}
                      value={card.currentSpendCents / Math.max(card.limitCents, 1)}
                    />

                    <div className="credit-card-showcase__chips">
                      <span>Fechamento: {card.closingDay}</span>
                      <span>Vencimento: {card.dueDay}</span>
                    </div>

                    <div className="credit-card-showcase__statement">
                      <span>Fatura atual</span>
                      <strong>
                        {card.nextStatementAmountCents
                          ? asCurrency(card.nextStatementAmountCents, locale, currency)
                          : "Sem fatura em aberto"}
                      </strong>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="split-grid">
        <SectionCard title="Novo cartao" subtitle="Limite, fechamento e vencimento">
          <CompactForm
            submitLabel="Cadastrar cartao"
            onSubmit={async (event) => {
              const { form, payload } = extractForm(event);
              await postJson("/api/cards", payload);
              form.reset();
              onRefresh();
            }}
          >
            <Field label="Nome">
              <input name="name" placeholder="Visa Gold, Nubank, Itau" required />
            </Field>
            <Field label="Final (4 digitos)">
              <input inputMode="numeric" maxLength={4} name="lastFour" placeholder="1234" />
            </Field>
            <Field label="Emissor">
              <input name="issuer" placeholder="Banco ou fintech" />
            </Field>
            <Field label="Bandeira">
              <input name="brand" placeholder="Visa, Mastercard..." />
            </Field>
            <Field label="Limite">
              <input inputMode="decimal" name="limit" placeholder="0,00" required />
            </Field>
            <Field label="Fechamento">
              <input defaultValue="10" max="28" min="1" name="closingDay" type="number" required />
            </Field>
            <Field label="Vencimento">
              <input defaultValue="17" max="28" min="1" name="dueDay" type="number" required />
            </Field>
          </CompactForm>
        </SectionCard>

        <SectionCard title="Nova compra no cartao" subtitle="Gera as parcelas futuras e impacta limite na hora">
          <CompactForm
            submitLabel="Salvar compra"
            onSubmit={async (event) => {
              const { form, payload } = extractForm(event);
              await postJson("/api/cards/purchases", payload);
              form.reset();
              onRefresh();
            }}
          >
            <Field label="Cartao">
              <select name="cardId" required>
                {bootstrap.cards.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Descricao">
              <input name="title" placeholder="Passagem, mercado, celular" required />
            </Field>
            <Field label="Loja">
              <input name="merchant" placeholder="Opcional" />
            </Field>
            <Field label="Valor">
              <input inputMode="decimal" name="totalAmount" placeholder="0,00" required />
            </Field>
            <Field label="Parcelas">
              <input defaultValue="1" min="1" name="installmentCount" type="number" required />
            </Field>
            <Field label="Data da compra">
              <input defaultValue={todayDate()} name="purchaseDate" type="date" required />
            </Field>
            <Field label="Categoria">
              <select defaultValue="" name="categoryId">
                <option value="">Sem categoria</option>
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Pessoa">
              <select defaultValue="" name="personId">
                <option value="">Sem responsavel</option>
                {bootstrap.people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Observacoes">
              <input name="notes" placeholder="Opcional" />
            </Field>
          </CompactForm>
        </SectionCard>
      </div>

      <SectionCard title="Compras e proximas faturas" subtitle="Resumo rapido do que esta aberto em cada cartao">
        {finance.cards.length === 0 ? (
          <EmptyState title="Nenhum cartao cadastrado" description="Cadastre cartoes para controlar limite, compras e faturas." />
        ) : (
          <div className="stack-list">
            {finance.cards.map((card) => (
              <article className="finance-card" key={card.id}>
                <div className="finance-card__title">
                  <strong>{card.name}</strong>
                  <Badge tone={card.availableLimitCents / card.limitCents < 0.2 ? "danger" : "info"}>
                    {asCurrency(card.availableLimitCents, locale, currency)} livre
                  </Badge>
                </div>
                <p>
                  Gasto atual {asCurrency(card.currentSpendCents, locale, currency)} • fechamento dia {card.closingDay} • vence dia{" "}
                  {card.dueDay}
                </p>
                <ProgressBar value={card.currentSpendCents / card.limitCents} tone={card.currentSpendCents / card.limitCents > 0.85 ? "danger" : "info"} />
                <div className="row-actions">
                  <span>
                    Proxima fatura {card.nextStatementDueDate || "sem fatura"}{" "}
                    {card.nextStatementAmountCents ? `• ${asCurrency(card.nextStatementAmountCents, locale, currency)}` : ""}
                  </span>
                  {card.nextStatementDueDate && card.nextStatementAmountCents > 0 ? (
                    <RowAction
                      onClick={async () => {
                        await postJson(`/api/cards/${card.id}/pay-statement`, { dueDate: card.nextStatementDueDate, paidDate: todayDate() });
                        onRefresh();
                      }}
                      tone="positive"
                    >
                      Pagar fatura
                    </RowAction>
                  ) : null}
                </div>
                <div className="stack-list compact">
                  {card.purchases.slice(0, 4).map((purchase) => (
                    <article className="list-row" key={purchase.id}>
                      <div>
                        <strong>{purchase.title}</strong>
                        <p>
                          {purchase.purchaseDate} • {purchase.installmentCount}x
                        </p>
                      </div>
                      <div className="list-row__right">
                        <Badge tone="warning">
                          restante {asCurrency(purchase.remainingAmountCents, locale, currency)}
                        </Badge>
                      </div>
                    </article>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function DebtsPage({ finance, bootstrap, onRefresh }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Dividas" title="Saldo, prioridade e amortizacao parcial" description="O saldo cai imediatamente a cada pagamento registrado." />
      <SectionCard title="Nova divida" subtitle="Credor, saldo atual, juros e prioridade">
        <CompactForm
          submitLabel="Salvar divida"
          onSubmit={async (event) => {
            const { form, payload } = extractForm(event);
            await postJson("/api/debts", payload);
            form.reset();
            onRefresh();
          }}
        >
          <Field label="Credor">
            <input name="creditor" placeholder="Banco, pessoa, loja" required />
          </Field>
          <Field label="Valor original">
            <input inputMode="decimal" name="originalAmount" placeholder="0,00" required />
          </Field>
          <Field label="Saldo atual">
            <input inputMode="decimal" name="currentBalance" placeholder="0,00" />
          </Field>
          <Field label="Juros % ao mes">
            <input defaultValue="0" inputMode="decimal" name="interestRate" />
          </Field>
          <Field label="Vencimento">
            <input defaultValue={todayDate()} name="dueDate" type="date" required />
          </Field>
          <Field label="Prioridade">
            <select defaultValue="medium" name="priority">
              <option value="low">Baixa</option>
              <option value="medium">Media</option>
              <option value="high">Alta</option>
              <option value="critical">Critica</option>
            </select>
          </Field>
          <Field label="Pessoa">
            <select defaultValue="" name="personId">
              <option value="">Sem responsavel</option>
              {bootstrap.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Observacoes">
            <input name="notes" placeholder="Opcional" />
          </Field>
        </CompactForm>
      </SectionCard>

      <SectionCard title="Mapa de dividas" subtitle="Prioridade, vencimento e historico de pagamentos">
        {finance.debts.length === 0 ? (
          <EmptyState title="Nenhuma divida cadastrada" description="Adicione compromissos em aberto para acompanhar saldo e risco." />
        ) : (
          <div className="stack-list">
            {finance.debts.map((debt) => (
              <article className="finance-card" key={debt.id}>
                <div className="finance-card__title">
                  <strong>{debt.creditor}</strong>
                  <StatusBadge status={debt.status} />
                </div>
                <p>
                  Saldo {asCurrency(debt.currentBalanceCents, locale, currency)} de{" "}
                  {asCurrency(debt.originalAmountCents, locale, currency)} • prioridade {debt.priority}
                </p>
                <small>Vence em {debt.dueDate}</small>
                <form
                  className="inline-action-form"
                  onSubmit={async (event) => {
                    const { form, payload } = extractForm(event);
                    await postJson(`/api/debts/${debt.id}/payments`, payload);
                    form.reset();
                    onRefresh();
                  }}
                >
                  <input inputMode="decimal" name="amount" placeholder="Valor pago" required />
                  <input defaultValue={todayDate()} name="paidDate" type="date" />
                  <button className="ghost-button ghost-positive" type="submit">
                    Amortizar
                  </button>
                </form>
                <div className="stack-list compact">
                  {debt.payments.slice(0, 4).map((payment) => (
                    <article className="list-row" key={payment.id}>
                      <div>
                        <strong>Pagamento</strong>
                        <p>{payment.paidDate}</p>
                      </div>
                      <strong>{asCurrency(payment.amountCents, locale, currency)}</strong>
                    </article>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function GoalsPage({ finance, onRefresh, bootstrap }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const [chartYear, setChartYear] = useState(currentYear());
  const [hoveredGoalMonth, setHoveredGoalMonth] = useState("");
  const [goalTooltipPosition, setGoalTooltipPosition] = useState({ x: 24, y: 48 });
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [goalHistoryModalDraft, setGoalHistoryModalDraft] = useState(null);
  const [goalHistoryModalSaving, setGoalHistoryModalSaving] = useState(false);
  const [goalHistoryModalError, setGoalHistoryModalError] = useState("");
  const [goalHistoryBankMenuOpen, setGoalHistoryBankMenuOpen] = useState(false);
  const [goalBankAccountModalOpen, setGoalBankAccountModalOpen] = useState(false);
  const [goalBankAccountDraftBusy, setGoalBankAccountDraftBusy] = useState(false);
  const [goalBankAccountDraftError, setGoalBankAccountDraftError] = useState("");
  const [goalBankAccountDraft, setGoalBankAccountDraft] = useState({
    agency: "",
    accountNumber: "",
    bankCode: "",
    initialBalance: "",
    initialBalanceDate: todayDate()
  });
  const goals = finance.goals ?? [];
  const selectedGoalId = searchParams.get("goalId");
  const selectedGoal = goals.find((goal) => goal.id === selectedGoalId) ?? goals[0] ?? null;

  useEffect(() => {
    if (!selectedGoal) {
      return;
    }

    if (selectedGoalId !== selectedGoal.id) {
      const next = new URLSearchParams(searchParams);
      next.set("goalId", selectedGoal.id);
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, selectedGoal, selectedGoalId, setSearchParams]);

  const contributionRows = useMemo(() => {
    if (!selectedGoal) {
      return [];
    }

    return [...selectedGoal.contributions]
      .sort((left, right) => String(right.contributedDate).localeCompare(String(left.contributedDate)))
      .map((contribution) => {
        const { title, details } = parseContributionQuickNotes(contribution.notes, "Deposito");
        return {
          ...contribution,
          title,
          details
        };
      });
  }, [selectedGoal]);

  const goalBankAccountOptions = useMemo(() => {
    const options = [];
    const seen = new Set();
    const append = (value) => {
      const normalized = String(value ?? "").trim();
      if (!normalized || seen.has(normalized)) {
        return;
      }
      seen.add(normalized);
      options.push({ value: normalized, label: normalized });
    };

    for (const account of finance.bankAccounts ?? []) {
      append(account.bankName);
    }

    for (const income of finance.incomes ?? []) {
      append(income.bankAccountLabel);
    }

    return options;
  }, [finance.bankAccounts, finance.incomes]);

  const chartRows = useMemo(() => {
    const rows = Array.from({ length: 12 }, (_, index) => ({
      label: ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"][index],
      amountCents: 0
    }));

    if (!selectedGoal) {
      return rows;
    }

    for (const contribution of selectedGoal.contributions) {
      if (!String(contribution.contributedDate).startsWith(`${chartYear}-`)) {
        continue;
      }

      const monthIndex = Number(String(contribution.contributedDate).slice(5, 7)) - 1;
      if (rows[monthIndex]) {
        rows[monthIndex].amountCents += contribution.amountCents;
      }
    }

    return rows;
  }, [chartYear, selectedGoal]);

  const chartMax = Math.max(1, ...chartRows.map((row) => row.amountCents));
  const hoveredGoalChartRow = chartRows.find((row) => row.label === hoveredGoalMonth) ?? null;
  const goalCover = selectedGoal ? resolveGoalCover(selectedGoal) : "";
  const goalTimeframe = selectedGoal ? resolveGoalTimeframe(selectedGoal) : "short";
  const goalStatus = selectedGoal ? resolveGoalStatus(selectedGoal) : "not_started";
  const timeframeLabel = GOAL_TIMEFRAME_OPTIONS.find((item) => item.key === goalTimeframe)?.label ?? "Curto Prazo";
  const statusLabel = GOAL_STATUS_OPTIONS.find((item) => item.key === goalStatus)?.label ?? "Nao Iniciado";

  useEffect(() => {
    if (!goalHistoryModalDraft) {
      return;
    }

    if (contributionRows.some((entry) => entry.id === goalHistoryModalDraft.id)) {
      return;
    }

    setGoalHistoryModalDraft(null);
    setGoalHistoryModalSaving(false);
    setGoalHistoryModalError("");
  }, [contributionRows, goalHistoryModalDraft]);

  const closeGoalHistoryModal = () => {
    setGoalHistoryModalDraft(null);
    setGoalHistoryModalSaving(false);
    setGoalHistoryModalError("");
    setGoalHistoryBankMenuOpen(false);
    setGoalBankAccountModalOpen(false);
    setGoalBankAccountDraftBusy(false);
    setGoalBankAccountDraftError("");
    setGoalBankAccountDraft({
      agency: "",
      accountNumber: "",
      bankCode: "",
      initialBalance: "",
      initialBalanceDate: todayDate()
    });
  };

  const patchGoalContributionWithFallback = async (goalId, contributionId, payload) => {
    try {
      await patchJson(`/api/goals/${goalId}/contributions/${contributionId}`, payload);
      return;
    } catch (error) {
      if (error instanceof ApiError && error.status !== 404 && error.status !== 405) {
        throw error;
      }
    }

    await postJson(`/api/goals/${goalId}/contributions/${contributionId}/update`, payload);
  };

  const openGoalHistoryModal = (entry) => {
    if (!selectedGoal) {
      return;
    }

    setGoalHistoryModalSaving(false);
    setGoalHistoryModalError("");
    setGoalHistoryBankMenuOpen(false);
    setGoalHistoryModalDraft({
      id: entry.id,
      goalId: selectedGoal.id,
      title: entry.title,
      amount: asCurrency(entry.amountCents, locale, currency),
      date: entry.contributedDate,
      bankAccountLabel: String(entry.bankAccountLabel ?? "").trim(),
      notes: entry.details || "",
      initialTitle: entry.title,
      initialAmountCents: entry.amountCents,
      initialDate: entry.contributedDate,
      initialBankAccountLabel: String(entry.bankAccountLabel ?? "").trim(),
      initialNotes: entry.details || ""
    });
  };

  const openGoalBankAccountModal = () => {
    setGoalBankAccountDraftError("");
    setGoalBankAccountModalOpen(true);
  };

  const closeGoalBankAccountModal = () => {
    setGoalBankAccountModalOpen(false);
    setGoalBankAccountDraftBusy(false);
    setGoalBankAccountDraftError("");
    setGoalBankAccountDraft({
      agency: "",
      accountNumber: "",
      bankCode: "",
      initialBalance: "",
      initialBalanceDate: todayDate()
    });
  };

  const saveGoalHistoryBankAccount = (nextValue) => {
    if (!goalHistoryModalDraft) {
      return;
    }

    if (nextValue === "__new_bank__") {
      setGoalHistoryBankMenuOpen(false);
      openGoalBankAccountModal();
      return;
    }

    setGoalHistoryModalDraft((current) => (current ? { ...current, bankAccountLabel: String(nextValue ?? "").trim() } : current));
    setGoalHistoryBankMenuOpen(false);
  };

  const saveGoalInlineBankAccount = async (event) => {
    event.preventDefault();
    const selectedBankOption = BANK_INSTITUTION_OPTIONS.find((option) => option.value === goalBankAccountDraft.bankCode) ?? null;

    if (!selectedBankOption) {
      setGoalBankAccountDraftError("Selecione o banco.");
      return;
    }

    try {
      setGoalBankAccountDraftBusy(true);
      setGoalBankAccountDraftError("");
      await postJson("/api/bank-accounts", {
        bankCode: selectedBankOption.value,
        bankName: selectedBankOption.label,
        agency: goalBankAccountDraft.agency,
        accountNumber: goalBankAccountDraft.accountNumber,
        initialBalance: toMoneyInput(toCents(goalBankAccountDraft.initialBalance)),
        initialBalanceDate: goalBankAccountDraft.initialBalanceDate || todayDate()
      });
      await Promise.resolve(onRefresh?.());
      setGoalHistoryModalDraft((current) =>
        current
          ? {
              ...current,
              bankAccountLabel: selectedBankOption.label
            }
          : current
      );
      closeGoalBankAccountModal();
    } catch (error) {
      setGoalBankAccountDraftError(error instanceof Error ? error.message : "Nao foi possivel adicionar a conta bancaria.");
    } finally {
      setGoalBankAccountDraftBusy(false);
    }
  };

  const saveGoalHistoryModal = async (event) => {
    event.preventDefault();

    if (!goalHistoryModalDraft) {
      return;
    }

    const nextAmountCents = toCents(goalHistoryModalDraft.amount);
    if (nextAmountCents < 0) {
      setGoalHistoryModalError("Informe um valor valido.");
      return;
    }

    const nextTitle = String(goalHistoryModalDraft.title ?? "").trim() || "Deposito";
    const nextDate = goalHistoryModalDraft.date || goalHistoryModalDraft.initialDate;
    const nextBankAccountLabel = String(goalHistoryModalDraft.bankAccountLabel ?? "").trim();
    const nextNotes = String(goalHistoryModalDraft.notes ?? "").trim();
    const initialTitle = String(goalHistoryModalDraft.initialTitle ?? "").trim() || "Deposito";
    const initialBankAccountLabel = String(goalHistoryModalDraft.initialBankAccountLabel ?? "").trim();
    const initialNotes = String(goalHistoryModalDraft.initialNotes ?? "").trim();

    const payload = {};

    if (nextAmountCents !== goalHistoryModalDraft.initialAmountCents) {
      payload.amount = toMoneyInput(nextAmountCents);
    }

    if (nextDate !== goalHistoryModalDraft.initialDate) {
      payload.contributedDate = nextDate;
    }

    if (nextBankAccountLabel !== initialBankAccountLabel) {
      payload.bankAccountLabel = nextBankAccountLabel || null;
    }

    if (nextTitle !== initialTitle || nextNotes !== initialNotes) {
      payload.notes = combineQuickNotes(nextTitle, nextNotes) || nextTitle;
    }

    if (Object.keys(payload).length === 0) {
      closeGoalHistoryModal();
      return;
    }

    setGoalHistoryModalSaving(true);
    setGoalHistoryModalError("");
    try {
      await patchGoalContributionWithFallback(goalHistoryModalDraft.goalId, goalHistoryModalDraft.id, payload);
      await Promise.resolve(onRefresh?.());
      closeGoalHistoryModal();
    } catch (error) {
      setGoalHistoryModalError(error instanceof ApiError ? error.message : "Nao foi possivel atualizar a economia.");
    } finally {
      setGoalHistoryModalSaving(false);
    }
  };

  return (
    <div className="module-page goals-detail-page">
      <div className="module-page__header goals-detail-page__header">
        <h1>
          <button
            className="goals-detail-back"
            onClick={() => navigate("/metas-financeiras")}
            type="button"
          >
            <AppIcon name="arrow-left" />
          </button>
          <strong>Meta</strong> - {selectedGoal?.name ?? "Sem meta"}
        </h1>
        <button className="module-primary-button" disabled={!selectedGoal} onClick={() => setGoalSheetOpen(true)} type="button">
          Adicionar economia
        </button>
      </div>

      {!selectedGoal ? (
        <section className="module-card">
          <div className="module-empty">
            <span>☺</span>
            <p>Nenhuma meta criada.</p>
          </div>
        </section>
      ) : (
        <div className="goals-detail-layout">
          <div className="goals-detail-left">
            <section className="module-card goals-detail-summary-card">
              <div className="goals-detail-cover">
                {goalCover ? <img alt={selectedGoal.name} src={goalCover} /> : <span>{selectedGoal.name}</span>}
              </div>
              <article className="goals-detail-stat">
                <span>Valor Total</span>
                <strong>{asCurrency(selectedGoal.targetAmountCents, locale, currency)}</strong>
              </article>
              <article className="goals-detail-stat">
                <span>Valor Reservado</span>
                <strong>{asCurrency(selectedGoal.accumulatedAmountCents, locale, currency)}</strong>
              </article>
              <div className="goals-detail-progress">
                <div style={{ width: `${Math.min(selectedGoal.progress * 100, 100)}%` }} />
              </div>
              <div className="goals-detail-tags">
                <span>{timeframeLabel}</span>
                <span>{statusLabel}</span>
              </div>
            </section>

            <section className="module-card goals-detail-chart-card">
              <div className="module-card__head">
                <h2>Acumulado da Meta</h2>
                <label className="module-year-chip">
                  <span>{chartYear}</span>
                  <i aria-hidden="true">▾</i>
                  <select onChange={(event) => setChartYear(event.target.value)} value={chartYear}>
                    {Array.from({ length: 6 }, (_, index) => String(Number(currentYear()) - 2 + index)).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="goals-detail-chart">
                <div className="goals-detail-chart__y">
                  {[2500, 2000, 1500, 1000, 500, 0].map((value) => (
                    <span key={value}>{value}</span>
                  ))}
                </div>
                <div className="goals-detail-chart__bars">
                  {chartRows.map((row) => (
                    <article key={row.label} onMouseLeave={() => setHoveredGoalMonth("")}>
                      <div className="goals-detail-chart__bar-wrap">
                        {hoveredGoalChartRow?.label === row.label && row.amountCents > 0 ? (
                          <div
                            className="goals-detail-chart__tooltip"
                            style={{ left: `${goalTooltipPosition.x}px`, top: `${goalTooltipPosition.y}px` }}
                          >
                            <strong>{row.label}</strong>
                            <span>{asCurrency(row.amountCents, locale, currency)}</span>
                          </div>
                        ) : null}
                        <span
                          className="goals-detail-chart__bar"
                          onMouseEnter={(event) => {
                            setHoveredGoalMonth(row.label);
                            setGoalTooltipPosition(resolveTooltipPosition(event, { minY: 42 }));
                          }}
                          onMouseMove={(event) => setGoalTooltipPosition(resolveTooltipPosition(event, { minY: 42 }))}
                          style={{ height: `${(row.amountCents / chartMax) * 100}%` }}
                        />
                      </div>
                      <small>{row.label}</small>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <section className="module-card goals-detail-history-card">
            <h2>Historico</h2>
            {contributionRows.length === 0 ? (
              <div className="module-empty">
                <span>☺</span>
                <p>Nenhuma economia registrada.</p>
              </div>
            ) : (
              <div className="goals-detail-history-list">
                {contributionRows.map((entry) => (
                  <article className="goals-detail-history-item" key={entry.id}>
                    <button
                      className="goals-detail-history-item__trigger"
                      onClick={() => openGoalHistoryModal(entry)}
                      type="button"
                    >
                      <span className="goals-detail-history-item__date">
                        {new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short" }).format(
                          new Date(`${entry.contributedDate}T12:00:00`)
                        )}
                      </span>
                      <span className="goals-detail-history-item__body">
                        <span className="goals-detail-history-item__icon" aria-hidden="true">
                          <AppIcon name="settings" />
                        </span>
                        <span className="goals-detail-history-item__content">
                          <strong>{entry.title}</strong>
                          <p>{asCurrency(entry.amountCents, locale, currency)}</p>
                        </span>
                      </span>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {goalHistoryModalDraft ? (
        <div className="income-sheet-root" onClick={closeGoalHistoryModal}>
          <aside className="income-sheet debt-overview-history-sheet goals-detail-history-sheet" onClick={(event) => event.stopPropagation()}>
            <div className="income-sheet__header debt-overview-history-sheet__header">
              <input
                className="goals-detail-history-sheet__title-input"
                disabled={goalHistoryModalSaving}
                onChange={(event) =>
                  setGoalHistoryModalDraft((current) => (current ? { ...current, title: event.target.value } : current))
                }
                placeholder="Deposito"
                value={goalHistoryModalDraft.title}
              />
              <div className="debt-overview-history-sheet__actions">
                <button
                  aria-label="Excluir economia"
                  className="income-sheet__close debt-overview-history-sheet__trash"
                  disabled
                  title="Exclusao nao disponivel"
                  type="button"
                >
                  <AppIcon name="trash" />
                </button>
                <button className="income-sheet__close" onClick={closeGoalHistoryModal} type="button">
                  <AppIcon name="close" />
                </button>
              </div>
            </div>

            {goalHistoryModalError ? <div className="message message-danger">{goalHistoryModalError}</div> : null}

            <form className="income-sheet__form" onSubmit={saveGoalHistoryModal}>
              <label className="income-sheet__field">
                <span className="income-sheet__field-label">
                  <AppIcon name="coin" />
                  <span>Valor</span>
                </span>
                <input
                  disabled={goalHistoryModalSaving}
                  inputMode="decimal"
                  onChange={(event) =>
                    setGoalHistoryModalDraft((current) => (current ? { ...current, amount: event.target.value } : current))
                  }
                  placeholder="R$ 0,00"
                  required
                  value={goalHistoryModalDraft.amount}
                />
              </label>

              <div className="income-sheet__field income-sheet__field-static goals-detail-history-sheet__bank-field">
                <span className="income-sheet__field-label">
                  <AppIcon name="bank" />
                  <span>Conta Bancaria</span>
                </span>
                {goalHistoryBankMenuOpen ? (
                  <InlinePopoverMenu
                    className="goals-detail-history-sheet__bank-menu"
                    disabled={goalHistoryModalSaving}
                    onClose={() => setGoalHistoryBankMenuOpen(false)}
                    onSelect={(nextValue) => {
                      saveGoalHistoryBankAccount(String(nextValue ?? ""));
                    }}
                    open={goalHistoryBankMenuOpen}
                    optionClassName="finance-control-inline-menu__option-entity"
                    options={[
                      { value: "", label: "()" },
                      ...goalBankAccountOptions,
                      {
                        value: "__new_bank__",
                        label: "+ Nova Conta Bancária",
                        optionClassName: "finance-control-inline-menu__option-create"
                      }
                    ]}
                    panelClassName="finance-control-inline-menu__panel-entity"
                    value={goalHistoryModalDraft.bankAccountLabel || ""}
                    valueClassName="finance-control-inline-menu__value-entity"
                  />
                ) : (
                  <button
                    className="goals-detail-history-sheet__bank-trigger"
                    disabled={goalHistoryModalSaving}
                    onClick={() => setGoalHistoryBankMenuOpen(true)}
                    type="button"
                  >
                    {goalHistoryModalDraft.bankAccountLabel || "()"}
                  </button>
                )}
              </div>

              <label className="income-sheet__field">
                <span className="income-sheet__field-label">
                  <AppIcon name="calendar" />
                  <span>Vencimento</span>
                </span>
                <input
                  disabled={goalHistoryModalSaving}
                  onChange={(event) =>
                    setGoalHistoryModalDraft((current) => (current ? { ...current, date: event.target.value } : current))
                  }
                  required
                  type="date"
                  value={goalHistoryModalDraft.date}
                />
              </label>

              <label className="income-sheet__field income-sheet__field-notes">
                <span className="income-sheet__field-label">
                  <AppIcon name="card" />
                  <span>Anotacao</span>
                </span>
                <textarea
                  disabled={goalHistoryModalSaving}
                  onChange={(event) =>
                    setGoalHistoryModalDraft((current) => (current ? { ...current, notes: event.target.value } : current))
                  }
                  placeholder="Digite aqui..."
                  rows={7}
                  value={goalHistoryModalDraft.notes}
                />
              </label>

              <div className="income-sheet__footer">
                <button className="income-sheet__submit" disabled={goalHistoryModalSaving} type="submit">
                  {goalHistoryModalSaving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </aside>
        </div>
      ) : null}

      {goalBankAccountModalOpen ? (
        <div className="planner-modal-backdrop" onClick={closeGoalBankAccountModal}>
          <div className="planner-modal finance-control-entity-modal finance-control-bank-modal" onClick={(event) => event.stopPropagation()}>
            <form onSubmit={saveGoalInlineBankAccount}>
              <div className="planner-modal__head finance-control-entity-modal__head">
                <h2>Adicionar Conta Bancaria</h2>
              </div>

              {goalBankAccountDraftError ? <div className="message message-danger finance-control-entity-modal__error">{goalBankAccountDraftError}</div> : null}

              <div className="planner-modal__body finance-control-entity-modal__body finance-control-bank-modal__body">
                <div className="finance-control-bank-modal__grid">
                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Agencia</span>
                    <input
                      onChange={(event) => setGoalBankAccountDraft((current) => ({ ...current, agency: event.target.value }))}
                      placeholder="Ex.: 1234"
                      required
                      value={goalBankAccountDraft.agency}
                    />
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Conta Bancaria</span>
                    <input
                      onChange={(event) => setGoalBankAccountDraft((current) => ({ ...current, accountNumber: event.target.value }))}
                      placeholder="Ex.: 1234"
                      required
                      value={goalBankAccountDraft.accountNumber}
                    />
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field finance-control-bank-modal__field-full">
                    <span>Banco</span>
                    <select
                      onChange={(event) => setGoalBankAccountDraft((current) => ({ ...current, bankCode: event.target.value }))}
                      required
                      value={goalBankAccountDraft.bankCode}
                    >
                      <option value="">Selecione</option>
                      {BANK_INSTITUTION_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Saldo Inicial</span>
                    <input
                      inputMode="decimal"
                      onChange={(event) => setGoalBankAccountDraft((current) => ({ ...current, initialBalance: event.target.value }))}
                      placeholder="R$ 0,00"
                      value={goalBankAccountDraft.initialBalance}
                    />
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Data do saldo inicial</span>
                    <input
                      onChange={(event) => setGoalBankAccountDraft((current) => ({ ...current, initialBalanceDate: event.target.value }))}
                      required
                      type="date"
                      value={goalBankAccountDraft.initialBalanceDate}
                    />
                  </label>
                </div>
              </div>

              <div className="planner-modal__footer finance-control-entity-modal__footer">
                <button className="ghost-button" onClick={closeGoalBankAccountModal} type="button">
                  Cancelar
                </button>
                <button className="primary-button" disabled={goalBankAccountDraftBusy} type="submit">
                  {goalBankAccountDraftBusy ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <HomeGoalSheet
        bootstrap={bootstrap}
        finance={finance}
        lockGoal
        onClose={() => setGoalSheetOpen(false)}
        onSuccess={onRefresh}
        open={goalSheetOpen}
        preferredGoalId={selectedGoal?.id ?? ""}
      />
    </div>
  );
}

function PlanningCategoryModal({ open, onClose, onCreated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(PLANNING_CATEGORY_ICONS[0].value);
  const [color, setColor] = useState(PLANNING_CATEGORY_COLORS[0]);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setBusy(false);
    setError("");
    setName("");
    setIcon(PLANNING_CATEGORY_ICONS[0].value);
    setColor(PLANNING_CATEGORY_COLORS[0]);
    setEmojiPickerOpen(false);
  }, [open]);

  if (!open) {
    return null;
  }

  const defaultIcons = PLANNING_CATEGORY_ICONS.filter((item) => item.value !== "➕");

  return (
    <div className="planning-category-modal__backdrop" onClick={onClose}>
      <div className="planning-category-modal" onClick={(event) => event.stopPropagation()}>
        <div className="planning-category-modal__head">
          <div>
            <h2>Adicionar Categoria</h2>
          </div>
        </div>

        {error ? <div className="message message-danger">{error}</div> : null}

        <form
          className="planning-category-modal__form"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");

            try {
              await postJson("/api/categories", {
                type: "expense",
                name,
                icon,
                color
              });
              await onCreated();
              onClose();
            } catch (submissionError) {
              setError(submissionError.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="planning-category-modal__field">
            <span>Nome</span>
            <input onChange={(event) => setName(event.target.value)} placeholder="Ex.: Pets" required value={name} />
          </label>

          <div className="planning-category-modal__field">
            <span>Ícone</span>
            <div className="planning-category-modal__icon-grid">
              {defaultIcons.map((item) => (
                <button
                  className={classNames(
                    "planning-category-modal__icon-button",
                    icon === item.value && "planning-category-modal__icon-button-active"
                  )}
                  key={item.value}
                  onClick={() => setIcon(item.value)}
                  type="button"
                >
                  <span>{item.value}</span>
                </button>
              ))}
              <button
                aria-label="Buscar mais emojis"
                className="planning-category-modal__icon-button planning-category-modal__icon-button-plus"
                onClick={() => setEmojiPickerOpen(true)}
                type="button"
              >
                <span>+</span>
              </button>
            </div>
          </div>

          <div className="planning-category-modal__field">
            <span>Cor</span>
            <div className="planning-category-modal__color-grid">
              {PLANNING_CATEGORY_COLORS.map((item) => (
                <button
                  aria-label={`Selecionar cor ${item}`}
                  className={classNames(
                    "planning-category-modal__color-button",
                    color === item && "planning-category-modal__color-button-active"
                  )}
                  key={item}
                  onClick={() => setColor(item)}
                  style={{ background: item }}
                  type="button"
                />
              ))}
            </div>
            <small>Dica: use cores diferentes para identificar as categorias.</small>
          </div>

          <div className="planning-category-modal__footer">
            <button className="ghost-button" onClick={onClose} type="button">
              Cancelar
            </button>
            <button className="primary-button" disabled={busy} type="submit">
              {busy ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>

        <PlanningEmojiPickerModal
          initialEmoji={icon}
          onClose={() => setEmojiPickerOpen(false)}
          onSelect={(nextEmoji) => {
            setIcon(nextEmoji);
            setEmojiPickerOpen(false);
          }}
          open={emojiPickerOpen}
        />
      </div>
    </div>
  );
}

function PlanningEmojiPickerModal({ open, initialEmoji, onClose, onSelect }) {
  const [activeGroupKey, setActiveGroupKey] = useState(PLANNING_EMOJI_GROUPS[0].key);
  const [selectedEmoji, setSelectedEmoji] = useState(initialEmoji || PLANNING_EMOJI_GROUPS[0].emojis[0]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const matchedGroup =
      PLANNING_EMOJI_GROUPS.find((group) => group.emojis.includes(initialEmoji)) ?? PLANNING_EMOJI_GROUPS[0];

    setActiveGroupKey(matchedGroup.key);
    setSelectedEmoji(initialEmoji || matchedGroup.emojis[0]);
  }, [initialEmoji, open]);

  if (!open) {
    return null;
  }

  const activeGroup = PLANNING_EMOJI_GROUPS.find((group) => group.key === activeGroupKey) ?? PLANNING_EMOJI_GROUPS[0];

  return (
    <div className="planning-emoji-picker__backdrop" onClick={onClose}>
      <div className="planning-emoji-picker" onClick={(event) => event.stopPropagation()}>
        <div className="planning-emoji-picker__head">
          <h3>Buscar Emojis</h3>
        </div>

        <div className="planning-emoji-picker__tabs" role="tablist">
          {PLANNING_EMOJI_GROUPS.map((group) => (
            <button
              className={classNames("planning-emoji-picker__tab", group.key === activeGroupKey && "planning-emoji-picker__tab-active")}
              key={group.key}
              onClick={() => setActiveGroupKey(group.key)}
              role="tab"
              type="button"
            >
              <span>{group.symbol}</span>
              <span>{group.label}</span>
            </button>
          ))}
        </div>

        <div className="planning-emoji-picker__body">
          <div className="planning-emoji-picker__grid">
            {activeGroup.emojis.map((emoji) => (
              <button
                className={classNames("planning-emoji-picker__item", emoji === selectedEmoji && "planning-emoji-picker__item-active")}
                key={`${activeGroup.key}-${emoji}`}
                onClick={() => setSelectedEmoji(emoji)}
                type="button"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <div className="planning-emoji-picker__footer">
          <button className="ghost-button" onClick={onClose} type="button">
            Cancelar
          </button>
          <button className="primary-button" onClick={() => onSelect(selectedEmoji)} type="button">
            Escolher
          </button>
        </div>
      </div>
    </div>
  );
}

function PlanningCategoryFocusModal({
  category,
  currency,
  finance,
  locale,
  mode,
  onBootstrapRefresh,
  onClose,
  onRefresh,
  open,
  selectedMonth
}) {
  const [tab, setTab] = useState("transactions");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editDraft, setEditDraft] = useState({ name: "", color: PLANNING_CATEGORY_COLORS[0], icon: PLANNING_CATEGORY_ICONS[0]?.value ?? "🏠" });
  const [currentLimitDraft, setCurrentLimitDraft] = useState({ startMonth: selectedMonth, endMonth: selectedMonth, amount: "" });
  const [customLimitDraft, setCustomLimitDraft] = useState({ startMonth: selectedMonth, endMonth: selectedMonth, amount: "" });
  const [currentLimitOpen, setCurrentLimitOpen] = useState(false);
  const [customLimitOpen, setCustomLimitOpen] = useState(false);

  const monthOptions = useMemo(() => {
    const [yearValue, monthValue] = String(selectedMonth || currentMonth()).split("-");
    const anchor = new Date(Date.UTC(Number(yearValue), Math.max(Number(monthValue || "1") - 1, 0), 1));
    const options = [];

    for (let offset = -18; offset <= 18; offset += 1) {
      const date = new Date(anchor);
      date.setUTCMonth(anchor.getUTCMonth() + offset);
      options.push(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`);
    }

    return options;
  }, [selectedMonth]);

  const currentBudget = useMemo(() => {
    if (!category?.id) {
      return null;
    }

    return finance.budgets.find((item) => item.categoryId === category.id && item.periodMonth === selectedMonth) ?? null;
  }, [category?.id, finance.budgets, selectedMonth]);

  const transactionRows = useMemo(() => {
    if (!category?.id) {
      return [];
    }

    const rows = [];
    const inPeriod = (dateValue) => matchesPlanningPeriod(dateValue, selectedMonth, mode);

    finance.variableExpenses.forEach((expense) => {
      if (expense.categoryId !== category.id || !inPeriod(expense.spentDate)) {
        return;
      }

      rows.push({
        id: `variable-${expense.id}`,
        date: expense.spentDate,
        title: expense.title || "Despesa variavel",
        kind: "variable",
        amountCents: expense.amountCents
      });
    });

    finance.fixedOccurrences.forEach((occurrence) => {
      if (occurrence.categoryId !== category.id || !inPeriod(occurrence.dueDate)) {
        return;
      }

      rows.push({
        id: `fixed-${occurrence.id}`,
        date: occurrence.dueDate,
        title: occurrence.title || "Despesa fixa",
        kind: "fixed",
        amountCents: occurrence.amountCents
      });
    });

    finance.installmentPlans.forEach((plan) => {
      if (plan.categoryId !== category.id) {
        return;
      }

      plan.occurrences.forEach((occurrence) => {
        if (!inPeriod(occurrence.dueDate)) {
          return;
        }

        rows.push({
          id: `installment-${occurrence.id}`,
          date: occurrence.dueDate,
          title: `${plan.title} ${occurrence.sequenceNumber}/${plan.installmentCount}`,
          kind: "fixed",
          amountCents: occurrence.amountCents
        });
      });
    });

    finance.cards.forEach((card) => {
      card.purchases.forEach((purchase) => {
        if (purchase.categoryId !== category.id) {
          return;
        }

        purchase.installments.forEach((installment) => {
          if (!inPeriod(installment.dueDate)) {
            return;
          }

          rows.push({
            id: `card-${installment.id}`,
            date: installment.dueDate,
            title: purchase.title || purchase.merchant || `Compra ${card.name}`,
            kind: "fixed",
            amountCents: installment.amountCents
          });
        });
      });
    });

    return rows.sort((left, right) => right.date.localeCompare(left.date));
  }, [category?.id, finance.cards, finance.fixedOccurrences, finance.installmentPlans, finance.variableExpenses, mode, selectedMonth]);
  const transactionTotalCents = useMemo(
    () => transactionRows.reduce((sum, row) => sum + (row.amountCents ?? 0), 0),
    [transactionRows]
  );

  useEffect(() => {
    if (!open || !category) {
      return;
    }

    setTab("transactions");
    setBusy(false);
    setError("");
    setCurrentLimitOpen(false);
    setCustomLimitOpen(false);
    setEditDraft({
      name: category.name || "",
      color: category.color || PLANNING_CATEGORY_COLORS[0],
      icon: category.icon || PLANNING_CATEGORY_ICONS[0]?.value || "🏠"
    });
    setCustomLimitDraft({ startMonth: selectedMonth, endMonth: selectedMonth, amount: "" });
  }, [category, open, selectedMonth]);

  useEffect(() => {
    if (!open) {
      return;
    }

    setCurrentLimitDraft({
      startMonth: currentBudget?.periodMonth || selectedMonth,
      endMonth: currentBudget?.periodMonth || selectedMonth,
      amount: currentBudget ? toMoneyInput(currentBudget.amountCents) : ""
    });
    if (!currentBudget) {
      setCurrentLimitOpen(false);
    }
  }, [currentBudget, open, selectedMonth]);

  if (!open || !category) {
    return null;
  }

  const extractError = (caught, fallback) => {
    if (caught instanceof ApiError) {
      return caught.message;
    }
    if (caught instanceof Error) {
      return caught.message;
    }
    return fallback;
  };

  const refreshWorkspace = async () => {
    const nextBootstrap = await getJson("/api/app/bootstrap");
    onBootstrapRefresh(nextBootstrap);
    onRefresh();
  };

  const saveCategoryEdit = async (event) => {
    event.preventDefault();
    const nextName = editDraft.name.trim();
    if (!nextName) {
      setError("Informe o nome da categoria.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await patchJson(`/api/categories/${category.id}`, {
        name: nextName,
        color: editDraft.color,
        icon: editDraft.icon
      });
      await refreshWorkspace();
      onClose();
    } catch (caught) {
      setError(extractError(caught, "Nao foi possivel atualizar a categoria."));
    } finally {
      setBusy(false);
    }
  };

  const deleteCategoryFromModal = async () => {
    if (!window.confirm("Deseja excluir esta categoria?")) {
      return;
    }

    setBusy(true);
    setError("");
    try {
      await deleteJson(`/api/categories/${category.id}`);
      await refreshWorkspace();
      onClose();
    } catch (caught) {
      setError(extractError(caught, "Nao foi possivel excluir a categoria."));
    } finally {
      setBusy(false);
    }
  };

  const saveLimitRange = async (draft, fallbackMessage) => {
    const amountCents = toCents(draft.amount);
    if (amountCents <= 0) {
      setError("Informe um valor maior que zero.");
      return false;
    }

    const months = monthRangeInclusive(draft.startMonth, draft.endMonth);
    if (months.length === 0) {
      setError("Selecione o periodo do limite.");
      return false;
    }

    setBusy(true);
    setError("");
    try {
      await Promise.all(
        months.map((month) =>
          postJson("/api/budgets", {
            categoryId: category.id,
            periodMonth: month,
            amount: draft.amount
          })
        )
      );
      await refreshWorkspace();
      return true;
    } catch (caught) {
      setError(extractError(caught, fallbackMessage));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveCurrentLimit = async () => {
    await saveLimitRange(currentLimitDraft, "Nao foi possivel salvar o limite atual.");
  };

  const saveCustomLimit = async () => {
    const saved = await saveLimitRange(customLimitDraft, "Nao foi possivel salvar o novo limite.");
    if (saved) {
      setCustomLimitOpen(false);
      setCustomLimitDraft({ startMonth: selectedMonth, endMonth: selectedMonth, amount: "" });
    }
  };

  const deleteCurrentLimit = async () => {
    if (!currentBudget) {
      return;
    }

    if (!window.confirm("Deseja remover o limite atual desta categoria?")) {
      return;
    }

    setBusy(true);
    setError("");
    try {
      await deleteJson(`/api/budgets/${currentBudget.id}`);
      await refreshWorkspace();
    } catch (caught) {
      setError(extractError(caught, "Nao foi possivel remover o limite atual."));
    } finally {
      setBusy(false);
    }
  };

  const transactionKindMeta = (kind) => {
    const normalized = String(kind ?? "").toLowerCase();
    return normalized === "variable" ? { label: "Variável", tone: "variable" } : { label: "Fixa", tone: "fixed" };
  };

  return (
    <div className="planning-category-focus__backdrop" onClick={onClose}>
      <div className="planning-category-focus__modal" onClick={(event) => event.stopPropagation()}>
        <div className="planning-category-focus__tabs">
          <button
            className={classNames("planning-category-focus__tab", tab === "transactions" && "planning-category-focus__tab-active")}
            onClick={() => setTab("transactions")}
            type="button"
          >
            Transações
          </button>
          <button
            className={classNames("planning-category-focus__tab", tab === "limits" && "planning-category-focus__tab-active")}
            onClick={() => setTab("limits")}
            type="button"
          >
            Limites
          </button>
          <button
            className={classNames("planning-category-focus__tab", tab === "edit" && "planning-category-focus__tab-active")}
            onClick={() => setTab("edit")}
            type="button"
          >
            Editar
          </button>
          {tab === "edit" ? (
            <button className="planning-category-focus__delete" disabled={busy} onClick={deleteCategoryFromModal} type="button">
              <AppIcon name="trash" />
            </button>
          ) : null}
        </div>

        {error ? <p className="planning-category-focus__error">{error}</p> : null}

        {tab === "transactions" ? (
          <div className="planning-category-focus__transactions">
            {transactionRows.length === 0 ? (
              <div className="planning-category-focus__empty">
                <span>☺</span>
                <p>Ainda não há nada aqui!</p>
              </div>
            ) : (
              <>
                <p className="planning-category-focus__transactions-summary">
                  Total de {transactionRows.length} transações, somando um valor de {asCurrency(transactionTotalCents, locale, currency)}
                </p>
                <div className="planning-category-focus__transaction-list">
                  {transactionRows.map((row) => {
                    const kindMeta = transactionKindMeta(row.kind);
                    return (
                      <article className="planning-category-focus__transaction-row" key={row.id}>
                        <strong className="planning-category-focus__transaction-title">{row.title}</strong>
                        <div className="planning-category-focus__transaction-right">
                          <span
                            className={classNames(
                              "planning-category-focus__transaction-tag",
                              `planning-category-focus__transaction-tag-${kindMeta.tone}`
                            )}
                          >
                            {kindMeta.label}
                          </span>
                          <strong className="planning-category-focus__transaction-value">
                            {asCurrency(row.amountCents, locale, currency)}
                          </strong>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : null}

        {tab === "limits" ? (
          <div className="planning-category-focus__limits">
            {currentBudget ? (
              <article className="planning-category-focus__limit-current" onClick={() => setCurrentLimitOpen((current) => !current)}>
                <span className="planning-category-focus__limit-icon">
                  <AppIcon name="calendar" />
                </span>
                <div>
                  <strong>Atual</strong>
                  <small>{formatBudgetMonthRange(currentBudget.periodMonth)}</small>
                </div>
                <strong>{asCurrency(currentBudget.amountCents, locale, currency)}</strong>
                <button
                  className="planning-category-focus__limit-delete"
                  disabled={busy}
                  onClick={(event) => {
                    event.stopPropagation();
                    deleteCurrentLimit();
                  }}
                  type="button"
                >
                  <AppIcon name="trash" />
                </button>
              </article>
            ) : (
              <>
                <p className="planning-category-focus__limits-note">Gerencie os orçamentos para a categoria {category.name}.</p>
                <div className="planning-category-focus__limits-head">
                  <span>PERÍODO</span>
                  <span>VALOR LIMITE</span>
                </div>
                <div className="planning-category-focus__limit-empty-state">
                  <span>☺</span>
                  <p>Ainda não há nada aqui!</p>
                </div>
              </>
            )}

            {currentBudget && currentLimitOpen ? (
              <div className="planning-category-focus__limit-editor">
                <label>
                  <span>Inicio</span>
                  <select
                    onChange={(event) => setCurrentLimitDraft((current) => ({ ...current, startMonth: event.target.value }))}
                    value={currentLimitDraft.startMonth}
                  >
                    {monthOptions.map((month) => (
                      <option key={month} value={month}>
                        {formatMonthChip(month)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Fim</span>
                  <select
                    onChange={(event) => setCurrentLimitDraft((current) => ({ ...current, endMonth: event.target.value }))}
                    value={currentLimitDraft.endMonth}
                  >
                    {monthOptions.map((month) => (
                      <option key={month} value={month}>
                        {formatMonthChip(month)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Valor</span>
                  <input
                    inputMode="decimal"
                    onChange={(event) => setCurrentLimitDraft((current) => ({ ...current, amount: event.target.value }))}
                    placeholder="R$ 0,00"
                    value={currentLimitDraft.amount}
                  />
                </label>
                <button className="planning-category-focus__limit-save" disabled={busy} onClick={saveCurrentLimit} type="button">
                  {busy ? "Salvando..." : "Salvar"}
                </button>
              </div>
            ) : null}

            <div className={classNames("planning-category-focus__divider", !currentBudget && "planning-category-focus__divider-labeled")}>
              {!currentBudget ? <span>Adicionar Novo</span> : null}
            </div>

            <button
              className="planning-category-focus__new-limit-toggle"
              onClick={() => setCustomLimitOpen((current) => !current)}
              type="button"
            >
              <i>+</i>
              Novo Limite Personalizado
            </button>

            {customLimitOpen ? (
              <div className="planning-category-focus__limit-editor">
                <label>
                  <span>Inicio</span>
                  <select
                    onChange={(event) => setCustomLimitDraft((current) => ({ ...current, startMonth: event.target.value }))}
                    value={customLimitDraft.startMonth}
                  >
                    {monthOptions.map((month) => (
                      <option key={month} value={month}>
                        {formatMonthChip(month)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Fim</span>
                  <select
                    onChange={(event) => setCustomLimitDraft((current) => ({ ...current, endMonth: event.target.value }))}
                    value={customLimitDraft.endMonth}
                  >
                    {monthOptions.map((month) => (
                      <option key={month} value={month}>
                        {formatMonthChip(month)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Valor</span>
                  <input
                    inputMode="decimal"
                    onChange={(event) => setCustomLimitDraft((current) => ({ ...current, amount: event.target.value }))}
                    placeholder="R$ 0,00"
                    value={customLimitDraft.amount}
                  />
                </label>
                <button className="planning-category-focus__limit-save" disabled={busy} onClick={saveCustomLimit} type="button">
                  {busy ? "Salvando..." : "Salvar"}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "edit" ? (
          <form className="planning-category-focus__edit" onSubmit={saveCategoryEdit}>
            <label className="planning-category-focus__field">
              <span>Nome</span>
              <input onChange={(event) => setEditDraft((current) => ({ ...current, name: event.target.value }))} value={editDraft.name} />
            </label>

            <div className="planning-category-focus__field">
              <span>Ícone</span>
              <div className="planning-category-focus__icons">
                {PLANNING_CATEGORY_ICONS.map((item) => (
                  <button
                    className={classNames("planning-category-focus__icon-button", editDraft.icon === item.value && "planning-category-focus__icon-button-active")}
                    key={item.value}
                    onClick={() => setEditDraft((current) => ({ ...current, icon: item.value }))}
                    type="button"
                  >
                    {item.value}
                  </button>
                ))}
              </div>
            </div>

            <div className="planning-category-focus__field">
              <span>Cor</span>
              <div className="planning-category-focus__colors">
                {PLANNING_CATEGORY_COLORS.map((item) => (
                  <button
                    className={classNames("planning-category-focus__color-button", editDraft.color === item && "planning-category-focus__color-button-active")}
                    key={item}
                    onClick={() => setEditDraft((current) => ({ ...current, color: item }))}
                    style={{ background: item }}
                    type="button"
                  />
                ))}
              </div>
              <small>Dica: Coloque cores diferentes para cada categoria</small>
            </div>

            <div className="planning-category-focus__edit-footer">
              <button className="ghost-button" onClick={onClose} type="button">
                Cancelar
              </button>
              <button className="primary-button" disabled={busy} type="submit">
                {busy ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        ) : null}

      </div>
    </div>
  );
}

function PlanningLogoBadge({ option, fallback = "", large = false, variant = "badge" }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [option?.logoUrl]);

  if (option?.logoUrl && !failed) {
    const imageClassName =
      variant === "watermark"
        ? classNames("planning-logo-watermark-image", large && "planning-logo-watermark-image-large")
        : classNames("planning-logo-badge-image", large && "planning-logo-badge-image-large");

    return (
      <img
        alt={option.label}
        className={imageClassName}
        loading="lazy"
        onError={() => setFailed(true)}
        referrerPolicy="no-referrer"
        src={option.logoUrl}
      />
    );
  }

  if (variant === "watermark") {
    return (
      <span
        className={classNames("planning-logo-watermark-fallback", large && "planning-logo-watermark-fallback-large")}
        style={{ color: option?.foreground }}
      >
        {(fallback || option?.mark || "BK").slice(0, 3)}
      </span>
    );
  }

  return (
    <span
      className={classNames("planning-logo-badge-fallback", large && "planning-logo-badge-fallback-large")}
      style={{ background: option?.background, color: option?.foreground }}
    >
      {(fallback || option?.mark || "BK").slice(0, 3)}
    </span>
  );
}

function PlanningCatalogSelect({ label, icon, options, value, onChange, placeholder = "Selecione", searchPlaceholder = "Pesquise aqui" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);

  const selectedOption = useMemo(() => options.find((option) => option.value === value) ?? null, [options, value]);
  const filteredOptions = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    if (!normalizedQuery) {
      return options;
    }

    return options.filter((option) => normalizeSearchText(option.label).includes(normalizedQuery));
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event) => {
      const target = event.target;
      if (!rootRef.current || !target || rootRef.current.contains(target)) {
        return;
      }

      setOpen(false);
    };

    window.addEventListener("mousedown", handlePointerDown);
    return () => window.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      setOpen(false);
    }
  }, [value]);

  return (
    <div className="planning-catalog-field">
      <span className="planning-catalog-field__label">
        <AppIcon name={icon} />
        <span>{label}</span>
      </span>

      <div className={classNames("planning-catalog-select", open && "planning-catalog-select-open")} ref={rootRef}>
        <button
          className="planning-catalog-select__trigger"
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          {selectedOption ? (
            <span className="planning-catalog-select__value">
              <PlanningLogoBadge fallback={selectedOption.mark} option={selectedOption} />
              <span>{selectedOption.label}</span>
            </span>
          ) : (
            <span className="planning-catalog-select__placeholder">{placeholder}</span>
          )}
          <i aria-hidden="true">▾</i>
        </button>

        {open ? (
          <div className="planning-catalog-select__popover">
            <input
              autoFocus
              className="planning-catalog-select__search"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              value={query}
            />

            <div className="planning-catalog-select__list">
              {filteredOptions.length === 0 ? (
                <p className="planning-catalog-select__empty">Nenhuma opcao encontrada.</p>
              ) : (
                filteredOptions.map((option) => (
                  <button
                    className={classNames("planning-catalog-select__option", option.value === value && "planning-catalog-select__option-active")}
                    key={option.value}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    type="button"
                  >
                    <span className="planning-catalog-select__value">
                      <PlanningLogoBadge fallback={option.mark} option={option} />
                      <span>{option.label}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PlanningPage({ bootstrap, finance, selectedMonth, setSelectedMonth, onRefresh, onBootstrapRefresh }) {
  const navigate = useNavigate();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const upcomingDateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }),
    [locale]
  );
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const [mode, setMode] = useState("monthly");
  const [resourceTab, setResourceTab] = useState("cards");
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryFocusOpen, setCategoryFocusOpen] = useState(false);
  const [focusedCategoryId, setFocusedCategoryId] = useState("");
  const [hoveredCategoryId, setHoveredCategoryId] = useState("");
  const [categoryTooltipPosition, setCategoryTooltipPosition] = useState({ x: 120, y: 132 });
  const [categoryChartHovering, setCategoryChartHovering] = useState(false);
  const [activePersonId, setActivePersonId] = useState("");
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [personFocusOpen, setPersonFocusOpen] = useState(false);
  const [personFocusPersonId, setPersonFocusPersonId] = useState("");
  const [personFocusTab, setPersonFocusTab] = useState("transactions");
  const [personFocusBusy, setPersonFocusBusy] = useState(false);
  const [personFocusError, setPersonFocusError] = useState("");
  const [personFocusNameDraft, setPersonFocusNameDraft] = useState("");
  const [personFocusImageNameDraft, setPersonFocusImageNameDraft] = useState("");
  const [personFocusImageDataUrlDraft, setPersonFocusImageDataUrlDraft] = useState("");
  const [personDraftName, setPersonDraftName] = useState("");
  const [personDraftImageName, setPersonDraftImageName] = useState("");
  const [personDraftImageDataUrl, setPersonDraftImageDataUrl] = useState("");
  const [personDraftError, setPersonDraftError] = useState("");
  const [personDraftBusy, setPersonDraftBusy] = useState(false);
  const [monthlyChartAnimated, setMonthlyChartAnimated] = useState(false);
  const [annualChartAnimated, setAnnualChartAnimated] = useState(false);
  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [resourceModalBusy, setResourceModalBusy] = useState(false);
  const [resourceModalError, setResourceModalError] = useState("");
  const [resourceActionError, setResourceActionError] = useState("");
  const [deletingResourceId, setDeletingResourceId] = useState("");
  const [deleteDialog, setDeleteDialog] = useState({ open: false, resourceType: "", resourceId: "" });
  const [deleteSuccessOpen, setDeleteSuccessOpen] = useState(false);
  const [upcomingCalendarOpen, setUpcomingCalendarOpen] = useState(false);
  const [upcomingCalendarDate, setUpcomingCalendarDate] = useState("");
  const [planningCardDetailId, setPlanningCardDetailId] = useState("");
  const [cardDraft, setCardDraft] = useState({
    name: "",
    lastFour: "",
    issuerCode: "",
    brandCode: "",
    limit: "",
    closingDay: "10",
    dueDay: "17"
  });
  const [accountDraft, setAccountDraft] = useState({
    bankCode: "",
    agency: "",
    accountNumber: "",
    initialBalance: "",
    initialBalanceDate: todayDate()
  });
  const [hoveredAnnualMonthKey, setHoveredAnnualMonthKey] = useState("");
  const [annualTooltipPosition, setAnnualTooltipPosition] = useState({ x: 22, y: 44 });
  const categoryDonutWrapRef = useRef(null);
  const personUploadInputRef = useRef(null);
  const personFocusUploadInputRef = useRef(null);
  const deleteSuccessTimerRef = useRef<number | null>(null);
  const openCategoryFocus = (categoryId) => {
    const exists = bootstrap.categories.some((item) => item.type === "expense" && item.id === categoryId);
    if (!exists) {
      return;
    }
    setFocusedCategoryId(categoryId);
    setCategoryFocusOpen(true);
  };
  const closePersonModal = () => {
    setPersonModalOpen(false);
    setPersonDraftError("");
    setPersonDraftName("");
    setPersonDraftImageName("");
    setPersonDraftImageDataUrl("");
    if (personUploadInputRef.current) {
      personUploadInputRef.current.value = "";
    }
  };
  const closePersonFocusModal = () => {
    setPersonFocusOpen(false);
    setPersonFocusPersonId("");
    setPersonFocusTab("transactions");
    setPersonFocusBusy(false);
    setPersonFocusError("");
    setPersonFocusNameDraft("");
    setPersonFocusImageNameDraft("");
    setPersonFocusImageDataUrlDraft("");
    if (personFocusUploadInputRef.current) {
      personFocusUploadInputRef.current.value = "";
    }
  };
  const openPersonFocusModal = (personId) => {
    const person = bootstrap.people.find((item) => item.id === personId);
    if (!person) {
      return;
    }

    setActivePersonId(personId);
    setPersonFocusOpen(true);
    setPersonFocusPersonId(personId);
    setPersonFocusTab("transactions");
    setPersonFocusBusy(false);
    setPersonFocusError("");
    setPersonFocusNameDraft(person.name ?? "");
    setPersonFocusImageNameDraft("");
    setPersonFocusImageDataUrlDraft(person.avatarDataUrl || "");
    if (personFocusUploadInputRef.current) {
      personFocusUploadInputRef.current.value = "";
    }
  };
  const closeResourceModal = () => {
    setResourceModalOpen(false);
    setResourceModalBusy(false);
    setResourceModalError("");
  };
  const closeDeleteDialog = () => {
    setDeleteDialog({ open: false, resourceType: "", resourceId: "" });
  };
  const closeUpcomingCalendarModal = () => {
    setUpcomingCalendarOpen(false);
  };
  const closePlanningCardDetail = () => {
    setPlanningCardDetailId("");
  };
  const resolveUpcomingIconName = (type) => {
    if (type === "Cartao") {
      return "card";
    }
    if (type === "Divida") {
      return "bag";
    }
    if (type === "Parcela") {
      return "stack";
    }
    if (type === "Variavel") {
      return "activity";
    }
    return "home";
  };
  const selectResourceTab = (nextTab) => {
    setResourceTab(nextTab);
    setResourceModalOpen(false);
    setResourceModalError("");
    setResourceActionError("");
    closeDeleteDialog();
  };
  const openResourceModal = () => {
    setResourceActionError("");
    setResourceModalBusy(false);
    setResourceModalError("");
    if (resourceTab === "cards") {
      setCardDraft({
        name: "",
        lastFour: "",
        issuerCode: "",
        brandCode: "",
        limit: "",
        closingDay: "10",
        dueDay: "17"
      });
    } else {
      setAccountDraft({
        bankCode: "",
        agency: "",
        accountNumber: "",
        initialBalance: "",
        initialBalanceDate: todayDate()
      });
    }
    setResourceModalOpen(true);
  };
  const openDeleteDialog = (resourceType, resourceId) => {
    closeResourceModal();
    setResourceActionError("");
    setDeleteDialog({ open: true, resourceType, resourceId });
  };
  const isInPeriod = (dateValue) => matchesPlanningPeriod(dateValue, selectedMonth, mode);
  const isBudgetInPeriod = (periodMonth) => (mode === "annual" ? String(periodMonth).startsWith(selectedMonth.slice(0, 4)) : periodMonth === selectedMonth);
  const expenseCategoryById = useMemo(
    () => new Map(bootstrap.categories.filter((item) => item.type === "expense").map((item) => [item.id, item])),
    [bootstrap.categories]
  );

  const categoryRows = useMemo(() => {
    const expenseCategories = bootstrap.categories.filter((item) => item.type === "expense");
    const budgetByCategory = new Map();
    const variableByCategory = new Map();
    const fixedByCategory = new Map();

    finance.budgets.filter((item) => isBudgetInPeriod(item.periodMonth)).forEach((budget) => {
      budgetByCategory.set(budget.categoryId, (budgetByCategory.get(budget.categoryId) ?? 0) + budget.amountCents);
    });

    finance.variableExpenses.forEach((expense) => {
      if (!isInPeriod(expense.spentDate)) {
        return;
      }

      variableByCategory.set(expense.categoryId, (variableByCategory.get(expense.categoryId) ?? 0) + expense.amountCents);
    });

    finance.fixedOccurrences.forEach((occurrence) => {
      if (!isInPeriod(occurrence.dueDate)) {
        return;
      }

      fixedByCategory.set(occurrence.categoryId, (fixedByCategory.get(occurrence.categoryId) ?? 0) + occurrence.amountCents);
    });

    finance.installmentPlans.forEach((plan) => {
      const periodAmount = sumAmount(plan.occurrences, (occurrence) => isInPeriod(occurrence.dueDate));
      if (periodAmount > 0) {
        fixedByCategory.set(plan.categoryId, (fixedByCategory.get(plan.categoryId) ?? 0) + periodAmount);
      }
    });

    finance.cards.forEach((card) => {
      card.purchases.forEach((purchase) => {
        if (!purchase.categoryId) {
          return;
        }

        const periodAmount = sumAmount(purchase.installments, (installment) => isInPeriod(installment.dueDate));
        if (periodAmount > 0) {
          fixedByCategory.set(purchase.categoryId, (fixedByCategory.get(purchase.categoryId) ?? 0) + periodAmount);
        }
      });
    });

    return expenseCategories
      .map((category) => {
        const variableCents = variableByCategory.get(category.id) ?? 0;
        const fixedCents = fixedByCategory.get(category.id) ?? 0;
        const spentCents = variableCents + fixedCents;
        const budgetCents = budgetByCategory.get(category.id) ?? 0;
        const visible = spentCents > 0 || budgetCents > 0 || isPlanningCustomCategory(category.icon);

        return {
          id: category.id,
          name: category.name,
          icon: category.icon,
          color: category.color,
          glyph: resolveCategoryGlyph(category.icon, category.name),
          variableCents,
          fixedCents,
          spentCents,
          budgetCents,
          ratio: budgetCents > 0 ? spentCents / budgetCents : 0,
          visible
        };
      })
      .filter((item) => item.visible)
      .sort((left, right) => Math.max(right.budgetCents, right.spentCents) - Math.max(left.budgetCents, left.spentCents) || left.name.localeCompare(right.name));
  }, [bootstrap.categories, finance.budgets, finance.cards, finance.fixedOccurrences, finance.installmentPlans, finance.variableExpenses, mode, selectedMonth]);

  const donutSegments = useMemo(() => {
    if (categoryRows.length === 0) {
      return [];
    }

    const basisValues = categoryRows.map((item) => Math.max(item.spentCents, item.budgetCents));
    const totalBasis = basisValues.reduce((sum, value) => sum + value, 0);
    const divisor = totalBasis > 0 ? totalBasis : categoryRows.length;
    let offset = 0;

    return categoryRows.map((item, index) => {
      const basis = totalBasis > 0 ? basisValues[index] : 1;
      const share = basis / Math.max(divisor, 1);
      const segment = {
        ...item,
        share,
        offset
      };
      offset += share;
      return segment;
    });
  }, [categoryRows]);

  const hoveredCategory = categoryRows.find((item) => item.id === hoveredCategoryId) ?? null;
  const focusedCategory = bootstrap.categories.find((item) => item.type === "expense" && item.id === focusedCategoryId) ?? null;
  const variableTotal = categoryRows.reduce((sum, item) => sum + item.variableCents, 0);
  const fixedTotal = categoryRows.reduce((sum, item) => sum + item.fixedCents, 0);
  const variableCategoryCount = categoryRows.filter((item) => item.variableCents > 0).length;
  const fixedCategoryCount = categoryRows.filter((item) => item.fixedCents > 0).length;
  const incomeTotal = sumAmount(finance.incomes, (item) => isInPeriod(item.receivedDate ?? item.expectedDate));
  const debtTotal = finance.debts.reduce(
    (sum, debt) => sum + sumAmount(debt.payments, (payment) => isInPeriod(payment.paidDate)),
    0
  );
  const goalTotal = finance.goals.reduce(
    (sum, goal) => sum + sumAmount(goal.contributions, (contribution) => isInPeriod(contribution.contributedDate)),
    0
  );
  const expenseTotal = variableTotal + fixedTotal;
  const balanceTotal = incomeTotal - expenseTotal - debtTotal - goalTotal;

  const personSummaries = useMemo(() => {
    return bootstrap.people
      .map((person) => {
        const incomeCents = sumAmount(
          finance.incomes.filter((item) => item.personId === person.id),
          (item) => isInPeriod(item.receivedDate ?? item.expectedDate)
        );
        const variableExpenseCents = sumAmount(
          finance.variableExpenses.filter((item) => item.personId === person.id),
          (item) => isInPeriod(item.spentDate)
        );
        const fixedExpenseCents = sumAmount(
          finance.fixedOccurrences.filter((item) => item.personId === person.id),
          (item) => isInPeriod(item.dueDate)
        );
        const installmentExpenseCents = finance.installmentPlans
          .filter((plan) => plan.personId === person.id)
          .reduce((sum, plan) => sum + sumAmount(plan.occurrences, (occurrence) => isInPeriod(occurrence.dueDate)), 0);
        const cardExpenseCents = finance.cards.reduce(
          (sum, card) =>
            sum +
            card.purchases
              .filter((purchase) => purchase.personId === person.id)
              .reduce((inner, purchase) => inner + sumAmount(purchase.installments, (installment) => isInPeriod(installment.dueDate)), 0),
          0
        );
        const debtExpenseCents = finance.debts
          .filter((debt) => debt.personId === person.id)
          .reduce((sum, debt) => sum + sumAmount(debt.payments, (payment) => isInPeriod(payment.paidDate)), 0);

        return {
          id: person.id,
          name: person.name,
          color: person.color,
          avatarDataUrl: person.avatarDataUrl || "",
          isDefault: person.isDefault,
          incomeCents,
          expenseCents: variableExpenseCents + fixedExpenseCents + installmentExpenseCents + cardExpenseCents + debtExpenseCents
        };
      })
      .sort((left, right) => Number(right.isDefault) - Number(left.isDefault) || left.name.localeCompare(right.name));
  }, [bootstrap.people, finance.cards, finance.debts, finance.fixedOccurrences, finance.incomes, finance.installmentPlans, finance.variableExpenses, mode, selectedMonth]);
  const focusedPersonSummary = personSummaries.find((person) => person.id === personFocusPersonId) ?? null;
  const personFocusTransactions = useMemo(() => {
    if (!personFocusPersonId) {
      return [];
    }

    const rows = [];

    finance.incomes.forEach((income) => {
      const dateValue = income.receivedDate ?? income.expectedDate;
      if (income.personId !== personFocusPersonId || !isInPeriod(dateValue)) {
        return;
      }
      rows.push({
        id: `income-${income.id}`,
        date: dateValue,
        title: income.origin || "Ganho",
        kind: "income",
        amountCents: income.amountCents
      });
    });

    finance.variableExpenses.forEach((expense) => {
      if (expense.personId !== personFocusPersonId || !isInPeriod(expense.spentDate)) {
        return;
      }
      rows.push({
        id: `variable-${expense.id}`,
        date: expense.spentDate,
        title: expense.title || "Despesa variavel",
        kind: "variable",
        amountCents: expense.amountCents
      });
    });

    finance.fixedOccurrences.forEach((occurrence) => {
      if (occurrence.personId !== personFocusPersonId || !isInPeriod(occurrence.dueDate)) {
        return;
      }
      rows.push({
        id: `fixed-${occurrence.id}`,
        date: occurrence.dueDate,
        title: occurrence.title || "Despesa fixa",
        kind: "fixed",
        amountCents: occurrence.amountCents
      });
    });

    finance.installmentPlans.forEach((plan) => {
      if (plan.personId !== personFocusPersonId) {
        return;
      }
      plan.occurrences.forEach((occurrence) => {
        if (!isInPeriod(occurrence.dueDate)) {
          return;
        }
        rows.push({
          id: `installment-${occurrence.id}`,
          date: occurrence.dueDate,
          title: `${plan.title} ${occurrence.sequenceNumber}/${plan.installmentCount}`,
          kind: "installment",
          amountCents: occurrence.amountCents
        });
      });
    });

    finance.cards.forEach((card) => {
      card.purchases.forEach((purchase) => {
        if (purchase.personId !== personFocusPersonId) {
          return;
        }
        purchase.installments.forEach((installment) => {
          if (!isInPeriod(installment.dueDate)) {
            return;
          }
          rows.push({
            id: `card-${installment.id}`,
            date: installment.dueDate,
            title: purchase.title || purchase.merchant || `Compra ${card.name}`,
            kind: "card",
            amountCents: installment.amountCents
          });
        });
      });
    });

    finance.debts.forEach((debt) => {
      if (debt.personId !== personFocusPersonId) {
        return;
      }
      debt.payments.forEach((payment) => {
        if (!isInPeriod(payment.paidDate)) {
          return;
        }
        rows.push({
          id: `debt-${payment.id}`,
          date: payment.paidDate,
          title: debt.creditor || "Pagamento de divida",
          kind: "debt",
          amountCents: payment.amountCents
        });
      });
    });

    return rows.sort((left, right) => right.date.localeCompare(left.date));
  }, [
    finance.cards,
    finance.debts,
    finance.fixedOccurrences,
    finance.incomes,
    finance.installmentPlans,
    finance.variableExpenses,
    mode,
    personFocusPersonId,
    selectedMonth
  ]);
  const personFocusTransactionTotalCents = useMemo(
    () => personFocusTransactions.reduce((sum, row) => sum + (row.kind === "income" ? row.amountCents : -row.amountCents), 0),
    [personFocusTransactions]
  );

  useEffect(() => {
    if (personSummaries.length === 0) {
      setActivePersonId("");
      return;
    }

    if (!personSummaries.some((person) => person.id === activePersonId)) {
      setActivePersonId(personSummaries[0].id);
    }
  }, [activePersonId, personSummaries]);

  useEffect(() => {
    if (!personFocusOpen || !personFocusPersonId) {
      return;
    }

    const exists = bootstrap.people.some((person) => person.id === personFocusPersonId);
    if (!exists) {
      closePersonFocusModal();
    }
  }, [bootstrap.people, personFocusOpen, personFocusPersonId]);

  useEffect(() => {
    if (!focusedCategoryId) {
      return;
    }

    const exists = bootstrap.categories.some((item) => item.type === "expense" && item.id === focusedCategoryId);
    if (!exists) {
      setCategoryFocusOpen(false);
      setFocusedCategoryId("");
    }
  }, [bootstrap.categories, focusedCategoryId]);

  useEffect(() => {
    if (mode !== "monthly") {
      return;
    }

    setMonthlyChartAnimated(false);
    const timer = window.setTimeout(() => {
      setMonthlyChartAnimated(true);
    }, 48);

    return () => window.clearTimeout(timer);
  }, [mode, selectedMonth, donutSegments]);

  useEffect(() => {
    return () => {
      if (deleteSuccessTimerRef.current) {
        window.clearTimeout(deleteSuccessTimerRef.current);
      }
    };
  }, []);

  const hasPlanningCategories = categoryRows.length > 0;
  const upcomingEntries = useMemo(() => {
    const entries = [];

    finance.fixedOccurrences.forEach((occurrence) => {
      if (!occurrence.paidDate && isInPeriod(occurrence.dueDate)) {
        const category = expenseCategoryById.get(occurrence.categoryId);
        entries.push({
          id: occurrence.id,
          label: occurrence.title,
          date: occurrence.dueDate,
          amountCents: occurrence.amountCents,
          type: "Fixa",
          glyph: resolveCategoryGlyph(category?.icon, occurrence.title || category?.name || "Fixa"),
          tint: category?.color || "#a9c174"
        });
      }
    });

    finance.installmentPlans.forEach((plan) => {
      const category = expenseCategoryById.get(plan.categoryId);
      plan.occurrences.forEach((occurrence) => {
        if (!occurrence.paidDate && isInPeriod(occurrence.dueDate)) {
          entries.push({
            id: occurrence.id,
            label: `${plan.title} ${occurrence.sequenceNumber}/${plan.installmentCount}`,
            date: occurrence.dueDate,
            amountCents: occurrence.amountCents,
            type: "Parcela",
            glyph: resolveCategoryGlyph(category?.icon, plan.title || category?.name || "Parcela"),
            tint: category?.color || "#b8c68c"
          });
        }
      });
    });

    finance.cards.forEach((card) => {
      if (card.nextStatementDueDate && isInPeriod(card.nextStatementDueDate)) {
        const cardName = String(card.name ?? "").trim();
        const cardIssuer = String(card.issuer ?? "").trim();
        const normalizedName = normalizeSearchText(cardName);
        const normalizedIssuer = normalizeSearchText(cardIssuer);
        const mergedName =
          cardName && cardIssuer && normalizedName !== normalizedIssuer
            ? `${cardName} - ${cardIssuer}`
            : cardName || cardIssuer || "Cartao";
        const finalDigits = resolveCardFinalDigits(card);

        entries.push({
          id: `${card.id}-${card.nextStatementDueDate}`,
          label: `Fatura ${mergedName} - final ${finalDigits}`,
          date: card.nextStatementDueDate,
          amountCents: card.nextStatementAmountCents,
          type: "Cartao",
          glyph: "💳",
          tint: "#bfd2f1"
        });
      }
    });

    finance.debts.forEach((debt) => {
      if (debt.status !== "settled" && isInPeriod(debt.dueDate)) {
        entries.push({
          id: debt.id,
          label: debt.creditor,
          date: debt.dueDate,
          amountCents: debt.currentBalanceCents,
          type: "Divida",
          glyph: "💸",
          tint: "#f0c5d2"
        });
      }
    });

    return entries.sort((left, right) => left.date.localeCompare(right.date));
  }, [expenseCategoryById, finance.cards, finance.debts, finance.fixedOccurrences, finance.installmentPlans, mode, selectedMonth]);
  const upcomingItems = useMemo(() => upcomingEntries.slice(0, 8), [upcomingEntries]);
  const upcomingCalendarEntries = useMemo(() => {
    const entries = [];

    finance.fixedOccurrences.forEach((occurrence) => {
      if (isInPeriod(occurrence.dueDate)) {
        entries.push({
          id: `fixed-${occurrence.id}`,
          label: occurrence.title || "Despesa fixa",
          date: occurrence.dueDate,
          amountCents: occurrence.amountCents,
          type: "Fixa"
        });
      }
    });

    finance.variableExpenses.forEach((expense) => {
      if (isInPeriod(expense.spentDate)) {
        entries.push({
          id: `variable-${expense.id}`,
          label: expense.title || "Despesa variavel",
          date: expense.spentDate,
          amountCents: expense.amountCents,
          type: "Variavel"
        });
      }
    });

    finance.installmentPlans.forEach((plan) => {
      plan.occurrences.forEach((occurrence) => {
        if (isInPeriod(occurrence.dueDate)) {
          entries.push({
            id: `installment-${occurrence.id}`,
            label: `${plan.title} ${occurrence.sequenceNumber}/${plan.installmentCount}`,
            date: occurrence.dueDate,
            amountCents: occurrence.amountCents,
            type: "Parcela"
          });
        }
      });
    });

    finance.cards.forEach((card) => {
      if (card.nextStatementDueDate && isInPeriod(card.nextStatementDueDate)) {
        const cardName = String(card.name ?? "").trim();
        const cardIssuer = String(card.issuer ?? "").trim();
        const normalizedName = normalizeSearchText(cardName);
        const normalizedIssuer = normalizeSearchText(cardIssuer);
        const mergedName =
          cardName && cardIssuer && normalizedName !== normalizedIssuer
            ? `${cardName} - ${cardIssuer}`
            : cardName || cardIssuer || "Cartao";
        const finalDigits = resolveCardFinalDigits(card);

        entries.push({
          id: `card-${card.id}-${card.nextStatementDueDate}`,
          label: `Fatura ${mergedName} - final ${finalDigits}`,
          date: card.nextStatementDueDate,
          amountCents: card.nextStatementAmountCents,
          type: "Cartao"
        });
      }
    });

    finance.debts.forEach((debt) => {
      if (isInPeriod(debt.dueDate)) {
        entries.push({
          id: `debt-${debt.id}`,
          label: debt.creditor || "Divida",
          date: debt.dueDate,
          amountCents: debt.currentBalanceCents,
          type: "Divida"
        });
      }
    });

    return entries.sort((left, right) => left.date.localeCompare(right.date));
  }, [finance.cards, finance.debts, finance.fixedOccurrences, finance.installmentPlans, finance.variableExpenses, mode, selectedMonth]);
  const upcomingItemsByDate = useMemo(() => {
    const map = new Map();
    upcomingCalendarEntries.forEach((item) => {
      if (!map.has(item.date)) {
        map.set(item.date, []);
      }
      map.get(item.date).push(item);
    });
    return map;
  }, [upcomingCalendarEntries]);
  const upcomingCalendarDefaultDate = useMemo(() => {
    const monthPrefix = `${selectedMonth}-`;
    const today = todayDate();
    if (today.startsWith(monthPrefix)) {
      return today;
    }

    const firstWithItems = upcomingCalendarEntries.find((item) => item.date.startsWith(monthPrefix));
    return firstWithItems?.date ?? `${selectedMonth}-01`;
  }, [selectedMonth, upcomingCalendarEntries]);
  const upcomingCalendarCells = useMemo(() => {
    const [yearPart, monthPart] = String(selectedMonth ?? "").split("-");
    const yearValue = Number(yearPart);
    const monthIndex = Number(monthPart) - 1;

    if (!Number.isFinite(yearValue) || !Number.isFinite(monthIndex) || monthIndex < 0 || monthIndex > 11) {
      return [];
    }

    const firstWeekday = new Date(yearValue, monthIndex, 1).getDay();
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(yearValue, monthIndex, index - firstWeekday + 1);
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return {
        date: dateKey,
        day: date.getDate(),
        isCurrentMonth: date.getFullYear() === yearValue && date.getMonth() === monthIndex,
        hasItems: upcomingItemsByDate.has(dateKey)
      };
    });
  }, [selectedMonth, upcomingItemsByDate]);
  const selectedUpcomingCalendarItems = useMemo(
    () => upcomingItemsByDate.get(upcomingCalendarDate) ?? [],
    [upcomingCalendarDate, upcomingItemsByDate]
  );

  useEffect(() => {
    if (!upcomingCalendarOpen) {
      return;
    }

    setUpcomingCalendarDate((current) => {
      const monthPrefix = `${selectedMonth}-`;
      if (current && current.startsWith(monthPrefix)) {
        return current;
      }
      return upcomingCalendarDefaultDate;
    });
  }, [selectedMonth, upcomingCalendarDefaultDate, upcomingCalendarOpen]);

  useEffect(() => {
    if (!upcomingCalendarOpen) {
      return;
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setUpcomingCalendarOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [upcomingCalendarOpen]);

  useEffect(() => {
    if (!planningCardDetailId) {
      return;
    }

    const exists = finance.cards.some((card) => card.id === planningCardDetailId);
    if (!exists) {
      setPlanningCardDetailId("");
    }
  }, [finance.cards, planningCardDetailId]);

  useEffect(() => {
    if (!planningCardDetailId) {
      return;
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setPlanningCardDetailId("");
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [planningCardDetailId]);

  const planningCardThemes = [
    { background: "linear-gradient(180deg, #ef143d 0%, #db0f3a 100%)", foreground: "#fff3f2" },
    { background: "linear-gradient(180deg, #8e16e8 0%, #7312cf 100%)", foreground: "#f8f0ff" },
    { background: "linear-gradient(180deg, #ff7a00 0%, #f26700 100%)", foreground: "#fff7ef" },
    { background: "linear-gradient(180deg, #0f6dff 0%, #0f59d1 100%)", foreground: "#eef5ff" }
  ];
  const bankOptionByValue = useMemo(() => new Map(BANK_INSTITUTION_OPTIONS.map((option) => [option.value, option])), []);
  const bankOptionByLabel = useMemo(
    () => new Map(BANK_INSTITUTION_OPTIONS.map((option) => [normalizeSearchText(option.label), option])),
    []
  );
  const cardBrandByValue = useMemo(() => new Map(CREDIT_CARD_BRAND_OPTIONS.map((option) => [option.value, option])), []);
  const cardBrandByLabel = useMemo(
    () => new Map(CREDIT_CARD_BRAND_OPTIONS.map((option) => [normalizeSearchText(option.label), option])),
    []
  );
  const accountCards = useMemo(() => {
    const records = Array.isArray(finance.bankAccounts) ? finance.bankAccounts : [];
    return records.map((account) => {
      const matchedBank =
        bankOptionByValue.get(account.bankCode) ??
        bankOptionByLabel.get(normalizeSearchText(account.bankName ?? "")) ??
        null;
      const accountLabel = [account.agency ? `Ag. ${account.agency}` : "", account.accountNumber ? account.accountNumber : ""]
        .filter(Boolean)
        .join(" | ");

      return {
        id: account.id,
        bankCode: account.bankCode,
        bankName: account.bankName,
        agency: account.agency,
        accountNumber: account.accountNumber,
        initialBalanceCents: account.initialBalanceCents ?? 0,
        initialBalanceDate: account.initialBalanceDate,
        subtitle: accountLabel || "Conta Bancaria",
        mark: matchedBank?.mark
      };
    });
  }, [bankOptionByLabel, bankOptionByValue, finance.bankAccounts]);
  const selectedYear = selectedMonth.slice(0, 4);
  const availableYears = useMemo(() => {
    const years = new Set([currentYear(), selectedYear]);
    const append = (dateValue) => {
      const yearValue = String(dateValue ?? "").slice(0, 4);
      if (/^\d{4}$/.test(yearValue)) {
        years.add(yearValue);
      }
    };

    finance.incomes.forEach((item) => append(item.receivedDate ?? item.expectedDate));
    finance.variableExpenses.forEach((item) => append(item.spentDate));
    finance.fixedOccurrences.forEach((item) => append(item.dueDate));
    finance.installmentPlans.forEach((plan) => plan.occurrences.forEach((item) => append(item.dueDate)));
    finance.cards.forEach((card) => card.purchases.forEach((purchase) => purchase.installments.forEach((item) => append(item.dueDate))));
    finance.debts.forEach((debt) => {
      append(debt.dueDate);
      debt.payments.forEach((payment) => append(payment.paidDate));
    });
    finance.goals.forEach((goal) => goal.contributions.forEach((item) => append(item.contributedDate)));

    return Array.from(years).sort((left, right) => Number(right) - Number(left));
  }, [
    finance.cards,
    finance.debts,
    finance.fixedOccurrences,
    finance.goals,
    finance.incomes,
    finance.installmentPlans,
    finance.variableExpenses,
    selectedYear
  ]);
  const annualChartRows = useMemo(() => {
    const labels = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
    const rows = labels.map((label, index) => ({
      label,
      monthKey: `${selectedYear}-${String(index + 1).padStart(2, "0")}`,
      incomeCents: 0,
      expenseCents: 0
    }));
    const rowByKey = new Map(rows.map((row) => [row.monthKey, row]));
    const appendIncome = (dateValue, amountCents) => {
      if (!String(dateValue ?? "").startsWith(`${selectedYear}-`)) {
        return;
      }

      const row = rowByKey.get(String(dateValue).slice(0, 7));
      if (row) {
        row.incomeCents += amountCents ?? 0;
      }
    };
    const appendExpense = (dateValue, amountCents) => {
      if (!String(dateValue ?? "").startsWith(`${selectedYear}-`)) {
        return;
      }

      const row = rowByKey.get(String(dateValue).slice(0, 7));
      if (row) {
        row.expenseCents += amountCents ?? 0;
      }
    };

    finance.incomes.forEach((item) => appendIncome(item.receivedDate ?? item.expectedDate, item.amountCents));
    finance.variableExpenses.forEach((item) => appendExpense(item.spentDate, item.amountCents));
    finance.fixedOccurrences.forEach((item) => appendExpense(item.dueDate, item.amountCents));
    finance.installmentPlans.forEach((plan) => plan.occurrences.forEach((item) => appendExpense(item.dueDate, item.amountCents)));
    finance.cards.forEach((card) =>
      card.purchases.forEach((purchase) => purchase.installments.forEach((item) => appendExpense(item.dueDate, item.amountCents)))
    );

    return rows;
  }, [finance.cards, finance.fixedOccurrences, finance.incomes, finance.installmentPlans, finance.variableExpenses, selectedYear]);
  const annualChartMax = useMemo(() => {
    const maxValue = annualChartRows.reduce((max, row) => Math.max(max, row.incomeCents, row.expenseCents), 0);
    return Math.max(maxValue, 1);
  }, [annualChartRows]);
  useEffect(() => {
    if (mode !== "annual") {
      return;
    }

    setAnnualChartAnimated(false);
    const frame = window.requestAnimationFrame(() => {
      setAnnualChartAnimated(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [annualChartRows, mode, selectedYear]);
  const hoveredAnnualChartRow = annualChartRows.find((row) => row.monthKey === hoveredAnnualMonthKey) ?? null;
  const annualCategoryRows = useMemo(() => {
    const selectedIds = new Set(bootstrap.categories.filter((item) => item.type === "expense").map((item) => item.id));
    const uncategorizedCents =
      sumAmount(
        finance.variableExpenses.filter((item) => !item.categoryId || !selectedIds.has(item.categoryId)),
        (item) => String(item.spentDate).startsWith(`${selectedYear}-`)
      ) +
      sumAmount(
        finance.fixedOccurrences.filter((item) => !item.categoryId || !selectedIds.has(item.categoryId)),
        (item) => String(item.dueDate).startsWith(`${selectedYear}-`)
      ) +
      finance.installmentPlans
        .filter((plan) => !plan.categoryId || !selectedIds.has(plan.categoryId))
        .reduce(
          (sum, plan) =>
            sum +
            sumAmount(plan.occurrences, (item) => String(item.dueDate).startsWith(`${selectedYear}-`)),
          0
        ) +
      finance.cards.reduce(
        (sum, card) =>
          sum +
          card.purchases
            .filter((purchase) => !purchase.categoryId || !selectedIds.has(purchase.categoryId))
            .reduce(
              (inner, purchase) =>
                inner + sumAmount(purchase.installments, (item) => String(item.dueDate).startsWith(`${selectedYear}-`)),
              0
            ),
        0
      );
    const rows = [...categoryRows];
    if (uncategorizedCents > 0 || rows.length === 0) {
      rows.push({
        id: "uncategorized",
        name: "Sem categoria",
        color: "#d8dbe0",
        glyph: "?",
        spentCents: uncategorizedCents,
        budgetCents: 0,
        ratio: 0
      });
    }

    const totalSpent = rows.reduce((sum, row) => sum + row.spentCents, 0);
    return rows
      .map((row) => ({
        ...row,
        share: totalSpent > 0 ? row.spentCents / totalSpent : 0
      }))
      .sort((left, right) => right.spentCents - left.spentCents)
      .slice(0, 6);
  }, [
    bootstrap.categories,
    categoryRows,
    finance.cards,
    finance.fixedOccurrences,
    finance.installmentPlans,
    finance.variableExpenses,
    selectedYear
  ]);
  const annualPersonRows = useMemo(() => {
    const rows = personSummaries.filter((person) => person.expenseCents > 0).sort((left, right) => right.expenseCents - left.expenseCents);
    const totalSpent = rows.reduce((sum, row) => sum + row.expenseCents, 0);
    return rows.map((row) => ({ ...row, share: totalSpent > 0 ? row.expenseCents / totalSpent : 0 }));
  }, [personSummaries]);
  const annualIncomeTotal = useMemo(() => annualChartRows.reduce((sum, row) => sum + row.incomeCents, 0), [annualChartRows]);
  const annualExpenseTotal = useMemo(() => annualChartRows.reduce((sum, row) => sum + row.expenseCents, 0), [annualChartRows]);
  const annualTopCategory = annualCategoryRows[0] ?? null;
  const annualTopPerson = annualPersonRows[0] ?? null;
  const annualSavingsRate = annualIncomeTotal > 0 ? (annualIncomeTotal - annualExpenseTotal) / annualIncomeTotal : 0;
  const annualMonthlyAverageExpense = annualExpenseTotal / 12;
  const annualTip =
    annualTopCategory && annualTopCategory.spentCents > 0
      ? `Foque em reduzir os gastos de “${annualTopCategory.name}”.`
      : "Mantenha as despesas distribuídas e revise categorias sem orçamento.";
  const selectedCardBankOption = bankOptionByValue.get(cardDraft.issuerCode) ?? null;
  const selectedCardBrandOption = cardBrandByValue.get(cardDraft.brandCode) ?? null;
  const selectedAccountBankOption = bankOptionByValue.get(accountDraft.bankCode) ?? null;
  const planningDetailCard = finance.cards.find((card) => card.id === planningCardDetailId) ?? null;
  const planningDetailCardIndex = planningDetailCard ? Math.max(finance.cards.findIndex((card) => card.id === planningDetailCard.id), 0) : 0;
  const planningDetailBankOption = planningDetailCard
    ? bankOptionByLabel.get(normalizeSearchText(planningDetailCard.issuer ?? "")) ??
      bankOptionByLabel.get(normalizeSearchText(planningDetailCard.name ?? "")) ??
      null
    : null;
  const planningDetailBrandOption = planningDetailCard
    ? cardBrandByLabel.get(normalizeSearchText(planningDetailCard.brand ?? "")) ?? null
    : null;
  const planningDetailTheme = planningCardThemes[planningDetailCardIndex % planningCardThemes.length];
  const planningDetailBankTheme = planningDetailBankOption
    ? CARD_DETAIL_THEME_BY_BANK[planningDetailBankOption.value as keyof typeof CARD_DETAIL_THEME_BY_BANK] ?? null
    : null;
  const planningDetailBankLogoUrl = planningDetailBankOption
    ? CARD_DETAIL_LOGO_BY_BANK[planningDetailBankOption.value as keyof typeof CARD_DETAIL_LOGO_BY_BANK] ?? planningDetailBankOption.logoUrl
    : "";
  const planningDetailBankOptionWithLogo = planningDetailBankOption
    ? { ...planningDetailBankOption, logoUrl: planningDetailBankLogoUrl || planningDetailBankOption.logoUrl }
    : null;
  const planningDetailIsCompactLogoBank =
    planningDetailBankOption?.value === "nubank" || planningDetailBankOption?.value === "banco-do-brasil";
  const planningDetailVisualTheme = planningDetailBankOption
    ? {
        background: planningDetailBankTheme?.background ?? planningDetailBankOption.background,
        foreground: planningDetailBankTheme?.foreground ?? "#ffffff"
      }
    : { background: planningDetailTheme.background, foreground: planningDetailTheme.foreground };
  const planningDetailFinalDigits = planningDetailCard ? resolveCardFinalDigits(planningDetailCard) : "";
  const planningDetailMark = planningDetailCard
    ? (
        planningDetailBankOption?.mark ||
        planningDetailBrandOption?.mark ||
        (planningDetailCard.issuer || planningDetailCard.brand || planningDetailCard.name || "CC")
          .replace(/[^a-z0-9]/gi, "")
          .slice(0, 2)
          .toUpperCase() ||
        "CC"
      )
    : "CC";
  const planningDetailHasPendingStatement = Boolean(planningDetailCard?.nextStatementDueDate && planningDetailCard?.nextStatementAmountCents > 0);
  const planningDetailInstallments = useMemo(() => {
    if (!planningDetailCard) {
      return [];
    }

    return [...planningDetailCard.installments]
      .filter((installment) => installment.dueDate.slice(0, 7) === selectedMonth)
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate));
  }, [planningDetailCard, selectedMonth]);
  const planningDetailStatementEntries = useMemo(() => {
    if (!planningDetailCard) {
      return [];
    }

    const purchaseMap = new Map(planningDetailCard.purchases.map((purchase) => [purchase.id, purchase]));

    return planningDetailInstallments.map((installment) => {
      const purchase = purchaseMap.get(installment.purchaseId);

      return {
        id: installment.id,
        title: purchase?.title || `Parcela ${installment.sequenceNumber}`,
        amountCents: installment.amountCents,
        dueDate: installment.dueDate
      };
    });
  }, [planningDetailCard, planningDetailInstallments]);
  const planningDetailMonthlyAmountCents = planningDetailStatementEntries.reduce((sum, entry) => sum + (entry.amountCents ?? 0), 0);
  const planningDetailLimitRemainingCents = planningDetailCard
    ? Math.max(planningDetailCard.limitCents - planningDetailMonthlyAmountCents, 0)
    : 0;
  const refreshPlanningData = async () => {
    const [nextBootstrap] = await Promise.all([getJson("/api/app/bootstrap"), Promise.resolve(onRefresh())]);
    onBootstrapRefresh(nextBootstrap);
  };

  const submitResourceModal = async (event) => {
    event.preventDefault();
    setResourceModalBusy(true);
    setResourceModalError("");

    try {
      if (resourceTab === "cards") {
        if (!selectedCardBankOption) {
          throw new Error("Selecione um banco.");
        }
        if (!selectedCardBrandOption) {
          throw new Error("Selecione uma bandeira.");
        }

        const digits = String(cardDraft.lastFour ?? "").replace(/\D/g, "");
        if (digits.length > 0 && digits.length < 4) {
          throw new Error("Final do cartao deve ter 4 digitos.");
        }

        await postJson("/api/cards", {
          name: cardDraft.name,
          issuer: selectedCardBankOption.label,
          brand: selectedCardBrandOption.label,
          limit: cardDraft.limit,
          closingDay: Number(cardDraft.closingDay || "10"),
          dueDay: Number(cardDraft.dueDay || "17"),
          lastFour: digits.length === 0 ? undefined : digits.slice(-4),
          color: selectedCardBankOption.foreground
        });
      } else {
        if (!selectedAccountBankOption) {
          throw new Error("Selecione um banco.");
        }

        await postJson("/api/bank-accounts", {
          bankCode: selectedAccountBankOption.value,
          bankName: selectedAccountBankOption.label,
          agency: accountDraft.agency,
          accountNumber: accountDraft.accountNumber,
          initialBalance: accountDraft.initialBalance || "0",
          initialBalanceDate: accountDraft.initialBalanceDate
        });
      }

      await refreshPlanningData();
      closeResourceModal();
    } catch (error) {
      setResourceModalError(error instanceof Error ? error.message : "Nao foi possivel salvar.");
    } finally {
      setResourceModalBusy(false);
    }
  };

  const confirmDeleteResource = async () => {
    const resourceId = deleteDialog.resourceId;
    if (!resourceId) {
      return;
    }

    setDeletingResourceId(resourceId);
    setResourceActionError("");

    try {
      if (deleteDialog.resourceType === "card") {
        await deleteJson(`/api/cards/${resourceId}`);
      } else if (deleteDialog.resourceType === "account") {
        await deleteJson(`/api/bank-accounts/${resourceId}`);
      } else if (deleteDialog.resourceType === "person") {
        await deleteJson(`/api/people/${resourceId}`);
      }

      await refreshPlanningData();
      closeDeleteDialog();
      setDeleteSuccessOpen(true);
      if (deleteSuccessTimerRef.current) {
        window.clearTimeout(deleteSuccessTimerRef.current);
      }
      deleteSuccessTimerRef.current = window.setTimeout(() => {
        setDeleteSuccessOpen(false);
        deleteSuccessTimerRef.current = null;
      }, 1300);
    } catch (error) {
      setResourceActionError(
        error instanceof Error
          ? error.message
          : deleteDialog.resourceType === "card"
            ? "Nao foi possivel excluir o cartao."
            : deleteDialog.resourceType === "account"
              ? "Nao foi possivel excluir a conta bancaria."
              : "Nao foi possivel excluir a pessoa."
      );
      closeDeleteDialog();
    } finally {
      setDeletingResourceId("");
    }
  };
  const personTransactionKindMeta = (kind) => {
    const normalized = String(kind ?? "").toLowerCase();
    if (normalized === "income") {
      return { label: "Ganho", tone: "income", sign: "+" };
    }
    if (normalized === "variable") {
      return { label: "Variavel", tone: "variable", sign: "-" };
    }
    if (normalized === "fixed") {
      return { label: "Fixa", tone: "fixed", sign: "-" };
    }
    if (normalized === "installment") {
      return { label: "Parcela", tone: "installment", sign: "-" };
    }
    if (normalized === "card") {
      return { label: "Cartao", tone: "card", sign: "-" };
    }
    return { label: "Divida", tone: "debt", sign: "-" };
  };
  const savePersonFocusEdit = async (event) => {
    event.preventDefault();
    if (!personFocusPersonId) {
      return;
    }

    const name = personFocusNameDraft.trim();
    if (!name) {
      setPersonFocusError("Informe o nome da pessoa.");
      return;
    }

    setPersonFocusBusy(true);
    setPersonFocusError("");
    try {
      await patchJson(`/api/people/${personFocusPersonId}`, {
        name,
        avatarDataUrl: personFocusImageDataUrlDraft || null
      });
      await refreshPlanningData();
      closePersonFocusModal();
    } catch (error) {
      setPersonFocusError(error instanceof Error ? error.message : "Nao foi possivel atualizar a pessoa.");
    } finally {
      setPersonFocusBusy(false);
    }
  };
  const deletePersonFromFocus = () => {
    if (!personFocusPersonId) {
      return;
    }

    openDeleteDialog("person", personFocusPersonId);
  };
  const togglePlanningMode = () => {
    const nextMode = mode === "monthly" ? "annual" : "monthly";
    if (nextMode === "monthly") {
      setMonthlyChartAnimated(false);
      setCategoryChartHovering(false);
      setHoveredCategoryId("");
    } else {
      setAnnualChartAnimated(false);
      setHoveredAnnualMonthKey("");
    }
    setMode(nextMode);
  };

  return (
    <div className="planning-page">
      <section className="planning-page__hero">
        <div>
          <h1>Planejamento de {profileName}</h1>
        </div>

        <div className="planning-page__controls">
          <div className="planning-page__mode">
            <span className={classNames("planning-page__mode-label", mode === "monthly" && "planning-page__mode-label-active")}>
              Mensal
            </span>
            <button
              aria-label={mode === "monthly" ? "Alternar para anual" : "Alternar para mensal"}
              aria-pressed={mode === "annual"}
              className={classNames("planning-page__switch", mode === "annual" && "planning-page__switch-active")}
              onClick={togglePlanningMode}
              type="button"
            >
              <span className="planning-page__switch-thumb" />
            </button>
            <span className={classNames("planning-page__mode-label", mode === "annual" && "planning-page__mode-label-active")}>
              Anual
            </span>
          </div>
          {mode === "monthly" ? (
            <label className="planning-page__month">
              <span>{formatMonthChip(selectedMonth)}</span>
              <i aria-hidden="true">▾</i>
              <input className="planning-page__month-native" onChange={(event) => setSelectedMonth(event.target.value)} type="month" value={selectedMonth} />
            </label>
          ) : (
            <label className="planning-page__year">
              <span>{selectedYear}</span>
              <i aria-hidden="true">▾</i>
              <select
                onChange={(event) =>
                  setSelectedMonth(`${event.target.value}-${String(selectedMonth).slice(5, 7) || "01"}`)
                }
                value={selectedYear}
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </section>

      <div className="planning-page__stats">
        <article className="planning-stat">
          <span>Total de ganhos</span>
          <strong>{asCurrency(incomeTotal, locale, currency)}</strong>
        </article>
        <article className="planning-stat">
          <span>Total de despesas</span>
          <strong>{asCurrency(expenseTotal, locale, currency)}</strong>
        </article>
        <article className="planning-stat">
          <span>Total de dividas</span>
          <strong>{asCurrency(debtTotal, locale, currency)}</strong>
        </article>
        <article className="planning-stat">
          <span>Total em economias</span>
          <strong>{asCurrency(goalTotal, locale, currency)}</strong>
        </article>
        <article className="planning-stat planning-stat-highlight">
          <span>{mode === "annual" ? "Total economizando" : "Saldo disponivel"}</span>
          <strong>{asCurrency(mode === "annual" ? goalTotal : balanceTotal, locale, currency)}</strong>
        </article>
      </div>

      {mode === "annual" ? (
        <div className="planning-annual-layout">
          <section className="planning-card planning-annual-card planning-annual-card-chart">
            <div className="planning-annual-chart__legend">
              <span>
                <i className="planning-annual-chart__dot planning-annual-chart__dot-income" />
                Receitas
              </span>
              <span>
                <i className="planning-annual-chart__dot planning-annual-chart__dot-expense" />
                Despesas
              </span>
            </div>

            <div className="planning-annual-chart">
              {annualChartRows.map((row, rowIndex) => (
                <article
                  className="planning-annual-chart__column"
                  key={row.monthKey}
                  onMouseLeave={() => setHoveredAnnualMonthKey("")}
                >
                  <div className="planning-annual-chart__bars">
                    {hoveredAnnualChartRow?.monthKey === row.monthKey && (row.incomeCents > 0 || row.expenseCents > 0) ? (
                      <div
                        className="planning-annual-chart__tooltip"
                        style={{ left: `${annualTooltipPosition.x}px`, top: `${annualTooltipPosition.y}px` }}
                      >
                        <strong>{row.label}</strong>
                        <span>
                          <i className="planning-annual-chart__dot planning-annual-chart__dot-income" />
                          {asCurrency(row.incomeCents, locale, currency)}
                        </span>
                        <span>
                          <i className="planning-annual-chart__dot planning-annual-chart__dot-expense" />
                          {asCurrency(row.expenseCents, locale, currency)}
                        </span>
                      </div>
                    ) : null}
                    <span
                      className="planning-annual-chart__bar planning-annual-chart__bar-income"
                      onMouseEnter={(event) => {
                        setHoveredAnnualMonthKey(row.monthKey);
                        setAnnualTooltipPosition(resolveTooltipPosition(event, { minY: 40, marginX: 10 }));
                      }}
                      onMouseMove={(event) => setAnnualTooltipPosition(resolveTooltipPosition(event, { minY: 40, marginX: 10 }))}
                      style={{
                        height: `${annualChartAnimated ? (row.incomeCents / annualChartMax) * 100 : 0}%`,
                        transitionDelay: `${rowIndex * 42}ms`
                      }}
                    />
                    <span
                      className="planning-annual-chart__bar planning-annual-chart__bar-expense"
                      onMouseEnter={(event) => {
                        setHoveredAnnualMonthKey(row.monthKey);
                        setAnnualTooltipPosition(resolveTooltipPosition(event, { minY: 40, marginX: 10 }));
                      }}
                      onMouseMove={(event) => setAnnualTooltipPosition(resolveTooltipPosition(event, { minY: 40, marginX: 10 }))}
                      style={{
                        height: `${annualChartAnimated ? (row.expenseCents / annualChartMax) * 100 : 0}%`,
                        transitionDelay: `${rowIndex * 42 + 85}ms`
                      }}
                    />
                  </div>
                  <small>{row.label}</small>
                </article>
              ))}
            </div>
          </section>

          <section className="planning-card planning-annual-card planning-annual-card-people">
            <div className="planning-card__head">
              <h2>Gastos por Pessoa - Rank Anual</h2>
              <button className="planning-card__plus" onClick={() => setPersonModalOpen(true)} type="button">
                <AppIcon name="plus" />
              </button>
            </div>

            {annualPersonRows.length === 0 ? (
              <div className="planning-card__empty">
                <span>☺</span>
                <p>Ainda não há nada aqui!</p>
              </div>
            ) : (
              <div className="planning-annual-person-list">
                {annualPersonRows.map((person) => (
                  <article className="planning-annual-person-row planning-annual-person-row-clickable" key={person.id} onClick={() => openPersonFocusModal(person.id)}>
                    <span className="planning-annual-person-row__avatar" style={{ color: person.color || "#98a1ae" }}>
                      {person.avatarDataUrl ? <img alt={person.name} src={person.avatarDataUrl} /> : getInitials(person.name) || "IP"}
                    </span>
                    <div className="planning-annual-person-row__content">
                      <strong>{person.name}</strong>
                      <p>{asCurrency(person.expenseCents, locale, currency)}</p>
                    </div>
                    <span>{asPercent(person.share)}</span>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="planning-card planning-annual-card planning-annual-card-categories">
            <h2>Rank - Gastos em Categorias</h2>
            <div className="planning-annual-category-list">
              {annualCategoryRows.map((row) => (
                <article className="planning-annual-category-row" key={row.id} onClick={() => openCategoryFocus(row.id)}>
                  <span className="planning-annual-category-row__icon" style={{ background: row.color || "#d8dbe0" }}>
                    {row.glyph || "•"}
                  </span>
                  <div className="planning-annual-category-row__content">
                    <strong>{row.name}</strong>
                    <p>
                      {asCurrency(row.spentCents, locale, currency)} · {asPercent(row.share)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="planning-card planning-annual-card planning-annual-card-insights">
            <h2>Visões sobre {selectedYear}</h2>
            <div className="planning-annual-insights-list">
              <article className="planning-annual-insight-item">
                <span className="planning-annual-insight-item__icon" style={{ background: annualTopCategory?.color || "#eceff3" }}>
                  {annualTopCategory?.glyph || "🏠"}
                </span>
                <div>
                  <strong>Maior categoria</strong>
                  <p>
                    {annualTopCategory
                      ? `${annualTopCategory.name} · ${asCurrency(annualTopCategory.spentCents, locale, currency)} (${asPercent(annualTopCategory.share)})`
                      : "Sem dados"}
                  </p>
                </div>
              </article>
              <article className="planning-annual-insight-item">
                <span className="planning-annual-insight-item__icon">👤</span>
                <div>
                  <strong>Quem mais gastou</strong>
                  <p>{annualTopPerson ? `${annualTopPerson.name} · ${asCurrency(annualTopPerson.expenseCents, locale, currency)}` : "Sem dados"}</p>
                </div>
              </article>
              <article className="planning-annual-insight-item">
                <span className="planning-annual-insight-item__icon">💸</span>
                <div>
                  <strong>Despesas do ano</strong>
                  <p>
                    {asCurrency(annualExpenseTotal, locale, currency)} · média mensal:{" "}
                    {asCurrency(annualMonthlyAverageExpense, locale, currency)}
                  </p>
                </div>
              </article>
              <article className="planning-annual-insight-item">
                <span className="planning-annual-insight-item__icon">💰</span>
                <div>
                  <strong>Receitas do ano</strong>
                  <p>
                    {asCurrency(annualIncomeTotal, locale, currency)} · taxa de poupança:{" "}
                    {new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
                      annualSavingsRate
                    )}
                  </p>
                </div>
              </article>
              <article className="planning-annual-tip">
                <span>
                  <AppIcon name="bulb" />
                </span>
                <div>
                  <strong>Dica financeira</strong>
                  <p>{annualTip}</p>
                </div>
              </article>
            </div>
          </section>
        </div>
      ) : (
        <div className="planning-layout">
        <div className="planning-layout__column planning-layout__column-left">
          <section className="planning-card planning-card-category">
            <div className="planning-card__head">
              <h2>Despesas por categoria</h2>
              <button className="planning-card__plus" onClick={() => setCategoryModalOpen(true)} type="button">
                <AppIcon name="plus" />
              </button>
            </div>

            <div className="planning-category-card__content">
              <div className="planning-category-card__chart">
                {categoryRows.length === 0 ? (
                  <div className="planning-card__empty planning-card__empty-chart">
                    <span>☺</span>
                    <p>Ainda nao ha nada aqui!</p>
                  </div>
                ) : null}

                <div
                  className="planning-category-card__donut-wrap"
                  onMouseEnter={() => setCategoryChartHovering(true)}
                  onMouseLeave={() => setCategoryChartHovering(false)}
                  onMouseMove={(event) =>
                    setCategoryTooltipPosition(
                      resolveTooltipPosition(event, {
                        container: categoryDonutWrapRef.current,
                        marginX: 22,
                        minY: 54
                      })
                    )
                  }
                  ref={categoryDonutWrapRef}
                >
                  <svg className="planning-category-card__donut" viewBox="0 0 240 240">
                    <circle cx="120" cy="120" fill="none" r="76" stroke="#d9dde2" strokeWidth="38" />
                    {donutSegments.map((segment, segmentIndex) => {
                      const circumference = 2 * Math.PI * 76;
                      const active = hoveredCategoryId === segment.id;
                      const segmentLength = circumference * segment.share;
                      const baseDashOffset = -circumference * segment.offset;
                      const animatedDashOffset = baseDashOffset + (monthlyChartAnimated ? 0 : segmentLength);
                      return (
                        <circle
                          className={classNames(active && "planning-category-card__segment-active")}
                          cx="120"
                          cy="120"
                          fill="none"
                          key={segment.id}
                          onClick={() => openCategoryFocus(segment.id)}
                          onMouseEnter={(event) => {
                            setHoveredCategoryId(segment.id);
                            setCategoryTooltipPosition(
                              resolveTooltipPosition(event, {
                                container: categoryDonutWrapRef.current,
                                marginX: 22,
                                minY: 54
                              })
                            );
                          }}
                          onMouseLeave={() => setHoveredCategoryId("")}
                          r="76"
                          stroke={segment.spentCents > 0 || segment.budgetCents > 0 ? segment.color : "#cfd5dc"}
                          strokeLinecap="butt"
                          strokeWidth="38"
                          style={{
                            strokeDasharray: `${segmentLength} ${circumference}`,
                            strokeDashoffset: animatedDashOffset,
                            transitionDelay: `${segmentIndex * 72}ms`
                          }}
                          transform="rotate(-90 120 120)"
                        />
                      );
                    })}
                  </svg>

                  <div className="planning-category-card__center">
                    <span>Variaveis ({variableCategoryCount})</span>
                    <strong>{asCurrency(variableTotal, locale, currency)}</strong>
                    <span>Fixas ({fixedCategoryCount})</span>
                    <strong>{asCurrency(fixedTotal, locale, currency)}</strong>
                  </div>

                  {hoveredCategory && categoryChartHovering ? (
                    <div
                      className="planning-category-card__tooltip"
                      style={{ left: `${categoryTooltipPosition.x}px`, top: `${categoryTooltipPosition.y}px` }}
                    >
                      <strong>{hoveredCategory.name}</strong>
                      <span>
                        <i style={{ background: hoveredCategory.color }} />
                        {hoveredCategory.budgetCents > 0
                          ? `Consumido ${asCurrency(hoveredCategory.spentCents, locale, currency)} de ${asCurrency(hoveredCategory.budgetCents, locale, currency)}`
                          : hoveredCategory.spentCents > 0
                            ? `Movimentado ${asCurrency(hoveredCategory.spentCents, locale, currency)}`
                            : "Sem movimentacao neste periodo"}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="planning-category-card__list">
                {categoryRows.map((item) => (
                  <article
                    className={classNames("planning-category-row", hoveredCategoryId === item.id && "planning-category-row-active")}
                    key={item.id}
                    onClick={() => openCategoryFocus(item.id)}
                    onMouseEnter={() => setHoveredCategoryId(item.id)}
                    onMouseLeave={() => setHoveredCategoryId("")}
                  >
                    <div className="planning-category-row__identity">
                      <span className="planning-category-row__icon" style={{ background: item.color }}>
                        {item.glyph}
                      </span>
                      <div>
                        <strong>{item.name}</strong>
                        <p>
                          {asCurrency(item.spentCents, locale, currency)} | {asCurrency(item.budgetCents, locale, currency)}
                        </p>
                      </div>
                    </div>
                    <div className="planning-category-row__metrics">
                      <span>{item.budgetCents > 0 ? `${Math.round(item.ratio * 1000) / 10}%` : "0,0%"}</span>
                      <div className="planning-category-row__track">
                        <div className="planning-category-row__fill" style={{ background: item.color, width: `${Math.min(item.ratio * 100, 100)}%` }} />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="planning-card planning-card-upcoming">
            <div className="planning-card__head">
              <h2>Próximos Vencimentos</h2>
              <button
                aria-label="Abrir agenda de vencimentos"
                className="planning-card__icon-note"
                onClick={() => setUpcomingCalendarOpen(true)}
                title="Abrir agenda"
                type="button"
              >
                <AppIcon name="calendar" />
              </button>
            </div>

            {!hasPlanningCategories ? (
              <div className="planning-card__empty planning-upcoming-static">
                <span>⌛</span>
                <p>Pendente da criacao de categoria.</p>
              </div>
            ) : upcomingItems.length === 0 ? (
              <div className="planning-card__empty">
                <span>☺</span>
                <p>Ainda nao ha nada aqui!</p>
              </div>
            ) : (
              <div className="planning-upcoming-list">
                {upcomingItems.map((item) => (
                  <article className="planning-upcoming-row" key={`${item.type}-${item.id}-${item.date}`}>
                    <span className="planning-upcoming-row__icon" style={{ background: item.tint || "#a9c174" }}>
                      <span aria-hidden="true">{item.glyph || "🏠"}</span>
                    </span>
                    <div className="planning-upcoming-row__content">
                      <strong>{item.label}</strong>
                      <p>{asCurrency(item.amountCents, locale, currency)} - {upcomingDateFormatter.format(new Date(`${item.date}T12:00:00`))}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="planning-layout__column planning-layout__column-right">
          <section className="planning-card planning-card-person">
            <div className="planning-card__head">
              <h2>Resumo por Pessoa</h2>
              <div className="planning-card__head-actions">
                <button className="planning-card__pill" onClick={() => navigate("/pessoas")} type="button">
                  Proteja sua Família
                </button>
                <button className="planning-card__plus" onClick={() => setPersonModalOpen(true)} type="button">
                  <AppIcon name="plus" />
                </button>
              </div>
            </div>

            {personSummaries.length > 0 ? (
              <div className="planning-person-card">
                {personSummaries.map((person) => (
                  <button
                    className={classNames("planning-person-card__member", activePersonId === person.id && "planning-person-card__member-active")}
                    key={person.id}
                    onClick={() => openPersonFocusModal(person.id)}
                    type="button"
                  >
                    <span className="planning-person-card__identity">
                      <span className="planning-person-card__avatar" style={{ color: person.color || "#a0aec0" }}>
                        {person.avatarDataUrl ? <img alt={person.name} src={person.avatarDataUrl} /> : <AppIcon name="person" />}
                      </span>
                      <span className="planning-person-card__avatar-name">{person.name || "Pessoa"}</span>
                    </span>
                    <span className="planning-person-card__totals">
                      <span>Saidas</span>
                      <strong>{asCurrency(person.expenseCents, locale, currency)}</strong>
                      <span>Ganhos</span>
                      <strong>{asCurrency(person.incomeCents, locale, currency)}</strong>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="planning-card__empty">
                <span>☺</span>
                <p>Adicione pessoas para acompanhar ganhos e saidas individuais.</p>
              </div>
            )}
          </section>

          <section className="planning-card planning-card-resource">
            <div className="planning-card__head">
              <div className="planning-tabbar">
                <button
                  className={classNames("planning-tabbar__item", resourceTab === "cards" && "planning-tabbar__item-active")}
                  onClick={() => selectResourceTab("cards")}
                  type="button"
                >
                  Cartoes de Credito
                </button>
                <button
                  className={classNames("planning-tabbar__item", resourceTab === "accounts" && "planning-tabbar__item-active")}
                  onClick={() => selectResourceTab("accounts")}
                  type="button"
                >
                  Contas Bancarias
                </button>
              </div>
              <button
                className="planning-card__plus"
                onClick={openResourceModal}
                type="button"
              >
                <AppIcon name="plus" />
              </button>
            </div>

            {resourceActionError ? <p className="planning-resource-error">{resourceActionError}</p> : null}

            {resourceTab === "cards" ? (
              finance.cards.length === 0 ? (
                <div className="planning-card__empty">
                  <span>☺</span>
                  <p>Ainda nao ha nada aqui!</p>
                </div>
              ) : (
                <div className="planning-resource-list">
                  {finance.cards.map((card, index) => {
                    const selectedBank =
                      bankOptionByLabel.get(normalizeSearchText(card.issuer ?? "")) ??
                      bankOptionByLabel.get(normalizeSearchText(card.name ?? "")) ??
                      null;
                    const selectedBrand = cardBrandByLabel.get(normalizeSearchText(card.brand ?? "")) ?? null;
                    const fallbackTheme = planningCardThemes[index % planningCardThemes.length];
                    const theme = selectedBank ? { background: selectedBank.background, foreground: selectedBank.foreground } : fallbackTheme;
                    const finalDigits = resolveCardFinalDigits(card);
                    const cardMark =
                      selectedBrand?.mark ||
                      selectedBank?.mark ||
                      (card.issuer || card.brand || card.name || "CC")
                        .replace(/[^a-z0-9]/gi, "")
                        .slice(0, 2)
                        .toUpperCase() ||
                      "CC";
                    const cardVisualOption = selectedBank || selectedBrand;
                    const cardVisualLogoUrl = cardVisualOption?.logoUrl || "";
                    const cardVisualStyle = cardVisualLogoUrl
                      ? {
                          backgroundImage: `url("${cardVisualLogoUrl}")`,
                          backgroundRepeat: "no-repeat",
                          backgroundPosition: "center",
                          backgroundSize: "cover",
                          color: theme.foreground
                        }
                      : { background: theme.background, color: theme.foreground };

                    return (
                      <article
                        className="planning-resource-card planning-resource-card-credit planning-resource-card-clickable"
                        key={card.id}
                        onClick={() => setPlanningCardDetailId(card.id)}
                      >
                        <button
                          className="planning-resource-card__delete planning-resource-card__delete-card"
                          disabled={deletingResourceId === card.id}
                          onClick={(event) => {
                            event.stopPropagation();
                            openDeleteDialog("card", card.id);
                          }}
                          title="Excluir cartao"
                          type="button"
                        >
                          <AppIcon name="trash" />
                        </button>

                        <div className="planning-resource-card__visual" style={cardVisualStyle}>
                          {cardVisualLogoUrl ? null : (
                            <div className="planning-resource-card__visual-logo">
                              <PlanningLogoBadge fallback={cardMark} large option={cardVisualOption} variant="watermark" />
                            </div>
                          )}
                          <p>{card.name || selectedBank?.label || card.issuer || card.brand || "Cartao de Credito"}</p>
                        </div>

                        <div className="planning-resource-card__body">
                          <div className="planning-resource-card__body-head">
                            <strong>{selectedBank?.label || card.issuer || card.brand || "Cartao de Credito"}</strong>
                            <p>
                              Final {finalDigits} - {selectedBrand?.label || card.brand || card.issuer || "Mastercard"}
                            </p>
                          </div>

                          <div className="planning-resource-card__metrics">
                            <p>
                              <b>Gasto:</b> {asCurrency(card.currentSpendCents, locale, currency)}
                            </p>
                            <p>
                              <b>Limite:</b> {asCurrency(card.limitCents, locale, currency)}
                            </p>
                          </div>

                          <div className="planning-resource-card__chips">
                            <span>
                              <AppIcon name="calendar" />
                              Fechamento: {card.closingDay}
                            </span>
                            <span>
                              <AppIcon name="calendar" />
                              Vencimento: {card.dueDay}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )
            ) : (
              accountCards.length === 0 ? (
                <div className="planning-card__empty">
                  <span>☺</span>
                  <p>Ainda nao ha nada aqui!</p>
                </div>
              ) : (
                <div className="planning-resource-list">
                  {accountCards.map((account, index) => {
                    const selectedBank =
                      bankOptionByValue.get(account.bankCode) ??
                      bankOptionByLabel.get(normalizeSearchText(account.bankName ?? "")) ??
                      null;
                    const fallbackTheme = planningCardThemes[index % planningCardThemes.length];
                    const theme = selectedBank ? { background: selectedBank.background, foreground: selectedBank.foreground } : fallbackTheme;
                    const accountVisualLogoUrl = selectedBank?.logoUrl || "";
                    const accountVisualStyle = accountVisualLogoUrl
                      ? {
                          backgroundImage: `url("${accountVisualLogoUrl}")`,
                          backgroundRepeat: "no-repeat",
                          backgroundPosition: "center",
                          backgroundSize: "cover",
                          color: theme.foreground
                        }
                      : { background: theme.background, color: theme.foreground };
                    const accountMark =
                      selectedBank?.mark ||
                      account.mark ||
                      String(account.bankName ?? "")
                        .split(" ")
                        .map((part) => part[0] || "")
                        .join("")
                        .slice(0, 2)
                        .toUpperCase() ||
                      "CB";

                    return (
                      <article className="planning-resource-card planning-resource-card-bank" key={account.id}>
                        <button
                          className="planning-resource-card__delete"
                          disabled={deletingResourceId === account.id}
                          onClick={(event) => {
                            event.stopPropagation();
                            openDeleteDialog("account", account.id);
                          }}
                          title="Excluir conta bancaria"
                          type="button"
                        >
                          <AppIcon name="trash" />
                        </button>

                        <div className="planning-resource-card__visual" style={accountVisualStyle}>
                          {accountVisualLogoUrl ? null : (
                            <div className="planning-resource-card__visual-logo">
                              <PlanningLogoBadge fallback={accountMark} large option={selectedBank} variant="watermark" />
                            </div>
                          )}
                          <p>{account.subtitle}</p>
                        </div>

                        <div className="planning-resource-card__body">
                          <div className="planning-resource-card__body-head">
                            <strong>{selectedBank?.label || account.bankName || "Conta Bancaria"}</strong>
                            <p>{account.subtitle || "Conta corrente"}</p>
                          </div>

                          <div className="planning-resource-card__metrics">
                            <p>
                              <b>Saldo inicial:</b> {asCurrency(account.initialBalanceCents, locale, currency)}
                            </p>
                            <p>
                              <b>Data:</b> {formatLongDate(account.initialBalanceDate, locale)}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )
            )}
          </section>
        </div>
        </div>
      )}

      {planningDetailCard ? (
        <div className="planner-modal-backdrop planning-card-detail-modal-backdrop" onClick={closePlanningCardDetail}>
          <div className="planning-card-detail-modal" onClick={(event) => event.stopPropagation()}>
            <div className="page-stack cards-detail-page">
              <section className="cards-detail-head">
                <div className="cards-detail-head__title">
                  <button className="cards-detail-head__back" onClick={closePlanningCardDetail} type="button">
                    <AppIcon name="arrow-left" />
                  </button>
                  <h1>Cartões - {planningDetailCard.name}</h1>
                </div>
              </section>

              <section className="cards-detail-layout">
                <div className="cards-detail-layout__left">
                  <article className="cards-detail-panel">
                    <div
                      className={classNames("cards-detail-card", planningDetailIsCompactLogoBank && "cards-detail-card-logo-compact")}
                      style={{ background: planningDetailVisualTheme.background, color: planningDetailVisualTheme.foreground }}
                    >
                      <div className="cards-detail-card__top">
                        <div className="cards-detail-card__logo">
                          <PlanningLogoBadge
                            fallback={planningDetailMark}
                            large
                            option={planningDetailBankOptionWithLogo || planningDetailBrandOption}
                            variant="watermark"
                          />
                        </div>
                        <div className="cards-detail-card__brand">
                          <PlanningLogoBadge
                            fallback={(planningDetailBrandOption?.mark || planningDetailCard.brand || "CC").slice(0, 3)}
                            option={planningDetailBrandOption}
                            variant="watermark"
                          />
                        </div>
                      </div>
                      <span aria-hidden="true" className="cards-detail-card__chip" />
                      <div className="cards-detail-card__bottom">
                        <p>{planningDetailCard.name}</p>
                      </div>
                    </div>

                    <div className="cards-detail-meta">
                      <p>
                        Final {planningDetailFinalDigits} - {planningDetailBrandOption?.label || planningDetailCard.brand || "MasterCard"}
                      </p>
                      <strong>{planningDetailBankOption?.label || planningDetailCard.issuer || planningDetailCard.name}</strong>
                    </div>

                    <div className="cards-detail-limit">
                      <div className="cards-detail-limit__row">
                        <strong>Limite: {asCurrency(planningDetailCard.limitCents, locale, currency)}</strong>
                        <div className="cards-detail-limit__status">
                          <span
                            className={classNames(
                              "cards-detail-limit__status-flag",
                              planningDetailHasPendingStatement && "cards-detail-limit__status-flag-active"
                            )}
                          />
                          <span>{planningDetailHasPendingStatement ? "Fatura Pendente" : "Sem fatura"}</span>
                        </div>
                      </div>
                      <div className="cards-detail-limit__chip">
                        <AppIcon name="calendar" />
                        Fechamento: {planningDetailCard.closingDay}
                      </div>
                      <div className="cards-detail-limit__chip">
                        <AppIcon name="calendar" />
                        Vencimento: {planningDetailCard.dueDay}
                      </div>
                    </div>
                  </article>

                  <article className="cards-detail-panel cards-detail-summary">
                    <h2>Resumo</h2>
                    <div className="cards-detail-summary__box">
                      <span>Valor Mensal</span>
                      <strong>{asCurrency(planningDetailMonthlyAmountCents, locale, currency)}</strong>
                      <small>Somatorio das despesas lancadas</small>
                    </div>
                    <div className="cards-detail-summary__box">
                      <span>Limite Restante</span>
                      <strong>{asCurrency(planningDetailLimitRemainingCents, locale, currency)}</strong>
                      <small>Subtracao das despesas lancadas</small>
                    </div>
                  </article>
                </div>

                <article className="cards-detail-panel cards-detail-extract">
                  <div className="cards-detail-extract__head">
                    <h2>Extrato</h2>
                    <div className="cards-detail-extract__month">
                      <span>{formatMonthChip(selectedMonth)}</span>
                    </div>
                  </div>

                  {planningDetailStatementEntries.length === 0 ? (
                    <div className="cards-detail-extract__empty">
                      <span>☺</span>
                      <p>Nenhum lancamento neste mes.</p>
                    </div>
                  ) : (
                    <div className="cards-detail-extract__list">
                      {planningDetailStatementEntries.map((entry) => (
                        <article className="cards-detail-entry" key={entry.id}>
                          <span className="cards-detail-entry__icon">
                            <AppIcon name="card" />
                          </span>
                          <div className="cards-detail-entry__content">
                            <strong>{entry.title}</strong>
                            <p>{asCurrency(entry.amountCents, locale, currency)}</p>
                          </div>
                          <time>
                            {new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(
                              new Date(`${entry.dueDate}T12:00:00`)
                            )}
                          </time>
                        </article>
                      ))}
                    </div>
                  )}
                </article>
              </section>
            </div>
          </div>
        </div>
      ) : null}

      {upcomingCalendarOpen ? (
        <div className="planner-modal-backdrop planning-upcoming-calendar-backdrop" onClick={closeUpcomingCalendarModal}>
          <div className="planning-upcoming-calendar-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planning-upcoming-calendar-modal__head">
              <h3>Calendario</h3>
              <button
                aria-label="Fechar calendario"
                className="planning-upcoming-calendar-modal__close"
                onClick={closeUpcomingCalendarModal}
                type="button"
              >
                <AppIcon name="close" />
              </button>
            </div>

            <div className="planning-upcoming-calendar-modal__calendar">
              <p className="planning-upcoming-calendar-modal__month">{formatMonthChip(selectedMonth)}</p>
              <div className="planning-upcoming-calendar-modal__weekdays">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"].map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>

              <div className="planning-upcoming-calendar-modal__days">
                {upcomingCalendarCells.map((cell) => (
                  <button
                    className={classNames(
                      "planning-upcoming-calendar-modal__day",
                      !cell.isCurrentMonth && "planning-upcoming-calendar-modal__day-outside",
                      cell.date === upcomingCalendarDate && "planning-upcoming-calendar-modal__day-active",
                      cell.date === todayDate() && "planning-upcoming-calendar-modal__day-today"
                    )}
                    disabled={!cell.isCurrentMonth}
                    key={cell.date}
                    onClick={() => setUpcomingCalendarDate(cell.date)}
                    type="button"
                  >
                    <span>{cell.day}</span>
                    {cell.isCurrentMonth && cell.hasItems ? <i aria-hidden="true" /> : null}
                  </button>
                ))}
              </div>
            </div>

            <div className="planning-upcoming-calendar-modal__agenda">
              {selectedUpcomingCalendarItems.length === 0 ? (
                <div className="planning-upcoming-calendar-modal__empty">
                  <span>☺</span>
                  <p>Nao ha nada para este dia!</p>
                </div>
              ) : (
                <div className="planning-upcoming-calendar-modal__list">
                  {selectedUpcomingCalendarItems.map((item) => (
                    <article className="planning-upcoming-calendar-modal__row" key={`${item.type}-${item.id}-${item.date}`}>
                      <span className="planning-upcoming-calendar-modal__row-icon">
                        <AppIcon name={resolveUpcomingIconName(item.type)} />
                      </span>
                      <div className="planning-upcoming-calendar-modal__row-content">
                        <strong>{item.label}</strong>
                        <p>
                          {asCurrency(item.amountCents, locale, currency)} - {formatShortDate(item.date, locale)}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {personFocusOpen && focusedPersonSummary ? (
        <div className="planner-modal-backdrop" onClick={closePersonFocusModal}>
          <div className="planner-modal planning-person-focus-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planning-person-focus-modal__tabs">
              <button
                className={classNames("planning-person-focus-modal__tab", personFocusTab === "transactions" && "planning-person-focus-modal__tab-active")}
                onClick={() => setPersonFocusTab("transactions")}
                type="button"
              >
                Transações
              </button>
              <button
                className={classNames("planning-person-focus-modal__tab", personFocusTab === "edit" && "planning-person-focus-modal__tab-active")}
                onClick={() => setPersonFocusTab("edit")}
                type="button"
              >
                Editar
              </button>
              <button
                className="planning-person-focus-modal__delete"
                disabled={personFocusBusy}
                onClick={deletePersonFromFocus}
                title="Excluir pessoa"
                type="button"
              >
                <AppIcon name="trash" />
              </button>
            </div>

            {personFocusError ? <p className="planning-person-focus-modal__error">{personFocusError}</p> : null}

            {personFocusTab === "transactions" ? (
              <div className="planning-person-focus-modal__transactions">
                {personFocusTransactions.length === 0 ? (
                  <div className="planning-person-focus-modal__empty">
                    <span>☺</span>
                    <p>Ainda não há nada aqui!</p>
                  </div>
                ) : (
                  <>
                    <p className="planning-person-focus-modal__summary">
                      {focusedPersonSummary.name}: {personFocusTransactions.length} transações neste período · saldo{" "}
                      {asCurrency(personFocusTransactionTotalCents, locale, currency)}
                    </p>
                    <div className="planning-person-focus-modal__transaction-list">
                      {personFocusTransactions.map((row) => {
                        const meta = personTransactionKindMeta(row.kind);
                        return (
                          <article className="planning-person-focus-modal__transaction-row" key={row.id}>
                            <div>
                              <strong>{row.title}</strong>
                              <small>{formatLongDate(row.date, locale)}</small>
                            </div>
                            <div className="planning-person-focus-modal__transaction-right">
                              <span
                                className={classNames(
                                  "planning-person-focus-modal__transaction-tag",
                                  `planning-person-focus-modal__transaction-tag-${meta.tone}`
                                )}
                              >
                                {meta.label}
                              </span>
                              <strong>{`${meta.sign}${asCurrency(row.amountCents, locale, currency)}`}</strong>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <form className="planning-person-focus-modal__edit" onSubmit={savePersonFocusEdit}>
                <button
                  className="planning-person-modal__upload"
                  onClick={() => personFocusUploadInputRef.current?.click()}
                  type="button"
                >
                  {personFocusImageDataUrlDraft ? <img alt={`Preview de ${focusedPersonSummary.name}`} src={personFocusImageDataUrlDraft} /> : null}
                  <span>
                    <AppIcon name="upload" />
                    Fazer upload da imagem
                  </span>
                  {personFocusImageNameDraft ? <small>{personFocusImageNameDraft}</small> : null}
                </button>
                <input
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) {
                      return;
                    }

                    if (file.size > 500 * 1024) {
                      setPersonFocusError("Use uma imagem de ate 500KB.");
                      event.target.value = "";
                      return;
                    }

                    setPersonFocusError("");
                    setPersonFocusImageNameDraft(file.name);
                    const reader = new FileReader();
                    reader.onload = () => {
                      setPersonFocusImageDataUrlDraft(typeof reader.result === "string" ? reader.result : "");
                    };
                    reader.readAsDataURL(file);
                    event.target.value = "";
                  }}
                  ref={personFocusUploadInputRef}
                  style={{ display: "none" }}
                  type="file"
                />

                <label className="planner-modal__field">
                  <span>Nome</span>
                  <input
                    onChange={(event) => setPersonFocusNameDraft(event.target.value)}
                    placeholder="Ex.: Carol, Pedro, Casal, Familia"
                    value={personFocusNameDraft}
                  />
                </label>

                <div className="planner-modal__footer">
                  <button className="ghost-button" onClick={closePersonFocusModal} type="button">
                    Cancelar
                  </button>
                  <button className="primary-button" disabled={personFocusBusy} type="submit">
                    {personFocusBusy ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}

      {personModalOpen ? (
        <div className="planner-modal-backdrop" onClick={closePersonModal}>
          <div className="planner-modal planning-person-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planner-modal__head">
              <h2>Adicionar Pessoa</h2>
            </div>

            {personDraftError ? <div className="message message-danger">{personDraftError}</div> : null}

            <form
              className="planner-modal__body"
              onSubmit={async (event) => {
                event.preventDefault();
                const name = personDraftName.trim();
                if (!name) {
                  setPersonDraftError("Informe o nome da pessoa.");
                  return;
                }

                setPersonDraftBusy(true);
                setPersonDraftError("");
                try {
                  await postJson("/api/people", {
                    name,
                    relationship: "Familia",
                    color: PLANNING_CATEGORY_COLORS[Math.floor(Math.random() * PLANNING_CATEGORY_COLORS.length)],
                    avatarDataUrl: personDraftImageDataUrl || undefined
                  });

                  const nextBootstrap = await getJson("/api/app/bootstrap");
                  onBootstrapRefresh(nextBootstrap);
                  await Promise.resolve(onRefresh());
                  closePersonModal();
                } catch (error) {
                  setPersonDraftError(error instanceof Error ? error.message : "Nao foi possivel adicionar a pessoa.");
                } finally {
                  setPersonDraftBusy(false);
                }
              }}
            >
              <button
                className="planning-person-modal__upload"
                onClick={() => personUploadInputRef.current?.click()}
                type="button"
              >
                {personDraftImageDataUrl ? <img alt="Preview da pessoa" src={personDraftImageDataUrl} /> : null}
                <span>
                  <AppIcon name="upload" />
                  Fazer upload da imagem
                </span>
                {personDraftImageName ? <small>{personDraftImageName}</small> : null}
              </button>
              <input
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) {
                    return;
                  }

                  if (file.size > 500 * 1024) {
                    setPersonDraftError("Use uma imagem de ate 500KB.");
                    event.target.value = "";
                    return;
                  }

                  setPersonDraftError("");
                  setPersonDraftImageName(file.name);
                  const reader = new FileReader();
                  reader.onload = () => {
                    setPersonDraftImageDataUrl(typeof reader.result === "string" ? reader.result : "");
                  };
                  reader.readAsDataURL(file);
                  event.target.value = "";
                }}
                ref={personUploadInputRef}
                style={{ display: "none" }}
                type="file"
              />

              <label className="planner-modal__field">
                <span>Nome</span>
                <input
                  onChange={(event) => setPersonDraftName(event.target.value)}
                  placeholder="Ex.: Carol, Pedro, Casal, Familia"
                  value={personDraftName}
                />
              </label>

              <div className="planner-modal__footer">
                <button
                  className="ghost-button"
                  onClick={closePersonModal}
                  type="button"
                >
                  Cancelar
                </button>
                <button className="primary-button" disabled={personDraftBusy} type="submit">
                  {personDraftBusy ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {resourceModalOpen ? (
        <div className="cards-modal-root" onClick={closeResourceModal} role="dialog">
          <form
            className={classNames("cards-modal", "planning-resource-modal", resourceTab === "accounts" && "planning-resource-modal-account")}
            onClick={(event) => event.stopPropagation()}
            onSubmit={submitResourceModal}
          >
            <div className="cards-modal__head">
              <h2>{resourceTab === "cards" ? "Adicionar Cartao de Credito" : "Adicionar Conta Bancaria"}</h2>
              <button className="cards-modal__close" onClick={closeResourceModal} type="button">
                <AppIcon name="close" />
              </button>
            </div>

            {resourceModalError ? <p className="cards-edit-error">{resourceModalError}</p> : null}

            {resourceTab === "cards" ? (
              <div className="planning-resource-modal__grid">
                <label className="planning-resource-modal__field planning-resource-modal__field-wide">
                  <span>Apelido</span>
                  <input
                    onChange={(event) => setCardDraft((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Ex.: Nubank, Inter Gold..."
                    required
                    value={cardDraft.name}
                  />
                </label>

                <label className="planning-resource-modal__field">
                  <span>Final (4 digitos)</span>
                  <input
                    inputMode="numeric"
                    maxLength={4}
                    onChange={(event) =>
                      setCardDraft((current) => ({
                        ...current,
                        lastFour: event.target.value.replace(/\D/g, "").slice(0, 4)
                      }))
                    }
                    placeholder="Ex.: 1234"
                    value={cardDraft.lastFour}
                  />
                </label>

                <PlanningCatalogSelect
                  icon="bank"
                  label="Banco"
                  onChange={(value) => setCardDraft((current) => ({ ...current, issuerCode: value }))}
                  options={BANK_INSTITUTION_OPTIONS}
                  placeholder="Selecione"
                  value={cardDraft.issuerCode}
                />

                <PlanningCatalogSelect
                  icon="card"
                  label="Bandeira"
                  onChange={(value) => setCardDraft((current) => ({ ...current, brandCode: value }))}
                  options={CREDIT_CARD_BRAND_OPTIONS}
                  placeholder="Selecione"
                  value={cardDraft.brandCode}
                />

                <label className="planning-resource-modal__field">
                  <span>Limite</span>
                  <input
                    inputMode="decimal"
                    onChange={(event) => setCardDraft((current) => ({ ...current, limit: event.target.value }))}
                    placeholder="R$ 0,00"
                    required
                    value={cardDraft.limit}
                  />
                </label>

                <label className="planning-resource-modal__field">
                  <span>Fechamento</span>
                  <input
                    max="28"
                    min="1"
                    onChange={(event) => setCardDraft((current) => ({ ...current, closingDay: event.target.value }))}
                    required
                    type="number"
                    value={cardDraft.closingDay}
                  />
                </label>

                <label className="planning-resource-modal__field">
                  <span>Vencimento</span>
                  <input
                    max="28"
                    min="1"
                    onChange={(event) => setCardDraft((current) => ({ ...current, dueDay: event.target.value }))}
                    required
                    type="number"
                    value={cardDraft.dueDay}
                  />
                </label>
              </div>
            ) : (
              <div className="planning-resource-modal__grid planning-resource-modal__grid-account">
                <label className="planning-resource-modal__field">
                  <span>Agencia</span>
                  <input
                    onChange={(event) => setAccountDraft((current) => ({ ...current, agency: event.target.value }))}
                    placeholder="Ex.: 1234"
                    required
                    value={accountDraft.agency}
                  />
                </label>

                <label className="planning-resource-modal__field">
                  <span>Conta Bancaria</span>
                  <input
                    onChange={(event) => setAccountDraft((current) => ({ ...current, accountNumber: event.target.value }))}
                    placeholder="Ex.: 1234-5"
                    required
                    value={accountDraft.accountNumber}
                  />
                </label>

                <PlanningCatalogSelect
                  icon="bank"
                  label="Banco"
                  onChange={(value) => setAccountDraft((current) => ({ ...current, bankCode: value }))}
                  options={BANK_INSTITUTION_OPTIONS}
                  placeholder="Selecione"
                  value={accountDraft.bankCode}
                />

                <label className="planning-resource-modal__field">
                  <span>Saldo Inicial</span>
                  <input
                    inputMode="decimal"
                    onChange={(event) => setAccountDraft((current) => ({ ...current, initialBalance: event.target.value }))}
                    placeholder="R$ 0,00"
                    value={accountDraft.initialBalance}
                  />
                </label>

                <label className="planning-resource-modal__field">
                  <span>Data do saldo inicial</span>
                  <input
                    onChange={(event) => setAccountDraft((current) => ({ ...current, initialBalanceDate: event.target.value }))}
                    required
                    type="date"
                    value={accountDraft.initialBalanceDate}
                  />
                </label>
              </div>
            )}

            <div className="cards-edit-actions">
              <button onClick={closeResourceModal} type="button">
                Cancelar
              </button>
              <button disabled={resourceModalBusy} type="submit">
                {resourceModalBusy ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleteDialog.open ? (
        <div className="planner-modal-backdrop planning-delete-modal-root" onClick={closeDeleteDialog}>
          <div className="planning-delete-modal" onClick={(event) => event.stopPropagation()}>
            <span className="planning-delete-modal__icon">
              <AppIcon name="trash" />
            </span>
            <strong>Tem certeza que quer excluir?</strong>
            <p>Cuidado! Você não poderá desfazer essa ação</p>

            <div className="planning-delete-modal__actions">
              <button onClick={closeDeleteDialog} type="button">
                Cancelar
              </button>
              <button disabled={deletingResourceId === deleteDialog.resourceId} onClick={confirmDeleteResource} type="button">
                {deletingResourceId === deleteDialog.resourceId ? "Excluindo..." : "Excluir"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteSuccessOpen ? (
        <div className="planner-modal-backdrop planning-delete-success-root">
          <div className="planning-delete-success">
            <span className="planning-delete-success__icon">
              <AppIcon name="trash" />
            </span>
            <strong>Excluido com sucesso!</strong>
          </div>
        </div>
      ) : null}

      <PlanningCategoryFocusModal
        category={focusedCategory}
        currency={currency}
        finance={finance}
        locale={locale}
        mode={mode}
        onBootstrapRefresh={onBootstrapRefresh}
        onClose={() => setCategoryFocusOpen(false)}
        onRefresh={onRefresh}
        open={categoryFocusOpen}
        selectedMonth={selectedMonth}
      />

      <PlanningCategoryModal
        onClose={() => setCategoryModalOpen(false)}
        onCreated={async () => {
          const nextBootstrap = await getJson("/api/app/bootstrap");
          onBootstrapRefresh(nextBootstrap);
          onRefresh();
        }}
        open={categoryModalOpen}
      />
    </div>
  );
}

function FinanceControlPage({ finance, bootstrap, onBootstrapRefresh, selectedMonth, setSelectedMonth, onOpenQuick, onRefresh }) {
  const navigate = useNavigate();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const [tab, setTab] = useState("general");
  const [importOpen, setImportOpen] = useState(false);
  const [importSource, setImportSource] = useState("bank");
  const [importFileName, setImportFileName] = useState("");
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const [selectedRowIds, setSelectedRowIds] = useState([]);
  const [hoveredIncomeRowId, setHoveredIncomeRowId] = useState("");
  const [incomeNotePreviewRowId, setIncomeNotePreviewRowId] = useState("");
  const [activeTableCell, setActiveTableCell] = useState(null);
  const [incomeSheetOpen, setIncomeSheetOpen] = useState(false);
  const [incomeSheetSaving, setIncomeSheetSaving] = useState(false);
  const [incomeSheetError, setIncomeSheetError] = useState("");
  const [incomeSheetDraft, setIncomeSheetDraft] = useState(null);
  const [incomeSavingRowId, setIncomeSavingRowId] = useState("");
  const [tableSavingRowId, setTableSavingRowId] = useState("");
  const [deletingSelection, setDeletingSelection] = useState(false);
  const [financeToast, setFinanceToast] = useState("");
  const [recordSheetMode, setRecordSheetMode] = useState("");
  const financeToastTimeoutRef = useRef<number | null>(null);
  const personUploadInputRef = useRef(null);
  const [filters, setFilters] = useState({
    sortBy: "date",
    controlType: "all"
  });
  const [filterDraft, setFilterDraft] = useState(filters);
  const [columnVisibility, setColumnVisibility] = useState({
    income: {
      status: true,
      bankAccount: true,
      person: true,
      notes: true
    },
    fixed: {
      category: true,
      paymentMethod: true,
      card: true,
      status: true,
      bankAccount: true,
      person: true
    },
    variable: {
      category: true,
      installments: true,
      bankAccount: true,
      person: true,
      status: true,
      paymentMethod: true,
      card: true
    },
    debt: {
      installments: true,
      bankAccount: true,
      status: true,
      creditor: true
    }
  });
  const [columnDraft, setColumnDraft] = useState(columnVisibility);
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [personDraftBusy, setPersonDraftBusy] = useState(false);
  const [personDraftError, setPersonDraftError] = useState("");
  const [personDraftName, setPersonDraftName] = useState("");
  const [personDraftImageName, setPersonDraftImageName] = useState("");
  const [personDraftImageDataUrl, setPersonDraftImageDataUrl] = useState("");
  const [bankAccountModalOpen, setBankAccountModalOpen] = useState(false);
  const [bankAccountDraftBusy, setBankAccountDraftBusy] = useState(false);
  const [bankAccountDraftError, setBankAccountDraftError] = useState("");
  const [bankAccountDraft, setBankAccountDraft] = useState({
    agency: "",
    accountNumber: "",
    bankCode: "",
    initialBalance: "",
    initialBalanceDate: todayDate()
  });

  const tabConfig = [
    { key: "general", label: "Gerais" },
    { key: "income", label: "Ganhos" },
    { key: "fixed", label: "Fixas" },
    { key: "variable", label: "Variaveis" },
    { key: "debt", label: "Dividas" },
    { key: "goal", label: "Economias" }
  ];
  const controlTypeOptions = [
    { value: "all", label: "Tipo de Controle" },
    { value: "income", label: "Ganhos" },
    { value: "fixed", label: "Fixas" },
    { value: "variable", label: "Variaveis" },
    { value: "debt", label: "Dividas" },
    { value: "goal", label: "Economias" }
  ];

  const showFinanceToast = (message) => {
    setFinanceToast(message);

    if (financeToastTimeoutRef.current) {
      window.clearTimeout(financeToastTimeoutRef.current);
    }

    financeToastTimeoutRef.current = window.setTimeout(() => {
      setFinanceToast("");
      financeToastTimeoutRef.current = null;
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (financeToastTimeoutRef.current) {
        window.clearTimeout(financeToastTimeoutRef.current);
      }
    };
  }, []);

  const bankAccountOptions = useMemo(() => {
    const options = [{ value: "-", label: "-" }];

    for (const card of finance.cards ?? []) {
      const finalDigits = resolveCardFinalDigits(card);
      const label = `${card.issuer || card.name} (${finalDigits})`;
      if (!options.some((option) => option.label === label)) {
        options.push({ value: label, label });
      }
    }

    for (const account of finance.bankAccounts ?? []) {
      const label = String(account.bankName ?? "").trim();
      if (label && !options.some((option) => option.value === label)) {
        options.push({ value: label, label });
      }
    }

    for (const income of finance.incomes ?? []) {
      const label = String(income.bankAccountLabel ?? "").trim();
      if (label && !options.some((option) => option.value === label)) {
        options.push({ value: label, label });
      }
    }

    return options;
  }, [finance.bankAccounts, finance.cards, finance.incomes]);

  const categoryById = useMemo(() => new Map((bootstrap.categories ?? []).map((item) => [item.id, item])), [bootstrap.categories]);
  const expenseCategories = useMemo(
    () => (bootstrap.categories ?? []).filter((item) => item.type === "expense"),
    [bootstrap.categories]
  );
  const cardById = useMemo(() => new Map((finance.cards ?? []).map((item) => [item.id, item])), [finance.cards]);

  const paymentMethodLabel = (value) => {
    const normalized = String(value ?? "").toLowerCase();
    const labels = {
      pix: "Pix",
      debit: "Debito",
      cash: "Dinheiro",
      bank_transfer: "Transferencia",
      credit_card: "Credito"
    };
    return labels[normalized] ?? (normalized ? normalized.replaceAll("_", " ") : "-");
  };

  const statusMeta = (status, kind) => {
    const normalized = String(status ?? "").toLowerCase();

    if (normalized === "overdue" || normalized === "em_atraso") {
      return { label: "Em atraso", tone: "overdue", bucket: "overdue" };
    }

    if (["received", "paid", "settled", "saved"].includes(normalized)) {
      return { label: kind === "income" ? "Recebido" : "Pago", tone: "paid", bucket: "paid" };
    }

    if (kind === "income" && normalized === "predicted") {
      return { label: "A receber", tone: "pending", bucket: "pending" };
    }

    if (kind === "debt" && normalized === "negotiated") {
      return { label: "A pagar", tone: "pending", bucket: "pending" };
    }

    if (kind === "debt" && normalized === "active") {
      return { label: "A pagar", tone: "pending", bucket: "pending" };
    }

    return { label: "A pagar", tone: "pending", bucket: "pending" };
  };

  const formatTableDate = (dateValue) => {
    if (!dateValue) {
      return "-";
    }
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(new Date(`${dateValue}T12:00:00`));
  };

  const resolveCategoryMeta = (categoryId, fallbackName) => {
    const category = categoryId ? categoryById.get(categoryId) : null;
    const name = fallbackName || category?.name || "Sem categoria";
    const color = category?.color || "#d3d8e0";
    return {
      name,
      color,
      tint: /^#[0-9a-f]{6}$/i.test(color) ? `${color}33` : "#dfe2e7",
      glyph: resolveCategoryGlyph(category?.icon, name)
    };
  };

  const resolveBankLabel = (paymentMethod) => {
    const normalized = String(paymentMethod ?? "").toLowerCase();
    if (["pix", "debit", "bank_transfer"].includes(normalized)) {
      return "Conta principal";
    }
    return "-";
  };

  const incomeRows = useMemo(() => {
    return finance.incomes
      .filter((income) => isMonthMatch(income.receivedDate ?? income.expectedDate, selectedMonth))
      .map((income) => {
        const category = resolveCategoryMeta(income.categoryId, income.categoryName);
        return {
          id: `income-${income.id}`,
          entityId: income.id,
          kind: "income",
          route: "/receitas",
          description: income.origin || income.categoryName || "Receita",
          subtitle: "Ganhos",
          date: income.receivedDate ?? income.expectedDate,
          expectedDate: income.expectedDate,
          receivedDate: income.receivedDate,
          valueCents: income.amountCents,
          positive: true,
          status: income.status,
          category,
          installments: "-",
          paymentMethod: "-",
          bankAccount: income.bankAccountLabel || "-",
          card: "-",
          personId: income.personId || "",
          person: income.personName || "-",
          creditor: "-",
          notes: income.notes || "-"
        };
      });
  }, [categoryById, finance.incomes, selectedMonth]);

  const fixedRows = useMemo(() => {
    return finance.fixedOccurrences
      .filter((occurrence) => isMonthMatch(occurrence.dueDate, selectedMonth))
      .map((occurrence) => {
        const category = resolveCategoryMeta(occurrence.categoryId, occurrence.categoryName);
        const payment = paymentMethodLabel(occurrence.paymentMethod);
        const card = occurrence.paymentMethod === "credit_card" ? finance.cards[0]?.name ?? "-" : "-";
        return {
          id: `fixed-${occurrence.id}`,
          entityId: occurrence.id,
          sourceType: "fixed_occurrence",
          ruleId: occurrence.ruleId,
          kind: "fixed",
          route: "/fixas",
          description: occurrence.title,
          subtitle: "Despesas Fixas",
          date: occurrence.dueDate,
          valueCents: occurrence.amountCents,
          positive: false,
          status: occurrence.status,
          category,
          categoryId: occurrence.categoryId,
          installments: "-",
          paymentMethod: payment,
          paymentMethodRaw: occurrence.paymentMethod,
          bankAccount: resolveBankLabel(occurrence.paymentMethod),
          card,
          personId: occurrence.personId || "",
          person: occurrence.personName || "-",
          creditor: "-",
          notes: occurrence.notes || "-"
        };
      });
  }, [categoryById, finance.cards, finance.fixedOccurrences, selectedMonth]);

  const variableRows = useMemo(() => {
    return finance.variableExpenses
      .filter((expense) => isMonthMatch(expense.spentDate, selectedMonth))
      .map((expense) => {
        const category = resolveCategoryMeta(expense.categoryId, expense.categoryName);
        const payment = paymentMethodLabel(expense.paymentMethod);
        const card = expense.creditCardId ? cardById.get(expense.creditCardId)?.name ?? "-" : "-";
        return {
          id: `variable-${expense.id}`,
          entityId: expense.id,
          sourceType: "variable_expense",
          kind: "variable",
          route: "/variaveis",
          description: expense.title,
          subtitle: "Despesas Variaveis",
          date: expense.spentDate,
          valueCents: expense.amountCents,
          positive: false,
          status: expense.paymentMethod === "credit_card" ? "pending" : "paid",
          category,
          categoryId: expense.categoryId,
          installments: "-",
          paymentMethod: payment,
          paymentMethodRaw: expense.paymentMethod,
          bankAccount: resolveBankLabel(expense.paymentMethod),
          card,
          personId: expense.personId || "",
          person: expense.personName || "-",
          creditor: "-",
          notes: expense.notes || "-"
        };
      });
  }, [cardById, categoryById, finance.variableExpenses, selectedMonth]);

  const debtRows = useMemo(() => {
    const debtEntries = finance.debts
      .filter((debt) => isMonthMatch(debt.dueDate, selectedMonth) || debt.payments.some((payment) => isMonthMatch(payment.paidDate, selectedMonth)))
      .map((debt) => ({
        id: `debt-${debt.id}`,
        entityId: debt.id,
        sourceType: "debt",
        kind: "debt",
        route: "/dividas",
        description: debt.creditor,
        subtitle: "Dividas",
        date: debt.dueDate,
        valueCents: debt.currentBalanceCents > 0 ? debt.currentBalanceCents : debt.paidAmountCents,
        positive: false,
        status: debt.status,
        category: resolveCategoryMeta(null, "Dividas"),
        installments: "-",
        paymentMethod: "-",
        bankAccount: "-",
        card: "-",
        personId: debt.personId || "",
        person: debt.personName || "-",
        creditor: debt.creditor || "-",
        notes: debt.notes || "-"
      }));

    const installmentEntries = finance.installmentPlans.flatMap((plan) =>
      plan.occurrences
        .filter((occurrence) => isMonthMatch(occurrence.dueDate, selectedMonth))
        .map((occurrence) => ({
          id: `installment-${occurrence.id}`,
          entityId: occurrence.id,
          sourceType: "installment_occurrence",
          planId: plan.id,
          kind: "debt",
          route: "/parcelamentos",
          description: plan.title,
          subtitle: "Parcelas",
          date: occurrence.dueDate,
          valueCents: occurrence.amountCents,
          positive: false,
          status: occurrence.status,
          category: resolveCategoryMeta(plan.categoryId, plan.categoryName),
          installments: `${occurrence.sequenceNumber} de ${plan.installmentCount}`,
          paymentMethod: "Credito",
          bankAccount: "-",
          card: "-",
          personId: plan.personId || "",
          person: plan.personName || "-",
          creditor: plan.title,
          notes: plan.notes || "-"
        }))
    );

    return [...debtEntries, ...installmentEntries].sort((left, right) => left.date.localeCompare(right.date));
  }, [categoryById, finance.debts, finance.installmentPlans, selectedMonth]);

  const goalRows = useMemo(() => {
    return finance.goals.flatMap((goal) =>
      goal.contributions
        .filter((contribution) => isMonthMatch(contribution.contributedDate, selectedMonth))
        .map((contribution) => ({
          id: `goal-${goal.id}-${contribution.id}`,
          kind: "goal",
          route: "/metas",
          description: goal.name,
          subtitle: "Economias",
          date: contribution.contributedDate,
          valueCents: contribution.amountCents,
          positive: false,
          status: "saved",
          category: resolveCategoryMeta(null, "Economias"),
          installments: "-",
          paymentMethod: "-",
          bankAccount: "-",
          card: "-",
          person: "-",
          creditor: "-",
          notes: contribution.notes || "-"
        }))
    );
  }, [categoryById, finance.goals, selectedMonth]);

  const generalRows = useMemo(() => {
    return [...incomeRows, ...fixedRows, ...variableRows, ...debtRows, ...goalRows];
  }, [debtRows, fixedRows, goalRows, incomeRows, variableRows]);

  const applyFilters = (rows) => {
    const typedRows = filters.controlType === "all" ? rows : rows.filter((row) => row.kind === filters.controlType);
    const sorted = [...typedRows].sort((left, right) => {
      if (filters.sortBy === "description") {
        return left.description.localeCompare(right.description, "pt-BR");
      }

      if (filters.sortBy === "value") {
        return right.valueCents - left.valueCents;
      }

      return right.date.localeCompare(left.date);
    });
    return sorted;
  };

  const viewRows = useMemo(() => {
    return {
      general: applyFilters(generalRows),
      income: applyFilters(incomeRows),
      fixed: applyFilters(fixedRows),
      variable: applyFilters(variableRows),
      debt: applyFilters(debtRows),
      goal: applyFilters(goalRows)
    };
  }, [debtRows, filters.controlType, filters.sortBy, fixedRows, generalRows, goalRows, incomeRows, variableRows]);

  const groupedGeneralRows = useMemo(() => {
    const grouped = new Map();
    for (const row of viewRows.general) {
      if (!grouped.has(row.date)) {
        grouped.set(row.date, []);
      }
      grouped.get(row.date).push(row);
    }
    return Array.from(grouped.entries()).map(([date, rows]) => ({
      date,
      label: formatLongDate(date, locale),
      rows
    }));
  }, [locale, viewRows.general]);

  const monthlyIncomeTotalCents = useMemo(
    () => sumAmount(finance.incomes, (item) => isMonthMatch(item.receivedDate ?? item.expectedDate, selectedMonth)),
    [finance.incomes, selectedMonth]
  );
  const monthlyFixedTotalCents = useMemo(
    () =>
      sumAmount(finance.fixedOccurrences, (item) => isMonthMatch(item.dueDate, selectedMonth)) +
      finance.installmentPlans.reduce((sum, plan) => sum + sumAmount(plan.occurrences, (item) => isMonthMatch(item.dueDate, selectedMonth)), 0) +
      finance.cards.reduce(
        (sum, card) => sum + sumAmount(card.installments, (item) => isMonthMatch(item.dueDate, selectedMonth)),
        0
      ),
    [finance.cards, finance.fixedOccurrences, finance.installmentPlans, selectedMonth]
  );
  const monthlyVariableTotalCents = useMemo(
    () => sumAmount(finance.variableExpenses, (item) => isMonthMatch(item.spentDate, selectedMonth)),
    [finance.variableExpenses, selectedMonth]
  );
  const monthlyDebtTotalCents = useMemo(
    () => finance.debts.reduce((sum, debt) => sum + sumAmount(debt.payments, (item) => isMonthMatch(item.paidDate, selectedMonth)), 0),
    [finance.debts, selectedMonth]
  );
  const monthlyEconomyTotalCents = useMemo(
    () => finance.goals.reduce((sum, goal) => sum + sumAmount(goal.contributions, (item) => isMonthMatch(item.contributedDate, selectedMonth)), 0),
    [finance.goals, selectedMonth]
  );
  const economyBalanceCents =
    monthlyIncomeTotalCents - monthlyFixedTotalCents - monthlyVariableTotalCents - monthlyDebtTotalCents - monthlyEconomyTotalCents;

  const activeTable = tab === "income" || tab === "fixed" || tab === "variable" || tab === "debt" ? tab : null;
  const currentRows = activeTable ? viewRows[activeTable] : [];

  useEffect(() => {
    setSelectedRowIds([]);
  }, [activeTable, filters.controlType, filters.sortBy, selectedMonth, tab]);

  useEffect(() => {
    if (hoveredIncomeRowId && !currentRows.some((row) => row.id === hoveredIncomeRowId)) {
      setHoveredIncomeRowId("");
    }

    if (incomeNotePreviewRowId && !currentRows.some((row) => row.id === incomeNotePreviewRowId)) {
      setIncomeNotePreviewRowId("");
    }

    if (activeTableCell && !currentRows.some((row) => row.id === activeTableCell.rowId)) {
      setActiveTableCell(null);
    }
  }, [activeTable, activeTableCell, currentRows, incomeNotePreviewRowId, hoveredIncomeRowId]);

  const allSelected = currentRows.length > 0 && currentRows.every((row) => selectedRowIds.includes(row.id));

  const tableColumns = useMemo(() => {
    const incomeColumns = [
      { key: "description", icon: "file", label: "Descricao" },
      { key: "date", icon: "calendar", label: "Recebido em" },
      { key: "value", icon: "coin", label: "Valor" },
      ...(columnVisibility.income.status ? [{ key: "status", icon: "status", label: "Status" }] : []),
      ...(columnVisibility.income.person ? [{ key: "person", icon: "person", label: "Corresponde" }] : []),
      ...(columnVisibility.income.bankAccount ? [{ key: "bankAccount", icon: "bank", label: "Conta Bancária" }] : []),
      ...(columnVisibility.income.notes ? [{ key: "notes", icon: "card", label: "Anotacao" }] : [])
    ];

    const fixedColumns = [
      { key: "description", icon: "card", label: "Descricao" },
      ...(columnVisibility.fixed.category ? [{ key: "category", icon: "stack", label: "Categoria" }] : []),
      { key: "value", icon: "coin", label: "Valor" },
      { key: "date", icon: "calendar", label: "Vencimento" },
      ...(columnVisibility.fixed.status ? [{ key: "status", icon: "activity", label: "Status" }] : []),
      ...(columnVisibility.fixed.paymentMethod ? [{ key: "paymentMethod", icon: "card", label: "Forma de Pagamento" }] : []),
      ...(columnVisibility.fixed.bankAccount ? [{ key: "bankAccount", icon: "bank", label: "Conta Bancária" }] : []),
      ...(columnVisibility.fixed.card ? [{ key: "card", icon: "card", label: "Cartao" }] : []),
      ...(columnVisibility.fixed.person ? [{ key: "person", icon: "person", label: "Gasto corresponde a" }] : [])
    ];

    const variableColumns = [
      { key: "description", icon: "card", label: "Descricao" },
      ...(columnVisibility.variable.category ? [{ key: "category", icon: "stack", label: "Categoria" }] : []),
      { key: "date", icon: "calendar", label: "Data da compra" },
      { key: "value", icon: "coin", label: "Valor" },
      ...(columnVisibility.variable.installments ? [{ key: "installments", icon: "coin", label: "Parcelas" }] : []),
      ...(columnVisibility.variable.paymentMethod ? [{ key: "paymentMethod", icon: "card", label: "Forma de Pagamento" }] : []),
      ...(columnVisibility.variable.status ? [{ key: "status", icon: "activity", label: "Status" }] : []),
      ...(columnVisibility.variable.bankAccount ? [{ key: "bankAccount", icon: "bank", label: "Conta Bancária" }] : []),
      ...(columnVisibility.variable.card ? [{ key: "card", icon: "card", label: "Cartao" }] : []),
      ...(columnVisibility.variable.person ? [{ key: "person", icon: "person", label: "Gasto corresponde a" }] : [])
    ];

    const debtColumns = [
      { key: "description", icon: "card", label: "Descricao" },
      { key: "date", icon: "calendar", label: "Vencimento" },
      { key: "value", icon: "coin", label: "Valor" },
      ...(columnVisibility.debt.installments ? [{ key: "installments", icon: "coin", label: "Parcelas" }] : []),
      ...(columnVisibility.debt.status ? [{ key: "status", icon: "activity", label: "Status" }] : []),
      ...(columnVisibility.debt.bankAccount ? [{ key: "bankAccount", icon: "bank", label: "Conta Bancária" }] : []),
      ...(columnVisibility.debt.creditor ? [{ key: "creditor", icon: "wallet", label: "Pra quem eu devo?" }] : [])
    ];

    return {
      income: incomeColumns,
      fixed: fixedColumns,
      variable: variableColumns,
      debt: debtColumns
    };
  }, [columnVisibility]);

  const currentColumns = activeTable ? tableColumns[activeTable] : [];

  const resolveIncomeStatusValue = (row) => (statusMeta(row.status, "income").bucket === "paid" ? "received" : "pending");

  const patchIncomeWithFallback = async (incomeId, payload) => {
    try {
      await patchJson(`/api/incomes/${incomeId}`, payload);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      await postJson(`/api/incomes/${incomeId}/update`, payload);
    }
  };

  const persistIncomePatch = async (incomeId, payload) => {
    try {
      setIncomeSavingRowId(incomeId);
      await patchIncomeWithFallback(incomeId, payload);
      await onRefresh?.();
      showFinanceToast("Item alterado com sucesso!");
      return true;
    } catch (error) {
      showFinanceToast(error instanceof ApiError ? error.message : "Nao foi possivel atualizar o item.");
      return false;
    } finally {
      setIncomeSavingRowId("");
    }
  };

  const patchTableWithFallback = async (path, payload) => {
    try {
      await patchJson(path, payload);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      await postJson(`${path}/update`, payload);
    }
  };

  const openIncomeSheet = (row) => {
    if (row.kind !== "income") {
      if (row.route) {
        navigate(row.route);
      }
      return;
    }

    setIncomeSheetError("");
    setIncomeSheetDraft({
      id: row.entityId,
      title: row.description === "-" ? "" : row.description,
      amount: asCurrency(row.valueCents, locale, currency),
      date: row.date || todayDate(),
      status: resolveIncomeStatusValue(row),
      repeat: false,
      personId: row.personId || "",
      notes: row.notes === "-" ? "" : row.notes,
      bankAccount: row.bankAccount || "-"
    });
    setIncomeSheetOpen(true);
  };

  const closeIncomeSheet = () => {
    setIncomeSheetOpen(false);
    setIncomeSheetSaving(false);
    setIncomeSheetError("");
    setIncomeSheetDraft(null);
  };

  const saveIncomeSheet = async (event) => {
    event.preventDefault();

    if (!incomeSheetDraft?.id) {
      return;
    }

    try {
      setIncomeSheetSaving(true);
      setIncomeSheetError("");
      const normalizedAmount = toMoneyInput(toCents(incomeSheetDraft.amount));
      await patchIncomeWithFallback(incomeSheetDraft.id, {
        origin: incomeSheetDraft.title,
        amount: normalizedAmount,
        expectedDate: incomeSheetDraft.date,
        receivedDate: incomeSheetDraft.status === "received" ? incomeSheetDraft.date : null,
        status: incomeSheetDraft.status,
        personId: incomeSheetDraft.personId || null,
        bankAccountLabel: incomeSheetDraft.bankAccount === "-" ? null : incomeSheetDraft.bankAccount,
        notes: incomeSheetDraft.notes || null
      });

      await onRefresh?.();
      closeIncomeSheet();
      showFinanceToast("Item alterado com sucesso!");
    } catch (error) {
      setIncomeSheetError(error instanceof ApiError ? error.message : "Nao foi possivel atualizar o ganho.");
    } finally {
      setIncomeSheetSaving(false);
    }
  };

  const saveIncomeInlineDate = async (row, nextDate) => {
    if (!nextDate || row.kind !== "income" || nextDate === row.date) {
      return;
    }

    const payload = { expectedDate: nextDate } as {
      expectedDate: string;
      receivedDate?: string;
    };

    if (resolveIncomeStatusValue(row) === "received") {
      payload.receivedDate = nextDate;
    }

    await persistIncomePatch(row.entityId, payload);
  };

  const saveIncomeInlineValue = async (row, nextValue) => {
    if (row.kind !== "income") {
      return;
    }

    const nextCents = toCents(nextValue);
    if (nextCents === row.valueCents) {
      return;
    }

    await persistIncomePatch(row.entityId, { amount: toMoneyInput(nextCents) });
  };

  const saveIncomeInlineText = async (row, field, nextValue) => {
    if (row.kind !== "income") {
      return;
    }

    const normalized = String(nextValue ?? "");
    const currentValue = field === "origin" ? row.description : row.notes === "-" ? "" : row.notes;
    if (normalized.trim() === String(currentValue ?? "").trim()) {
      return;
    }

    await persistIncomePatch(row.entityId, { [field]: normalized || null });
  };

  const saveIncomeInlineStatus = async (row, nextStatus) => {
    if (row.kind !== "income") {
      return;
    }

    if (nextStatus === resolveIncomeStatusValue(row)) {
      return;
    }

    await persistIncomePatch(row.entityId, { status: nextStatus });
  };

  const saveIncomeInlinePerson = async (row, nextPersonId) => {
    if (row.kind !== "income") {
      return;
    }

    if (nextPersonId === "__new_person__") {
      openPersonModal();
      return;
    }

    if ((nextPersonId || "") === (row.personId || "")) {
      return;
    }

    await persistIncomePatch(row.entityId, { personId: nextPersonId || null });
  };

  const saveIncomeInlineBankAccount = async (row, nextBankAccount) => {
    if (row.kind !== "income") {
      return;
    }

    if (nextBankAccount === "__new_bank__") {
      openBankAccountModal();
      return;
    }

    if ((nextBankAccount || "-") === (row.bankAccount || "-")) {
      return;
    }

    await persistIncomePatch(row.entityId, { bankAccountLabel: nextBankAccount === "-" ? null : nextBankAccount });
  };

  const deleteSelectedIncomes = async () => {
    const selectedIncomeIds = currentRows
      .filter((row) => selectedRowIds.includes(row.id) && row.kind === "income")
      .map((row) => row.entityId);

    if (selectedIncomeIds.length === 0) {
      return;
    }

    try {
      setDeletingSelection(true);
      await Promise.all(selectedIncomeIds.map((incomeId) => deleteJson(`/api/incomes/${incomeId}`)));
      setSelectedRowIds([]);
      await onRefresh?.();
      showFinanceToast("Itens excluidos com sucesso!");
    } catch (error) {
      showFinanceToast(error instanceof ApiError ? error.message : "Nao foi possivel excluir os ganhos selecionados.");
    } finally {
      setDeletingSelection(false);
    }
  };

  const persistTablePatch = async (row, runner, fallbackMessage) => {
    try {
      setTableSavingRowId(row.id);
      await runner();
      await onRefresh?.();
      showFinanceToast("Item alterado com sucesso!");
      return true;
    } catch (error) {
      showFinanceToast(error instanceof ApiError ? error.message : fallbackMessage);
      return false;
    } finally {
      setTableSavingRowId("");
    }
  };

  const saveFixedInlineText = async (row, nextValue) => {
    if (row.kind !== "fixed") {
      return;
    }

    const normalized = String(nextValue ?? "").trim();
    if (!normalized || normalized === String(row.description ?? "").trim()) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/fixed-expenses/occurrences/${row.entityId}`, { title: normalized });
      },
      "Nao foi possivel atualizar a despesa fixa."
    );
  };

  const saveFixedInlineDate = async (row, nextDate) => {
    if (row.kind !== "fixed" || !nextDate || nextDate === row.date) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/fixed-expenses/occurrences/${row.entityId}`, { dueDate: nextDate });
      },
      "Nao foi possivel atualizar a despesa fixa."
    );
  };

  const saveFixedInlineValue = async (row, nextValue) => {
    if (row.kind !== "fixed") {
      return;
    }

    const nextCents = toCents(nextValue);
    if (nextCents === row.valueCents) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/fixed-expenses/occurrences/${row.entityId}`, { amount: toMoneyInput(nextCents) });
      },
      "Nao foi possivel atualizar a despesa fixa."
    );
  };

  const saveFixedInlineStatus = async (row, nextStatus) => {
    if (row.kind !== "fixed") {
      return;
    }

    const currentStatus = statusMeta(row.status, row.kind).bucket === "paid" ? "paid" : "pending";
    if (nextStatus === currentStatus) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/fixed-expenses/occurrences/${row.entityId}`, {
          status: nextStatus,
          paidDate: nextStatus === "paid" ? row.date || todayDate() : null
        });
      },
      "Nao foi possivel atualizar a despesa fixa."
    );
  };

  const saveFixedInlineCategory = async (row, nextCategoryId) => {
    if (row.kind !== "fixed") {
      return;
    }

    if (nextCategoryId === "__new_category__") {
      navigate("/planejamento");
      return;
    }

    if (!nextCategoryId || nextCategoryId === row.categoryId) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/fixed-expenses/occurrences/${row.entityId}`, { categoryId: nextCategoryId });
      },
      "Nao foi possivel atualizar a despesa fixa."
    );
  };

  const saveFixedInlinePaymentMethod = async (row, nextPaymentMethod) => {
    if (row.kind !== "fixed" || !nextPaymentMethod || nextPaymentMethod === row.paymentMethodRaw) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/fixed-expenses/occurrences/${row.entityId}`, { paymentMethod: nextPaymentMethod });
      },
      "Nao foi possivel atualizar a despesa fixa."
    );
  };

  const saveFixedInlinePerson = async (row, nextPersonId) => {
    if (row.kind !== "fixed") {
      return;
    }

    if (nextPersonId === "__new_person__") {
      openPersonModal();
      return;
    }

    if ((nextPersonId || "") === (row.personId || "")) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/fixed-expenses/occurrences/${row.entityId}`, { personId: nextPersonId || null });
      },
      "Nao foi possivel atualizar a despesa fixa."
    );
  };

  const saveVariableInlineText = async (row, nextValue) => {
    if (row.kind !== "variable") {
      return;
    }

    const normalized = String(nextValue ?? "").trim();
    if (!normalized || normalized === String(row.description ?? "").trim()) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/variable-expenses/${row.entityId}`, { title: normalized });
      },
      "Nao foi possivel atualizar a despesa variavel."
    );
  };

  const saveVariableInlineDate = async (row, nextDate) => {
    if (row.kind !== "variable" || !nextDate || nextDate === row.date) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/variable-expenses/${row.entityId}`, { spentDate: nextDate });
      },
      "Nao foi possivel atualizar a despesa variavel."
    );
  };

  const saveVariableInlineValue = async (row, nextValue) => {
    if (row.kind !== "variable") {
      return;
    }

    const nextCents = toCents(nextValue);
    if (nextCents === row.valueCents) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/variable-expenses/${row.entityId}`, { amount: toMoneyInput(nextCents) });
      },
      "Nao foi possivel atualizar a despesa variavel."
    );
  };

  const saveVariableInlineCategory = async (row, nextCategoryId) => {
    if (row.kind !== "variable") {
      return;
    }

    if (nextCategoryId === "__new_category__") {
      navigate("/planejamento");
      return;
    }

    if (!nextCategoryId || nextCategoryId === row.categoryId) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/variable-expenses/${row.entityId}`, { categoryId: nextCategoryId });
      },
      "Nao foi possivel atualizar a despesa variavel."
    );
  };

  const saveVariableInlinePaymentMethod = async (row, nextPaymentMethod) => {
    if (row.kind !== "variable" || !nextPaymentMethod || nextPaymentMethod === row.paymentMethodRaw) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/variable-expenses/${row.entityId}`, { paymentMethod: nextPaymentMethod });
      },
      "Nao foi possivel atualizar a despesa variavel."
    );
  };

  const saveVariableInlinePerson = async (row, nextPersonId) => {
    if (row.kind !== "variable") {
      return;
    }

    if (nextPersonId === "__new_person__") {
      openPersonModal();
      return;
    }

    if ((nextPersonId || "") === (row.personId || "")) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/variable-expenses/${row.entityId}`, { personId: nextPersonId || null });
      },
      "Nao foi possivel atualizar a despesa variavel."
    );
  };

  const saveDebtInlineText = async (row, nextValue) => {
    if (row.kind !== "debt") {
      return;
    }

    const normalized = String(nextValue ?? "").trim();
    if (!normalized) {
      return;
    }

    const currentDescription = String(row.description ?? "").trim();
    if (normalized === currentDescription) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        if (row.sourceType === "installment_occurrence") {
          await patchTableWithFallback(`/api/installments/${row.planId}`, { title: normalized });
          return;
        }
        await patchTableWithFallback(`/api/debts/${row.entityId}`, { creditor: normalized });
      },
      "Nao foi possivel atualizar a divida."
    );
  };

  const saveDebtInlineDate = async (row, nextDate) => {
    if (row.kind !== "debt" || !nextDate || nextDate === row.date) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        if (row.sourceType === "installment_occurrence") {
          await patchTableWithFallback(`/api/installments/occurrences/${row.entityId}`, { dueDate: nextDate });
          return;
        }
        await patchTableWithFallback(`/api/debts/${row.entityId}`, { dueDate: nextDate });
      },
      "Nao foi possivel atualizar a divida."
    );
  };

  const saveDebtInlineValue = async (row, nextValue) => {
    if (row.kind !== "debt") {
      return;
    }

    const nextCents = toCents(nextValue);
    if (nextCents === row.valueCents) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        if (row.sourceType === "installment_occurrence") {
          await patchTableWithFallback(`/api/installments/occurrences/${row.entityId}`, { amount: toMoneyInput(nextCents) });
          return;
        }
        await patchTableWithFallback(`/api/debts/${row.entityId}`, { currentBalance: toMoneyInput(nextCents) });
      },
      "Nao foi possivel atualizar a divida."
    );
  };

  const saveDebtInlineStatus = async (row, nextStatus) => {
    if (row.kind !== "debt") {
      return;
    }

    if (row.sourceType === "installment_occurrence") {
      const currentStatus = statusMeta(row.status, row.kind).bucket === "paid" ? "paid" : "pending";
      if (nextStatus === currentStatus) {
        return;
      }

      await persistTablePatch(
        row,
        async () => {
          await patchTableWithFallback(`/api/installments/occurrences/${row.entityId}`, {
            status: nextStatus,
            paidDate: nextStatus === "paid" ? row.date || todayDate() : null
          });
        },
        "Nao foi possivel atualizar a parcela."
      );
      return;
    }

    if (nextStatus === row.status) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        await patchTableWithFallback(`/api/debts/${row.entityId}`, { status: nextStatus });
      },
      "Nao foi possivel atualizar a divida."
    );
  };

  const saveDebtInlinePerson = async (row, nextPersonId) => {
    if (row.kind !== "debt") {
      return;
    }

    if (nextPersonId === "__new_person__") {
      openPersonModal();
      return;
    }

    if ((nextPersonId || "") === (row.personId || "")) {
      return;
    }

    await persistTablePatch(
      row,
      async () => {
        if (row.sourceType === "installment_occurrence") {
          await patchTableWithFallback(`/api/installments/${row.planId}`, { personId: nextPersonId || null });
          return;
        }
        await patchTableWithFallback(`/api/debts/${row.entityId}`, { personId: nextPersonId || null });
      },
      "Nao foi possivel atualizar a divida."
    );
  };

  const renderTableCell = (columnKey, row) => {
    const tableInteractiveRow =
      (activeTable === "income" && row.kind === "income") ||
      (activeTable === "fixed" && row.kind === "fixed") ||
      (activeTable === "variable" && row.kind === "variable") ||
      (activeTable === "debt" && row.kind === "debt");
    const incomeInteractiveRow = row.kind === "income" && activeTable === "income";
    const activeCellMatch = activeTableCell?.rowId === row.id && activeTableCell?.columnKey === columnKey;
    const editableIncomeCell = incomeInteractiveRow && activeCellMatch;
    const editableFixedCell = row.kind === "fixed" && activeTable === "fixed" && activeCellMatch;
    const editableVariableCell = row.kind === "variable" && activeTable === "variable" && activeCellMatch;
    const editableDebtCell = row.kind === "debt" && activeTable === "debt" && activeCellMatch;
    const tableRowHovered = tableInteractiveRow && hoveredIncomeRowId === row.id;
    const savingIncomeRow = incomeInteractiveRow && incomeSavingRowId === row.entityId;
    const savingTableRow = !incomeInteractiveRow && tableSavingRowId === row.id;
    const savingRow = savingIncomeRow || savingTableRow;
    const notePreviewOpen = tableInteractiveRow && incomeNotePreviewRowId === row.id;
    const hasNote = String(row.notes ?? "").trim() !== "" && row.notes !== "-";
    const descriptionActionsVisible = Boolean(row.route) && (tableRowHovered || editableIncomeCell);
    const clearCellActive = () =>
      setActiveTableCell((current) => {
        if (!current) {
          return null;
        }
        if (current.rowId === row.id && current.columnKey === columnKey) {
          return null;
        }
        return current;
      });
    const renderInlineStaticValue = (content, centered = false) => (
      <span className={classNames("finance-control-inline-static", centered && "finance-control-inline-static-center")}>
        {content === "" || content === null || content === undefined ? "-" : content}
      </span>
    );
    const renderDescriptionRowActions = () => {
      if (!descriptionActionsVisible) {
        return null;
      }

      return (
        <div className="finance-control-row-actions">
          {hasNote ? (
            <div className="finance-control-row-note">
              <button
                className="finance-control-row-note__trigger"
                onClick={(event) => event.stopPropagation()}
                onMouseEnter={() => setIncomeNotePreviewRowId(row.id)}
                onMouseLeave={() => setIncomeNotePreviewRowId((current) => (current === row.id ? "" : current))}
                type="button"
              >
                <AppIcon name="card" />
              </button>
              {notePreviewOpen ? (
                <div className="finance-control-row-note__popover" onClick={(event) => event.stopPropagation()} role="note">
                  <strong>Anotacao</strong>
                  <p>{row.notes}</p>
                </div>
              ) : null}
            </div>
          ) : null}
          <button
            className="finance-control-open-row"
            onClick={(event) => {
              event.stopPropagation();
              if (row.kind === "income") {
                openIncomeSheet(row);
              } else {
                navigate(row.route);
              }
            }}
            type="button"
          >
            <AppIcon name="card" />
            <span>Abrir</span>
          </button>
        </div>
      );
    };

    if (columnKey === "description") {
      if (editableIncomeCell) {
        return (
          <div className="finance-control-cell-description finance-control-cell-description-editable">
            <input
              autoFocus
              className="finance-control-inline-input finance-control-inline-input-text"
              defaultValue={row.description === "-" ? "" : row.description}
              disabled={savingRow}
              key={`${row.id}-${row.description}`}
              onBlur={(event) => {
                saveIncomeInlineText(row, "origin", event.target.value);
                clearCellActive();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
              type="text"
            />
            {renderDescriptionRowActions()}
          </div>
        );
      }

      if (editableFixedCell) {
        return (
          <input
            autoFocus
            className="finance-control-inline-input finance-control-inline-input-text"
            defaultValue={row.description === "-" ? "" : row.description}
            disabled={savingRow}
            key={`${row.id}-${row.description}`}
            onBlur={(event) => {
              saveFixedInlineText(row, event.target.value);
              clearCellActive();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            type="text"
          />
        );
      }

      if (editableVariableCell) {
        return (
          <input
            autoFocus
            className="finance-control-inline-input finance-control-inline-input-text"
            defaultValue={row.description === "-" ? "" : row.description}
            disabled={savingRow}
            key={`${row.id}-${row.description}`}
            onBlur={(event) => {
              saveVariableInlineText(row, event.target.value);
              clearCellActive();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            type="text"
          />
        );
      }

      if (editableDebtCell) {
        return (
          <input
            autoFocus
            className="finance-control-inline-input finance-control-inline-input-text"
            defaultValue={row.description === "-" ? "" : row.description}
            disabled={savingRow}
            key={`${row.id}-${row.description}`}
            onBlur={(event) => {
              saveDebtInlineText(row, event.target.value);
              clearCellActive();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            type="text"
          />
        );
      }

      return (
        <div className="finance-control-cell-description">
          <span>{row.description}</span>
          {renderDescriptionRowActions()}
        </div>
      );
    }

    if (columnKey === "category") {
      const categoryInteractiveRow =
        (row.kind === "fixed" && activeTable === "fixed") || (row.kind === "variable" && activeTable === "variable");
      if (categoryInteractiveRow) {
        const expenseCategoryMenuOptions = [
          {
            value: "__new_category__",
            label: "+ Nova Categoria",
            optionClassName: "finance-control-inline-menu__option-create finance-control-inline-menu__option-create-category"
          },
          ...expenseCategories.map((category) => ({
            value: category.id,
            label: (
              <span
                className="finance-control-inline-menu__category-chip"
                style={{
                  backgroundColor: /^#[0-9a-f]{6}$/i.test(String(category.color ?? "")) ? `${category.color}33` : "#dfe2e7"
                }}
              >
                <i aria-hidden="true">{resolveCategoryGlyph(category.icon, category.name)}</i>
                <span>{category.name}</span>
              </span>
            ),
            optionClassName: "finance-control-inline-menu__option-category",
            valueClassName: "finance-control-inline-menu__value-category"
          }))
        ];
        return (
          <InlinePopoverMenu
            className="finance-control-inline-menu-category"
            disabled={savingRow}
            open={editableFixedCell || editableVariableCell}
            key={`${row.id}-${row.categoryId || ""}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              const nextCategoryId = String(nextValue ?? "");
              if (row.kind === "fixed") {
                saveFixedInlineCategory(row, nextCategoryId);
              } else {
                saveVariableInlineCategory(row, nextCategoryId);
              }
              clearCellActive();
            }}
            options={expenseCategoryMenuOptions}
            panelClassName="finance-control-inline-menu__panel-category"
            value={row.categoryId || ""}
            valueLabel={
              <span className="finance-control-inline-menu__category-chip" style={{ backgroundColor: row.category.tint }}>
                <i aria-hidden="true">{row.category.glyph}</i>
                <span>{row.category.name}</span>
              </span>
            }
            valueClassName="finance-control-inline-menu__value-category"
          />
        );
      }

      return (
        <span className="finance-control-cell-category" style={{ backgroundColor: row.category.tint }}>
          <i aria-hidden="true">{row.category.glyph}</i>
          <span>{row.category.name}</span>
        </span>
      );
    }

    if (columnKey === "date") {
      if (editableIncomeCell) {
        return (
          <InlineDatePickerTrigger
            autoFocus
            className="finance-control-inline-input-date"
            disabled={savingRow}
            displayValue={formatTableDate(row.date)}
            key={`${row.id}-${row.date || ""}`}
            onCommit={(nextDate) => {
              saveIncomeInlineDate(row, nextDate);
            }}
            onDismiss={() => {
              clearCellActive();
            }}
            value={row.date || ""}
          />
        );
      }

      if (editableFixedCell || editableVariableCell || editableDebtCell) {
        return (
          <InlineDatePickerTrigger
            autoFocus
            className="finance-control-inline-input-date"
            disabled={savingRow}
            displayValue={formatTableDate(row.date)}
            key={`${row.id}-${row.date || ""}`}
            onCommit={(nextDate) => {
              if (row.kind === "fixed") {
                saveFixedInlineDate(row, nextDate);
              } else if (row.kind === "variable") {
                saveVariableInlineDate(row, nextDate);
              } else {
                saveDebtInlineDate(row, nextDate);
              }
            }}
            onDismiss={() => {
              clearCellActive();
            }}
            value={row.date || ""}
          />
        );
      }

      return renderInlineStaticValue(formatTableDate(row.date), true);
    }

    if (columnKey === "value") {
      if (editableIncomeCell) {
        return (
          <InlineCurrencyInput
            autoFocus
            className="finance-control-inline-input finance-control-inline-input-value"
            disabled={savingRow}
            initialCents={row.valueCents}
            key={`${row.id}-${row.valueCents}`}
            onCommit={(nextValue) => {
              saveIncomeInlineValue(row, nextValue);
              clearCellActive();
            }}
            currency={currency}
            locale={locale}
          />
        );
      }

      if (editableFixedCell || editableVariableCell || editableDebtCell) {
        return (
          <InlineCurrencyInput
            autoFocus
            className="finance-control-inline-input finance-control-inline-input-value"
            disabled={savingRow}
            initialCents={row.valueCents}
            key={`${row.id}-${row.valueCents}`}
            onCommit={(nextValue) => {
              if (row.kind === "fixed") {
                saveFixedInlineValue(row, nextValue);
              } else if (row.kind === "variable") {
                saveVariableInlineValue(row, nextValue);
              } else {
                saveDebtInlineValue(row, nextValue);
              }
              clearCellActive();
            }}
            currency={currency}
            locale={locale}
          />
        );
      }

      return renderInlineStaticValue(asCurrency(row.valueCents, locale, currency), true);
    }

    if (columnKey === "status") {
      const meta = statusMeta(row.status, row.kind);
      if (row.kind === "income" && activeTable === "income") {
        const incomeStatusValue = resolveIncomeStatusValue(row);
        return (
          <InlinePopoverMenu
            className="finance-control-inline-menu-status"
            disabled={savingRow}
            open={editableIncomeCell}
            key={`${row.id}-${incomeStatusValue}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              saveIncomeInlineStatus(row, String(nextValue ?? ""));
              clearCellActive();
            }}
            optionClassName="finance-control-inline-menu__option-status"
            options={[
              {
                value: "received",
                label: "Recebido",
                optionClassName: "finance-control-inline-menu__option-status-received",
                valueClassName: "finance-control-inline-menu__value-status-received"
              },
              {
                value: "pending",
                label: "A receber",
                optionClassName: "finance-control-inline-menu__option-status-pending",
                valueClassName: "finance-control-inline-menu__value-status-pending"
              }
            ]}
            panelClassName="finance-control-inline-menu__panel-status"
            value={incomeStatusValue}
            valueLabel={meta.label}
            valueClassName="finance-control-inline-menu__value-status"
          />
        );
      }

      if (row.kind === "fixed" && activeTable === "fixed") {
        const currentValue = meta.bucket === "paid" ? "paid" : "pending";
        return (
          <InlinePopoverMenu
            className="finance-control-inline-menu-status"
            disabled={savingRow}
            open={editableFixedCell}
            key={`${row.id}-${currentValue}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              saveFixedInlineStatus(row, String(nextValue ?? ""));
              clearCellActive();
            }}
            optionClassName="finance-control-inline-menu__option-status"
            options={[
              {
                value: "paid",
                label: "Pago",
                optionClassName: "finance-control-inline-menu__option-status-received",
                valueClassName: "finance-control-inline-menu__value-status-received"
              },
              {
                value: "pending",
                label: meta.bucket === "pending" ? meta.label : "A pagar",
                optionClassName: "finance-control-inline-menu__option-status-pending",
                valueClassName: "finance-control-inline-menu__value-status-pending"
              }
            ]}
            panelClassName="finance-control-inline-menu__panel-status"
            value={currentValue}
            valueLabel={meta.label}
            valueClassName="finance-control-inline-menu__value-status"
          />
        );
      }

      if (row.kind === "debt" && activeTable === "debt") {
        if (row.sourceType === "installment_occurrence") {
          const currentValue = meta.bucket === "paid" ? "paid" : "pending";
          return (
            <InlinePopoverMenu
              className="finance-control-inline-menu-status"
              disabled={savingRow}
              open={editableDebtCell}
              key={`${row.id}-${currentValue}`}
              onClose={clearCellActive}
              onSelect={(nextValue) => {
                saveDebtInlineStatus(row, String(nextValue ?? ""));
                clearCellActive();
              }}
              optionClassName="finance-control-inline-menu__option-status"
              options={[
                {
                  value: "paid",
                  label: "Pago",
                  optionClassName: "finance-control-inline-menu__option-status-received",
                  valueClassName: "finance-control-inline-menu__value-status-received"
                },
                {
                  value: "pending",
                  label: meta.bucket === "pending" ? meta.label : "A pagar",
                  optionClassName: "finance-control-inline-menu__option-status-pending",
                  valueClassName: "finance-control-inline-menu__value-status-pending"
                }
              ]}
              panelClassName="finance-control-inline-menu__panel-status"
              value={currentValue}
              valueLabel={meta.label}
              valueClassName="finance-control-inline-menu__value-status"
            />
          );
        }

        return (
          <InlinePopoverMenu
            className="finance-control-inline-menu-status"
            disabled={savingRow}
            open={editableDebtCell}
            key={`${row.id}-${row.status || "active"}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              saveDebtInlineStatus(row, String(nextValue ?? ""));
              clearCellActive();
            }}
            optionClassName="finance-control-inline-menu__option-status"
            options={[
              {
                value: "active",
                label: row.status === "active" ? meta.label : "A pagar",
                optionClassName: "finance-control-inline-menu__option-status-pending",
                valueClassName: "finance-control-inline-menu__value-status-pending"
              },
              {
                value: "negotiated",
                label: "Negociada",
                optionClassName: "finance-control-inline-menu__option-status-pending",
                valueClassName: "finance-control-inline-menu__value-status-pending"
              },
              {
                value: "settled",
                label: "Pago",
                optionClassName: "finance-control-inline-menu__option-status-received",
                valueClassName: "finance-control-inline-menu__value-status-received"
              }
            ]}
            panelClassName="finance-control-inline-menu__panel-status"
            value={row.status || "active"}
            valueLabel={meta.label}
            valueClassName="finance-control-inline-menu__value-status"
          />
        );
      }

      return <span className={classNames("finance-control-status", `finance-control-status-${meta.tone}`)}>{meta.label}</span>;
    }

    if (columnKey === "paymentMethod") {
      const paymentMethodInteractiveRow =
        (row.kind === "fixed" && activeTable === "fixed") || (row.kind === "variable" && activeTable === "variable");
      if (paymentMethodInteractiveRow) {
        const paymentMethodMenuOptions = [
          { value: "credit_card", label: "Credito" },
          { value: "pix", label: "Pix" },
          { value: "debit", label: "Debito" },
          { value: "cash", label: "Dinheiro" },
          { value: "bank_transfer", label: "Transferencia" },
          { value: "boleto", label: "Boleto" }
        ];
        return (
          <InlinePopoverMenu
            disabled={savingRow}
            open={editableFixedCell || editableVariableCell}
            key={`${row.id}-${row.paymentMethodRaw || "bank_transfer"}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              const nextPaymentMethod = String(nextValue ?? "");
              if (row.kind === "fixed") {
                saveFixedInlinePaymentMethod(row, nextPaymentMethod);
              } else {
                saveVariableInlinePaymentMethod(row, nextPaymentMethod);
              }
              clearCellActive();
            }}
            optionClassName="finance-control-inline-menu__option-entity"
            options={paymentMethodMenuOptions}
            panelClassName="finance-control-inline-menu__panel-entity"
            value={row.paymentMethodRaw || "bank_transfer"}
            valueLabel={row.paymentMethod || "-"}
            valueClassName="finance-control-inline-menu__value-entity finance-control-inline-menu__value-payment-method"
          />
        );
      }

      return renderInlineStaticValue(row.paymentMethod || "-");
    }

    if (columnKey === "installments") {
      return renderInlineStaticValue(row.installments || "-", true);
    }

    if (columnKey === "bankAccount") {
      if (incomeInteractiveRow) {
        const incomeBankAccountMenuOptions = [
          ...bankAccountOptions
            .filter((option) => option.value !== "-")
            .map((option) => ({ value: option.value, label: option.label })),
          {
            value: "__new_bank__",
            label: "+ Nova Conta Bancária",
            optionClassName: "finance-control-inline-menu__option-create"
          }
        ];
        return (
          <InlinePopoverMenu
            disabled={savingRow}
            open={editableIncomeCell}
            key={`${row.id}-${row.bankAccount || "-"}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              saveIncomeInlineBankAccount(row, String(nextValue ?? ""));
              clearCellActive();
            }}
            optionClassName="finance-control-inline-menu__option-entity"
            options={incomeBankAccountMenuOptions}
            panelClassName="finance-control-inline-menu__panel-entity"
            value={row.bankAccount || "-"}
            valueLabel={row.bankAccount || "-"}
            valueClassName="finance-control-inline-menu__value-entity"
          />
        );
      }
      return renderInlineStaticValue(row.bankAccount || "-");
    }

    if (columnKey === "card") {
      return renderInlineStaticValue(row.card || "-", true);
    }

    if (columnKey === "person") {
      if (incomeInteractiveRow) {
        const incomePersonMenuOptions = [
          { value: "__new_person__", label: "+ Nova Pessoa", optionClassName: "finance-control-inline-menu__option-create" },
          ...(bootstrap.people ?? []).map((person) => ({ value: person.id, label: person.name }))
        ];
        return (
          <InlinePopoverMenu
            disabled={savingRow}
            open={editableIncomeCell}
            key={`${row.id}-${row.personId || ""}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              saveIncomeInlinePerson(row, String(nextValue ?? ""));
              clearCellActive();
            }}
            optionClassName="finance-control-inline-menu__option-entity"
            options={incomePersonMenuOptions}
            panelClassName="finance-control-inline-menu__panel-entity"
            value={row.personId || ""}
            valueLabel={row.person || "-"}
            valueClassName="finance-control-inline-menu__value-entity"
          />
        );
      }

      if ((row.kind === "fixed" && activeTable === "fixed") || (row.kind === "variable" && activeTable === "variable") || (row.kind === "debt" && activeTable === "debt")) {
        const sharedPersonMenuOptions = [
          { value: "", label: "-" },
          { value: "__new_person__", label: "+ Nova Pessoa", optionClassName: "finance-control-inline-menu__option-create" },
          ...(bootstrap.people ?? []).map((person) => ({ value: person.id, label: person.name }))
        ];
        return (
          <InlinePopoverMenu
            disabled={savingRow}
            open={editableFixedCell || editableVariableCell || editableDebtCell}
            key={`${row.id}-${row.personId || ""}`}
            onClose={clearCellActive}
            onSelect={(nextValue) => {
              const nextPersonId = String(nextValue ?? "");
              if (row.kind === "fixed") {
                saveFixedInlinePerson(row, nextPersonId);
              } else if (row.kind === "variable") {
                saveVariableInlinePerson(row, nextPersonId);
              } else {
                saveDebtInlinePerson(row, nextPersonId);
              }
              clearCellActive();
            }}
            optionClassName="finance-control-inline-menu__option-entity"
            options={sharedPersonMenuOptions}
            panelClassName="finance-control-inline-menu__panel-entity"
            value={row.personId || ""}
            valueLabel={row.person || "-"}
            valueClassName="finance-control-inline-menu__value-entity"
          />
        );
      }

      return renderInlineStaticValue(row.person || "-");
    }

    if (columnKey === "creditor") {
      if (editableDebtCell) {
        return (
          <input
            autoFocus
            className="finance-control-inline-input finance-control-inline-input-text"
            defaultValue={row.creditor === "-" ? "" : row.creditor}
            disabled={savingRow}
            key={`${row.id}-${row.creditor}`}
            onBlur={(event) => {
              saveDebtInlineText(row, event.target.value);
              clearCellActive();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            type="text"
          />
        );
      }

      return renderInlineStaticValue(row.creditor || "-");
    }

    if (columnKey === "notes") {
      if (editableIncomeCell) {
        return (
          <input
            autoFocus
            className="finance-control-inline-input finance-control-inline-input-text"
            defaultValue={row.notes === "-" ? "" : row.notes}
            disabled={savingRow}
            key={`${row.id}-${row.notes}`}
            onBlur={(event) => {
              saveIncomeInlineText(row, "notes", event.target.value);
              clearCellActive();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            type="text"
          />
        );
      }
      return renderInlineStaticValue(row.notes || "-");
    }

    return renderInlineStaticValue("-");
  };

  const tableTitleByTab = {
    income: "Ganhos",
    fixed: "Gastos Fixos",
    variable: "Gastos Variaveis",
    debt: "Pagamento de Dividas"
  };

  const summary = useMemo(() => {
    if (!activeTable) {
      return null;
    }

    const totals = {
      total: 0,
      paid: 0,
      pending: 0,
      overdue: 0
    };

    for (const row of currentRows) {
      totals.total += row.valueCents;
      const bucket = statusMeta(row.status, row.kind).bucket;
      totals[bucket] += row.valueCents;
    }

    if (activeTable === "income") {
      return [
        { label: "Total em Ganhos", value: totals.total, tone: "neutral" },
        { label: "Recebido", value: totals.paid, tone: "paid" },
        { label: "A receber", value: totals.pending + totals.overdue, tone: "pending" }
      ];
    }

    return [
      {
        label:
          activeTable === "fixed"
            ? "Total em Fixas"
            : activeTable === "variable"
              ? "Total em Variaveis"
              : "Total em Dividas",
        value: totals.total,
        tone: "neutral"
      },
      { label: "Pago", value: totals.paid, tone: "paid" },
      { label: "A Pagar", value: totals.pending, tone: "pending" },
      { label: "Em Atraso", value: totals.overdue, tone: "overdue" }
    ];
  }, [activeTable, currentRows]);

  const handleAdd = () => {
    if (tab === "goal") {
      setRecordSheetMode("goal");
      return;
    }

    if (tab === "general") {
      setRecordSheetMode("picker");
      return;
    }

    if (tab === "income" || tab === "fixed" || tab === "variable" || tab === "debt") {
      setRecordSheetMode(tab);
      return;
    }

    onOpenQuick?.();
  };

  const closeRecordSheet = () => {
    setRecordSheetMode("");
  };

  const openFilterModal = () => {
    setFilterDraft(filters);
    setFilterModalOpen(true);
  };

  const openColumnsModal = () => {
    setColumnDraft(columnVisibility);
    setColumnsModalOpen(true);
  };

  const closePersonModal = () => {
    setPersonModalOpen(false);
    setPersonDraftBusy(false);
    setPersonDraftError("");
    setPersonDraftName("");
    setPersonDraftImageName("");
    setPersonDraftImageDataUrl("");
  };

  const openPersonModal = () => {
    setPersonDraftError("");
    setPersonModalOpen(true);
  };

  const closeBankAccountModal = () => {
    setBankAccountModalOpen(false);
    setBankAccountDraftBusy(false);
    setBankAccountDraftError("");
    setBankAccountDraft({
      agency: "",
      accountNumber: "",
      bankCode: "",
      initialBalance: "",
      initialBalanceDate: todayDate()
    });
  };

  const openBankAccountModal = () => {
    setBankAccountDraftError("");
    setBankAccountModalOpen(true);
  };

  const saveInlinePerson = async (event) => {
    event.preventDefault();
    const name = personDraftName.trim();
    if (!name) {
      setPersonDraftError("Informe o nome da pessoa.");
      return;
    }

    try {
      setPersonDraftBusy(true);
      setPersonDraftError("");
      await postJson("/api/people", {
        name,
        relationship: "Familia",
        color: PLANNING_CATEGORY_COLORS[Math.floor(Math.random() * PLANNING_CATEGORY_COLORS.length)],
        avatarDataUrl: personDraftImageDataUrl || undefined
      });
      const nextBootstrap = await getJson("/api/app/bootstrap");
      onBootstrapRefresh?.(nextBootstrap);
      await onRefresh?.();
      closePersonModal();
      showFinanceToast("Pessoa adicionada com sucesso!");
    } catch (error) {
      setPersonDraftError(error instanceof Error ? error.message : "Nao foi possivel adicionar a pessoa.");
    } finally {
      setPersonDraftBusy(false);
    }
  };

  const saveInlineBankAccount = async (event) => {
    event.preventDefault();
    const selectedBankOption = BANK_INSTITUTION_OPTIONS.find((option) => option.value === bankAccountDraft.bankCode) ?? null;

    if (!selectedBankOption) {
      setBankAccountDraftError("Selecione o banco.");
      return;
    }

    try {
      setBankAccountDraftBusy(true);
      setBankAccountDraftError("");
      await postJson("/api/bank-accounts", {
        bankCode: selectedBankOption.value,
        bankName: selectedBankOption.label,
        agency: bankAccountDraft.agency,
        accountNumber: bankAccountDraft.accountNumber,
        initialBalance: toMoneyInput(toCents(bankAccountDraft.initialBalance)),
        initialBalanceDate: bankAccountDraft.initialBalanceDate || todayDate()
      });
      await onRefresh?.();
      closeBankAccountModal();
      showFinanceToast("Conta bancaria adicionada com sucesso!");
    } catch (error) {
      setBankAccountDraftError(error instanceof Error ? error.message : "Nao foi possivel adicionar a conta bancaria.");
    } finally {
      setBankAccountDraftBusy(false);
    }
  };

  const editableColumnKeysByTable = {
    income: ["description", "date", "value", "status", "person", "bankAccount", "notes"],
    fixed: ["description", "category", "value", "date", "status", "paymentMethod", "person"],
    variable: ["description", "category", "date", "value", "paymentMethod", "person"],
    debt: ["description", "date", "value", "status", "person", "creditor"]
  };

  return (
    <div className="module-page finance-control-page">
      <div className="module-page__header">
        <h1>
          <strong>Controle Financeiro</strong> de {profileName}
        </h1>
        <div className="module-page__actions">
          <button className="module-icon-button finance-control-action-button" onClick={() => setImportOpen(true)} type="button">
            <AppIcon name="upload" />
          </button>
          <button className="module-icon-button finance-control-action-button" onClick={handleAdd} type="button">
            <AppIcon name="plus" />
          </button>
          <label className="module-month-chip">
            <span>{formatMonthChip(selectedMonth)}</span>
            <i aria-hidden="true">▾</i>
            <input className="module-month-chip__native" onChange={(event) => setSelectedMonth(event.target.value)} type="month" value={selectedMonth} />
          </label>
        </div>
      </div>

      <div className="module-tabs">
        {tabConfig.map((item) => (
          <button className={classNames("module-tab", tab === item.key && "module-tab-active")} key={item.key} onClick={() => setTab(item.key)} type="button">
            {item.label}
          </button>
        ))}
      </div>

      {tab === "goal" ? (
        <section className="module-card finance-control-card finance-control-card-economy">
          <div className="finance-control-economy-panel">
            <span className="finance-control-economy-panel__emoji">💰</span>
            <h2>Vamos investir esse dinheiro?</h2>
            <article className="finance-control-economy-balance">
              <span>Saldo disponivel</span>
              <strong>{asCurrency(economyBalanceCents, locale, currency)}</strong>
            </article>
            {economyBalanceCents > 0 ? (
              <div className="finance-control-economy-copy">
                <p>Voce tem sobra de dinheiro neste mes.</p>
                <p>Direcione este valor para investimentos ou metas.</p>
                <p>Assim voce acelera seus objetivos com consistencia.</p>
              </div>
            ) : (
              <div className="finance-control-economy-copy">
                <p>Ops! Nao ha nenhuma sobra de dinheiro neste mes.</p>
                <p>Tente gastar menos e poupe mais no proximo mes!</p>
                <p>Volte a investir e juntar dinheiro para as suas metas.</p>
              </div>
            )}
          </div>
        </section>
      ) : tab === "general" ? (
        <section className="module-card finance-control-card">
          <div className="module-card__head">
            <h2>Extrato Geral</h2>
            <div className="module-card__head-actions">
              <button className="module-icon-button" onClick={openColumnsModal} title="Editar colunas" type="button">
                <AppIcon name="pencil" />
              </button>
              <button className="module-filter__trigger" onClick={openFilterModal} type="button">
                <AppIcon name="filter" />
                <span>Filtrar por</span>
              </button>
            </div>
          </div>

          <div className="finance-control-extract">
            {groupedGeneralRows.length === 0 ? (
              <div className="module-empty">
                <span>☺</span>
                <p>Nao ha registros para os filtros atuais.</p>
              </div>
            ) : (
              groupedGeneralRows.map((group) => (
                <section className="finance-control-extract__group" key={group.date}>
                  <h3>{group.label}</h3>
                  <div className="finance-control-extract__rows">
                    {group.rows.map((row) => (
                      <article className="finance-control-extract__row" key={row.id}>
                        <div className="finance-control-extract__meta">
                          <strong>{row.description}</strong>
                          <p>{row.subtitle}</p>
                        </div>
                        <strong
                          className={classNames(
                            "finance-control-extract__amount",
                            row.positive && "finance-control-extract__amount-positive"
                          )}
                        >
                          {row.positive ? "+" : ""}
                          {asCurrency(Math.abs(row.valueCents), locale, currency)}
                        </strong>
                      </article>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        </section>
      ) : (
        <section className="module-card finance-control-card finance-control-card-table">
          <div className="module-card__head">
            <h2>{tableTitleByTab[activeTable]}</h2>
            <div className="module-card__head-actions">
              {activeTable === "income" && selectedRowIds.length > 0 ? (
                <button className="finance-control-delete-selected" disabled={deletingSelection} onClick={deleteSelectedIncomes} type="button">
                  {deletingSelection ? "Excluindo..." : "Excluir Selecionados"}
                </button>
              ) : null}
              <button className="module-icon-button" onClick={openColumnsModal} title="Editar colunas" type="button">
                <AppIcon name="pencil" />
              </button>
              <button className="module-filter__trigger" onClick={openFilterModal} type="button">
                <AppIcon name="filter" />
                <span>Filtrar por</span>
              </button>
            </div>
          </div>

          <div className="finance-control-table-shell">
            <div className="finance-control-table-scroll">
              <table className={classNames("finance-control-table", activeTable === "income" && "finance-control-table-income")}>
                <thead>
                  <tr>
                    <th className="finance-control-table__checkbox">
                      <input
                        checked={allSelected}
                        onChange={(event) => {
                          if (event.target.checked) {
                            setSelectedRowIds(currentRows.map((row) => row.id));
                          } else {
                            setSelectedRowIds([]);
                          }
                        }}
                        type="checkbox"
                      />
                    </th>
                    {currentColumns.map((column) => (
                      <th className={classNames(`finance-control-col-${column.key}`)} key={column.key}>
                        <span className="finance-control-table__head-label">
                          <AppIcon name={column.icon} />
                          <span>{column.label}</span>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {currentRows.length === 0 ? (
                    <tr className="finance-control-table__empty-row">
                      <td colSpan={currentColumns.length + 1} />
                    </tr>
                  ) : (
                    currentRows.map((row) => {
                      const selected = selectedRowIds.includes(row.id);
                      const editableTableRow =
                        (activeTable === "income" && row.kind === "income") ||
                        (activeTable === "fixed" && row.kind === "fixed") ||
                        (activeTable === "variable" && row.kind === "variable") ||
                        (activeTable === "debt" && row.kind === "debt");
                      const editableColumnKeys = activeTable ? editableColumnKeysByTable[activeTable] ?? [] : [];
                      return (
                        <tr
                          className={classNames(
                            selected && "finance-control-table__row-selected",
                            activeTable === "income" && row.kind === "income" && "finance-control-table__row-income"
                          )}
                          key={row.id}
                        >
                          <td className="finance-control-table__checkbox">
                            <input
                              checked={selected}
                              onChange={(event) => {
                                if (event.target.checked) {
                                  setSelectedRowIds((current) => [...current, row.id]);
                                  return;
                                }
                                setSelectedRowIds((current) => current.filter((id) => id !== row.id));
                              }}
                              type="checkbox"
                            />
                          </td>
                          {currentColumns.map((column) => (
                            <td
                              className={classNames(
                                `finance-control-col-${column.key}`,
                                editableTableRow && editableColumnKeys.includes(column.key) && "finance-control-table__cell-income-editable",
                                activeTable === "income" &&
                                  row.kind === "income" &&
                                  column.key === "description" &&
                                  "finance-control-table__cell-income-description"
                              )}
                              key={`${row.id}-${column.key}`}
                              onMouseEnter={() => {
                                if (editableTableRow && column.key === "description") {
                                  setHoveredIncomeRowId(row.id);
                                }
                              }}
                              onMouseLeave={() => {
                                if (editableTableRow && column.key === "description") {
                                  setHoveredIncomeRowId((current) => (current === row.id ? "" : current));
                                  setIncomeNotePreviewRowId((current) => (current === row.id ? "" : current));
                                }
                              }}
                              onClick={() => {
                                if (editableTableRow && editableColumnKeys.includes(column.key)) {
                                  setActiveTableCell({ rowId: row.id, columnKey: column.key });
                                }
                              }}
                            >
                              {renderTableCell(column.key, row)}
                            </td>
                          ))}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {summary?.length ? (
        <section className="finance-control-summary-strip">
          {summary.map((item) => (
            <article className="finance-control-summary-item" key={item.label}>
              {item.tone !== "neutral" ? <i className={classNames("finance-control-summary-dot", `finance-control-summary-dot-${item.tone}`)} /> : null}
              <strong>{item.label}</strong>
              <span>{asCurrency(item.value, locale, currency)}</span>
            </article>
          ))}
        </section>
      ) : null}

      {filterModalOpen ? (
        <div className="planner-modal-backdrop" onClick={() => setFilterModalOpen(false)}>
          <div className="planner-modal finance-control-entity-modal finance-control-filter-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planner-modal__head finance-control-entity-modal__head finance-control-filter-modal__head">
              <h2>Filtrar por</h2>
              <button
                className="ghost-button finance-control-filter-modal__clear"
                onClick={() => setFilterDraft({ sortBy: "date", controlType: "all" })}
                type="button"
              >
                <AppIcon name="close" />
                <span>Limpar filtros</span>
              </button>
            </div>

            <div className="planner-modal__body finance-control-entity-modal__body finance-control-filter-modal__body">
              <div className="finance-control-filter-chips">
                {[
                  { key: "description", label: "Descricao" },
                  { key: "date", label: "Vencimento" },
                  { key: "value", label: "Valor" }
                ].map((item) => (
                  <button
                    className={classNames(
                      "finance-control-filter-chip",
                      filterDraft.sortBy === item.key && "finance-control-filter-chip-active"
                    )}
                    key={item.key}
                    onClick={() => setFilterDraft((current) => ({ ...current, sortBy: item.key }))}
                    type="button"
                  >
                    <AppIcon name={filterDraft.sortBy === item.key ? "plus" : "close"} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <label className="planner-modal__field finance-control-entity-modal__field finance-control-filter-modal__field">
                <span>Tipo de Controle</span>
                <select
                  onChange={(event) => setFilterDraft((current) => ({ ...current, controlType: event.target.value }))}
                  value={filterDraft.controlType}
                >
                  {controlTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="planner-modal__footer finance-control-entity-modal__footer finance-control-filter-modal__footer">
              <button className="ghost-button" onClick={() => setFilterModalOpen(false)} type="button">
                Cancelar
              </button>
              <button
                className="primary-button"
                onClick={() => {
                  setFilters(filterDraft);
                  setFilterModalOpen(false);
                }}
                type="button"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {columnsModalOpen ? (
        <div className="planner-modal-backdrop" onClick={() => setColumnsModalOpen(false)}>
          <div className="planner-modal finance-control-columns-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planner-modal__head finance-control-columns-modal__head">
              <h2>Editar Colunas</h2>
            </div>
            <div className="planner-modal__body finance-control-columns-modal__body">
              <p>
                Faca a edicao de quais colunas voce deseja ver nas tabelas do controle financeiro. Por padrao as colunas de{" "}
                <strong>descricao, valores e datas</strong> sao sempre visiveis.
              </p>
              <div className="finance-control-columns-sections">
                <section>
                  <strong>Tabela de Ganhos</strong>
                  <div className="finance-control-columns-checks">
                    <label>
                      <input
                        checked={columnDraft.income.status}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, income: { ...current.income, status: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Status</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.income.person}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, income: { ...current.income, person: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Corresponde</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.income.bankAccount}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, income: { ...current.income, bankAccount: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Conta Bancaria</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.income.notes}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, income: { ...current.income, notes: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Anotacao</span>
                    </label>
                  </div>
                </section>

                <section>
                  <strong>Tabela de Fixas</strong>
                  <div className="finance-control-columns-checks">
                    <label>
                      <input
                        checked={columnDraft.fixed.category}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, fixed: { ...current.fixed, category: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Categoria</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.fixed.status}
                        onChange={(event) => setColumnDraft((current) => ({ ...current, fixed: { ...current.fixed, status: event.target.checked } }))}
                        type="checkbox"
                      />
                      <span>Status</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.fixed.paymentMethod}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, fixed: { ...current.fixed, paymentMethod: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Forma de Pagamento</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.fixed.bankAccount}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, fixed: { ...current.fixed, bankAccount: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Conta Bancaria</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.fixed.card}
                        onChange={(event) => setColumnDraft((current) => ({ ...current, fixed: { ...current.fixed, card: event.target.checked } }))}
                        type="checkbox"
                      />
                      <span>Cartao</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.fixed.person}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, fixed: { ...current.fixed, person: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Corresponde a</span>
                    </label>
                  </div>
                </section>

                <section>
                  <strong>Tabela de Variaveis</strong>
                  <div className="finance-control-columns-checks">
                    <label>
                      <input
                        checked={columnDraft.variable.category}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, variable: { ...current.variable, category: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Categoria</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.variable.status}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, variable: { ...current.variable, status: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Status</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.variable.installments}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, variable: { ...current.variable, installments: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Parcelas</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.variable.paymentMethod}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, variable: { ...current.variable, paymentMethod: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Forma de Pagamento</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.variable.bankAccount}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, variable: { ...current.variable, bankAccount: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Conta Bancaria</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.variable.card}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, variable: { ...current.variable, card: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Cartao</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.variable.person}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, variable: { ...current.variable, person: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Corresponde a</span>
                    </label>
                  </div>
                </section>

                <section>
                  <strong>Tabela de Dividas</strong>
                  <div className="finance-control-columns-checks">
                    <label>
                      <input
                        checked={columnDraft.debt.installments}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, debt: { ...current.debt, installments: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Parcelas</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.debt.status}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, debt: { ...current.debt, status: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Status</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.debt.bankAccount}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, debt: { ...current.debt, bankAccount: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Conta Bancaria</span>
                    </label>
                    <label>
                      <input
                        checked={columnDraft.debt.creditor}
                        onChange={(event) =>
                          setColumnDraft((current) => ({ ...current, debt: { ...current.debt, creditor: event.target.checked } }))
                        }
                        type="checkbox"
                      />
                      <span>Pra quem devo</span>
                    </label>
                  </div>
                </section>
              </div>
            </div>
            <div className="planner-modal__footer finance-control-columns-modal__footer">
              <button className="ghost-button" onClick={() => setColumnsModalOpen(false)} type="button">
                Cancelar
              </button>
              <button
                className="primary-button"
                onClick={() => {
                  setColumnVisibility(columnDraft);
                  setColumnsModalOpen(false);
                }}
                type="button"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {personModalOpen ? (
        <div className="planner-modal-backdrop" onClick={closePersonModal}>
          <div className="planner-modal finance-control-entity-modal finance-control-person-modal" onClick={(event) => event.stopPropagation()}>
            <form onSubmit={saveInlinePerson}>
              <div className="planner-modal__head finance-control-entity-modal__head">
                <h2>Adicionar Pessoa</h2>
              </div>

              {personDraftError ? <div className="message message-danger finance-control-entity-modal__error">{personDraftError}</div> : null}

              <div className="planner-modal__body finance-control-entity-modal__body">
                <button className="planning-person-modal__upload finance-control-person-modal__upload" onClick={() => personUploadInputRef.current?.click()} type="button">
                  {personDraftImageDataUrl ? <img alt="Preview da pessoa" src={personDraftImageDataUrl} /> : null}
                  <span>
                    <AppIcon name="upload" />
                    Fazer upload da imagem
                  </span>
                  {personDraftImageName ? <small>{personDraftImageName}</small> : null}
                </button>
                <input
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) {
                      return;
                    }

                    if (file.size > 500 * 1024) {
                      setPersonDraftError("Use uma imagem de ate 500KB.");
                      event.target.value = "";
                      return;
                    }

                    setPersonDraftError("");
                    setPersonDraftImageName(file.name);
                    const reader = new FileReader();
                    reader.onload = () => {
                      setPersonDraftImageDataUrl(typeof reader.result === "string" ? reader.result : "");
                    };
                    reader.readAsDataURL(file);
                    event.target.value = "";
                  }}
                  ref={personUploadInputRef}
                  style={{ display: "none" }}
                  type="file"
                />

                <label className="planner-modal__field finance-control-entity-modal__field">
                  <span>Nome</span>
                  <input
                    onChange={(event) => setPersonDraftName(event.target.value)}
                    placeholder="Ex.: Carol, Pedro, Casal, Familia"
                    value={personDraftName}
                  />
                </label>
              </div>

              <div className="planner-modal__footer finance-control-entity-modal__footer">
                <button className="ghost-button" onClick={closePersonModal} type="button">
                  Cancelar
                </button>
                <button className="primary-button" disabled={personDraftBusy} type="submit">
                  {personDraftBusy ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {bankAccountModalOpen ? (
        <div className="planner-modal-backdrop" onClick={closeBankAccountModal}>
          <div className="planner-modal finance-control-entity-modal finance-control-bank-modal" onClick={(event) => event.stopPropagation()}>
            <form onSubmit={saveInlineBankAccount}>
              <div className="planner-modal__head finance-control-entity-modal__head">
                <h2>Adicionar Conta Bancaria</h2>
              </div>

              {bankAccountDraftError ? <div className="message message-danger finance-control-entity-modal__error">{bankAccountDraftError}</div> : null}

              <div className="planner-modal__body finance-control-entity-modal__body finance-control-bank-modal__body">
                <div className="finance-control-bank-modal__grid">
                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Agencia</span>
                    <input
                      onChange={(event) => setBankAccountDraft((current) => ({ ...current, agency: event.target.value }))}
                      placeholder="Ex.: 1234"
                      required
                      value={bankAccountDraft.agency}
                    />
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Conta Bancaria</span>
                    <input
                      onChange={(event) => setBankAccountDraft((current) => ({ ...current, accountNumber: event.target.value }))}
                      placeholder="Ex.: 1234"
                      required
                      value={bankAccountDraft.accountNumber}
                    />
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field finance-control-bank-modal__field-full">
                    <span>Banco</span>
                    <select
                      onChange={(event) => setBankAccountDraft((current) => ({ ...current, bankCode: event.target.value }))}
                      required
                      value={bankAccountDraft.bankCode}
                    >
                      <option value="">Selecione</option>
                      {BANK_INSTITUTION_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Saldo Inicial</span>
                    <input
                      inputMode="decimal"
                      onChange={(event) => setBankAccountDraft((current) => ({ ...current, initialBalance: event.target.value }))}
                      placeholder="R$ 0,00"
                      value={bankAccountDraft.initialBalance}
                    />
                  </label>

                  <label className="planner-modal__field finance-control-entity-modal__field">
                    <span>Data do saldo inicial</span>
                    <input
                      onChange={(event) => setBankAccountDraft((current) => ({ ...current, initialBalanceDate: event.target.value }))}
                      required
                      type="date"
                      value={bankAccountDraft.initialBalanceDate}
                    />
                  </label>
                </div>
              </div>

              <div className="planner-modal__footer finance-control-entity-modal__footer">
                <button className="ghost-button" onClick={closeBankAccountModal} type="button">
                  Cancelar
                </button>
                <button className="primary-button" disabled={bankAccountDraftBusy} type="submit">
                  {bankAccountDraftBusy ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {importOpen ? (
        <div className="planner-modal-backdrop" onClick={() => setImportOpen(false)}>
          <div className="planner-modal planner-import-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planner-modal__head">
              <h2>Importacao</h2>
              <button className="module-icon-button" onClick={() => setImportOpen(false)} type="button">
                <AppIcon name="close" />
              </button>
            </div>
            <div className="planner-import-modal__body">
              <h3>O que voce deseja importar?</h3>
              <button
                className={classNames("planner-import-option", importSource === "bank" && "planner-import-option-active")}
                onClick={() => setImportSource("bank")}
                type="button"
              >
                <strong>Extrato Bancario</strong>
                <p>Faca o upload de um arquivo CSV ou OFX do seu banco.</p>
              </button>
              <button
                className={classNames("planner-import-option", importSource === "card" && "planner-import-option-active")}
                onClick={() => setImportSource("card")}
                type="button"
              >
                <strong>Fatura do Cartao</strong>
                <p>Faca o upload de um arquivo CSV ou PDF da fatura do seu cartao de credito.</p>
              </button>
              <input className="planner-import-modal__input" onChange={(event) => setImportFileName(event.target.files?.[0]?.name ?? "")} type="file" />
              {importFileName ? <small>Arquivo: {importFileName}</small> : null}
            </div>
            <div className="planner-modal__footer">
              <button className="ghost-button" onClick={() => setImportOpen(false)} type="button">
                Cancelar
              </button>
              <button className="primary-button" onClick={() => setImportOpen(false)} type="button">
                Avancar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <FinanceControlRecordTypeSheet
        onClose={closeRecordSheet}
        onSelect={(type) => setRecordSheetMode(type)}
        open={recordSheetMode === "picker"}
      />
      <HomeIncomeSheet bootstrap={bootstrap} onClose={closeRecordSheet} onSuccess={() => onRefresh?.()} open={recordSheetMode === "income"} />
      <FinanceControlFixedExpenseSheet
        bootstrap={bootstrap}
        finance={finance}
        onClose={closeRecordSheet}
        onSuccess={() => onRefresh?.()}
        open={recordSheetMode === "fixed"}
      />
      <FinanceControlVariableExpenseSheet
        bootstrap={bootstrap}
        finance={finance}
        onClose={closeRecordSheet}
        onSuccess={() => onRefresh?.()}
        open={recordSheetMode === "variable"}
      />
      <HomeDebtPaymentSheet
        bootstrap={bootstrap}
        finance={finance}
        onClose={closeRecordSheet}
        onSuccess={() => onRefresh?.()}
        open={recordSheetMode === "debt"}
      />
      <HomeGoalSheet
        bootstrap={bootstrap}
        finance={finance}
        onClose={closeRecordSheet}
        onSuccess={() => onRefresh?.()}
        open={recordSheetMode === "goal"}
      />

      <FinanceIncomeEditSheet
        bankAccountOptions={bankAccountOptions}
        busy={incomeSheetSaving}
        draft={incomeSheetDraft}
        error={incomeSheetError}
        onClose={closeIncomeSheet}
        onDraftChange={setIncomeSheetDraft}
        onSubmit={saveIncomeSheet}
        open={incomeSheetOpen}
        people={bootstrap.people ?? []}
      />

      {financeToast ? (
        <div className="finance-control-toast" role="status">
          {financeToast}
        </div>
      ) : null}
    </div>
  );
}

function ShoppingListPage({ bootstrap }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const storageKey = "planner.shopping.sections.v1";
  const [sections, setSections] = useState(() => {
    if (typeof window === "undefined") {
      return [];
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.map((section, sectionIndex) => {
        const normalizedSectionId = String(section.id || `section-${Date.now()}-${sectionIndex}`);
        const wishesSource = Array.isArray(section.wishes)
          ? section.wishes
          : Array.isArray(section.items)
            ? section.items
            : [];

        return {
          id: normalizedSectionId,
          name: String(section.name || "Nova seção"),
          icon: String(section.icon || PLANNING_CATEGORY_ICONS[sectionIndex % PLANNING_CATEGORY_ICONS.length]?.value || "🏠"),
          color: String(section.color || PLANNING_CATEGORY_COLORS[sectionIndex % PLANNING_CATEGORY_COLORS.length]),
          coverImageDataUrl: String(section.coverImageDataUrl || section.coverImage || ""),
          wishes: wishesSource.map((wish, wishIndex) => ({
            id: String(wish.id || `wish-${Date.now()}-${sectionIndex}-${wishIndex}`),
            name: String(wish.name || "Novo desejo"),
            amountCents: Number(wish.amountCents ?? (wish.amount ? toCents(String(wish.amount)) : 0)) || 0,
            status: String(wish.status || (wish.done ? "bought" : "not_bought")),
            sectionId: normalizedSectionId,
            link: String(wish.link || ""),
            decisionNeed: Boolean(wish.decisionNeed),
            decisionWait: Boolean(wish.decisionWait),
            decisionBudget: Boolean(wish.decisionBudget),
            coverImageDataUrl: String(wish.coverImageDataUrl || wish.coverImage || "")
          }))
        };
      });
    } catch {
      return [];
    }
  });
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [sectionModalMode, setSectionModalMode] = useState("create");
  const [sectionEditingId, setSectionEditingId] = useState("");
  const [sectionDraft, setSectionDraft] = useState({
    name: "",
    icon: PLANNING_CATEGORY_ICONS[0]?.value ?? "🏠",
    color: PLANNING_CATEGORY_COLORS[0],
    coverImageDataUrl: ""
  });
  const [sectionDraftError, setSectionDraftError] = useState("");
  const sectionUploadInputRef = useRef(null);

  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [wishModalMode, setWishModalMode] = useState("create");
  const [wishEditingId, setWishEditingId] = useState("");
  const [wishDraft, setWishDraft] = useState({
    name: "",
    amount: "",
    status: "not_bought",
    sectionId: "",
    link: "",
    decisionNeed: true,
    decisionWait: false,
    decisionBudget: false,
    coverImageDataUrl: ""
  });
  const [wishDraftError, setWishDraftError] = useState("");
  const wishUploadInputRef = useRef(null);
  const [wishStatusMenuOpen, setWishStatusMenuOpen] = useState(false);
  const [wishSectionMenuOpen, setWishSectionMenuOpen] = useState(false);

  const [wishFilter, setWishFilter] = useState("all");
  const [wishFilterOpen, setWishFilterOpen] = useState(false);
  const wishFilterRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(storageKey, JSON.stringify(sections));
  }, [sections]);

  useEffect(() => {
    if (!selectedSectionId) {
      return;
    }

    const exists = sections.some((section) => section.id === selectedSectionId);
    if (!exists) {
      setSelectedSectionId("");
    }
  }, [sections, selectedSectionId]);

  useEffect(() => {
    if (!wishFilterOpen) {
      return;
    }

    const handlePointerDown = (event) => {
      if (!wishFilterRef.current || wishFilterRef.current.contains(event.target)) {
        return;
      }

      setWishFilterOpen(false);
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setWishFilterOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [wishFilterOpen]);

  const sectionOptions = sections.map((section) => ({
    value: section.id,
    label: section.name
  }));
  const wishStatusOptions = [
    { value: "bought", label: "Item comprado" },
    { value: "not_bought", label: "Não comprado" }
  ];
  const selectedSection = sections.find((section) => section.id === selectedSectionId) ?? null;
  const selectedWishStatusOption = wishStatusOptions.find((option) => option.value === wishDraft.status) ?? wishStatusOptions[1];
  const selectedWishSectionOption = sectionOptions.find((option) => option.value === wishDraft.sectionId) ?? sectionOptions[0] ?? null;

  const filteredWishes = useMemo(() => {
    if (!selectedSection) {
      return [];
    }

    return selectedSection.wishes.filter((wish) => {
      if (wishFilter === "bought") {
        return wish.status === "bought";
      }
      if (wishFilter === "not_bought") {
        return wish.status !== "bought";
      }
      return true;
    });
  }, [selectedSection, wishFilter]);

  const closeSectionModal = () => {
    setSectionModalOpen(false);
    setSectionModalMode("create");
    setSectionEditingId("");
    setSectionDraftError("");
    setSectionDraft({
      name: "",
      icon: PLANNING_CATEGORY_ICONS[0]?.value ?? "🏠",
      color: PLANNING_CATEGORY_COLORS[0],
      coverImageDataUrl: ""
    });
    if (sectionUploadInputRef.current) {
      sectionUploadInputRef.current.value = "";
    }
  };

  const openCreateSectionModal = () => {
    closeSectionModal();
    setSectionModalOpen(true);
  };

  const openEditSectionModal = (section) => {
    setSectionModalOpen(true);
    setSectionModalMode("edit");
    setSectionEditingId(section.id);
    setSectionDraftError("");
    setSectionDraft({
      name: section.name,
      icon: section.icon || PLANNING_CATEGORY_ICONS[0]?.value || "🏠",
      color: section.color || PLANNING_CATEGORY_COLORS[0],
      coverImageDataUrl: section.coverImageDataUrl || ""
    });
  };

  const saveSection = () => {
    const nextName = sectionDraft.name.trim();
    if (!nextName) {
      setSectionDraftError("Informe o nome da seção.");
      return;
    }

    if (sectionModalMode === "edit" && sectionEditingId) {
      setSections((current) =>
        current.map((section) =>
          section.id === sectionEditingId
            ? {
                ...section,
                name: nextName,
                icon: sectionDraft.icon,
                color: sectionDraft.color,
                coverImageDataUrl: sectionDraft.coverImageDataUrl
              }
            : section
        )
      );
    } else {
      const nextId = `section-${Date.now()}`;
      setSections((current) => [
        ...current,
        {
          id: nextId,
          name: nextName,
          icon: sectionDraft.icon,
          color: sectionDraft.color,
          coverImageDataUrl: sectionDraft.coverImageDataUrl,
          wishes: []
        }
      ]);
    }

    closeSectionModal();
  };

  const removeSection = (sectionId) => {
    if (!window.confirm("Deseja remover esta seção?")) {
      return;
    }

    setSections((current) => current.filter((section) => section.id !== sectionId));
    if (selectedSectionId === sectionId) {
      setSelectedSectionId("");
    }
  };

  const closeWishModal = () => {
    setWishModalOpen(false);
    setWishModalMode("create");
    setWishEditingId("");
    setWishDraftError("");
    setWishStatusMenuOpen(false);
    setWishSectionMenuOpen(false);
    setWishDraft({
      name: "",
      amount: "",
      status: "not_bought",
      sectionId: selectedSectionId || sections[0]?.id || "",
      link: "",
      decisionNeed: true,
      decisionWait: false,
      decisionBudget: false,
      coverImageDataUrl: ""
    });
    if (wishUploadInputRef.current) {
      wishUploadInputRef.current.value = "";
    }
  };

  const openCreateWishModal = (preferredSectionId = "") => {
    const fallbackSectionId = preferredSectionId || selectedSectionId || sections[0]?.id || "";
    if (!fallbackSectionId) {
      openCreateSectionModal();
      return;
    }

    setWishModalOpen(true);
    setWishModalMode("create");
    setWishEditingId("");
    setWishDraftError("");
    setWishStatusMenuOpen(false);
    setWishSectionMenuOpen(false);
    setWishDraft({
      name: "",
      amount: "",
      status: "not_bought",
      sectionId: fallbackSectionId,
      link: "",
      decisionNeed: true,
      decisionWait: false,
      decisionBudget: false,
      coverImageDataUrl: ""
    });
  };

  const openEditWishModal = (wish, sectionId) => {
    setWishModalOpen(true);
    setWishModalMode("edit");
    setWishEditingId(wish.id);
    setWishDraftError("");
    setWishStatusMenuOpen(false);
    setWishSectionMenuOpen(false);
    setWishDraft({
      name: wish.name,
      amount: fromCents(wish.amountCents).replace(".", ","),
      status: wish.status || "not_bought",
      sectionId,
      link: wish.link || "",
      decisionNeed: Boolean(wish.decisionNeed),
      decisionWait: Boolean(wish.decisionWait),
      decisionBudget: Boolean(wish.decisionBudget),
      coverImageDataUrl: wish.coverImageDataUrl || ""
    });
  };

  const saveWish = () => {
    const nextName = wishDraft.name.trim();
    if (!nextName) {
      setWishDraftError("Informe o nome do desejo.");
      return;
    }

    const nextSectionId = wishDraft.sectionId || selectedSectionId || sections[0]?.id || "";
    if (!nextSectionId) {
      setWishDraftError("Escolha uma seção.");
      return;
    }

    const nextWish = {
      id: wishModalMode === "edit" && wishEditingId ? wishEditingId : `wish-${Date.now()}`,
      name: nextName,
      amountCents: toCents(wishDraft.amount),
      status: wishDraft.status,
      sectionId: nextSectionId,
      link: wishDraft.link.trim(),
      decisionNeed: wishDraft.decisionNeed,
      decisionWait: wishDraft.decisionWait,
      decisionBudget: wishDraft.decisionBudget,
      coverImageDataUrl: wishDraft.coverImageDataUrl
    };

    setSections((current) => {
      const clearedSections = current.map((section) => ({
        ...section,
        wishes: section.wishes.filter((wish) => wish.id !== nextWish.id)
      }));

      return clearedSections.map((section) =>
        section.id === nextSectionId
          ? {
              ...section,
              wishes: [...section.wishes, nextWish]
            }
          : section
      );
    });

    setSelectedSectionId(nextSectionId);
    closeWishModal();
  };

  const removeWish = (sectionId, wishId) => {
    if (!window.confirm("Deseja remover este desejo?")) {
      return;
    }

    setSections((current) =>
      current.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              wishes: section.wishes.filter((wish) => wish.id !== wishId)
            }
          : section
      )
    );
  };

  const resolveDecisionEmoji = (wish) => {
    if (wish.decisionNeed) {
      return "😍";
    }
    if (wish.decisionWait) {
      return "⏳";
    }
    if (wish.decisionBudget) {
      return "💵";
    }
    return "";
  };

  const filterLabelByKey = {
    all: "Todos",
    bought: "Comprados",
    not_bought: "Não comprados"
  };

  return (
    <div className="module-page">
      <div className="module-page__header">
        <h1>
          <strong>Lista de compras</strong> de {profileName}
        </h1>
        <button
          className="module-primary-button"
          onClick={() => (selectedSection ? openCreateWishModal(selectedSection.id) : openCreateSectionModal())}
          type="button"
        >
          {selectedSection ? "Adicionar desejo" : "Adicionar seção"}
        </button>
      </div>

      <section className="module-card module-card-shopping">
        {!selectedSection ? (
          <>
            <div className="module-card__head">
              <h2>Seções</h2>
            </div>
            <div className="shopping-sections-board">
              {sections.map((section) => (
                <article className="shopping-section-card" key={section.id} onClick={() => setSelectedSectionId(section.id)}>
                  <div className="shopping-section-card__preview">
                    {section.coverImageDataUrl ? <img alt={section.name} src={section.coverImageDataUrl} /> : null}
                  </div>

                  <div className="shopping-section-card__meta">
                    <div className="shopping-section-card__title">
                      <strong>
                        <span>{section.icon}</span>
                        {section.name}
                      </strong>
                      <div className="shopping-section-card__actions">
                        <button
                          className="module-icon-button"
                          onClick={(event) => {
                            event.stopPropagation();
                            openEditSectionModal(section);
                          }}
                          title="Editar seção"
                          type="button"
                        >
                          <AppIcon name="pencil" />
                        </button>
                        <button
                          className="module-icon-button"
                          onClick={(event) => {
                            event.stopPropagation();
                            removeSection(section.id);
                          }}
                          title="Apagar seção"
                          type="button"
                        >
                          <AppIcon name="trash" />
                        </button>
                      </div>
                    </div>
                    <span className="shopping-section-card__badge">{section.wishes.length} desejos nessa</span>
                  </div>
                </article>
              ))}

              <button className="shopping-section-card shopping-section-card-add" onClick={openCreateSectionModal} type="button">
                + Nova seção
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="module-card__head shopping-section-head">
              <div className="shopping-section-head__left">
                <button className="shopping-section-back" onClick={() => setSelectedSectionId("")} type="button">
                  <AppIcon name="arrow-left" />
                </button>
                <h2>{selectedSection.name}</h2>
              </div>
              <div className="module-filter" ref={wishFilterRef}>
                <button
                  className="module-filter__trigger"
                  onClick={() => setWishFilterOpen((value) => !value)}
                  type="button"
                >
                  <AppIcon name="filter" />
                  Filtrar
                  <span aria-hidden="true">⌄</span>
                </button>
                {wishFilterOpen ? (
                  <div className="module-filter__menu">
                    {[
                      { value: "all", label: filterLabelByKey.all },
                      { value: "not_bought", label: filterLabelByKey.not_bought },
                      { value: "bought", label: filterLabelByKey.bought }
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => {
                          setWishFilter(option.value);
                          setWishFilterOpen(false);
                        }}
                        type="button"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            {filteredWishes.length === 0 ? (
              <div className="module-empty shopping-empty">
                <span>☺</span>
                <p>Não há nada a mostrar por aqui.</p>
              </div>
            ) : (
              <div className="shopping-wishes-grid">
                {filteredWishes.map((wish) => (
                  <article className="shopping-wish-card" key={wish.id} onClick={() => openEditWishModal(wish, selectedSection.id)}>
                    <div className="shopping-wish-card__title">
                      <strong>
                        <span>{selectedSection.icon}</span>
                        {wish.name}
                      </strong>
                      <button
                        className="module-icon-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeWish(selectedSection.id, wish.id);
                        }}
                        title="Apagar desejo"
                        type="button"
                      >
                        <AppIcon name="trash" />
                      </button>
                    </div>

                    <div className="shopping-wish-card__thumb">
                      {wish.coverImageDataUrl ? <img alt={wish.name} src={wish.coverImageDataUrl} /> : null}
                    </div>

                    <div className="shopping-wish-card__status">
                      <span className="shopping-wish-card__pill">
                        {wish.status === "bought" ? "Item comprado" : "Não comprado"}
                      </span>
                      {resolveDecisionEmoji(wish) ? <span className="shopping-wish-card__emoji">{resolveDecisionEmoji(wish)}</span> : null}
                    </div>

                    <p className="shopping-wish-card__value">Valor: {asCurrency(wish.amountCents, locale, currency)}</p>
                  </article>
                ))}

                <button className="shopping-wish-card shopping-wish-card-add" onClick={() => openCreateWishModal(selectedSection.id)} type="button">
                  + Novo desejo
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {sectionModalOpen ? (
        <div className="planner-modal-backdrop" onClick={closeSectionModal}>
          <div className="planner-modal shopping-modal shopping-section-modal" onClick={(event) => event.stopPropagation()}>
            <button className="module-icon-button shopping-modal__close" onClick={closeSectionModal} type="button">
              <AppIcon name="close" />
            </button>
            <button className="shopping-modal__upload" onClick={() => sectionUploadInputRef.current?.click()} type="button">
              {sectionDraft.coverImageDataUrl ? <img alt="Preview da seção" src={sectionDraft.coverImageDataUrl} /> : null}
              <span>
                <AppIcon name="upload" />
                Fazer upload de imagem
              </span>
            </button>
            <input
              accept="image/*"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  return;
                }
                const reader = new FileReader();
                reader.onload = () =>
                  setSectionDraft((current) => ({
                    ...current,
                    coverImageDataUrl: typeof reader.result === "string" ? reader.result : ""
                  }));
                reader.readAsDataURL(file);
              }}
              ref={sectionUploadInputRef}
              type="file"
            />

            <div className="shopping-section-modal__body">
              <h2>{sectionModalMode === "edit" ? "Editar Seção" : "Adicionar Seção"}</h2>
              {sectionDraftError ? <div className="message message-danger">{sectionDraftError}</div> : null}

              <label className="shopping-section-modal__field">
                <span>Nome</span>
                <input
                  onChange={(event) => {
                    setSectionDraftError("");
                    setSectionDraft((current) => ({ ...current, name: event.target.value }));
                  }}
                  placeholder="Casa"
                  value={sectionDraft.name}
                />
              </label>

              <div className="shopping-section-modal__field">
                <span>Ícone</span>
                <div className="shopping-section-modal__icon-grid">
                  {PLANNING_CATEGORY_ICONS.map((icon) => (
                    <button
                      className={classNames(
                        "shopping-section-modal__icon-button",
                        sectionDraft.icon === icon.value && "shopping-section-modal__icon-button-active"
                      )}
                      key={icon.value}
                      onClick={() => setSectionDraft((current) => ({ ...current, icon: icon.value }))}
                      type="button"
                    >
                      {icon.value}
                    </button>
                  ))}
                </div>
              </div>

              <div className="shopping-section-modal__field">
                <span>Cor</span>
                <div className="shopping-section-modal__color-grid">
                  {PLANNING_CATEGORY_COLORS.map((color) => (
                    <button
                      className={classNames(
                        "shopping-section-modal__color-button",
                        sectionDraft.color === color && "shopping-section-modal__color-button-active"
                      )}
                      key={color}
                      onClick={() => setSectionDraft((current) => ({ ...current, color }))}
                      style={{ background: color }}
                      type="button"
                    />
                  ))}
                </div>
              </div>

              <div className="planner-modal__footer shopping-modal__footer">
                <button className="ghost-button" onClick={closeSectionModal} type="button">
                  Cancelar
                </button>
                <button className="primary-button" onClick={saveSection} type="button">
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {wishModalOpen ? (
        <div className="planner-modal-backdrop" onClick={closeWishModal}>
          <div className="planner-modal shopping-modal shopping-wish-modal" onClick={(event) => event.stopPropagation()}>
            <button className="module-icon-button shopping-modal__close" onClick={closeWishModal} type="button">
              <AppIcon name="close" />
            </button>
            <button className="shopping-modal__upload" onClick={() => wishUploadInputRef.current?.click()} type="button">
              {wishDraft.coverImageDataUrl ? <img alt="Preview do desejo" src={wishDraft.coverImageDataUrl} /> : null}
              <span>
                <AppIcon name="upload" />
                Fazer upload de imagem
              </span>
            </button>
            <input
              accept="image/*"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  return;
                }
                const reader = new FileReader();
                reader.onload = () =>
                  setWishDraft((current) => ({
                    ...current,
                    coverImageDataUrl: typeof reader.result === "string" ? reader.result : ""
                  }));
                reader.readAsDataURL(file);
              }}
              ref={wishUploadInputRef}
              type="file"
            />

            <div className="shopping-wish-modal__form">
              <div className="shopping-wish-modal__left">
                {wishDraftError ? <div className="message message-danger">{wishDraftError}</div> : null}

                <label className="shopping-wish-modal__name">
                  <strong>
                    {selectedWishSectionOption
                      ? sections.find((section) => section.id === selectedWishSectionOption.value)?.icon || "🏠"
                      : "🏠"}{" "}
                    Nome
                  </strong>
                  <input
                    onChange={(event) => {
                      setWishDraftError("");
                      setWishDraft((current) => ({ ...current, name: event.target.value }));
                    }}
                    placeholder="Nome"
                    value={wishDraft.name}
                  />
                </label>

                <div className="shopping-wish-modal__row">
                  <label className="shopping-wish-modal__field">
                    <span>
                      <AppIcon name="coin" />
                      R$ 0,00
                    </span>
                    <input
                      onChange={(event) => {
                        setWishDraftError("");
                        setWishDraft((current) => ({ ...current, amount: event.target.value }));
                      }}
                      placeholder="0,00"
                      value={wishDraft.amount}
                    />
                  </label>

                  <div className="shopping-wish-modal__field shopping-wish-modal__field-select">
                    {wishStatusMenuOpen ? (
                      <InlinePopoverMenu
                        onClose={() => setWishStatusMenuOpen(false)}
                        onSelect={(nextValue) => {
                          setWishDraft((current) => ({ ...current, status: String(nextValue ?? "not_bought") }));
                          setWishStatusMenuOpen(false);
                        }}
                        open={wishStatusMenuOpen}
                        options={wishStatusOptions}
                        panelClassName="shopping-wish-modal__menu"
                        renderInPortal
                        value={selectedWishStatusOption.value}
                        valueClassName="shopping-wish-modal__menu-value"
                      />
                    ) : (
                      <button
                        className="shopping-wish-modal__menu-trigger"
                        onClick={() => {
                          setWishSectionMenuOpen(false);
                          setWishStatusMenuOpen(true);
                        }}
                        type="button"
                      >
                        <span>{selectedWishStatusOption.label}</span>
                        <span aria-hidden="true">⌄</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="shopping-wish-modal__field shopping-wish-modal__field-select">
                  {wishSectionMenuOpen ? (
                    <InlinePopoverMenu
                      onClose={() => setWishSectionMenuOpen(false)}
                      onSelect={(nextValue) => {
                        setWishDraft((current) => ({ ...current, sectionId: String(nextValue ?? current.sectionId) }));
                        setWishSectionMenuOpen(false);
                      }}
                      open={wishSectionMenuOpen}
                      options={sectionOptions}
                      panelClassName="shopping-wish-modal__menu"
                      renderInPortal
                      value={selectedWishSectionOption?.value ?? ""}
                      valueClassName="shopping-wish-modal__menu-value"
                    />
                  ) : (
                    <button
                      className="shopping-wish-modal__menu-trigger shopping-wish-modal__menu-trigger-left"
                      onClick={() => {
                        setWishStatusMenuOpen(false);
                        setWishSectionMenuOpen(true);
                      }}
                      type="button"
                    >
                      <span>
                        <AppIcon name="list" />
                        {selectedWishSectionOption?.label ?? "Escolha a seção"}
                      </span>
                      <span aria-hidden="true">⌄</span>
                    </button>
                  )}
                </div>

                <label className="shopping-wish-modal__field">
                  <span>
                    <AppIcon name="link" />
                    Link de Compra:
                  </span>
                  <input
                    onChange={(event) => setWishDraft((current) => ({ ...current, link: event.target.value }))}
                    placeholder="https://"
                    value={wishDraft.link}
                  />
                </label>
              </div>

              <div className="shopping-wish-modal__right">
                <h3>Decisão de compra:</h3>
                <label className="shopping-wish-modal__check">
                  <input
                    checked={wishDraft.decisionNeed}
                    onChange={(event) => setWishDraft((current) => ({ ...current, decisionNeed: event.target.checked }))}
                    type="checkbox"
                  />
                  <span>😍</span>
                  Preciso disto?
                </label>
                <label className="shopping-wish-modal__check">
                  <input
                    checked={wishDraft.decisionWait}
                    onChange={(event) => setWishDraft((current) => ({ ...current, decisionWait: event.target.checked }))}
                    type="checkbox"
                  />
                  <span>⏳</span>
                  Se esperar, ainda vou querer?
                </label>
                <label className="shopping-wish-modal__check">
                  <input
                    checked={wishDraft.decisionBudget}
                    onChange={(event) => setWishDraft((current) => ({ ...current, decisionBudget: event.target.checked }))}
                    type="checkbox"
                  />
                  <span>💵</span>
                  Cabe no orçamento?
                </label>
              </div>

              <div className="shopping-wish-modal__footer">
                <button className="primary-button" onClick={saveWish} type="button">
                  {wishModalMode === "edit" ? "Salvar" : "Adicionar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function InvestmentsOverviewPage({ bootstrap }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const storageKey = "planner.investments.items.v1";
  const [items, setItems] = useState(() => {
    if (typeof window === "undefined") {
      return [];
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState(1);
  const [hoveredSplitKey, setHoveredSplitKey] = useState("");
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [investmentTypeMenuOpen, setInvestmentTypeMenuOpen] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [draft, setDraft] = useState({
    category: "variable",
    investmentType: "stocks",
    identifier: "",
    investedAmount: "",
    useQuantityPrice: false,
    quantity: "",
    purchasePrice: ""
  });

  const categoryOptions = [
    { value: "fixed", label: "Renda Fixa" },
    { value: "variable", label: "Renda Variável" },
    { value: "fund", label: "Fundos" }
  ];
  const investmentTypeOptionsByCategory = {
    fixed: [
      { value: "treasury", label: "Tesouro Direto" },
      { value: "cdb", label: "CDB" },
      { value: "lci_lca", label: "LCI/LCA" }
    ],
    variable: [
      { value: "stocks", label: "Ações" },
      { value: "derivatives", label: "Derivativos" },
      { value: "crypto", label: "Criptomoedas" },
      { value: "reits", label: "Fundos Imobiliários" }
    ],
    fund: [
      { value: "multimarket", label: "Multimercado" },
      { value: "equity", label: "Ações" },
      { value: "etf", label: "ETF" }
    ]
  };
  const investmentTypeOptions = investmentTypeOptionsByCategory[draft.category] ?? investmentTypeOptionsByCategory.variable;
  const selectedCategoryOption = categoryOptions.find((option) => option.value === draft.category) ?? categoryOptions[1];
  const selectedInvestmentTypeOption = investmentTypeOptions.find((option) => option.value === draft.investmentType) ?? investmentTypeOptions[0];

  const closeAddInvestmentModal = () => {
    setModalOpen(false);
    setModalStep(1);
    setDraftError("");
    setCategoryMenuOpen(false);
    setInvestmentTypeMenuOpen(false);
    setDraft({
      category: "variable",
      investmentType: "stocks",
      identifier: "",
      investedAmount: "",
      useQuantityPrice: false,
      quantity: "",
      purchasePrice: ""
    });
  };

  const openAddInvestmentModal = () => {
    setModalOpen(true);
    setModalStep(1);
    setDraftError("");
    setCategoryMenuOpen(false);
    setInvestmentTypeMenuOpen(false);
    setDraft({
      category: "variable",
      investmentType: "stocks",
      identifier: "",
      investedAmount: "",
      useQuantityPrice: false,
      quantity: "",
      purchasePrice: ""
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items]);

  const totals = useMemo(() => {
    const next = {
      fixed: 0,
      variable: 0,
      fund: 0
    };

    for (const item of items) {
      next[item.type] += item.currentValueCents;
    }

    return next;
  }, [items]);
  const totalValue = totals.fixed + totals.variable + totals.fund;
  const splitRows = [
    { key: "fixed", label: "Fixo", color: "#ef6dc8", value: totals.fixed },
    { key: "variable", label: "Variável", color: "#9edf00", value: totals.variable },
    { key: "fund", label: "Fundos", color: "#f7c661", value: totals.fund }
  ];
  const splitSegments = useMemo(() => {
    const divisor = totalValue > 0 ? totalValue : splitRows.length;
    let offset = 0;

    return splitRows.map((row) => {
      const share = totalValue > 0 ? row.value / Math.max(divisor, 1) : 1 / Math.max(splitRows.length, 1);
      const segment = {
        ...row,
        share,
        offset
      };
      offset += share;
      return segment;
    });
  }, [totalValue, totals.fixed, totals.fund, totals.variable]);
  const splitShareByKey = useMemo(
    () => new Map(splitSegments.map((segment) => [segment.key, segment.share])),
    [splitSegments]
  );

  return (
    <div className="module-page">
      <div className="module-page__header">
        <h1>
          <strong>Investimentos</strong> de {profileName}
        </h1>
        <button className="module-primary-button" onClick={openAddInvestmentModal} type="button">
          Adicionar investimento
        </button>
      </div>

      <div className="investments-top-grid">
        <section className="module-card investments-division-card">
          <h2>Divisão de Investimentos</h2>
          <div className="investments-division-card__body">
            <div className="investments-legend">
              {splitRows.map((row) => {
                const share = splitShareByKey.get(row.key) ?? 0;
                return (
                  <button
                    className={classNames("investments-legend__row", hoveredSplitKey === row.key && "investments-legend__row-active")}
                    key={row.key}
                    onMouseEnter={() => setHoveredSplitKey(row.key)}
                    onMouseLeave={() => setHoveredSplitKey("")}
                    type="button"
                  >
                    <i style={{ background: row.color }} />
                    <div>
                      <strong>{row.label}</strong>
                      <span>{asPercent(totalValue > 0 ? share : 0)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="planning-category-card__chart">
              <div className="planning-category-card__donut-wrap investments-division-card__donut-wrap" onMouseLeave={() => setHoveredSplitKey("")}>
                <svg className="planning-category-card__donut investments-division-card__donut" viewBox="0 0 240 240">
                  <circle cx="120" cy="120" fill="none" r="76" stroke="#d9dde2" strokeWidth="38" />
                  {splitSegments.map((segment) => {
                    const circumference = 2 * Math.PI * 76;
                    const active = hoveredSplitKey === segment.key;
                    const faded = Boolean(hoveredSplitKey) && !active;
                    const segmentLength = circumference * segment.share;
                    return (
                      <circle
                        className={classNames(active && "planning-category-card__segment-active")}
                        cx="120"
                        cy="120"
                        fill="none"
                        key={segment.key}
                        onMouseEnter={() => setHoveredSplitKey(segment.key)}
                        onMouseLeave={() => setHoveredSplitKey("")}
                        r="76"
                        stroke={totalValue > 0 ? segment.color : "#cfd5dc"}
                        strokeLinecap="butt"
                        strokeWidth="38"
                        style={{
                          opacity: faded ? 0.46 : 1,
                          strokeDasharray: `${segmentLength} ${circumference}`,
                          strokeDashoffset: -circumference * segment.offset
                        }}
                        transform="rotate(-90 120 120)"
                      />
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>
          <article className="investments-total-card">
            <span>Valor Total</span>
            <strong>{asCurrency(totalValue, locale, currency)}</strong>
          </article>
        </section>

        <section className="module-card investments-market-card">
          <h2>Mercado</h2>
          <article className="investments-market-item">
            <span>Taxa Selic</span>
            <strong>15% ao Ano • Próxima Att. 10/12</strong>
          </article>
          <article className="investments-market-item">
            <span>IPCA</span>
            <strong>(12 meses) 5,17% • (2025) 3,64%</strong>
          </article>
        </section>
      </div>

      <section className="module-card investments-list-card">
        <div className="module-card__head">
          <h2>Investimentos</h2>
        </div>
        {items.length === 0 ? (
          <div className="module-empty">
            <span>☺</span>
            <p>Nenhum investimento cadastrado ainda.</p>
          </div>
        ) : (
          <div className="investments-list">
            {items.map((item) => (
              <article className="investments-item-card" key={item.id}>
                <strong>{item.name}</strong>
                <span>Valor Investido</span>
                <p>{asCurrency(item.investedCents, locale, currency)}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {modalOpen ? (
        <div className="planner-modal-backdrop" onClick={closeAddInvestmentModal}>
          <div className="planner-modal investments-add-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planner-modal__head investments-add-modal__head">
              <h2>Adicionar Investimento</h2>
              <span className="investments-add-modal__step">{modalStep} de 2</span>
            </div>
            {draftError ? <div className="message message-danger">{draftError}</div> : null}
            {modalStep === 1 ? (
              <form
                className="planner-modal__body investments-add-modal__body"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!draft.identifier.trim()) {
                    setDraftError("Informe o identificador do ativo.");
                    return;
                  }

                  setDraftError("");
                  setCategoryMenuOpen(false);
                  setInvestmentTypeMenuOpen(false);
                  setModalStep(2);
                }}
              >
                <div className="investments-add-modal__field">
                  <span>Categoria do investimento</span>
                  {categoryMenuOpen ? (
                    <InlinePopoverMenu
                      onClose={() => setCategoryMenuOpen(false)}
                      onSelect={(nextValue) => {
                        const nextCategory = String(nextValue ?? "variable");
                        const nextOptions = investmentTypeOptionsByCategory[nextCategory] ?? investmentTypeOptionsByCategory.variable;
                        setDraft((current) => ({
                          ...current,
                          category: nextCategory,
                          investmentType: nextOptions[0]?.value ?? current.investmentType
                        }));
                        setCategoryMenuOpen(false);
                      }}
                      open={categoryMenuOpen}
                      options={categoryOptions}
                      panelClassName="investments-add-modal__menu"
                      renderInPortal
                      value={selectedCategoryOption.value}
                      valueClassName="investments-add-modal__menu-value"
                    />
                  ) : (
                    <button
                      className="investments-add-modal__menu-trigger"
                      onClick={() => {
                        setDraftError("");
                        setInvestmentTypeMenuOpen(false);
                        setCategoryMenuOpen(true);
                      }}
                      type="button"
                    >
                      <span>{selectedCategoryOption.label}</span>
                      <span aria-hidden="true">⌄</span>
                    </button>
                  )}
                </div>

                <div className="investments-add-modal__field">
                  <span>Tipo de investimento</span>
                  {investmentTypeMenuOpen ? (
                    <InlinePopoverMenu
                      onClose={() => setInvestmentTypeMenuOpen(false)}
                      onSelect={(nextValue) => {
                        setDraft((current) => ({
                          ...current,
                          investmentType: String(nextValue ?? current.investmentType)
                        }));
                        setInvestmentTypeMenuOpen(false);
                      }}
                      open={investmentTypeMenuOpen}
                      options={investmentTypeOptions}
                      panelClassName="investments-add-modal__menu"
                      renderInPortal
                      value={selectedInvestmentTypeOption?.value ?? ""}
                      valueClassName="investments-add-modal__menu-value"
                    />
                  ) : (
                    <button
                      className="investments-add-modal__menu-trigger"
                      onClick={() => {
                        setDraftError("");
                        setCategoryMenuOpen(false);
                        setInvestmentTypeMenuOpen(true);
                      }}
                      type="button"
                    >
                      <span>{selectedInvestmentTypeOption?.label ?? "-"}</span>
                      <span aria-hidden="true">⌄</span>
                    </button>
                  )}
                </div>

                <label className="investments-add-modal__field">
                  <span>Identificador (ticket/par)</span>
                  <input
                    onChange={(event) => {
                      setDraftError("");
                      setDraft((current) => ({ ...current, identifier: event.target.value.toUpperCase() }));
                    }}
                    placeholder="BBAS3"
                    required
                    value={draft.identifier}
                  />
                </label>
                <p className="investments-add-modal__hint">Use o código do ativo (com sufixo se precisar)</p>

                <div className="planner-modal__footer investments-add-modal__footer">
                  <button className="ghost-button" onClick={closeAddInvestmentModal} type="button">
                    Cancelar
                  </button>
                  <button className="primary-button" type="submit">
                    Avançar
                  </button>
                </div>
              </form>
            ) : (
              <form
                className="planner-modal__body investments-add-modal__body"
                onSubmit={(event) => {
                  event.preventDefault();
                  const identifier = draft.identifier.trim().toUpperCase();
                  if (!identifier) {
                    setDraftError("Informe o identificador do ativo.");
                    setModalStep(1);
                    return;
                  }

                  let investedCents = 0;
                  if (draft.useQuantityPrice) {
                    const quantity = Number.parseFloat(String(draft.quantity).replace(",", "."));
                    const purchasePriceCents = toCents(draft.purchasePrice);
                    if (!Number.isFinite(quantity) || quantity <= 0 || purchasePriceCents <= 0) {
                      setDraftError("Informe quantidade e preço de compra válidos.");
                      return;
                    }
                    investedCents = Math.round(quantity * purchasePriceCents);
                  } else {
                    investedCents = toCents(draft.investedAmount);
                    if (investedCents <= 0) {
                      setDraftError("Informe um valor investido válido.");
                      return;
                    }
                  }

                  setItems((current) => [
                    ...current,
                    {
                      id: `investment-${Date.now()}`,
                      name: identifier,
                      type: draft.category,
                      investedCents,
                      currentValueCents: investedCents
                    }
                  ]);
                  closeAddInvestmentModal();
                }}
              >
                <div className="investments-add-modal__value-head">
                  <strong>Valor Investido</strong>
                  <label className="investments-add-modal__check-row">
                    <input
                      checked={draft.useQuantityPrice}
                      onChange={(event) => {
                        setDraftError("");
                        const nextChecked = event.target.checked;
                        setDraft((current) => ({
                          ...current,
                          useQuantityPrice: nextChecked,
                          quantity: nextChecked ? current.quantity : "",
                          purchasePrice: nextChecked ? current.purchasePrice : ""
                        }));
                      }}
                      type="checkbox"
                    />
                    <span>Informar quantidade e preço</span>
                  </label>
                </div>

                <label className="investments-add-modal__field investments-add-modal__field-compact">
                  <span className="investments-add-modal__field-icon-label">
                    <AppIcon name="coin" />
                    <span>R$</span>
                  </span>
                  <input
                    disabled={draft.useQuantityPrice}
                    onChange={(event) => {
                      setDraftError("");
                      setDraft((current) => ({ ...current, investedAmount: event.target.value }));
                    }}
                    placeholder="0,00"
                    value={draft.investedAmount}
                  />
                </label>

                {draft.useQuantityPrice ? (
                  <div className="investments-add-modal__split-box">
                    <label className="investments-add-modal__field">
                      <span>Quantidade</span>
                      <input
                        inputMode="decimal"
                        onChange={(event) => {
                          setDraftError("");
                          setDraft((current) => ({ ...current, quantity: event.target.value }));
                        }}
                        placeholder="Ex.: 10"
                        value={draft.quantity}
                      />
                    </label>
                    <label className="investments-add-modal__field">
                      <span>Preço de Compra</span>
                      <input
                        inputMode="decimal"
                        onChange={(event) => {
                          setDraftError("");
                          setDraft((current) => ({ ...current, purchasePrice: event.target.value }));
                        }}
                        placeholder="R$ 0,00"
                        value={draft.purchasePrice}
                      />
                    </label>
                  </div>
                ) : null}

                <div className="planner-modal__footer investments-add-modal__footer">
                  <button
                    className="ghost-button"
                    onClick={() => {
                      setDraftError("");
                      setModalStep(1);
                    }}
                    type="button"
                  >
                    Voltar
                  </button>
                  <button className="ghost-button" onClick={closeAddInvestmentModal} type="button">
                    Cancelar
                  </button>
                  <button className="primary-button" type="submit">
                    Salvar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function GoalsOverviewPage({ finance, bootstrap, onRefresh }) {
  const navigate = useNavigate();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const [year, setYear] = useState(currentYear());
  const [hoveredMonth, setHoveredMonth] = useState("");
  const [hoveredTimeframe, setHoveredTimeframe] = useState("");
  const [timeframeDonutHovering, setTimeframeDonutHovering] = useState(false);
  const [goalsDonutAnimated, setGoalsDonutAnimated] = useState(false);
  const [goalsYearChartAnimated, setGoalsYearChartAnimated] = useState(false);
  const [goalsDonutTooltipPosition, setGoalsDonutTooltipPosition] = useState({ x: 97, y: 86 });
  const [goalsYearTooltipPosition, setGoalsYearTooltipPosition] = useState({ x: 24, y: 44 });
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({
    name: "",
    targetAmount: "",
    initialReserved: "",
    timeframe: "short",
    status: "not_started",
    coverImage: "",
    notes: ""
  });
  const uploadInputRef = useRef(null);
  const draftTargetCents = toCents(draft.targetAmount);
  const draftInitialCents = toCents(draft.initialReserved);
  const draftProgress = draftTargetCents > 0 ? Math.min((draftInitialCents / draftTargetCents) * 100, 100) : 0;

  const timeframeTotals = useMemo(() => {
    const totals = {
      short: 0,
      medium: 0,
      long: 0
    };

    for (const goal of finance.goals) {
      const bucket = resolveGoalTimeframe(goal);
      totals[bucket] += goal.targetAmountCents;
    }

    return totals;
  }, [finance.goals]);

  const timeframeRows = [
    { key: "short", label: "Curto Prazo", color: "#ef4db8", value: timeframeTotals.short },
    { key: "medium", label: "Médio Prazo", color: "#ea8ad5", value: timeframeTotals.medium },
    { key: "long", label: "Longo Prazo", color: "#f29fe0", value: timeframeTotals.long }
  ];
  const timeframeDonutRows = timeframeRows.map((row) => ({
    ...row,
    donutColor: timeframeDonutHovering ? darkenHexColor(row.color) : lightenHexColor(row.color)
  }));
  const timeframeTotal = timeframeRows.reduce((sum, row) => sum + row.value, 0);
  const timeframeSegments = useMemo(() => {
    let start = 0;
    return timeframeRows.map((row) => {
      const share = timeframeTotal > 0 ? row.value / timeframeTotal : 0;
      const end = start + share * 360;
      const segment = {
        key: row.key,
        start,
        end
      };
      start = end;
      return segment;
    });
  }, [timeframeRows, timeframeTotal]);
  const hoveredTimeframeRow = timeframeDonutRows.find((row) => row.key === hoveredTimeframe) ?? null;
  const totalReserved = finance.goals.reduce((sum, goal) => sum + goal.accumulatedAmountCents, 0);

  const monthlyReserved = useMemo(() => {
    const rows = Array.from({ length: 12 }, (_, index) => ({
      month: index,
      label: ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"][index],
      amountCents: 0
    }));

    for (const goal of finance.goals) {
      for (const contribution of goal.contributions) {
        if (!String(contribution.contributedDate).startsWith(`${year}-`)) {
          continue;
        }

        const monthIndex = Number(contribution.contributedDate.slice(5, 7)) - 1;
        if (rows[monthIndex]) {
          rows[monthIndex].amountCents += contribution.amountCents;
        }
      }
    }

    return rows;
  }, [finance.goals, year]);
  const maxReserved = Math.max(1, ...monthlyReserved.map((item) => item.amountCents));
  const hoveredRow = monthlyReserved.find((item) => item.label === hoveredMonth) ?? null;

  useEffect(() => {
    setGoalsDonutAnimated(false);
    const timer = window.setTimeout(() => {
      setGoalsDonutAnimated(true);
    }, 52);

    return () => window.clearTimeout(timer);
  }, [timeframeTotals.short, timeframeTotals.medium, timeframeTotals.long]);

  useEffect(() => {
    setGoalsYearChartAnimated(false);
    const timer = window.setTimeout(() => {
      setGoalsYearChartAnimated(true);
    }, 52);

    return () => window.clearTimeout(timer);
  }, [year, monthlyReserved]);

  return (
    <div className="module-page goals-overview-page">
      <div className="module-page__header">
        <h1>
          <strong>Metas</strong> de {profileName}
        </h1>
        <button className="module-primary-button" onClick={() => setModalOpen(true)} type="button">
          Adicionar meta
        </button>
      </div>

      <div className="goals-top-grid">
        <section className="module-card goals-breakdown-card">
          <h2>Valor Estimado para Prazos</h2>
          <div className="goals-breakdown-card__body">
            <div className="goals-legend">
              {timeframeRows.map((row) => (
                <div className="goals-legend__row" key={row.key}>
                  <i style={{ background: row.color }} />
                  <div>
                    <strong>{row.label}</strong>
                    <span>{timeframeTotal > 0 ? asPercent(row.value / timeframeTotal) : "0%"}</span>
                  </div>
                </div>
              ))}
            </div>
            <div
              className={classNames("goals-donut", timeframeDonutHovering && "goals-donut-hovered")}
              onMouseEnter={() => setTimeframeDonutHovering(true)}
              onMouseLeave={() => {
                setHoveredTimeframe("");
                setTimeframeDonutHovering(false);
              }}
              onMouseMove={(event) => {
                if (timeframeTotal <= 0) {
                  setHoveredTimeframe("");
                  return;
                }

                setGoalsDonutTooltipPosition(resolveTooltipPosition(event, { marginX: 26, minY: 54 }));

                const rect = event.currentTarget.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const relativeX = event.clientX - centerX;
                const relativeY = event.clientY - centerY;
                const distance = Math.sqrt(relativeX * relativeX + relativeY * relativeY);
                const outerRadius = rect.width / 2;
                const innerRadius = outerRadius * 0.54;

                if (distance < innerRadius || distance > outerRadius) {
                  setHoveredTimeframe("");
                  return;
                }

                let angle = (Math.atan2(relativeY, relativeX) * 180) / Math.PI + 90;
                if (angle < 0) {
                  angle += 360;
                }

                const segment =
                  timeframeSegments.find((item) => angle >= item.start && angle < item.end) ??
                  timeframeSegments[timeframeSegments.length - 1];
                setHoveredTimeframe(segment?.key ?? "");
              }}
              style={{
                background: createDonutBackground(
                  timeframeTotal > 0
                    ? timeframeDonutRows.map((row, index, rows) => ({
                        id: row.key,
                        color: row.donutColor,
                        share: row.value / timeframeTotal,
                        offset: rows.slice(0, index).reduce((sum, item) => sum + item.value / timeframeTotal, 0)
                      }))
                    : [{ id: "empty", color: "#d7dece", share: 1, offset: 0 }]
                ),
                opacity: goalsDonutAnimated ? 1 : 0,
                transform: goalsDonutAnimated
                  ? timeframeDonutHovering
                    ? "scale(1.02)"
                    : "scale(1)"
                  : "scale(0.84) rotate(-10deg)"
              }}
            >
              {hoveredTimeframeRow && timeframeTotal > 0 ? (
                <div
                  className="goals-donut__tooltip"
                  style={{ left: `${goalsDonutTooltipPosition.x}px`, top: `${goalsDonutTooltipPosition.y}px` }}
                >
                  <strong>{hoveredTimeframeRow.label}</strong>
                  <span>
                    <i style={{ background: hoveredTimeframeRow.donutColor }} />
                    {asPercent(hoveredTimeframeRow.value / timeframeTotal)}
                  </span>
                </div>
              ) : null}
              <div className="goals-donut__center" />
            </div>
          </div>
          <article className="goals-total-card">
            <span>Valor Reservado Total</span>
            <strong>{asCurrency(totalReserved, locale, currency)}</strong>
          </article>
        </section>

        <section className="module-card goals-year-chart-card">
          <div className="module-card__head">
            <h2>Acumulado para metas</h2>
            <label className="module-year-chip">
              <span>{year}</span>
              <i aria-hidden="true">▾</i>
              <select onChange={(event) => setYear(event.target.value)} value={year}>
                {Array.from({ length: 6 }, (_, index) => String(Number(currentYear()) - 2 + index)).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="goals-year-chart">
            {monthlyReserved.map((row, rowIndex) => (
              <article
                className="goals-year-chart__column"
                key={row.label}
                onMouseLeave={() => setHoveredMonth("")}
              >
                <div className="goals-year-chart__bar-wrap">
                  {hoveredRow?.label === row.label && row.amountCents > 0 ? (
                    <div
                      className="goals-year-chart__tooltip"
                      style={{ left: `${goalsYearTooltipPosition.x}px`, top: `${goalsYearTooltipPosition.y}px` }}
                    >
                      <strong>{row.label}</strong>
                      <span>{asCurrency(row.amountCents, locale, currency)}</span>
                    </div>
                  ) : null}
                  <span
                    className="goals-year-chart__bar"
                    onMouseEnter={(event) => {
                      setHoveredMonth(row.label);
                      setGoalsYearTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }));
                    }}
                    onMouseMove={(event) => setGoalsYearTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }))}
                    style={{
                      height: `${goalsYearChartAnimated ? (row.amountCents / maxReserved) * 100 : 0}%`,
                      transitionDelay: `${rowIndex * 46}ms`
                    }}
                  />
                </div>
                <small>{row.label}</small>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="module-card goals-list-card">
        <div className="module-card__head">
          <h2>Metas</h2>
        </div>
        {finance.goals.length === 0 ? (
          <div className="module-empty">
            <span>☺</span>
            <p>Nenhuma meta criada.</p>
          </div>
        ) : (
          <div className="goals-list goals-list-scroll">
            {finance.goals.map((goal) => (
              <article
                className="goals-goal-card goals-goal-card-clickable"
                key={goal.id}
                onClick={() => navigate(`/metas?goalId=${goal.id}`)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    navigate(`/metas?goalId=${goal.id}`);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <header>
                  <span>💵</span>
                  <strong>{goal.name}</strong>
                  <button onClick={() => navigate(`/metas?goalId=${goal.id}`)} type="button">
                    <AppIcon name="pencil" />
                  </button>
                </header>
                <div className="goals-goal-card__cover">
                  {resolveGoalCover(goal) ? <img alt={goal.name} src={resolveGoalCover(goal)} /> : <span>{goal.name}</span>}
                </div>
                <p>Total: {asCurrency(goal.targetAmountCents, locale, currency)}</p>
                <p>Reservado: {asCurrency(goal.accumulatedAmountCents, locale, currency)}</p>
                <div className="goals-goal-card__progress">
                  <div style={{ width: `${Math.min(goal.progress * 100, 100)}%` }} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {modalOpen ? (
        <div className="planner-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="planner-modal goals-create-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planner-modal__head">
              <h2>Adicionar meta</h2>
              <button className="module-icon-button" onClick={() => setModalOpen(false)} type="button">
                <AppIcon name="close" />
              </button>
            </div>
            {error ? <div className="message message-danger">{error}</div> : null}
            <button
              className="goals-create-modal__upload"
              onClick={() => uploadInputRef.current?.click()}
              type="button"
            >
              {draft.coverImage ? <img alt="Preview da meta" src={draft.coverImage} /> : null}
              <span>
                <AppIcon name="upload" />
                Fazer upload de imagem
              </span>
            </button>
            <input
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  return;
                }

                const reader = new FileReader();
                reader.onload = () => {
                  setDraft((current) => ({ ...current, coverImage: typeof reader.result === "string" ? reader.result : "" }));
                };
                reader.readAsDataURL(file);
                event.target.value = "";
              }}
              ref={uploadInputRef}
              style={{ display: "none" }}
              type="file"
            />
            <form
              className="planner-modal__body goals-create-modal__body"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                setError("");

                try {
                  const timeframeOption = GOAL_TIMEFRAME_OPTIONS.find((item) => item.key === draft.timeframe) ?? GOAL_TIMEFRAME_OPTIONS[0];
                  const dueDate = new Date(`${todayDate()}T12:00:00`);
                  dueDate.setMonth(dueDate.getMonth() + timeframeOption.months);
                  const dueDateValue = dueDate.toISOString().slice(0, 10);

                  const payload = {
                    name: draft.name,
                    targetAmount: draft.targetAmount,
                    dueDate: dueDateValue,
                    notes: buildGoalNotes(
                      {
                        timeframe: draft.timeframe,
                        status: draft.status,
                        coverImage: draft.coverImage || undefined
                      },
                      draft.notes
                    )
                  };

                  const createdGoalResponse = await postJson("/api/goals", payload);
                  let createdGoal = null;

                  if (Array.isArray(createdGoalResponse)) {
                    createdGoal = [...createdGoalResponse]
                      .reverse()
                      .find((goal) => goal.name === payload.name && goal.dueDate === payload.dueDate);
                  } else if (
                    createdGoalResponse &&
                    typeof createdGoalResponse === "object" &&
                    "id" in createdGoalResponse
                  ) {
                    createdGoal = createdGoalResponse;
                  }

                  if (draft.initialReserved && toCents(draft.initialReserved) > 0 && createdGoal?.id) {
                    await postJson(`/api/goals/${createdGoal.id}/contributions`, {
                      amount: draft.initialReserved,
                      contributedDate: todayDate(),
                      notes: "Deposito inicial"
                    });
                  }

                  await onRefresh();
                  setDraft({
                    name: "",
                    targetAmount: "",
                    initialReserved: "",
                    timeframe: "short",
                    status: "not_started",
                    coverImage: "",
                    notes: ""
                  });
                  setModalOpen(false);
                } catch (submissionError) {
                  setError(submissionError.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <div className="goals-create-modal__title-row">
                <label className="planner-modal__field">
                  <span>Nome da meta</span>
                  <input onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} required value={draft.name} />
                </label>
                <label className="planner-modal__field">
                  <span>Prazo</span>
                  <select onChange={(event) => setDraft((current) => ({ ...current, timeframe: event.target.value }))} value={draft.timeframe}>
                    {GOAL_TIMEFRAME_OPTIONS.map((option) => (
                      <option key={option.key} value={option.key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="goals-create-modal__values">
                <label className="planner-modal__field">
                  <span>Valor Total</span>
                  <input
                    onChange={(event) => setDraft((current) => ({ ...current, targetAmount: event.target.value }))}
                    placeholder="R$ 0,00"
                    required
                    value={draft.targetAmount}
                  />
                </label>
                <label className="planner-modal__field">
                  <span>Valor Inicial Reservado</span>
                  <input
                    onChange={(event) => setDraft((current) => ({ ...current, initialReserved: event.target.value }))}
                    placeholder="R$ 0,00"
                    value={draft.initialReserved}
                  />
                </label>
              </div>
              <div className="goals-create-modal__progress">
                <span>{Math.round(draftProgress)}%</span>
                <div>
                  <span style={{ width: `${draftProgress}%` }} />
                </div>
              </div>
              <div className="goals-create-modal__statuses">
                {GOAL_STATUS_OPTIONS.map((option) => (
                  <button
                    className={classNames(
                      "goals-create-modal__status",
                      draft.status === option.key && "goals-create-modal__status-active"
                    )}
                    key={option.key}
                    onClick={() => setDraft((current) => ({ ...current, status: option.key }))}
                    type="button"
                  >
                    <span
                      className={classNames(
                        "goals-create-modal__status-check",
                        draft.status === option.key && "goals-create-modal__status-check-active"
                      )}
                    />
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
              <div className="planner-modal__footer">
                <button className="ghost-button" onClick={() => setModalOpen(false)} type="button">
                  Cancelar
                </button>
                <button className="primary-button" disabled={busy} type="submit">
                  {busy ? "Salvando..." : "Adicionar Meta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DebtOverviewPage({ finance, bootstrap, onRefresh }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const [tab, setTab] = useState("installments");
  const [allYear, setAllYear] = useState(currentYear());
  const [debtYear, setDebtYear] = useState(currentYear());
  const [debtFilter, setDebtFilter] = useState("all");
  const [installmentMonth, setInstallmentMonth] = useState(currentMonth());
  const [installmentFilter, setInstallmentFilter] = useState("all");
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [debtChartAnimated, setDebtChartAnimated] = useState(false);
  const [hoveredDebtChartMonth, setHoveredDebtChartMonth] = useState("");
  const [debtTooltipPosition, setDebtTooltipPosition] = useState({ x: 24, y: 44 });
  const [debtInlineError, setDebtInlineError] = useState("");
  const [activeDebtHistoryCell, setActiveDebtHistoryCell] = useState(null);
  const [savingDebtHistoryRowId, setSavingDebtHistoryRowId] = useState("");
  const [debtHistoryModalDraft, setDebtHistoryModalDraft] = useState(null);
  const [debtHistoryModalSaving, setDebtHistoryModalSaving] = useState(false);
  const [debtHistoryModalError, setDebtHistoryModalError] = useState("");
  const [debtHistoryStatusMenuOpen, setDebtHistoryStatusMenuOpen] = useState(false);
  const monthLabels = DEBT_OVERVIEW_MONTH_LABELS;

  const categoryById = useMemo(() => new Map((bootstrap.categories ?? []).map((item) => [item.id, item])), [bootstrap.categories]);

  const years = useMemo(
    () => Array.from({ length: 8 }, (_, index) => String(Number(currentYear()) - 3 + index)),
    []
  );
  const monthOptions = useMemo(() => {
    const items = [];
    const now = new Date(`${currentMonth()}-01T12:00:00`);
    for (let index = -12; index <= 12; index += 1) {
      const date = new Date(now);
      date.setMonth(date.getMonth() + index);
      items.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
    }
    return Array.from(new Set(items)).sort();
  }, []);

  const normalizeInstallmentStatus = (status, paidDate, dueDate) => {
    if (paidDate) {
      return "paid";
    }
    if (status === "overdue" || compareDate(dueDate, todayDate()) < 0) {
      return "overdue";
    }
    return "pending";
  };

  const allInstallmentEntries = useMemo(() => {
    const rows = [];

    for (const plan of finance.installmentPlans) {
      for (const occurrence of plan.occurrences) {
        const normalizedStatus = normalizeInstallmentStatus(occurrence.status, occurrence.paidDate, occurrence.dueDate);
        rows.push({
          key: `plan-${plan.id}`,
          id: occurrence.id,
          description: plan.title,
          categoryId: plan.categoryId,
          categoryName: plan.categoryName || "Sem categoria",
          totalAmountCents: plan.totalAmountCents,
          installmentAmountCents: occurrence.amountCents,
          sequenceNumber: occurrence.sequenceNumber,
          installmentCount: plan.installmentCount,
          cardName: "-",
          purchaseDate: plan.firstDueDate,
          dueDate: occurrence.dueDate,
          paidDate: occurrence.paidDate,
          status: normalizedStatus
        });
      }
    }

    for (const card of finance.cards) {
      for (const purchase of card.purchases) {
        for (const occurrence of purchase.installments) {
          const normalizedStatus = normalizeInstallmentStatus(occurrence.status, occurrence.paidAt, occurrence.dueDate);
          rows.push({
            key: `card-${purchase.id}`,
            id: occurrence.id,
            description: purchase.title,
            categoryId: purchase.categoryId,
            categoryName: purchase.categoryName || "Sem categoria",
            totalAmountCents: purchase.totalAmountCents,
            installmentAmountCents: occurrence.amountCents,
            sequenceNumber: occurrence.sequenceNumber,
            installmentCount: purchase.installmentCount,
            cardName: card.name,
            purchaseDate: purchase.purchaseDate,
            dueDate: occurrence.dueDate,
            paidDate: occurrence.paidAt,
            status: normalizedStatus
          });
        }
      }
    }

    return rows;
  }, [finance.cards, finance.installmentPlans]);

  const groupedInstallments = useMemo(() => {
    const grouped = new Map();
    for (const entry of allInstallmentEntries) {
      if (!grouped.has(entry.key)) {
        grouped.set(entry.key, []);
      }
      grouped.get(entry.key).push(entry);
    }

    const rows = [];
    for (const [key, entries] of grouped.entries()) {
      const first = entries[0];
      const category = first.categoryId ? categoryById.get(first.categoryId) : null;
      const paidCount = entries.filter((item) => item.paidDate).length;
      const hasOverdue = entries.some((item) => item.status === "overdue");
      const isPaid = paidCount >= first.installmentCount;
      const rowStatus = isPaid ? "paid" : hasOverdue ? "overdue" : "pending";
      const row = {
        key,
        description: first.description,
        categoryName: first.categoryName,
        categoryTint: category?.color ? `${category.color}2f` : "#e6e8ec",
        categoryGlyph: resolveCategoryGlyph(category?.icon, first.categoryName),
        totalAmountCents: first.totalAmountCents,
        installmentAmountCents: first.installmentAmountCents,
        installmentLabel: `${Math.min(isPaid ? first.installmentCount : paidCount + 1, first.installmentCount)} de ${first.installmentCount}`,
        cardName: first.cardName,
        purchaseDate: first.purchaseDate,
        status: rowStatus,
        entries
      };

      rows.push(row);
    }

    return rows.sort((left, right) => left.description.localeCompare(right.description, "pt-BR"));
  }, [allInstallmentEntries, categoryById]);

  const filteredInstallmentRows = useMemo(() => {
    return groupedInstallments
      .filter((row) => row.entries.some((entry) => isMonthMatch(entry.dueDate, installmentMonth)))
      .filter((row) => (installmentFilter === "all" ? true : row.status === installmentFilter));
  }, [groupedInstallments, installmentFilter, installmentMonth]);

  const filteredDebts = useMemo(() => {
    return finance.debts
      .filter((debt) => (debtFilter === "all" ? true : debt.id === debtFilter))
      .sort((left, right) => left.creditor.localeCompare(right.creditor, "pt-BR"));
  }, [debtFilter, finance.debts]);

  const installmentProjectionEntries = useMemo(() => {
    if (tab !== "installments") {
      return allInstallmentEntries;
    }

    const visibleKeys = new Set(filteredInstallmentRows.map((row) => row.key));
    return allInstallmentEntries.filter((entry) => visibleKeys.has(entry.key));
  }, [allInstallmentEntries, filteredInstallmentRows, tab]);

  const projectionYear = tab === "debts" ? debtYear : tab === "installments" ? installmentMonth.slice(0, 4) : allYear;
  const installmentSeriesScope = tab === "installments" ? installmentProjectionEntries : allInstallmentEntries;
  const debtSeriesScope = tab === "debts" ? filteredDebts : finance.debts;

  const monthlyRows = useMemo(() => {
    const installmentSeries = Array.from({ length: 12 }, () => 0);
    const debtSeries = Array.from({ length: 12 }, () => 0);
    const debtPaidSeries = Array.from({ length: 12 }, () => 0);

    for (const entry of installmentSeriesScope) {
      if (!String(entry.dueDate).startsWith(`${projectionYear}-`)) {
        continue;
      }

      installmentSeries[Number(entry.dueDate.slice(5, 7)) - 1] += entry.installmentAmountCents;
    }

    for (const debt of debtSeriesScope) {
      if (String(debt.dueDate).startsWith(`${projectionYear}-`) && debt.currentBalanceCents > 0) {
        debtSeries[Number(debt.dueDate.slice(5, 7)) - 1] += debt.currentBalanceCents;
      }

      for (const payment of debt.payments) {
        if (payment.status && payment.status !== "paid") {
          continue;
        }
        if (!String(payment.paidDate).startsWith(`${projectionYear}-`)) {
          continue;
        }
        debtPaidSeries[Number(payment.paidDate.slice(5, 7)) - 1] += payment.amountCents;
      }
    }

    return monthLabels.map((label, index) => ({
      id: label,
      label,
      installmentCents: installmentSeries[index],
      debtCents: debtSeries[index],
      debtPaidCents: debtPaidSeries[index],
      totalCents: installmentSeries[index] + debtSeries[index]
    }));
  }, [debtSeriesScope, installmentSeriesScope, monthLabels, projectionYear]);
  const hoveredDebtChartRow = monthlyRows.find((row) => row.id === hoveredDebtChartMonth) ?? null;

  const chartMax = useMemo(
    () =>
      Math.max(
        1,
        ...monthlyRows.map((row) =>
          tab === "debts"
            ? Math.max(row.debtCents, row.debtPaidCents)
            : tab === "installments"
              ? row.installmentCents
              : Math.max(row.installmentCents, row.debtCents)
        )
      ),
    [monthlyRows, tab]
  );

  useEffect(() => {
    setDebtChartAnimated(false);
    const timer = window.setTimeout(() => {
      setDebtChartAnimated(true);
    }, 52);

    return () => window.clearTimeout(timer);
  }, [tab, monthlyRows]);

  const annualInstallmentsCents = monthlyRows.reduce((sum, row) => sum + row.installmentCents, 0);
  const annualDebtProjectionCents = monthlyRows.reduce((sum, row) => sum + row.debtCents, 0);
  const annualDebtPaidCents = monthlyRows.reduce((sum, row) => sum + row.debtPaidCents, 0);
  const annualDebtDisplayCents = annualDebtProjectionCents;
  const debtOutstandingProjectionCents = debtSeriesScope
    .filter((debt) => String(debt.dueDate).startsWith(`${projectionYear}-`) && debt.currentBalanceCents > 0)
    .reduce((sum, debt) => sum + debt.currentBalanceCents, 0);
  const installmentOutstandingProjectionCents = installmentSeriesScope
    .filter((entry) => String(entry.dueDate).startsWith(`${projectionYear}-`))
    .filter((entry) => !entry.paidDate)
    .reduce((sum, entry) => sum + entry.installmentAmountCents, 0);
  const debtMonthlyAverage = annualDebtPaidCents > 0 ? annualDebtPaidCents / 12 : 0;
  const installmentPaidYearCents = installmentSeriesScope
    .filter((entry) => entry.paidDate && String(entry.paidDate).startsWith(`${projectionYear}-`))
    .reduce((sum, entry) => sum + entry.installmentAmountCents, 0);
  const installmentMonthlyAverage = installmentPaidYearCents > 0 ? installmentPaidYearCents / 12 : 0;
  const debtMonthsToZero =
    debtOutstandingProjectionCents > 0 && debtMonthlyAverage > 0 ? Math.ceil(debtOutstandingProjectionCents / debtMonthlyAverage) : 0;
  const installmentMonthsToZero =
    installmentOutstandingProjectionCents > 0 && installmentMonthlyAverage > 0
      ? Math.ceil(installmentOutstandingProjectionCents / installmentMonthlyAverage)
      : null;
  const combinedOutstandingProjectionCents = debtOutstandingProjectionCents + installmentOutstandingProjectionCents;
  const combinedMonthlyAverage = debtMonthlyAverage + installmentMonthlyAverage;
  const combinedMonthsToZero =
    combinedOutstandingProjectionCents > 0 && combinedMonthlyAverage > 0
      ? Math.ceil(combinedOutstandingProjectionCents / combinedMonthlyAverage)
      : null;
  const heaviestMonth = monthlyRows.reduce((max, row) => {
    const maxTotalCents = max.installmentCents + max.debtCents;
    const rowTotalCents = row.installmentCents + row.debtCents;
    return rowTotalCents > maxTotalCents ? row : max;
  }, monthlyRows[0]);
  const heaviestMonthTotalCents = heaviestMonth.installmentCents + heaviestMonth.debtCents;

  const installmentMonthIndex = Number(installmentMonth.slice(5, 7)) - 1;
  const installmentMonthTotalCents =
    installmentMonthIndex >= 0 && installmentMonthIndex < monthLabels.length ? monthlyRows[installmentMonthIndex]?.installmentCents ?? 0 : 0;
  const outstandingDebtLabel =
    debtOutstandingProjectionCents > 0 ? `-${asCurrency(debtOutstandingProjectionCents, locale, currency)}` : asCurrency(0, locale, currency);

  const resolveDebtHistoryStatus = (debt) => {
    if (debt.status === "settled" || debt.currentBalanceCents <= 0) {
      return "paid";
    }

    if (compareDate(debt.dueDate, todayDate()) < 0) {
      return "overdue";
    }

    return "pending";
  };

  const debtHistoryStatusMeta = (status) => {
    if (status === "paid") {
      return { label: "Pago", className: "debt-overview-status-cell-paid" };
    }

    if (status === "overdue") {
      return { label: "Em atraso", className: "debt-overview-status-cell-overdue" };
    }

    return { label: "A pagar", className: "debt-overview-status-cell-pending" };
  };

  const debtHistoryStatusOptionMeta = (status) => {
    if (status === "paid") {
      return { label: "Pago", valueClassName: "finance-control-inline-menu__value-status-received" };
    }

    if (status === "overdue") {
      return { label: "Em atraso", valueClassName: "finance-control-inline-menu__value-status-overdue" };
    }

    return { label: "A pagar", valueClassName: "finance-control-inline-menu__value-status-pending" };
  };

  const debtHistoryRows = useMemo(() => {
    const rows = [];

    for (const debt of filteredDebts) {
      if (String(debt.dueDate).startsWith(`${debtYear}-`)) {
        rows.push({
          id: `debt-${debt.id}`,
          rowType: "debt",
          debtId: debt.id,
          date: debt.dueDate,
          dateLabel: new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${debt.dueDate}T12:00:00`)),
          type: "Pagamento Mensal",
          valueCents: debt.currentBalanceCents,
          status: resolveDebtHistoryStatus(debt),
          notes: debt.notes || ""
        });
      }

      for (const payment of debt.payments) {
        if (!String(payment.paidDate).startsWith(`${debtYear}-`)) {
          continue;
        }

        const paidDateLabel = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(
          new Date(`${payment.paidDate}T12:00:00`)
        );

        rows.push({
          id: `payment-${payment.id}`,
          rowType: "payment",
          debtId: debt.id,
          paymentId: payment.id,
          date: payment.paidDate,
          dateLabel: `Inicio ate ${paidDateLabel}`,
          type: "Quanto Paguei",
          valueCents: payment.amountCents,
          status: payment.status === "pending" || payment.status === "overdue" ? payment.status : "paid",
          notes: payment.notes || ""
        });
      }
    }

    return rows.sort((left, right) => right.date.localeCompare(left.date));
  }, [debtYear, filteredDebts, locale]);

  useEffect(() => {
    if (activeDebtHistoryCell && !debtHistoryRows.some((row) => row.id === activeDebtHistoryCell.rowId)) {
      setActiveDebtHistoryCell(null);
    }
  }, [activeDebtHistoryCell, debtHistoryRows]);

  const patchDebtWithFallback = async (debtId, payload) => {
    try {
      await patchJson(`/api/debts/${debtId}`, payload);
      return;
    } catch (error) {
      if (error instanceof ApiError && error.status !== 404 && error.status !== 405) {
        throw error;
      }
    }

    await postJson(`/api/debts/${debtId}/update`, payload);
  };

  const patchDebtPaymentWithFallback = async (debtId, paymentId, payload) => {
    try {
      await patchJson(`/api/debts/${debtId}/payments/${paymentId}`, payload);
      return;
    } catch (error) {
      if (error instanceof ApiError && error.status !== 404 && error.status !== 405) {
        throw error;
      }
    }

    await postJson(`/api/debts/${debtId}/payments/${paymentId}/update`, payload);
  };

  const buildDebtHistoryStatusPayload = (nextStatus, referenceDate) => {
    const payload: { status?: string; currentBalance?: string; dueDate?: string } = {};
    if (nextStatus === "paid") {
      payload.status = "settled";
      payload.currentBalance = "0";
    } else if (nextStatus === "overdue") {
      const yesterday = new Date(`${todayDate()}T12:00:00`);
      yesterday.setDate(yesterday.getDate() - 1);
      payload.status = "active";
      payload.dueDate = compareDate(referenceDate, todayDate()) < 0 ? referenceDate : yesterday.toISOString().slice(0, 10);
    } else {
      payload.status = "active";
      if (compareDate(referenceDate, todayDate()) < 0) {
        payload.dueDate = todayDate();
      }
    }

    return payload;
  };

  const saveDebtHistoryValue = async (row, nextValue) => {
    if (row.rowType !== "debt" && row.rowType !== "payment") {
      return;
    }

    const nextCents = toCents(nextValue);
    if (nextCents < 0 || nextCents === row.valueCents) {
      return;
    }

    setSavingDebtHistoryRowId(row.id);
    setDebtInlineError("");
    try {
      if (row.rowType === "debt") {
        await patchDebtWithFallback(row.debtId, { currentBalance: toMoneyInput(nextCents) });
      } else {
        await patchDebtPaymentWithFallback(row.debtId, row.paymentId, { amount: toMoneyInput(nextCents) });
      }
      await Promise.resolve(onRefresh?.());
    } catch (error) {
      const fallbackMessage = row.rowType === "debt" ? "Nao foi possivel atualizar a divida." : "Nao foi possivel atualizar o pagamento.";
      setDebtInlineError(error instanceof ApiError ? error.message : fallbackMessage);
    } finally {
      setSavingDebtHistoryRowId("");
    }
  };

  const saveDebtHistoryStatus = async (row, nextStatus) => {
    if (row.rowType !== "debt" && row.rowType !== "payment") {
      return;
    }

    if (nextStatus === row.status) {
      return;
    }

    setSavingDebtHistoryRowId(row.id);
    setDebtInlineError("");
    try {
      if (row.rowType === "debt") {
        const payload = buildDebtHistoryStatusPayload(nextStatus, row.date);
        await patchDebtWithFallback(row.debtId, payload);
      } else {
        await patchDebtPaymentWithFallback(row.debtId, row.paymentId, { status: nextStatus });
      }
      await Promise.resolve(onRefresh?.());
    } catch (error) {
      const fallbackMessage = row.rowType === "debt" ? "Nao foi possivel atualizar a divida." : "Nao foi possivel atualizar o pagamento.";
      setDebtInlineError(error instanceof ApiError ? error.message : fallbackMessage);
    } finally {
      setSavingDebtHistoryRowId("");
    }
  };

  const openDebtHistoryModal = (row) => {
    const debt = finance.debts.find((item) => item.id === row.debtId);
    setActiveDebtHistoryCell(null);
    setDebtHistoryStatusMenuOpen(false);
    setDebtHistoryModalError("");
    setDebtHistoryModalDraft({
      rowId: row.id,
      rowType: row.rowType,
      debtId: row.debtId,
      title: debt?.creditor || row.type || "Pagamento",
      type: row.type,
      date: row.date,
      value: asCurrency(row.valueCents, locale, currency),
      status: row.status,
      installmentNumber: "",
      installmentTotal: "",
      repeat: false,
      notes: row.notes ?? debt?.notes ?? "",
      initialDate: row.date,
      initialValueCents: row.valueCents,
      initialStatus: row.status,
      initialNotes: row.notes ?? debt?.notes ?? "",
      paymentId: row.paymentId ?? ""
    });
  };

  const closeDebtHistoryModal = () => {
    setDebtHistoryModalDraft(null);
    setDebtHistoryModalSaving(false);
    setDebtHistoryModalError("");
    setDebtHistoryStatusMenuOpen(false);
  };

  const saveDebtHistoryModal = async (event) => {
    event.preventDefault();

    if (!debtHistoryModalDraft) {
      return;
    }

    const nextDate = debtHistoryModalDraft.date || debtHistoryModalDraft.initialDate;
    const nextValueCents = toCents(debtHistoryModalDraft.value);
    if (nextValueCents < 0) {
      setDebtHistoryModalError("Informe um valor valido.");
      return;
    }

    const normalizedNotes = String(debtHistoryModalDraft.notes ?? "");
    const normalizedInitialNotes = String(debtHistoryModalDraft.initialNotes ?? "");

    setDebtHistoryModalSaving(true);
    setDebtHistoryModalError("");
    setDebtInlineError("");
    try {
      if (debtHistoryModalDraft.rowType === "debt") {
        const payload = {};
        if (nextDate !== debtHistoryModalDraft.initialDate) {
          payload.dueDate = nextDate;
        }
        if (nextValueCents !== debtHistoryModalDraft.initialValueCents) {
          payload.currentBalance = toMoneyInput(nextValueCents);
        }
        if (debtHistoryModalDraft.status !== debtHistoryModalDraft.initialStatus) {
          Object.assign(payload, buildDebtHistoryStatusPayload(debtHistoryModalDraft.status, nextDate));
        }
        if (normalizedNotes.trim() !== normalizedInitialNotes.trim()) {
          payload.notes = normalizedNotes.trim() || null;
        }

        if (Object.keys(payload).length > 0) {
          await patchDebtWithFallback(debtHistoryModalDraft.debtId, payload);
        }
      } else if (debtHistoryModalDraft.rowType === "payment") {
        const payload = {};
        if (nextDate !== debtHistoryModalDraft.initialDate) {
          payload.paidDate = nextDate;
        }
        if (nextValueCents !== debtHistoryModalDraft.initialValueCents) {
          payload.amount = toMoneyInput(nextValueCents);
        }
        if (debtHistoryModalDraft.status !== debtHistoryModalDraft.initialStatus) {
          payload.status = debtHistoryModalDraft.status;
        }
        if (normalizedNotes.trim() !== normalizedInitialNotes.trim()) {
          payload.notes = normalizedNotes.trim() || null;
        }

        if (Object.keys(payload).length > 0) {
          await patchDebtPaymentWithFallback(debtHistoryModalDraft.debtId, debtHistoryModalDraft.paymentId, payload);
        }
      }

      await Promise.resolve(onRefresh?.());
      closeDebtHistoryModal();
    } catch (error) {
      const fallbackMessage =
        debtHistoryModalDraft.rowType === "debt" ? "Nao foi possivel atualizar a divida." : "Nao foi possivel atualizar o pagamento.";
      const message = error instanceof ApiError ? error.message : fallbackMessage;
      setDebtHistoryModalError(message);
      setDebtInlineError(message);
    } finally {
      setDebtHistoryModalSaving(false);
    }
  };

  return (
    <div className="module-page debt-overview-page">
      <div className="module-page__header">
        <h1>
          <strong>Endividamento</strong> de {profileName}
        </h1>
      </div>

      <div className="debt-overview-toolbar">
        <div className="module-tabs">
          <button className={classNames("module-tab", tab === "all" && "module-tab-active")} onClick={() => setTab("all")} type="button">
            Ambos
          </button>
          <button className={classNames("module-tab", tab === "installments" && "module-tab-active")} onClick={() => setTab("installments")} type="button">
            Parcelas
          </button>
          <button className={classNames("module-tab", tab === "debts" && "module-tab-active")} onClick={() => setTab("debts")} type="button">
            Dividas
          </button>
        </div>
        <div className="debt-overview-page__actions">
          {tab === "debts" ? (
            <div className="debt-overview-page__quick-actions">
              <button aria-label="Adicionar divida" className="debt-overview-plus" onClick={() => setDebtModalOpen(true)} title="Adicionar divida" type="button">
                <AppIcon name="plus" />
              </button>
            </div>
          ) : null}

          <div className="debt-overview-page__chips">
            {tab === "debts" ? (
              <>
                <label className="module-year-chip debt-overview-chip">
                  <span>{debtFilter === "all" ? "Todos" : filteredDebts.find((debt) => debt.id === debtFilter)?.creditor || "Todos"}</span>
                  <i aria-hidden="true">▾</i>
                  <select onChange={(event) => setDebtFilter(event.target.value)} value={debtFilter}>
                    <option value="all">Todos</option>
                    {finance.debts.map((debt) => (
                      <option key={debt.id} value={debt.id}>
                        {debt.creditor}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="module-year-chip debt-overview-chip">
                  <span>{debtYear}</span>
                  <i aria-hidden="true">▾</i>
                  <select onChange={(event) => setDebtYear(event.target.value)} value={debtYear}>
                    {years.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : tab === "installments" ? (
              <>
                <label className="module-year-chip debt-overview-chip">
                  <span>
                    {installmentFilter === "all"
                      ? "Todos"
                      : installmentFilter === "paid"
                        ? "Pago"
                        : installmentFilter === "overdue"
                          ? "Em atraso"
                          : "A pagar"}
                  </span>
                  <i aria-hidden="true">▾</i>
                  <select onChange={(event) => setInstallmentFilter(event.target.value)} value={installmentFilter}>
                    <option value="all">Todos</option>
                    <option value="pending">A pagar</option>
                    <option value="paid">Pago</option>
                    <option value="overdue">Em atraso</option>
                  </select>
                </label>

                <label className="module-year-chip debt-overview-chip">
                  <span>{formatMonthChip(installmentMonth)}</span>
                  <i aria-hidden="true">▾</i>
                  <select onChange={(event) => setInstallmentMonth(event.target.value)} value={installmentMonth}>
                    {monthOptions.map((item) => (
                      <option key={item} value={item}>
                        {formatMonthChip(item)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <label className="module-year-chip debt-overview-chip">
                <span>{allYear}</span>
                <i aria-hidden="true">▾</i>
                <select onChange={(event) => setAllYear(event.target.value)} value={allYear}>
                  {years.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </div>

      <div className="debt-overview-top-grid">
        <section className="module-card debt-overview-chart-card">
          <div className="module-card__head">
            <h2>{tab === "debts" ? "Grafico de Pagamentos" : tab === "installments" ? "Projecao de Parcelas" : "Projecao de Parcelas e Dividas"}</h2>
            {tab !== "installments" ? (
              <div className="debt-overview-chart-card__legend">
                <span>
                  <i className="debt-overview-dot debt-overview-dot-green" />
                  {tab === "debts" ? "Pago" : "Parcelas"}
                </span>
                <span>
                  <i className="debt-overview-dot debt-overview-dot-pink" />
                  {tab === "debts" ? "A pagar/Atraso" : "Dividas"}
                </span>
              </div>
            ) : null}
          </div>

          <div className="debt-overview-chart-bars">
            {monthlyRows.map((row, rowIndex) => (
              <article
                className="debt-overview-chart-bars__column"
                key={row.id}
                onMouseLeave={() => setHoveredDebtChartMonth("")}
              >
                <div className="debt-overview-chart-bars__tracks">
                  {hoveredDebtChartRow?.id === row.id &&
                  (row.installmentCents > 0 || row.debtCents > 0 || row.debtPaidCents > 0) ? (
                    <div
                      className="debt-overview-chart__tooltip"
                      style={{ left: `${debtTooltipPosition.x}px`, top: `${debtTooltipPosition.y}px` }}
                    >
                      <strong>{row.label}</strong>
                      {tab === "installments" ? (
                        <span>
                          <i className="debt-overview-dot debt-overview-dot-green" />
                          Parcelas {asCurrency(row.installmentCents, locale, currency)}
                        </span>
                      ) : tab === "debts" ? (
                        <>
                          <span>
                            <i className="debt-overview-dot debt-overview-dot-green" />
                            Pago {asCurrency(row.debtPaidCents, locale, currency)}
                          </span>
                          <span>
                            <i className="debt-overview-dot debt-overview-dot-pink" />
                            A pagar/Atraso {asCurrency(row.debtCents, locale, currency)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>
                            <i className="debt-overview-dot debt-overview-dot-green" />
                            Parcelas {asCurrency(row.installmentCents, locale, currency)}
                          </span>
                          <span>
                            <i className="debt-overview-dot debt-overview-dot-pink" />
                            Dividas {asCurrency(row.debtCents, locale, currency)}
                          </span>
                        </>
                      )}
                    </div>
                  ) : null}
                  {tab !== "debts" ? (
                    <span
                      className="debt-overview-chart-bars__bar debt-overview-chart-bars__bar-installments"
                      onMouseEnter={(event) => {
                        setHoveredDebtChartMonth(row.id);
                        setDebtTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }));
                      }}
                      onMouseMove={(event) => setDebtTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }))}
                      style={{
                        height: `${debtChartAnimated ? (row.installmentCents / chartMax) * 100 : 0}%`,
                        transitionDelay: `${rowIndex * 42}ms`
                      }}
                    />
                  ) : (
                    <span
                      className="debt-overview-chart-bars__bar debt-overview-chart-bars__bar-paid"
                      onMouseEnter={(event) => {
                        setHoveredDebtChartMonth(row.id);
                        setDebtTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }));
                      }}
                      onMouseMove={(event) => setDebtTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }))}
                      style={{
                        height: `${debtChartAnimated ? (row.debtPaidCents / chartMax) * 100 : 0}%`,
                        transitionDelay: `${rowIndex * 42}ms`
                      }}
                    />
                  )}
                  {tab !== "installments" ? (
                    <span
                      className="debt-overview-chart-bars__bar debt-overview-chart-bars__bar-debts"
                      onMouseEnter={(event) => {
                        setHoveredDebtChartMonth(row.id);
                        setDebtTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }));
                      }}
                      onMouseMove={(event) => setDebtTooltipPosition(resolveTooltipPosition(event, { minY: 42, marginX: 14 }))}
                      style={{
                        height: `${debtChartAnimated ? (row.debtCents / chartMax) * 100 : 0}%`,
                        transitionDelay: `${rowIndex * 42 + 72}ms`
                      }}
                    />
                  ) : null}
                </div>
                <small>{row.label}</small>
              </article>
            ))}
          </div>
        </section>

        <aside className="module-card debt-overview-summary-card">
          <h2>{tab === "debts" || tab === "all" ? "Resumo do Ano" : "Resumo"}</h2>

          {tab === "debts" ? (
            <>
              <article>
                <span>Quanto devo</span>
                <strong>{outstandingDebtLabel}</strong>
                <small>Quanto voce financiou</small>
              </article>
              <article>
                <span>Quanto paguei</span>
                <strong>{asCurrency(annualDebtPaidCents, locale, currency)}</strong>
                <small>Quanto voce pagou da divida</small>
              </article>
              <article>
                <span>Meses ate zerar</span>
                <strong>{debtMonthsToZero} meses</strong>
                <small>Tempo restante para zerar a divida</small>
              </article>
            </>
          ) : tab === "installments" ? (
            <>
              <article>
                <span>Parcelas do mes</span>
                <strong>{asCurrency(installmentMonthTotalCents, locale, currency)}</strong>
                <small>Somatorio das parcelas do mes</small>
              </article>
              <article>
                <span>Parcelas do ano</span>
                <strong>{asCurrency(annualInstallmentsCents, locale, currency)}</strong>
                <small>Somatorio das parcelas do ano</small>
              </article>
              <article>
                <span>Meses ate zerar</span>
                <strong>{installmentMonthsToZero === null ? "-" : `${installmentMonthsToZero} meses`}</strong>
                <small>Tempo restante para zerar os parcelamentos</small>
              </article>
            </>
          ) : (
            <>
              <article>
                <span>Total gasto (parcelas)</span>
                <strong>{asCurrency(annualInstallmentsCents, locale, currency)}</strong>
                <small>Somatorio das parcelas do ano</small>
              </article>
              <article>
                <span>Total pago (dividas)</span>
                <strong>{asCurrency(annualDebtDisplayCents, locale, currency)}</strong>
                <small>Somatorio dos pagamentos das dividas</small>
              </article>
              <article>
                <span>Mes mais pesado</span>
                <strong>
                  {heaviestMonth.label} • {asCurrency(heaviestMonthTotalCents, locale, currency)}
                </strong>
                <small>Maior valor em dividas e parcelas</small>
              </article>
              <article>
                <span>Meses ate zerar</span>
                <strong>{combinedMonthsToZero === null ? "-" : `${combinedMonthsToZero} meses`}</strong>
                <small>Tempo restante para zerar parcelamentos e dividas</small>
              </article>
            </>
          )}
        </aside>
      </div>

      {tab === "debts" ? (
        <section className="module-card debt-overview-table-card debt-overview-table-card-history">
          <div className="module-card__head">
            <h2>Historico de Pagamentos</h2>
            <button className="debt-overview-plus" onClick={() => setPaymentSheetOpen(true)} type="button">
              <AppIcon name="plus" />
            </button>
          </div>
          {debtInlineError ? <div className="message message-danger">{debtInlineError}</div> : null}

          <div className="debt-overview-table-wrap">
            <table className="debt-overview-table">
              <thead>
                <tr>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="date" />
                      <span>Data do Pagamento</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="card" />
                      <span>Tipo de Lancamento</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="coin" />
                      <span>Valor</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="activity" />
                      <span>Status</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {debtHistoryRows.length === 0 ? (
                  <tr className="debt-overview-table__empty-row">
                    <td colSpan={4} />
                  </tr>
                ) : (
                  debtHistoryRows.map((row) => {
                    const editableDebtRow = row.rowType === "debt";
                    const editableValueRow = row.rowType === "debt" || row.rowType === "payment";
                    const editableStatusRow = row.rowType === "debt" || row.rowType === "payment";
                    const hasOpenAction = row.rowType === "debt" || row.rowType === "payment";
                    const savingRow = savingDebtHistoryRowId === row.id;
                    const valueActive = activeDebtHistoryCell?.rowId === row.id && activeDebtHistoryCell?.columnKey === "value";
                    const statusActive = activeDebtHistoryCell?.rowId === row.id && activeDebtHistoryCell?.columnKey === "status";
                    const statusMeta = debtHistoryStatusMeta(row.status);

                    const clearActiveCell = () => {
                      setActiveDebtHistoryCell((current) => {
                        if (!current) {
                          return null;
                        }

                        if (current.rowId === row.id) {
                          return null;
                        }

                        return current;
                      });
                    };

                    return (
                      <tr key={row.id}>
                        <td>
                          <div className="debt-overview-history-date-cell debt-overview-history-date-cell-editable">
                            <span className="debt-overview-history-date-text">{row.dateLabel}</span>
                            {hasOpenAction ? (
                              <button
                                className="finance-control-open-row debt-overview-history-open"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  openDebtHistoryModal(row);
                                }}
                                type="button"
                              >
                                <AppIcon name="card" />
                                <span>Abrir</span>
                              </button>
                            ) : null}
                          </div>
                        </td>
                        <td>{row.type}</td>
                        <td
                          className={classNames(
                            editableValueRow && "debt-overview-table__cell-editable",
                            editableValueRow && valueActive && "debt-overview-table__cell-editing"
                          )}
                          onClick={() => {
                            if (editableValueRow) {
                              setActiveDebtHistoryCell({ rowId: row.id, columnKey: "value" });
                            }
                          }}
                        >
                          {editableValueRow && valueActive ? (
                            <InlineCurrencyInput
                              autoFocus
                              className="debt-overview-inline-input debt-overview-inline-input-value"
                              disabled={savingRow}
                              initialCents={row.valueCents}
                              key={`${row.id}-${row.valueCents}`}
                              onCommit={(nextValue) => {
                                saveDebtHistoryValue(row, nextValue);
                                clearActiveCell();
                              }}
                              currency={currency}
                              locale={locale}
                            />
                          ) : (
                            asCurrency(row.valueCents, locale, currency)
                          )}
                        </td>
                        <td
                          className={classNames(
                            "debt-overview-status-cell",
                            statusMeta.className,
                            editableStatusRow && "debt-overview-table__cell-editable",
                            editableStatusRow && statusActive && "debt-overview-table__cell-editing"
                          )}
                          onClick={() => {
                            if (editableStatusRow) {
                              setActiveDebtHistoryCell({ rowId: row.id, columnKey: "status" });
                            }
                          }}
                        >
                          {editableStatusRow && statusActive ? (
                            <InlinePopoverMenu
                              className="finance-control-inline-menu-status"
                              disabled={savingRow}
                              key={`${row.id}-${row.status}`}
                              onClose={clearActiveCell}
                              onSelect={(nextValue) => {
                                saveDebtHistoryStatus(row, String(nextValue ?? ""));
                                clearActiveCell();
                              }}
                              optionClassName="finance-control-inline-menu__option-status"
                              options={[
                                {
                                  value: "overdue",
                                  label: "Em atraso",
                                  optionClassName: "finance-control-inline-menu__option-status-overdue",
                                  valueClassName: "finance-control-inline-menu__value-status-overdue"
                                },
                                {
                                  value: "paid",
                                  label: "Pago",
                                  optionClassName: "finance-control-inline-menu__option-status-received",
                                  valueClassName: "finance-control-inline-menu__value-status-received"
                                },
                                {
                                  value: "pending",
                                  label: "A pagar",
                                  optionClassName: "finance-control-inline-menu__option-status-pending",
                                  valueClassName: "finance-control-inline-menu__value-status-pending"
                                }
                              ]}
                              panelClassName="finance-control-inline-menu__panel-status"
                              renderInPortal
                              value={row.status}
                              valueClassName="finance-control-inline-menu__value-status"
                            />
                          ) : (
                            statusMeta.label
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : tab === "installments" ? (
        <section className="module-card debt-overview-table-card debt-overview-table-card-installments">
          <div className="module-card__head">
            <h2>Gastos Parcelados</h2>
          </div>
          <div className="debt-overview-table-wrap">
            <table className="debt-overview-table">
              <thead>
                <tr>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="card" />
                      <span>Descricao</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="stack" />
                      <span>Categoria</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="coin" />
                      <span>Valor Total</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="wallet" />
                      <span>Valor da Parcela</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="card" />
                      <span>Parcelas</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="card" />
                      <span>Cartao</span>
                    </span>
                  </th>
                  <th>
                    <span className="debt-overview-table__head-label">
                      <AppIcon name="calendar" />
                      <span>Comprou em</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredInstallmentRows.length === 0 ? (
                  <tr className="debt-overview-table__empty-row">
                    <td colSpan={7} />
                  </tr>
                ) : (
                  filteredInstallmentRows.map((row) => (
                    <tr key={row.key}>
                      <td>{row.description}</td>
                      <td>
                        <span className="debt-overview-category-chip" style={{ backgroundColor: row.categoryTint }}>
                          <i>{row.categoryGlyph}</i>
                          <span>{row.categoryName}</span>
                        </span>
                      </td>
                      <td>{asCurrency(row.totalAmountCents, locale, currency)}</td>
                      <td>{asCurrency(row.installmentAmountCents, locale, currency)}</td>
                      <td>{row.installmentLabel}</td>
                      <td>{row.cardName}</td>
                      <td>{new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${row.purchaseDate}T12:00:00`))}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="module-card debt-overview-table-card debt-overview-table-card-all">
          <div className="module-card__head">
            <h2>Soma mensal</h2>
          </div>
          <div className="debt-overview-table-wrap">
            <table className="debt-overview-table">
              <thead>
                <tr>
                  <th>Mes</th>
                  <th>Parcelas</th>
                  <th>Dividas</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {monthlyRows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.label}</td>
                    <td>{asCurrency(row.installmentCents, locale, currency)}</td>
                    <td>{asCurrency(row.debtCents, locale, currency)}</td>
                    <td>{asCurrency(row.installmentCents + row.debtCents, locale, currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td>{asCurrency(annualInstallmentsCents, locale, currency)}</td>
                  <td>{asCurrency(annualDebtDisplayCents, locale, currency)}</td>
                  <td>{asCurrency(annualInstallmentsCents + annualDebtDisplayCents, locale, currency)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {debtHistoryModalDraft ? (
        <div className="income-sheet-root" onClick={closeDebtHistoryModal}>
          <aside className="income-sheet debt-overview-history-sheet" onClick={(event) => event.stopPropagation()}>
            <div className="income-sheet__header debt-overview-history-sheet__header">
              <h2 className="debt-overview-history-sheet__title">{debtHistoryModalDraft.title}</h2>
              <div className="debt-overview-history-sheet__actions">
                <button
                  aria-label="Excluir pagamento"
                  className="income-sheet__close debt-overview-history-sheet__trash"
                  disabled
                  title="Exclusao nao disponivel"
                  type="button"
                >
                  <AppIcon name="trash" />
                </button>
                <button className="income-sheet__close" onClick={closeDebtHistoryModal} type="button">
                  <AppIcon name="close" />
                </button>
              </div>
            </div>

            {debtHistoryModalError ? <div className="message message-danger">{debtHistoryModalError}</div> : null}

            <form className="income-sheet__form" onSubmit={saveDebtHistoryModal}>
              <label className="income-sheet__field">
                <span className="income-sheet__field-label">
                  <AppIcon name="coin" />
                  <span>Valor do Pagamento</span>
                </span>
                <input
                  disabled={debtHistoryModalSaving}
                  inputMode="decimal"
                  onChange={(event) =>
                    setDebtHistoryModalDraft((current) => (current ? { ...current, value: event.target.value } : current))
                  }
                  placeholder="R$ 0,00"
                  required
                  value={debtHistoryModalDraft.value}
                />
              </label>

              <div className="income-sheet__field income-sheet__field-static">
                <span className="income-sheet__field-label">
                  <AppIcon name="bank" />
                  <span>Conta Bancaria</span>
                </span>
                <span className="income-sheet__field-value">()</span>
              </div>

              <label className="income-sheet__field">
                <span className="income-sheet__field-label">
                  <AppIcon name="calendar" />
                  <span>Vencimento</span>
                </span>
                <input
                  disabled={debtHistoryModalSaving}
                  onChange={(event) =>
                    setDebtHistoryModalDraft((current) => (current ? { ...current, date: event.target.value } : current))
                  }
                  required
                  type="date"
                  value={debtHistoryModalDraft.date}
                />
              </label>

              <div className="income-sheet__field income-sheet__field-static">
                <span className="income-sheet__field-label">
                  <AppIcon name="card" />
                  <span>Tipo de Pagamento</span>
                </span>
                <span className="income-sheet__field-value">{debtHistoryModalDraft.type}</span>
              </div>

              <div className="income-sheet__field income-sheet__field-split">
                <span className="income-sheet__field-label">
                  <AppIcon name="file" />
                  <span>Parcela</span>
                </span>
                <div className="income-sheet__split-inputs">
                  <input
                    disabled={debtHistoryModalSaving}
                    inputMode="numeric"
                    onChange={(event) =>
                      setDebtHistoryModalDraft((current) =>
                        current ? { ...current, installmentNumber: event.target.value } : current
                      )
                    }
                    placeholder="Ex.: 12"
                    value={debtHistoryModalDraft.installmentNumber}
                  />
                  <span>de</span>
                  <input
                    disabled={debtHistoryModalSaving}
                    inputMode="numeric"
                    onChange={(event) =>
                      setDebtHistoryModalDraft((current) =>
                        current ? { ...current, installmentTotal: event.target.value } : current
                      )
                    }
                    placeholder=""
                    value={debtHistoryModalDraft.installmentTotal}
                  />
                </div>
              </div>

              <div className="income-sheet__field debt-overview-history-sheet__status-field">
                <span className="income-sheet__field-label">
                  <AppIcon name="question" />
                  <span>Status</span>
                </span>
                {debtHistoryStatusMenuOpen ? (
                  <InlinePopoverMenu
                    className="finance-control-inline-menu-status debt-overview-history-sheet__status-menu"
                    disabled={debtHistoryModalSaving}
                    onClose={() => setDebtHistoryStatusMenuOpen(false)}
                    onSelect={(nextValue) => {
                      setDebtHistoryModalDraft((current) => (current ? { ...current, status: String(nextValue ?? "") } : current));
                      setDebtHistoryStatusMenuOpen(false);
                    }}
                    open={debtHistoryStatusMenuOpen}
                    optionClassName="finance-control-inline-menu__option-status"
                    options={[
                      {
                        value: "overdue",
                        label: "Em atraso",
                        optionClassName: "finance-control-inline-menu__option-status-overdue",
                        valueClassName: "finance-control-inline-menu__value-status-overdue"
                      },
                      {
                        value: "paid",
                        label: "Pago",
                        optionClassName: "finance-control-inline-menu__option-status-received",
                        valueClassName: "finance-control-inline-menu__value-status-received"
                      },
                      {
                        value: "pending",
                        label: "A pagar",
                        optionClassName: "finance-control-inline-menu__option-status-pending",
                        valueClassName: "finance-control-inline-menu__value-status-pending"
                      }
                    ]}
                    panelClassName="finance-control-inline-menu__panel-status"
                    value={debtHistoryModalDraft.status}
                    valueClassName="finance-control-inline-menu__value-status"
                  />
                ) : (
                  <button
                    className="debt-overview-history-sheet__status-trigger"
                    disabled={debtHistoryModalSaving}
                    onClick={() => setDebtHistoryStatusMenuOpen(true)}
                    type="button"
                  >
                    <span
                      className={classNames(
                        "finance-control-inline-menu__value",
                        "finance-control-inline-menu__value-status",
                        debtHistoryStatusOptionMeta(debtHistoryModalDraft.status).valueClassName
                      )}
                    >
                      {debtHistoryStatusOptionMeta(debtHistoryModalDraft.status).label}
                    </span>
                  </button>
                )}
              </div>

              <div className="income-sheet__toggle-row">
                <button
                  aria-pressed={debtHistoryModalDraft.repeat}
                  className={classNames("income-sheet__toggle", debtHistoryModalDraft.repeat && "income-sheet__toggle-active")}
                  disabled={debtHistoryModalSaving}
                  onClick={() =>
                    setDebtHistoryModalDraft((current) => (current ? { ...current, repeat: !current.repeat } : current))
                  }
                  type="button"
                >
                  <span className="income-sheet__toggle-thumb" />
                </button>
                <span>Esse pagamento da divida se repete?</span>
              </div>

              <label className="income-sheet__field income-sheet__field-notes">
                <span className="income-sheet__field-label">
                  <AppIcon name="card" />
                  <span>Anotacao</span>
                </span>
                <textarea
                  disabled={debtHistoryModalSaving}
                  onChange={(event) =>
                    setDebtHistoryModalDraft((current) => (current ? { ...current, notes: event.target.value } : current))
                  }
                  placeholder="Digite aqui..."
                  rows={7}
                  value={debtHistoryModalDraft.notes}
                />
              </label>

              <div className="income-sheet__footer">
                <button className="income-sheet__submit" disabled={debtHistoryModalSaving} type="submit">
                  {debtHistoryModalSaving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </aside>
        </div>
      ) : null}

      <HomeDebtSheet bootstrap={bootstrap} onClose={() => setDebtModalOpen(false)} onSuccess={() => onRefresh?.()} open={debtModalOpen} />
      <HomeDebtPaymentSheet
        bootstrap={bootstrap}
        finance={finance}
        onClose={() => setPaymentSheetOpen(false)}
        onSuccess={() => onRefresh?.()}
        open={paymentSheetOpen}
      />
    </div>
  );
}

function BudgetsPage({ finance, bootstrap, selectedMonth, onRefresh, setSelectedMonth }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const categories = bootstrap.categories.filter((item) => item.type === "expense");

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Limites"
        title="Orcamento por categoria"
        description="Consumo do periodo, alerta de aproximacao e aviso de estouro."
        actions={<input className="month-picker" type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} />}
      />
      <SectionCard title="Novo limite" subtitle="Defina categoria, teto do mes e sensibilidade do alerta">
        <CompactForm
          submitLabel="Salvar limite"
          onSubmit={async (event) => {
            const { form, payload } = extractForm(event);
            await postJson("/api/budgets", { ...payload, periodMonth: selectedMonth });
            form.reset();
            onRefresh();
          }}
        >
          <Field label="Categoria">
            <select name="categoryId" required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Valor">
            <input inputMode="decimal" name="amount" placeholder="0,00" required />
          </Field>
          <Field label="Alerta %">
            <input defaultValue="80" max="100" min="10" name="alertThreshold" type="number" />
          </Field>
        </CompactForm>
      </SectionCard>

      <SectionCard title="Consumo do periodo" subtitle={`Leitura consolidada em ${selectedMonth}`}>
        {finance.budgets.filter((item) => item.periodMonth === selectedMonth).length === 0 ? (
          <EmptyState title="Nenhum limite para este mes" description="Crie orcamentos por categoria para ativar os alertas de consumo." />
        ) : (
          <div className="stack-list">
            {finance.budgets
              .filter((item) => item.periodMonth === selectedMonth)
              .map((budget) => (
                <article className="finance-card finance-card-dense" key={budget.id}>
                  <div className="finance-card__title">
                    <strong>{budget.categoryName}</strong>
                    <Badge tone={budget.ratio >= 1 ? "danger" : budget.ratio >= budget.alertThreshold / 100 ? "warning" : "positive"}>
                      {Math.round(budget.ratio * 100)}%
                    </Badge>
                  </div>
                  <ProgressBar
                    value={budget.ratio}
                    tone={budget.ratio >= 1 ? "danger" : budget.ratio >= budget.alertThreshold / 100 ? "warning" : "positive"}
                  />
                  <p>
                    Consumido {asCurrency(budget.consumedCents, locale, currency)} de{" "}
                    {asCurrency(budget.amountCents, locale, currency)}
                  </p>
                  <small>Restante {asCurrency(budget.remainingCents, locale, currency)}</small>
                </article>
              ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function CalendarPage({ calendar, selectedMonth, setSelectedMonth, bootstrap }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Calendario"
        title="Agenda financeira mensal"
        description="Receitas, despesas, parcelas, faturas e atrasos por dia."
        actions={<input className="month-picker" type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} />}
      />
      <SectionCard title="Mes em grade" subtitle="Toque em qualquer dia para ver os detalhes principais">
        <div className="calendar-grid">
          {calendar.days.map((day) => (
            <article className="calendar-day" key={day.date}>
              <div className="calendar-day__header">
                <strong>{day.date.slice(-2)}</strong>
                {day.events.length > 0 ? <Badge tone="info">{day.events.length}</Badge> : null}
              </div>
              <div className="calendar-day__totals">
                {day.totalInflowCents > 0 ? <span>+ {asCurrency(day.totalInflowCents, locale, currency)}</span> : null}
                {day.totalOutflowCents > 0 ? <span>- {asCurrency(day.totalOutflowCents, locale, currency)}</span> : null}
              </div>
              <div className="calendar-day__events">
                {day.events.slice(0, 3).map((event) => (
                  <div className={classNames("calendar-pill", `calendar-pill-${event.type}`)} key={event.id}>
                    <span>{event.title}</span>
                    <small>{asCurrency(event.amountCents, locale, currency)}</small>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function ReportsPage({ reports, selectedMonth, setSelectedMonth, bootstrap }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const maxCategory = Math.max(1, ...reports.categoryBreakdown.map((item) => item.amountCents));
  const maxEvolution = Math.max(1, ...reports.evolution.map((item) => Math.max(item.incomeCents, item.expenseCents)));
  const annualIncomeCents = reports.evolution.reduce((sum, item) => sum + item.incomeCents, 0);
  const annualExpenseCents = reports.evolution.reduce((sum, item) => sum + item.expenseCents, 0);
  const annualBalanceCents = annualIncomeCents - annualExpenseCents;
  const topCategory = reports.categoryBreakdown[0];
  const topExpense = reports.topExpenses[0];
  const topIncome = reports.topIncomeSources[0];

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Relatórios"
        title="Visão Mensal e Anual"
        description="Veja o mês atual com indicadores rápidos e o acumulado do ano com ranking de categorias."
        actions={<input className="month-picker" type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} />}
      />

      <div className="vision-grid">
        <section className="vision-panel">
          <div className="vision-panel__header">
            <h2>Visão Mensal</h2>
            <span>{selectedMonth}</span>
          </div>

          <div className="vision-summary-grid">
            <article className="vision-summary-card">
              <span>Total de ganhos</span>
              <strong>{asCurrency(reports.monthlySummary.realizedIncomeCents, locale, currency)}</strong>
            </article>
            <article className="vision-summary-card">
              <span>Total de despesas</span>
              <strong>{asCurrency(reports.monthlySummary.realizedExpenseCents, locale, currency)}</strong>
            </article>
            <article className="vision-summary-card">
              <span>Total previsto</span>
              <strong>{asCurrency(reports.monthlySummary.incomeCents - reports.monthlySummary.expenseCents, locale, currency)}</strong>
            </article>
            <article className="vision-summary-card vision-summary-card-highlight">
              <span>Saldo disponivel</span>
              <strong>{asCurrency(reports.monthlySummary.realizedIncomeCents - reports.monthlySummary.realizedExpenseCents, locale, currency)}</strong>
            </article>
          </div>

          <section className="vision-breakdown-card">
            <div className="vision-breakdown-card__header">
              <h3>Resumo do mes</h3>
              <span>{reports.categoryBreakdown.length} categorias</span>
            </div>
            <div className="vision-breakdown-list">
              {reports.categoryBreakdown.slice(0, 4).map((item) => (
                <article className="vision-breakdown-row" key={item.name}>
                  <div className="vision-breakdown-row__meta">
                    <strong>{item.name}</strong>
                    <span>{asCurrency(item.amountCents, locale, currency)}</span>
                  </div>
                  <div className="report-bar">
                    <div className="report-bar__fill" style={{ width: `${(item.amountCents / maxCategory) * 100}%` }} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        </section>

        <section className="vision-panel">
          <div className="vision-panel__header">
            <h2>Visão Anual</h2>
            <span>{selectedMonth.slice(0, 4)}</span>
          </div>

          <div className="vision-annual-layout">
            <section className="vision-chart-card">
              <div className="vision-chart-card__legend">
                <span><i className="vision-dot vision-dot-income" />Receitas</span>
                <span><i className="vision-dot vision-dot-expense" />Despesas</span>
              </div>

              <div className="vision-chart-bars">
                {reports.evolution.map((item) => (
                  <article className="vision-chart-column" key={item.month}>
                    <div className="vision-chart-column__bars">
                      <span className="vision-chart-column__bar vision-chart-column__bar-income" style={{ height: `${(item.incomeCents / maxEvolution) * 100}%` }} />
                      <span className="vision-chart-column__bar vision-chart-column__bar-expense" style={{ height: `${(item.expenseCents / maxEvolution) * 100}%` }} />
                    </div>
                    <small>{item.month.slice(5)}</small>
                  </article>
                ))}
              </div>
            </section>

            <aside className="vision-rank-card">
              <div className="vision-rank-card__block">
                <h3>Rank - Gastos em Categoria</h3>
                <div className="vision-rank-list">
                  {reports.categoryBreakdown.slice(0, 4).map((item) => (
                    <article className="vision-rank-item" key={item.name}>
                      <strong>{item.name}</strong>
                      <span>{asCurrency(item.amountCents, locale, currency)}</span>
                    </article>
                  ))}
                </div>
              </div>

              <div className="vision-rank-card__block">
                <h3>Visões sobre {selectedMonth.slice(0, 4)}</h3>
                <div className="vision-fact-list">
                  <article className="vision-fact-item">
                    <span>Maior categoria</span>
                    <strong>{topCategory ? `${topCategory.name} • ${asCurrency(topCategory.amountCents, locale, currency)}` : "Sem dados"}</strong>
                  </article>
                  <article className="vision-fact-item">
                    <span>Receitas do ano</span>
                    <strong>{asCurrency(annualIncomeCents, locale, currency)}</strong>
                  </article>
                  <article className="vision-fact-item">
                    <span>Despesas do ano</span>
                    <strong>{asCurrency(annualExpenseCents, locale, currency)}</strong>
                  </article>
                  <article className="vision-fact-item">
                    <span>Saldo anual</span>
                    <strong>{asCurrency(annualBalanceCents, locale, currency)}</strong>
                  </article>
                  <article className="vision-fact-item">
                    <span>Maior entrada</span>
                    <strong>{topIncome ? `${topIncome.title} • ${asCurrency(topIncome.amountCents, locale, currency)}` : "Sem dados"}</strong>
                  </article>
                  <article className="vision-fact-item">
                    <span>Maior despesa</span>
                    <strong>{topExpense ? `${topExpense.title} • ${asCurrency(topExpense.amountCents, locale, currency)}` : "Sem dados"}</strong>
                  </article>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </div>
  );
}

function AlertsPage({ alerts, bootstrap }) {
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Alertas" title="Fila operacional do produto" description="Vence hoje, vence em breve, atraso, limite e meta sem aporte." />
      <SectionCard title="Alertas ativos" subtitle="Ordenados por prioridade real">
        {alerts.length === 0 ? (
          <EmptyState title="Nada urgente por enquanto" description="Quando houver risco ou prazo apertado ele aparece aqui automaticamente." />
        ) : (
          <div className="stack-list">
            {alerts.map((alert) => (
              <article className="alert-row" key={alert.id}>
                <div>
                  <div className="alert-row__top">
                    <Badge tone={alert.level === "danger" ? "danger" : alert.level === "warning" ? "warning" : "info"}>{alert.level}</Badge>
                    <strong>{alert.title}</strong>
                  </div>
                  <p>{alert.description}</p>
                </div>
                {alert.amountCents ? <strong>{asCurrency(alert.amountCents, locale, currency)}</strong> : null}
              </article>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function PeoplePage({ bootstrap }) {
  const navigate = useNavigate();
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";
  const profileName = bootstrap?.user?.name ?? bootstrap?.people?.find((person) => person.isDefault)?.name ?? "Planner";
  const storageKey = "planner.protection.items.v1";
  const [records, setRecords] = useState(() => {
    if (typeof window === "undefined") {
      return [];
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [activeTypeKey, setActiveTypeKey] = useState("");
  const [editingId, setEditingId] = useState("");
  const [draft, setDraft] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(storageKey, JSON.stringify(records));
  }, [records]);

  const activeType = PROTECTION_TYPES.find((item) => item.key === activeTypeKey) ?? null;
  const openModal = (typeKey, existingRecord) => {
    const type = PROTECTION_TYPES.find((item) => item.key === typeKey);
    if (!type) {
      return;
    }

    const nextDraft = {};
    for (const field of type.fields) {
      if (field.name === "monthlyValue") {
        nextDraft[field.name] = existingRecord ? toMoneyInput(existingRecord.monthlyValueCents) : "";
      } else if (field.name === "currentValue") {
        nextDraft[field.name] = existingRecord ? toMoneyInput(existingRecord.currentValueCents) : "";
      } else {
        nextDraft[field.name] = existingRecord?.[field.name] ?? "";
      }
    }

    setDraft(nextDraft);
    setEditingId(existingRecord?.id ?? "");
    setActiveTypeKey(typeKey);
    setError("");
  };
  const closeModal = () => {
    setActiveTypeKey("");
    setEditingId("");
    setDraft({});
    setError("");
  };

  const protectedTypesCount = useMemo(() => new Set(records.map((item) => item.typeKey)).size, [records]);
  const protectionProgress = protectedTypesCount / PROTECTION_TYPES.length;
  const totalMonthlyCents = useMemo(() => records.reduce((sum, item) => sum + (item.monthlyValueCents ?? 0), 0), [records]);
  const totalsByType = useMemo(() => {
    const map = new Map();
    for (const type of PROTECTION_TYPES) {
      map.set(type.key, 0);
    }

    for (const record of records) {
      map.set(record.typeKey, (map.get(record.typeKey) ?? 0) + (record.monthlyValueCents ?? 0));
    }

    return map;
  }, [records]);

  return (
    <div className="protection-page">
      <div className="protection-page__header">
        <button className="protection-page__back" onClick={() => navigate(-1)} type="button">
          <AppIcon name="arrow-left" />
        </button>
        <h1>
          <strong>Proteção</strong> de {profileName}
        </h1>
      </div>

      <div className="protection-type-grid">
        {PROTECTION_TYPES.map((type) => (
          <article className="protection-type-card" key={type.key}>
            <span className="protection-type-card__icon">
              <AppIcon name={type.icon} />
            </span>
            <strong>{type.label}</strong>
            <button className="protection-type-card__add" onClick={() => openModal(type.key)} type="button">
              <AppIcon name="plus" />
            </button>
          </article>
        ))}
      </div>

      <div className="protection-layout">
        <section className="protection-main-card">
          {records.length === 0 ? (
            <div className="protection-empty-state">
              <span>☺</span>
              <p>Não há nenhuma proteção cadastrada em sua conta.</p>
              <small>Crie a sua primeira proteção clicando em um dos botões acima.</small>
            </div>
          ) : (
            <div className="protection-record-list">
              {records.map((record) => {
                const type = PROTECTION_TYPES.find((item) => item.key === record.typeKey);
                return (
                  <article className="protection-record-item" key={record.id}>
                    <div className="protection-record-item__head">
                      <strong>{type?.label || "Proteção"}</strong>
                      <div className="protection-record-item__actions">
                        <button className="module-icon-button" onClick={() => openModal(record.typeKey, record)} type="button">
                          <AppIcon name="pencil" />
                        </button>
                        <button
                          className="module-icon-button"
                          onClick={() => setRecords((current) => current.filter((item) => item.id !== record.id))}
                          type="button"
                        >
                          <AppIcon name="close" />
                        </button>
                      </div>
                    </div>
                    <p>{record.insuredName || "Sem segurado"}</p>
                    <small>
                      {record.provider || "Sem seguradora"} • {record.policy || "Sem apólice"}
                    </small>
                    <strong>{asCurrency(record.monthlyValueCents || 0, locale, currency)}</strong>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="protection-side-card">
          <h2>Proteção</h2>
          <div className="protection-side-card__ring" style={{ "--progress": `${Math.max(0, Math.min(protectionProgress * 360, 360))}deg` }}>
            <div className="protection-side-card__ring-center">
              <i>
                <AppIcon name="shield" />
              </i>
              <span>{protectedTypesCount} de {PROTECTION_TYPES.length}</span>
              <p>proteções garantidas</p>
            </div>
          </div>

          <section className="protection-side-card__alerts">
            <h3>Avisos</h3>
            <article className="protection-alert-item protection-alert-item-highlight">
              É fundamental se proteger para que um planejamento familiar seja efetivo.
            </article>
            <article className="protection-alert-item">
              Revisar apólices anualmente pode reduzir até 20% do custo total.
            </article>
          </section>
        </aside>

        <section className="protection-balance-card">
          <h2>Balanço do mês</h2>
          <div className="protection-balance-grid">
            {PROTECTION_TYPES.map((type) => (
              <article className="protection-balance-item" key={type.key}>
                <span />
                <strong>{type.label}</strong>
                <p>{asCurrency(totalsByType.get(type.key) ?? 0, locale, currency)}</p>
              </article>
            ))}
          </div>
          <div className="protection-balance-total">
            <strong>Total</strong>
            <span>{asCurrency(totalMonthlyCents, locale, currency)}</span>
          </div>
        </section>
      </div>

      {activeType ? (
        <div className="planner-modal-backdrop" onClick={closeModal}>
          <div className="planner-modal protection-modal" onClick={(event) => event.stopPropagation()}>
            <div className="planner-modal__head">
              <h2>{editingId ? `Editar ${activeType.label}` : activeType.modalTitle}</h2>
              <button className="module-icon-button" onClick={closeModal} type="button">
                <AppIcon name="pencil" />
              </button>
            </div>

            {error ? <div className="message message-danger">{error}</div> : null}

            <form
              className="planner-modal__body"
              onSubmit={(event) => {
                event.preventDefault();
                const nextInsuredName = String(draft.insuredName ?? "").trim();
                if (!nextInsuredName) {
                  setError("Nome do segurado é obrigatório.");
                  return;
                }

                const payload = {
                  id: editingId || `protection-${Date.now()}`,
                  typeKey: activeType.key,
                  monthlyValueCents: toCents(draft.monthlyValue),
                  currentValueCents: toCents(draft.currentValue),
                  createdAt: new Date().toISOString()
                };

                for (const field of activeType.fields) {
                  if (field.name === "monthlyValue" || field.name === "currentValue") {
                    continue;
                  }

                  payload[field.name] = String(draft[field.name] ?? "").trim();
                }

                if (editingId) {
                  setRecords((current) => current.map((item) => (item.id === editingId ? { ...item, ...payload } : item)));
                } else {
                  setRecords((current) => [payload, ...current]);
                }

                closeModal();
              }}
            >
              <div className="protection-form-grid">
                {activeType.fields.map((field) => (
                  <label className={classNames("protection-form-field", `protection-form-field-span-${field.span ?? 3}`)} key={field.name}>
                    <span>{field.label}</span>
                    {field.type === "select" ? (
                      <select
                        onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))}
                        value={draft[field.name] ?? ""}
                      >
                        <option value="">Selecione</option>
                        {(field.options ?? []).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        onChange={(event) => setDraft((current) => ({ ...current, [field.name]: event.target.value }))}
                        placeholder={field.placeholder || "Insira aqui"}
                        value={draft[field.name] ?? ""}
                      />
                    )}
                  </label>
                ))}
              </div>
              <div className="planner-modal__footer">
                <button className="ghost-button" onClick={closeModal} type="button">
                  Cancelar
                </button>
                <button className="primary-button" type="submit">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SettingsPage({ bootstrap, onRefresh, onBootstrapRefresh, onLogout }) {
  const [busy, setBusy] = useState(false);

  return (
    <div className="page-stack">
      <PageHeader eyebrow="Configuracoes" title="Conta e preferencias basicas" description="Nome do lar, moeda, locale e primeiro dia da semana." />
      <SectionCard title="Preferencias" subtitle="Persistidas em banco e refletidas no produto">
        <form
          className="compact-form"
          onSubmit={async (event) => {
            event.preventDefault();
            const { payload } = extractForm(event);
            setBusy(true);

            try {
              await patchJson("/api/preferences", {
                ...payload,
                weekStartsOn: Number(payload.weekStartsOn)
              });
              const bootstrapResponse = await getJson("/api/app/bootstrap");
              onBootstrapRefresh(bootstrapResponse);
              onRefresh();
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="compact-form__grid">
            <Field label="Nome do lar">
              <input defaultValue={bootstrap.preferences?.householdName ?? ""} name="householdName" />
            </Field>
            <Field label="Moeda">
              <select defaultValue={bootstrap.preferences?.currency ?? "BRL"} name="currency">
                <option value="BRL">BRL</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </Field>
            <Field label="Locale">
              <select defaultValue={bootstrap.preferences?.locale ?? "pt-BR"} name="locale">
                <option value="pt-BR">pt-BR</option>
                <option value="en-US">en-US</option>
                <option value="es-AR">es-AR</option>
              </select>
            </Field>
            <Field label="Semana inicia em">
              <select defaultValue={String(bootstrap.preferences?.weekStartsOn ?? 1)} name="weekStartsOn">
                <option value="0">Domingo</option>
                <option value="1">Segunda</option>
              </select>
            </Field>
          </div>
          <button className="primary-button" disabled={busy} type="submit">
            {busy ? "Salvando..." : "Salvar preferencias"}
          </button>
        </form>
      </SectionCard>

      <SectionCard title="Conta" subtitle={bootstrap.user?.email}>
        <div className="row-actions">
          <span>Use este logout para encerrar a sessao atual.</span>
          <button className="ghost-button ghost-danger" onClick={onLogout} type="button">
            Sair
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

function Workspace({ bootstrap, onBootstrapRefresh, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const workspace = useFinanceWorkspace(bootstrap);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const isHomeRoute = location.pathname === "/dashboard";
  const isCardsRoute = location.pathname === "/cartoes";
  const isPlanningCanvasRoute = PLANNING_CANVAS_ROUTES.has(location.pathname);
  const isImmersiveRoute = IMMERSIVE_ROUTES.has(location.pathname);
  const locale = bootstrap?.preferences?.locale ?? "pt-BR";
  const currency = bootstrap?.preferences?.currency ?? "BRL";

  useEffect(() => {
    if (location.pathname === "/") {
      navigate("/dashboard", { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!isDesktopViewport()) {
      setMenuOpen(false);
    }
  }, [location.pathname]);

  if (workspace.loading && !workspace.finance) {
    return <LoadingScreen label="Montando dashboard e modulos..." />;
  }

  if (!workspace.finance) {
    return (
      <div className="fullscreen-center">
        <div className="loader-card">
          <p>{workspace.error || "Nao foi possivel carregar os dados."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={classNames("workspace-shell", isPlanningCanvasRoute && "workspace-shell--planning")}>
      {!isPlanningCanvasRoute ? <AppShellBackground /> : null}
      <Sidebar
        bootstrap={bootstrap}
        onClose={() => setMenuOpen(false)}
        onLogout={onLogout}
        onToggle={() => setMenuOpen(true)}
        open={menuOpen}
      />

      <div className={classNames("workspace-main", isHomeRoute && "workspace-main--home", isPlanningCanvasRoute && "workspace-main--planning")}>
        {!isImmersiveRoute && !isCardsRoute ? (
          <header className="topbar">
            <div className="topbar__title">
              <span className="topbar__eyebrow">{bootstrap.preferences?.householdName || "Planner"}</span>
              <h1>{NAV_ITEMS.find((item) => item.path === location.pathname)?.label ?? "Dashboard"}</h1>
            </div>
            <div className="topbar__actions">
              <select value={workspace.selectedPersonId} onChange={(event) => workspace.setSelectedPersonId(event.target.value)}>
                <option value="">Consolidado</option>
                {bootstrap.people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
              {workspace.syncing ? <Badge tone="warning">Sincronizando</Badge> : <Badge tone="positive">Atualizado</Badge>}
              <button className="primary-button" onClick={() => setQuickOpen(true)} type="button">
                Adicionar
              </button>
            </div>
          </header>
        ) : null}

        <main className={classNames("content", isHomeRoute && "content--home", isPlanningCanvasRoute && "content--planning")}>
          {workspace.error ? <div className="message message-danger">{workspace.error}</div> : null}
          <Routes>
            <Route
              path="/dashboard"
              element={
                <DashboardPage
                  bootstrap={bootstrap}
                  dashboard={workspace.dashboard}
                  alerts={workspace.alerts}
                  calendar={workspace.calendar}
                  finance={workspace.finance}
                  onRefresh={workspace.refresh}
                  reports={workspace.reports}
                  selectedMonth={workspace.selectedMonth}
                  onOpenQuick={() => setQuickOpen(true)}
                />
              }
            />
            <Route
              path="/planejamento"
              element={
                <PlanningPage
                  bootstrap={bootstrap}
                  finance={workspace.finance}
                  onBootstrapRefresh={onBootstrapRefresh}
                  onRefresh={workspace.refresh}
                  selectedMonth={workspace.selectedMonth}
                  setSelectedMonth={workspace.setSelectedMonth}
                />
              }
            />
            <Route
              path="/controle-financeiro"
              element={
                <FinanceControlPage
                  bootstrap={bootstrap}
                  finance={workspace.finance}
                  onBootstrapRefresh={onBootstrapRefresh}
                  onOpenQuick={() => setQuickOpen(true)}
                  onRefresh={workspace.refresh}
                  selectedMonth={workspace.selectedMonth}
                  setSelectedMonth={workspace.setSelectedMonth}
                />
              }
            />
            <Route path="/receitas" element={<IncomesPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route path="/fixas" element={<FixedExpensesPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route path="/variaveis" element={<VariableExpensesPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route path="/parcelamentos" element={<InstallmentsPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route path="/cartoes" element={<CardsPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route path="/endividamento" element={<DebtOverviewPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route path="/dividas" element={<DebtsPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route
              path="/metas-financeiras"
              element={<GoalsOverviewPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />}
            />
            <Route path="/metas" element={<GoalsPage bootstrap={bootstrap} finance={workspace.finance} onRefresh={workspace.refresh} />} />
            <Route
              path="/investimentos"
              element={<InvestmentsOverviewPage bootstrap={bootstrap} />}
            />
            <Route
              path="/lista-de-compras"
              element={<ShoppingListPage bootstrap={bootstrap} />}
            />
            <Route
              path="/limites"
              element={
                <BudgetsPage
                  bootstrap={bootstrap}
                  finance={workspace.finance}
                  onRefresh={workspace.refresh}
                  selectedMonth={workspace.selectedMonth}
                  setSelectedMonth={workspace.setSelectedMonth}
                />
              }
            />
            <Route
              path="/calendario"
              element={
                <CalendarPage
                  bootstrap={bootstrap}
                  calendar={workspace.calendar}
                  selectedMonth={workspace.selectedMonth}
                  setSelectedMonth={workspace.setSelectedMonth}
                />
              }
            />
            <Route
              path="/relatorios"
              element={
                <ReportsPage
                  bootstrap={bootstrap}
                  reports={workspace.reports}
                  selectedMonth={workspace.selectedMonth}
                  setSelectedMonth={workspace.setSelectedMonth}
                />
              }
            />
            <Route path="/alertas" element={<AlertsPage bootstrap={bootstrap} alerts={workspace.alerts} />} />
            <Route
              path="/extras"
              element={
                <PlannerLinksPage
                  description="Acesse modulos complementares que apoiam a operacao do planner."
                  eyebrow="Extras"
                  items={[
                    { label: "Calendario", route: "/calendario", description: "Veja vencimentos e eventos por dia." },
                    { label: "Alertas", route: "/alertas", description: "Monitore riscos, atrasos e avisos ativos." },
                    { label: "Pessoas", route: "/pessoas", description: "Separe a visao do planner por responsavel." }
                  ]}
                  title="Ferramentas complementares"
                />
              }
            />
            <Route
              path="/ajuda"
              element={
                <PlannerLinksPage
                  description="Os principais botoes do planner levam direto para os modulos onde voce cadastra e acompanha os dados."
                  eyebrow="Ajuda"
                  items={[
                    { label: "Home", route: "/dashboard", description: "Volte para o resumo geral e para os atalhos do mes." },
                    { label: "Controle financeiro", route: "/controle-financeiro", description: "Abra os fluxos de ganhos, gastos e cartoes." },
                    { label: "Metas financeiras", route: "/metas-financeiras", description: "Cadastre objetivos e aportes." }
                  ]}
                  title="Primeiros passos no planner"
                />
              }
            />
            <Route
              path="/pessoas"
              element={<PeoplePage bootstrap={bootstrap} />}
            />
            <Route
              path="/configuracoes"
              element={
                <SettingsPage
                  bootstrap={bootstrap}
                  onBootstrapRefresh={onBootstrapRefresh}
                  onLogout={onLogout}
                  onRefresh={workspace.refresh}
                />
              }
            />
            <Route path="*" element={<Navigate replace to="/dashboard" />} />
          </Routes>
        </main>
      </div>

      {!isImmersiveRoute ? (
        <button className="fab" onClick={() => setQuickOpen(true)} type="button">
          +
        </button>
      ) : null}

      <MobileBar onOpenMenu={() => setMenuOpen(true)} onOpenQuick={() => setQuickOpen(true)} />

      <QuickActionSheet
        bootstrap={bootstrap}
        onClose={() => setQuickOpen(false)}
        onSuccess={workspace.refresh}
        open={quickOpen}
      />
    </div>
  );
}

export function App() {
  const { state, setSession, clearSession, patchBootstrap } = useSessionState();

  if (state.loading) {
    return <LoadingScreen />;
  }

  if (!state.user || !state.bootstrap) {
    return <AuthScreen onAuthenticated={setSession} />;
  }

  if (!state.bootstrap.preferences?.onboardingCompleted) {
    return <OnboardingScreen bootstrap={state.bootstrap} onComplete={patchBootstrap} />;
  }

  return (
    <Workspace
      bootstrap={state.bootstrap}
      onBootstrapRefresh={patchBootstrap}
      onLogout={async () => {
        await postJson("/api/auth/logout");
        clearSession();
      }}
    />
  );
}
