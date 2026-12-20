// VIBEMODA VE — backend único (Netlify Functions v2 + Netlify Blobs)
// Rutas: páginas SEO (/ y /p/:slug), /api/*, /img/:id, /robots.txt, /sitemap.xml
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

export const config = {
  path: ["/", "/p/*", "/api/*", "/img/*", "/robots.txt", "/sitemap.xml"],
};

/* ═════════ CATÁLOGO SEMILLA ═════════ */
// Catálogo semilla. Costos = ESTIMADOS de mayorista (USD); el precio al detal se calcula con un margen por categoría.
// Cambia los costos por los tuyos y ajusta los precios finales desde el panel de administración.

const CATS = [
  { id: "dama", label: "Moda Dama", emoji: "👗" },
  { id: "caballero", label: "Moda Caballero", emoji: "👕" },
  { id: "ninas", label: "Niñas", emoji: "🎀" },
  { id: "ninos", label: "Niños", emoji: "⚽" },
  { id: "calzado", label: "Calzado", emoji: "👟" },
  { id: "perfumes", label: "Perfumes", emoji: "🧴" },
  { id: "motos", label: "Motos y Quads para Niños", emoji: "🏍️" },
];

// Margen (multiplicador sobre el costo mayorista) por categoría
const MARKUP = { dama: 2, caballero: 2, ninas: 2, ninos: 2, calzado: 1.8, perfumes: 2.2, motos: 1.25 };

const retail = (cost, cat) => {
  const x = cost * (MARKUP[cat] || 2);
  return x < 30 ? Math.round(x * 2) / 2 : Math.round(x);
};

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
const SIZESETS = {
  tops: { label: "Talla", sizes: ["S", "M", "L", "XL"] },
  topsxxl: { label: "Talla", sizes: ["S", "M", "L", "XL", "XXL"] },
  jeansD: { label: "Talla", sizes: ["26", "28", "30", "32", "34"] },
  jeansC: { label: "Talla", sizes: ["28", "30", "32", "34", "36", "38"] },
  kids: { label: "Talla", sizes: ["2", "4", "6", "8", "10", "12", "14"] },
  calD: { label: "Talla", sizes: range(35, 40) },
  calC: { label: "Talla", sizes: range(39, 44) },
  calK: { label: "Talla", sizes: range(26, 35) },
  calU: { label: "Talla", sizes: range(36, 44) },
  none: { label: "Talla", sizes: [] },
};

const C = {
  neutros: ["Negro", "Blanco", "Gris", "Beige"],
  oscuros: ["Negro", "Gris", "Azul marino", "Verde militar"],
  jeans: ["Azul claro", "Azul oscuro", "Negro"],
  fiesta: ["Negro", "Vino", "Verde esmeralda", "Azul rey"],
  nina: ["Rosado", "Morado", "Celeste", "Blanco"],
  nino: ["Azul", "Negro", "Rojo", "Gris"],
};

// [categoría, nombre, descripción, costo mayorista estimado, juego de tallas, colores, tendencia?, etiqueta de talla]
const RAW = [
  // ───── DAMA
  ["dama", "Conjunto Deportivo Leggins + Top Alta Compresión", "Set de 2 piezas que moldea y no transparenta. Ideal para gym, yoga y uso diario.", 9, "tops", ["Negro", "Vino", "Gris", "Verde militar"], 1],
  ["dama", "Leggins Push-Up Sin Costuras", "Tela elástica suave de tiro alto que levanta y realza. Cómodos para todo el día.", 4.5, "tops", ["Negro", "Gris", "Café", "Azul marino"], 1],
  ["dama", "Top Deportivo con Soporte", "Top con copas removibles y buen soporte para entrenar.", 3, "tops", C.neutros, 0],
  ["dama", "Body Manga Larga Moldeador", "Body elástico que estiliza la figura. Se ve genial con jeans o falda.", 4.5, "tops", ["Negro", "Blanco", "Beige"], 1],
  ["dama", "Vestido Largo Satinado Elegante", "Vestido de satín con caída fluida, perfecto para eventos y cenas.", 7, "tops", C.fiesta, 1],
  ["dama", "Vestido Corto Casual Ajustado", "Vestido versátil de tela suave. Para salir, trabajar o de paseo.", 5, "tops", ["Negro", "Rojo", "Blanco", "Beige"], 0],
  ["dama", "Jeans Mom Fit Tiro Alto", "El corte más pedido: tiro alto, cómodo y favorecedor. Tela resistente.", 8, "jeansD", C.jeans, 1],
  ["dama", "Jeans Wide Leg Tiro Alto", "Pierna ancha tendencia, estiliza y alarga. Tela con buen caído.", 9, "jeansD", C.jeans, 1],
  ["dama", "Falda Midi Plisada", "Falda plisada con elástico en la cintura. Combina con todo.", 4.5, "tops", ["Negro", "Beige", "Verde militar", "Vino"], 0],
  ["dama", "Crop Top Básico de Algodón", "Básico imprescindible de algodón suave, varios colores.", 2, "tops", C.neutros, 0],
  ["dama", "Conjunto 2 Piezas Short y Blusa", "Conjunto fresco de verano, tela liviana.", 6.5, "tops", ["Blanco", "Beige", "Rosado", "Celeste"], 0],
  ["dama", "Blazer Oversize Dama", "Blazer holgado de corte moderno para un look elegante o casual.", 10, "tops", ["Negro", "Beige", "Gris"], 0],
  ["dama", "Pantalón Cargo Dama", "Pantalón cargo con bolsillos laterales, cómodo y de moda.", 8, "tops", ["Negro", "Verde militar", "Beige"], 1],
  ["dama", "Franela Oversize Dama", "Franela holgada de algodón, corte urbano.", 3.5, "tops", C.neutros, 1],
  ["dama", "Enterizo Jumpsuit Elegante", "Una sola pieza, elegante y fácil de combinar.", 8, "tops", ["Negro", "Vino", "Beige"], 0],
  ["dama", "Pack 3 Panties Sin Costuras", "Pack de 3 panties invisibles, suaves y sin marcas.", 3.5, "tops", ["Piel", "Negro", "Surtido"], 0],
  // ───── CABALLERO
  ["caballero", "Franela Oversize de Algodón", "Algodón 100%, corte urbano holgado. Unisex.", 3.5, "topsxxl", ["Negro", "Blanco", "Gris", "Beige", "Azul marino"], 1],
  ["caballero", "Franela Estampada Streetwear", "Diseños urbanos de moda, tela suave y duradera.", 3.5, "topsxxl", ["Negro", "Blanco", "Gris"], 1],
  ["caballero", "Conjunto Deportivo Franela + Short", "Set de 2 piezas ligero y fresco para entrenar o salir.", 7, "topsxxl", ["Negro", "Gris", "Azul marino"], 1],
  ["caballero", "Conjunto Jogger Sudadera + Pantalón", "Conjunto cómodo de tela afelpada, ideal para todos los días.", 13, "topsxxl", ["Negro", "Gris", "Azul marino"], 1],
  ["caballero", "Jeans Slim Fit Caballero", "Corte ajustado y moderno, tela con elastano.", 9, "jeansC", C.jeans, 0],
  ["caballero", "Jeans Baggy Holgado", "El estilo holgado que está de moda, tela firme.", 10, "jeansC", ["Azul claro", "Azul oscuro", "Negro", "Gris"], 1],
  ["caballero", "Pantalón Cargo Multibolsillos", "Pantalón cargo resistente con múltiples bolsillos.", 9, "jeansC", ["Negro", "Verde militar", "Beige"], 0],
  ["caballero", "Short Deportivo Secado Rápido", "Liviano y con malla interna. Para gym y playa.", 3, "topsxxl", ["Negro", "Gris", "Azul marino", "Rojo"], 0],
  ["caballero", "Camisa Manga Larga de Lino", "Camisa fresca de lino, elegante y cómoda.", 6.5, "topsxxl", ["Blanco", "Beige", "Celeste"], 0],
  ["caballero", "Chemise Polo Clásica", "Polo de piqué, un básico para trabajo y casual.", 5, "topsxxl", ["Negro", "Blanco", "Azul marino", "Vino"], 0],
  ["caballero", "Chaqueta Cortaviento Impermeable", "Ligera, repelente al agua y con capucha.", 10, "topsxxl", ["Negro", "Azul marino", "Verde militar"], 0],
  ["caballero", "Hoodie Canguro con Capucha", "Suéter con capucha y bolsillo canguro, interior afelpado.", 9, "topsxxl", ["Negro", "Gris", "Azul marino", "Vino"], 0],
  ["caballero", "Gorra Ajustable Urbana", "Gorra con cierre ajustable, talla única.", 2.5, "none", ["Negro", "Blanco", "Gris", "Azul marino"], 0],
  ["caballero", "Pack 5 Boxers de Algodón", "Pack de 5 boxers cómodos y transpirables.", 5, "topsxxl", ["Surtido"], 0],
  // ───── NIÑAS
  ["ninas", "Vestido de Fiesta con Tul", "Vestido de princesa con falda de tul. Para cumpleaños y fiestas.", 7, "kids", ["Rosado", "Morado", "Blanco", "Celeste"], 1],
  ["ninas", "Conjunto Leggins + Franela Niña", "Conjunto cómodo y colorido para diario y escuela.", 5, "kids", C.nina, 1],
  ["ninas", "Conjunto Deportivo Niña", "Conjunto de 2 piezas para jugar y hacer deporte.", 5.5, "kids", ["Rosado", "Gris", "Negro"], 0],
  ["ninas", "Jeans Niña Cintura Ajustable", "Cintura con elástico interno regulable, muy cómodos.", 5.5, "kids", ["Azul claro", "Azul oscuro", "Negro"], 0],
  ["ninas", "Pijama Niña Estampada", "Pijama de algodón suave, 2 piezas.", 4, "kids", ["Rosado", "Celeste", "Morado"], 0],
  ["ninas", "Falda Tutú de Colores", "Falda de tul con elástico. Perfecta para ballet y fiestas.", 3.5, "kids", ["Rosado", "Morado", "Celeste", "Negro"], 0],
  ["ninas", "Enterizo Short Niña", "Enterizo fresco y fácil de poner. Para el calor.", 4.5, "kids", ["Blanco", "Rosado", "Celeste"], 0],
  // ───── NIÑOS
  ["ninos", "Conjunto Short + Franela Niño", "Set fresco de verano en algodón, estampados divertidos.", 4.5, "kids", C.nino, 1],
  ["ninos", "Conjunto Jogger Niño", "Conjunto deportivo cómodo para jugar y para la escuela.", 6.5, "kids", ["Negro", "Gris", "Azul marino"], 0],
  ["ninos", "Jeans Niño Resistente", "Tela reforzada que aguanta el juego diario.", 5.5, "kids", ["Azul claro", "Azul oscuro", "Negro"], 0],
  ["ninos", "Pijama Niño Estampada", "Pijama de algodón, 2 piezas, suave y fresca.", 4, "kids", ["Azul", "Gris", "Verde"], 0],
  ["ninos", "Franela Estampada Niño", "Franela de algodón con diseños divertidos.", 2.5, "kids", C.nino, 0],
  ["ninos", "Cortaviento Niño", "Liviano, con capucha y repelente a la lluvia.", 6.5, "kids", ["Azul marino", "Negro", "Rojo"], 0],
  // ───── CALZADO
  ["calzado", "Zapatillas Urbanas Chunky Dama", "Suela gruesa tendencia, ultra cómodas para todo el día.", 11, "calD", ["Blanco", "Negro", "Beige", "Rosado"], 1],
  ["calzado", "Zapatillas Running Caballero", "Livianas, con amortiguación y malla transpirable.", 12, "calC", ["Negro", "Gris", "Blanco", "Azul"], 1],
  ["calzado", "Sandalias Tipo Clog de Goma Unisex", "Ligeras, antideslizantes y fáciles de lavar. Adultos y niños.", 4.5, "calU", ["Negro", "Blanco", "Rosado", "Azul", "Verde"], 1],
  ["calzado", "Chancletas Slides Unisex", "Suaves y cómodas para casa, playa y piscina.", 3, "calU", ["Negro", "Blanco", "Gris", "Azul"], 0],
  ["calzado", "Botas Casuales Caballero", "Botas resistentes con suela antideslizante.", 14, "calC", ["Negro", "Café"], 0],
  ["calzado", "Sandalias Plataforma Dama", "Plataforma cómoda que alarga la figura.", 7, "calD", ["Negro", "Beige", "Blanco"], 0],
  ["calzado", "Zapatos Escolares Niño", "Resistentes y cómodos para toda la jornada escolar.", 9, "calK", ["Negro"], 0],
  ["calzado", "Zapatillas con Luces LED Niños", "Se iluminan al caminar. ¡Les encantan!", 7, "calK", ["Negro", "Rosado", "Azul", "Blanco"], 1],
  ["calzado", "Zapatos Tacón Block Dama", "Tacón cuadrado estable y elegante, cómodo para largas horas.", 9, "calD", ["Negro", "Beige", "Vino"], 0],
  // ───── PERFUMES (sin tallas: presentación en la descripción)
  ["perfumes", "Perfume Árabe Caballero Oud Amaderado 100 ml", "Fragancia intensa y duradera con notas de oud y maderas.", 8, "none", [], 1],
  ["perfumes", "Perfume Árabe Dama Vainilla Dulce 100 ml", "Aroma dulce y envolvente de vainilla y frutas, de larga duración.", 8, "none", [], 1],
  ["perfumes", "Perfume Fresco Caballero Cítrico 100 ml", "Frescura cítrica ideal para el día a día y el calor.", 6, "none", [], 0],
  ["perfumes", "Perfume Floral Dama 100 ml", "Fragancia floral delicada y femenina.", 6, "none", [], 0],
  ["perfumes", "Body Splash Corporal Dama 250 ml", "Bruma corporal fresca y suave, aroma frutal.", 2.5, "none", [], 1],
  ["perfumes", "Set 3 Mini Perfumes de Regalo", "Tres mini fragancias en estuche, el regalo perfecto.", 6, "none", [], 0],
  ["perfumes", "Perfume Suave para Niños 50 ml", "Colonia suave y fresca pensada para niños.", 3.5, "none", [], 0],
  ["perfumes", "Perfume Unisex Ámbar y Almizcle 100 ml", "Fragancia cálida y sofisticada para ella y para él.", 9, "none", [], 0],
  // ───── MOTOS Y QUADS PARA NIÑOS
  ["motos", "Moto Eléctrica Infantil 6V 2 Ruedas", "Moto a batería con ruedas de apoyo, luces y sonido. Para niños de 2 a 5 años.", 55, "none", ["Rojo", "Azul", "Negro"], 1],
  ["motos", "Moto Eléctrica Niña Rosada 6V", "Moto eléctrica en tonos rosados con ruedas de apoyo. De 2 a 5 años.", 55, "none", ["Rosado", "Morado"], 1],
  ["motos", "Moto Eléctrica 12V con Luces y Música", "Más potencia y autonomía, con luces LED y reproductor. De 3 a 7 años.", 85, "none", ["Rojo", "Azul", "Negro", "Rosado"], 1],
  ["motos", "Quad Eléctrico 4 Ruedas 12V", "Cuatriciclo a batería estable y seguro, con marcha adelante y atrás. De 3 a 8 años.", 110, "none", ["Rojo", "Azul", "Negro", "Rosado"], 1],
  ["motos", "Quad Eléctrico 24V Potente", "Cuatriciclo eléctrico de mayor potencia para niños más grandes. De 6 a 12 años.", 190, "none", ["Rojo", "Negro", "Azul"], 0],
  ["motos", "Mini Moto a Gasolina 49cc 2 Ruedas", "Mini moto de 2 tiempos y arranque manual. Uso con supervisión de un adulto, desde 8 años.", 230, "none", ["Rojo", "Azul", "Negro"], 1],
  ["motos", "Quad a Gasolina 49cc 4 Ruedas", "Cuatriciclo infantil a gasolina, automático. Uso con supervisión de un adulto, desde 6 años.", 280, "none", ["Rojo", "Azul", "Negro"], 0],
  ["motos", "Quad a Gasolina 110cc Juvenil", "Cuatriciclo juvenil de 110cc con marcha atrás. Uso con supervisión de un adulto, desde 10 años.", 520, "none", ["Rojo", "Negro", "Azul"], 0],
  ["motos", "Scooter Eléctrico Plegable Niños", "Scooter eléctrico plegable y liviano, con luces. De 8 años en adelante.", 70, "none", ["Negro", "Rojo", "Azul"], 0],
];

const catalogRows = () =>
  RAW.map((r, i) => {
    const [cat, name, desc, cost, set, colors, hot] = r;
    return { id: "p" + (i + 1), cat, name, desc, cost, price: retail(cost, cat), sizeset: set, colors, hot: !!hot };
  });

const catalogProducts = () =>
  catalogRows().map((r) => ({
    id: r.id, cat: r.cat, name: r.name, desc: r.desc, price: r.price, images: [],
    sizeLabel: SIZESETS[r.sizeset].label, sizes: [...SIZESETS[r.sizeset].sizes], colors: [...r.colors],
    notePrompt: "", soldOut: false, active: true, hot: r.hot,
  }));

/* ───────────────────────── utilidades ───────────────────────── */
const rand = (n = 8) => crypto.randomBytes(n).toString("hex");
const store = () => getStore({ name: "vibemoda", consistency: "strong" });

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const jsonForScript = (o) =>
  JSON.stringify(o)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
const clip = (v, n) =>
  String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
const num = (v, min, max, d = 0) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : d;
};
const slugify = (s) =>
  String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "producto";
const money = (n) => (Math.round(n * 100) / 100).toFixed(2);
const toList = (v, maxLen, maxItems) => {
  const arr = Array.isArray(v) ? v : String(v ?? "").split(/[,\n]/);
  const out = [];
  for (const x of arr) {
    const t = clip(x, maxLen);
    if (t && !out.includes(t)) out.push(t);
    if (out.length >= maxItems) break;
  }
  return out;
};

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

/* ───────────────────────── configuración ───────────────────────── */
const PAYMENTS = [
  { id: "pm", label: "Pago Móvil", bs: true },
  { id: "zelle", label: "Zelle (USD)", bs: false },
  { id: "tr", label: "Transferencia Bancaria", bs: true },
];

const DEFAULTS = () => ({
  storeName: "VIBEMODA VE",
  slogan: "Moda, calzado, perfumes y motos para niños con envíos a toda Venezuela",
  seoTitle: "",
  seoDescription: "",
  siteUrl: "",
  banner: "🔥 ENVÍOS A TODO EL PAÍS POR MRW, ZOOM Y TEALCA",
  whatsapp: "",
  instagram: "",
  tasaModo: "manual",
  tasaManual: 0,
  shippingFee: 0,
  envios: ["MRW", "Zoom", "TEALCA", "Liberty Express", "Delivery Express (Local)"],
  pagos: {
    pm: "",
    zelle: "",
    tr: "",
  },
  products: catalogProducts(),
  updatedAt: new Date().toISOString(),
});

function ensureSlugs(products) {
  const used = new Set();
  for (const p of products) {
    let base = slugify(p.slug || p.name);
    let s = base, i = 2;
    while (used.has(s)) s = `${base}-${i++}`;
    used.add(s);
    p.slug = s;
  }
  return products;
}

async function loadConfig(s) {
  const c = await s.get("config", { type: "json" });
  const cfg = c ? { ...DEFAULTS(), ...c } : DEFAULTS();
  cfg.pagos = { ...DEFAULTS().pagos, ...(c?.pagos || {}) };
  ensureSlugs(cfg.products);
  return cfg;
}

function cleanConfig(input) {
  const d = DEFAULTS();
  const wa = String(input.whatsapp ?? "").replace(/\D/g, "");
  const waNorm = wa.startsWith("0") ? "58" + wa.slice(1) : wa;
  const site = String(input.siteUrl ?? "").trim().replace(/\/+$/, "");
  const usedIds = new Set();
  const products = [];
  for (const p of Array.isArray(input.products) ? input.products.slice(0, 100) : []) {
    const name = clip(p?.name, 150);
    if (!name) continue;
    let id = /^[a-z0-9_-]{1,24}$/.test(p.id || "") ? p.id : "p" + rand(4);
    while (usedIds.has(id)) id = "p" + rand(4);
    usedIds.add(id);
    products.push({
      id,
      slug: clip(p.slug, 60),
      cat: CATS.some((c) => c.id === p.cat) ? p.cat : "dama",
      hot: !!p.hot,
      sizeLabel: clip(p.sizeLabel, 20) || "Talla",
      name,
      desc: clip(p.desc, 400),
      price: Math.round(num(p.price, 0, 100000) * 100) / 100,
      images: (Array.isArray(p.images) ? p.images : []).filter((u) => /^\/img\/[a-f0-9]{16}$/.test(u)).slice(0, 4),
      sizes: toList(p.sizes, 20, 12),
      colors: toList(p.colors, 24, 16),
      notePrompt: clip(p.notePrompt, 120),
      soldOut: !!p.soldOut,
      active: p.active !== false,
    });
  }
  ensureSlugs(products);
  const envios = toList(input.envios, 50, 12);
  return {
    storeName: clip(input.storeName, 80) || d.storeName,
    slogan: clip(input.slogan, 160),
    seoTitle: clip(input.seoTitle, 70),
    seoDescription: clip(input.seoDescription, 170),
    siteUrl: /^https?:\/\/[^\s"'<>]+$/.test(site) ? site : "",
    banner: clip(input.banner, 200),
    whatsapp: waNorm.length >= 10 && waNorm.length <= 15 ? waNorm : "",
    instagram: clip(input.instagram, 60).replace(/^.*instagram\.com\//i, "").replace(/[@/?\s].*$/, ""),
    tasaModo: input.tasaModo === "auto" ? "auto" : "manual",
    tasaManual: Math.round(num(input.tasaManual, 0, 1e6) * 100) / 100,
    shippingFee: Math.round(num(input.shippingFee, 0, 100000) * 100) / 100,
    envios: envios.length ? envios : d.envios,
    pagos: {
      pm: clip(input.pagos?.pm, 600),
      zelle: clip(input.pagos?.zelle, 600),
      tr: clip(input.pagos?.tr, 600),
    },
    products,
    updatedAt: new Date().toISOString(),
  };
}

/* Tasa BCV: manual o automática (con respaldo a la manual) */
let rateCache = { t: 0, v: 0 };
async function getRate(cfg) {
  if (cfg.tasaModo === "auto") {
    if (rateCache.v && Date.now() - rateCache.t < 30 * 60e3) return rateCache.v;
    try {
      const r = await fetch("https://ve.dolarapi.com/v1/dolares/oficial", { signal: AbortSignal.timeout(3000) });
      const j = await r.json();
      const v = Number(j.promedio ?? j.venta);
      if (v > 0) { rateCache = { t: Date.now(), v }; return v; }
    } catch { /* usa respaldo */ }
    if (rateCache.v) return rateCache.v;
  }
  return cfg.tasaManual || 0;
}

/* ───────────────────────── autenticación admin ───────────────────────── */
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString("hex");

async function getAuth(s) {
  let a = await s.get("auth", { type: "json" });
  if (!a) {
    const initial = String(process.env.ADMIN_PASSWORD || "");
    if (initial.length < 12) {
      const error = new Error("Configura ADMIN_PASSWORD en las variables de entorno de Netlify (mínimo 12 caracteres) antes de iniciar el panel.");
      error.code = "ADMIN_PASSWORD_REQUIRED";
      throw error;
    }
    const salt = rand(16);
    a = { salt, hash: hashPw(initial, salt), secret: rand(32), isDefault: false };
    await s.setJSON("auth", a);
  }
  return a;
}
const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const signToken = (secret, exp) => `${exp}.${crypto.createHmac("sha256", secret).update(String(exp)).digest("hex")}`;
async function isAdmin(req, s) {
  const h = req.headers.get("authorization") || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [exp] = t.split(".");
  if (!exp || Number(exp) < Date.now()) return false;
  const a = await getAuth(s);
  return safeEq(t, signToken(a.secret, exp));
}

const hits = new Map(); // limitador simple en memoria
function limited(key, max, windowMs) {
  const now = Date.now();
  const e = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (e.length >= max) { hits.set(key, e); return true; }
  e.push(now); hits.set(key, e);
  if (hits.size > 5000) hits.clear();
  return false;
}
const clientIp = (req, ctx) => ctx?.ip || req.headers.get("x-nf-client-connection-ip") || "0";

/* ───────────────────────── validaciones de pedido ───────────────────────── */
const normTel = (v) => {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "58" + d.slice(1);
  else if (/^4\d{9}$/.test(d)) d = "58" + d;
  return /^58\d{10}$/.test(d) ? d : null;
};
const normCedula = (v) => {
  const m = String(v ?? "").toUpperCase().replace(/[\s.]/g, "").match(/^([VEJGP])-?(\d{5,10})$/);
  return m ? `${m[1]}-${m[2]}` : null;
};

async function createOrder(req, ctx) {
  const ip = clientIp(req, ctx);
  if (limited("order:" + ip, 6, 10 * 60e3)) return json({ error: "Demasiados intentos. Espera unos minutos." }, 429);
  const raw = await req.text();
  if (raw.length > 20000) return json({ error: "Solicitud demasiado grande." }, 413);
  let b;
  try { b = JSON.parse(raw); } catch { return json({ error: "Solicitud inválida." }, 400); }
  if (b.hp) return json({ ok: true, id: "00000" }); // honeypot anti-bots

  const s = store();
  const cfg = await loadConfig(s);
  const errors = [];

  const lines = [];
  for (const it of Array.isArray(b.items) ? b.items.slice(0, 20) : []) {
    const p = cfg.products.find((x) => x.id === it?.id && x.active);
    if (!p) { errors.push("Un producto de tu carrito ya no está disponible."); continue; }
    if (p.soldOut) { errors.push(`«${p.name}» está agotado.`); continue; }
    const qty = Math.round(num(it.qty, 1, 20, 1));
    const size = clip(it.size, 20), color = clip(it.color, 24), note = clip(it.note, 160);
    if (p.sizes.length && !p.sizes.includes(size)) errors.push(`Elige ${p.sizeLabel ? "la " + p.sizeLabel.toLowerCase() : "la talla"} de «${p.name}».`);
    if (p.colors.length && !p.colors.includes(color)) errors.push(`Elige el color de «${p.name}».`);
    if (p.notePrompt && note.length < 2) errors.push(`Completa el detalle de «${p.name}».`);
    lines.push({ id: p.id, name: p.name, price: p.price, qty, size, color, note });
  }
  if (!lines.length) errors.push("Tu carrito está vacío.");

  const nombre = clip(b.cliente?.nombre, 120);
  if (nombre.length < 3) errors.push("Escribe tu nombre y apellido.");
  const cedula = normCedula(b.cliente?.cedula);
  if (!cedula) errors.push("Cédula inválida (ej: V-12345678).");
  const tel = normTel(b.cliente?.tel);
  if (!tel) errors.push("Teléfono inválido (ej: 0414-1234567).");

  const empresa = clip(b.envio?.empresa, 50);
  if (!cfg.envios.includes(empresa)) errors.push("Elige una empresa de envío.");
  const direccion = clip(b.envio?.direccion, 300);
  if (direccion.length < 5) errors.push("Escribe la ciudad y agencia o dirección exacta.");

  const metodo = PAYMENTS.find((m) => m.id === b.pago?.metodo && cfg.pagos[m.id]);
  if (!metodo) errors.push("Elige un método de pago.");
  const ref = clip(b.pago?.referencia, 40);
  if (metodo) {
    const okRef = metodo.id === "zelle" ? /^[A-Za-z0-9 \-]{4,40}$/.test(ref) : /^\d{4,20}$/.test(ref);
    if (!okRef) errors.push(metodo.id === "zelle" ? "Escribe el nombre del titular o código de confirmación de Zelle." : "La referencia debe tener entre 4 y 20 dígitos.");
  }
  if (errors.length) return json({ error: errors[0], errors }, 400);

  const subtotal = Math.round(lines.reduce((t, l) => t + l.price * l.qty, 0) * 100) / 100;
  const shipping = Math.round(num(cfg.shippingFee, 0, 100000) * 100) / 100;
  const total = Math.round((subtotal + shipping) * 100) / 100;
  const tasa = await getRate(cfg);
  const totalBs = metodo.bs && tasa > 0 ? Math.round(total * tasa * 100) / 100 : 0;

  const refKey = `refs/${metodo.id}-${ref.toLowerCase().replace(/\s+/g, "")}`;
  const dupOf = await s.get(refKey);

  const cur = Number((await s.get("counter")) || 0) + 1;
  await s.set("counter", String(cur));
  const id = String(cur).padStart(5, "0");

  const order = {
    id, ts: new Date().toISOString(), status: "pendiente", items: lines, subtotal, total, tasa: totalBs ? tasa : 0, totalBs,
    cliente: { nombre, cedula, tel },
    envio: { empresa, direccion, costo: shipping },
    pago: { metodo: metodo.label, metodoId: metodo.id, referencia: ref },
    dupRef: dupOf ? String(dupOf) : "",
  };
  await s.setJSON(`orders/${id}`, order);
  if (!dupOf) await s.set(refKey, id);
  return json({ ok: true, order });
}

/* ───────────────────────── imágenes ───────────────────────── */
const sniffImage = (buf) => {
  const u = new Uint8Array(buf.slice(0, 12));
  if (u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) return "image/jpeg";
  if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4e && u[3] === 0x47) return "image/png";
  if (u[0] === 0x52 && u[1] === 0x49 && u[2] === 0x46 && u[3] === 0x46 && u[8] === 0x57 && u[9] === 0x45 && u[10] === 0x42 && u[11] === 0x50) return "image/webp";
  return null;
};

async function uploadImage(req, s) {
  const buf = await req.arrayBuffer();
  if (!buf.byteLength) return json({ error: "Archivo vacío." }, 400);
  if (buf.byteLength > 2.5 * 1024 * 1024) return json({ error: "La imagen es muy pesada (máx. 2.5 MB)." }, 413);
  const type = sniffImage(buf);
  if (!type) return json({ error: "Formato no válido. Usa JPG, PNG o WebP." }, 415);
  const id = rand(8);
  await s.set(`img/${id}`, buf, { metadata: { contentType: type, createdAt: Date.now() } });
  return json({ ok: true, url: `/img/${id}` });
}

async function serveImage(pathname) {
  const m = pathname.match(/^\/img\/([a-f0-9]{16})$/);
  if (!m) return new Response("No encontrada", { status: 404 });
  const r = await store().getWithMetadata(`img/${m[1]}`, { type: "arrayBuffer" });
  if (!r) return new Response("No encontrada", { status: 404 });
  return new Response(r.data, {
    headers: {
      "content-type": r.metadata?.contentType || "image/jpeg",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}

/* Borra imágenes huérfanas (no usadas por ningún producto y de más de 1 hora) */
async function cleanupImages(s, cfg) {
  try {
    const used = new Set(cfg.products.flatMap((p) => p.images));
    const { blobs } = await s.list({ prefix: "img/" });
    let n = 0;
    for (const b of blobs) {
      if (n >= 50) break;
      if (used.has("/" + b.key)) continue;
      const meta = await s.getMetadata(b.key);
      if (Date.now() - Number(meta?.metadata?.createdAt || 0) > 3600e3) { await s.delete(b.key); n++; }
    }
  } catch (e) { console.error("cleanup", e); }
}

/* ───────────────────────── API ───────────────────────── */
async function api(req, url, ctx) {
  const path = url.pathname.replace(/\/+$/, "");
  const m = req.method;
  const s = store();

  if (path === "/api/order" && m === "POST") return createOrder(req, ctx);

  if (path === "/api/login" && m === "POST") {
    const ip = clientIp(req, ctx);
    if (limited("login:" + ip, 8, 15 * 60e3)) return json({ error: "Demasiados intentos. Intenta en 15 minutos." }, 429);
    let b; try { b = await req.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
    let a;
    try { a = await getAuth(s); }
    catch (e) {
      if (e?.code === "ADMIN_PASSWORD_REQUIRED") return json({ error: e.message }, 503);
      throw e;
    }
    if (!safeEq(hashPw(String(b.password ?? "").slice(0, 200), a.salt), a.hash)) return json({ error: "Clave incorrecta." }, 401);
    const exp = Date.now() + 12 * 3600e3;
    return json({ ok: true, token: signToken(a.secret, exp), exp });
  }

  if (!path.startsWith("/api/admin/")) return json({ error: "No encontrado." }, 404);
  if (!(await isAdmin(req, s))) return json({ error: "Sesión expirada." }, 401);

  if (path === "/api/admin/config" && m === "GET") {
    const [cfg, a] = await Promise.all([loadConfig(s), getAuth(s)]);
    return json({ config: cfg, defaultPass: !!a.isDefault, rate: await getRate(cfg) });
  }
  if (path === "/api/admin/config" && m === "PUT") {
    let b; try { b = await req.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
    const cfg = cleanConfig(b);
    await s.setJSON("config", cfg);
    const job = cleanupImages(s, cfg);
    if (ctx?.waitUntil) ctx.waitUntil(job);
    return json({ ok: true, config: cfg });
  }
  if (path === "/api/admin/upload" && m === "POST") return uploadImage(req, s);

  if (path === "/api/admin/password" && m === "POST") {
    let b; try { b = await req.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
    const a = await getAuth(s);
    if (!safeEq(hashPw(String(b.current ?? ""), a.salt), a.hash)) return json({ error: "La clave actual no es correcta." }, 400);
    const next = String(b.next ?? "");
    if (next.length < 12 || next.length > 100) return json({ error: "La nueva clave debe tener mínimo 12 caracteres." }, 400);
    const salt = rand(16);
    const na = { salt, hash: hashPw(next, salt), secret: rand(32), isDefault: false };
    await s.setJSON("auth", na);
    const exp = Date.now() + 12 * 3600e3;
    return json({ ok: true, token: signToken(na.secret, exp), exp });
  }

  if (path === "/api/admin/orders" && m === "GET") {
    const { blobs } = await s.list({ prefix: "orders/" });
    const keys = blobs.map((b) => b.key).sort().reverse().slice(0, 200);
    const orders = (await Promise.all(keys.map((k) => s.get(k, { type: "json" })))).filter(Boolean);
    return json({ orders });
  }
  const om = path.match(/^\/api\/admin\/orders\/(\d{5})$/);
  if (om && m === "PATCH") {
    let b; try { b = await req.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
    if (b.status !== undefined && !["pendiente", "verificado", "enviado", "cancelado"].includes(b.status)) return json({ error: "Estado inválido." }, 400);
    const o = await s.get(`orders/${om[1]}`, { type: "json" });
    if (!o) return json({ error: "Pedido no encontrado." }, 404);
    if (b.status !== undefined && b.status !== o.status) {
      o.history = [...(Array.isArray(o.history) ? o.history : []), { status: b.status, ts: new Date().toISOString() }].slice(-20);
      o.status = b.status;
    }
    if (b.adminNote !== undefined) o.adminNote = clip(b.adminNote, 500);
    if (b.guia !== undefined) o.guia = clip(b.guia, 60);
    o.updatedAt = new Date().toISOString();
    await s.setJSON(`orders/${om[1]}`, o);
    return json({ ok: true, order: o });
  }
  if (om && m === "DELETE") {
    const o = await s.get(`orders/${om[1]}`, { type: "json" });
    if (!o) return json({ error: "Pedido no encontrado." }, 404);
    await s.delete(`orders/${om[1]}`);
    if (o.pago?.metodoId && o.pago?.referencia) {
      const refKey = `refs/${o.pago.metodoId}-${String(o.pago.referencia).toLowerCase().replace(/\s+/g, "")}`;
      if (String(await s.get(refKey)) === o.id) await s.delete(refKey);
    }
    return json({ ok: true });
  }
  return json({ error: "No encontrado." }, 404);
}

/* ───────────────────────── SEO: páginas ───────────────────────── */
let tplCache = { t: 0, html: "" };
async function template(origin) {
  if (tplCache.html && Date.now() - tplCache.t < 60e3) return tplCache.html;
  const r = await fetch(origin + "/_tpl.html");
  if (!r.ok) throw new Error("template " + r.status);
  tplCache = { t: Date.now(), html: await r.text() };
  return tplCache.html;
}

const catEmoji = (id) => CATS.find((c) => c.id === id)?.emoji || "🛍️";

function cardHtml(p, storeName) {
  const img = p.images[0]
    ? `<img src="${esc(p.images[0])}" alt="${esc(p.name)} - ${esc(storeName)}" width="400" height="500" loading="lazy" decoding="async">`
    : `<span class="ph" aria-hidden="true">${catEmoji(p.cat)}</span>`;
  return `<article class="card${p.soldOut ? " sold" : ""}" data-id="${esc(p.id)}">
  <button type="button" class="card-img" data-open="${esc(p.id)}" aria-label="Ver ${esc(p.name)}">${img}${p.soldOut ? '<span class="tag">Agotado</span>' : p.hot ? '<span class="tag hot">🔥 Tendencia</span>' : ""}</button>
  <div class="card-body">
    <h3 class="card-title"><a href="/p/${esc(p.slug)}" data-open="${esc(p.id)}">${esc(p.name)}</a></h3>
    <p class="card-desc">${esc(p.desc)}</p>
    <div class="card-foot"><span class="price">$${money(p.price)}</span>${p.soldOut ? "" : `<button type="button" class="btn-add" data-add="${esc(p.id)}">Agregar</button>`}</div>
  </div>
</article>`;
}

async function page(req, url) {
  const s = store();
  const cfg = await loadConfig(s);
  const base = cfg.siteUrl || url.origin;
  const abs = (u) => (u.startsWith("http") ? u : base + u);
  const active = cfg.products.filter((p) => p.active);

  let product = null, status = 200;
  const pm = url.pathname.match(/^\/p\/([^/]+)\/?$/);
  if (pm) {
    let slug = pm[1];
    try { slug = decodeURIComponent(slug); } catch { /* ignora */ }
    product = active.find((p) => p.slug === slug) || null;
    if (!product) status = 404;
  } else if (url.pathname !== "/") status = 404;

  const rate = await getRate(cfg);
  const name = cfg.storeName;
  const homeDesc = cfg.seoDescription ||
    `${name}: ropa de dama, caballero y niños, calzado, perfumes y motos eléctricas y a gasolina para niños. Paga con Pago Móvil, Zelle o transferencia y recibe por MRW, Zoom o TEALCA en toda Venezuela.`;
  const homeTitle = cfg.seoTitle || `${name} | ${cfg.slogan ? cfg.slogan.slice(0, 50) : "Tienda online en Venezuela"}`;

  const title = product ? `${product.name} | ${name}` : homeTitle;
  const desc = clip(product ? `${product.name} a $${money(product.price)}. ${product.desc} Compra en ${name} con envío a toda Venezuela.` : homeDesc, 200);
  const canonical = product ? `${base}/p/${product.slug}` : status === 404 ? "" : base + "/";
  const ogImg = (product?.images[0] || active.find((p) => p.images[0])?.images[0]) || "";

  const storeLd = {
    "@type": "Store", "@id": base + "/#store", name, url: base + "/", description: homeDesc,
    areaServed: { "@type": "Country", name: "Venezuela" }, priceRange: "$",
    ...(ogImg && { image: abs(ogImg) }),
    ...(cfg.instagram && { sameAs: [`https://www.instagram.com/${cfg.instagram}`] }),
    ...(cfg.whatsapp && { telephone: "+" + cfg.whatsapp }),
  };
  const productLd = (p) => ({
    "@type": "Product", name: p.name, description: p.desc || p.name, sku: p.id, category: CATS.find((c) => c.id === p.cat)?.label,
    ...(p.images.length && { image: p.images.map(abs) }),
    brand: { "@type": "Brand", name },
    offers: {
      "@type": "Offer", url: `${base}/p/${p.slug}`, priceCurrency: "USD", price: money(p.price),
      availability: p.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition", seller: { "@id": base + "/#store" },
    },
  });
  const graph = product
    ? [storeLd, { ...productLd(product), "@context": undefined }, {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name, item: base + "/" },
          { "@type": "ListItem", position: 2, name: product.name, item: `${base}/p/${product.slug}` },
        ],
      }]
    : [storeLd, { "@type": "WebSite", "@id": base + "/#web", url: base + "/", name, inLanguage: "es-VE" }, {
        "@type": "ItemList", name: "Catálogo",
        itemListElement: active.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${base}/p/${p.slug}`, name: p.name })),
      }, ...active.map(productLd)];
  const ld = { "@context": "https://schema.org", "@graph": graph.map((g) => { const c = { ...g }; delete c["@context"]; return c; }) };

  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    status === 404 ? `<meta name="robots" content="noindex, follow">` : `<meta name="robots" content="index, follow, max-image-preview:large">`,
    canonical && `<link rel="canonical" href="${esc(canonical)}">`,
    canonical && `<link rel="alternate" hreflang="es-VE" href="${esc(canonical)}">`,
    `<meta property="og:type" content="${product ? "product" : "website"}">`,
    `<meta property="og:site_name" content="${esc(name)}">`,
    `<meta property="og:locale" content="es_VE">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    canonical && `<meta property="og:url" content="${esc(canonical)}">`,
    ogImg && `<meta property="og:image" content="${esc(abs(ogImg))}">`,
    product && `<meta property="product:price:amount" content="${money(product.price)}">`,
    product && `<meta property="product:price:currency" content="USD">`,
    `<meta name="twitter:card" content="${ogImg ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    ogImg && `<meta name="twitter:image" content="${esc(abs(ogImg))}">`,
    `<script type="application/ld+json">${jsonForScript(ld)}</script>`,
  ].filter(Boolean).join("\n");

  const pub = {
    store: { name, slogan: cfg.slogan, whatsapp: cfg.whatsapp },
    envios: cfg.envios,
    shippingFee: cfg.shippingFee || 0,
    pagos: PAYMENTS.filter((m) => cfg.pagos[m.id]).map((m) => ({ id: m.id, label: m.label, bs: m.bs, text: cfg.pagos[m.id] })),
    tasa: rate,
    cats: CATS,
    openSlug: product?.slug || null,
    products: active.map((p) => ({
      id: p.id, slug: p.slug, name: p.name, desc: p.desc, price: p.price, images: p.images,
      sizes: p.sizes, colors: p.colors, sizeLabel: p.sizeLabel, cat: p.cat, hot: p.hot, notePrompt: p.notePrompt, soldOut: p.soldOut,
    })),
  };

  const tpl = await template(url.origin);
  const rep = {
    "%%HEAD%%": head,
    "%%H1%%": esc(product ? product.name : name),
    "%%SLOGAN%%": esc(product ? `${product.desc ? product.desc + " · " : ""}$${money(product.price)} en ${name}` : cfg.slogan),
    "%%BANNER%%": cfg.banner ? `<div class="promo" role="note">${esc(cfg.banner)}</div>` : "",
    "%%PRODUCTS%%": active.length
      ? CATS.map((c) => {
          const items = active.filter((p) => p.cat === c.id);
          return items.length
            ? `<section class="cat" data-cat="${c.id}" id="${c.id}"><h2 class="sec">${c.emoji} ${esc(c.label)}</h2><div class="grid">\n${items.map((p) => cardHtml(p, name)).join("\n")}\n</div></section>`
            : "";
        }).join("\n")
      : `<p class="empty">Pronto tendremos productos disponibles.</p>`,
    "%%DATA%%": `window.__DATA__=${jsonForScript(pub)};`,
    "%%NAME%%": esc(name),
  };
  let html = tpl;
  for (const [k, v] of Object.entries(rep)) html = html.split(k).join(v);

  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
      "netlify-cdn-cache-control": "public, s-maxage=30, stale-while-revalidate=300",
    },
  });
}

async function robots(url) {
  const cfg = await loadConfig(store());
  const base = cfg.siteUrl || url.origin;
  return new Response(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /admin.html\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

async function sitemap(url) {
  const cfg = await loadConfig(store());
  const base = cfg.siteUrl || url.origin;
  const last = (cfg.updatedAt || new Date().toISOString()).slice(0, 10);
  const urls = [`<url><loc>${esc(base)}/</loc><lastmod>${last}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`];
  for (const p of cfg.products.filter((x) => x.active)) {
    const imgs = p.images.map((i) => `<image:image><image:loc>${esc(base + i)}</image:loc><image:title>${esc(p.name)}</image:title></image:image>`).join("");
    urls.push(`<url><loc>${esc(base)}/p/${esc(p.slug)}</loc><lastmod>${last}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>${imgs}</url>`);
  }
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>\n`,
    { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } },
  );
}

/* ───────────────────────── entrada ───────────────────────── */
export default async (req, context) => {
  const url = new URL(req.url);
  const p = url.pathname;
  try {
    if (p === "/robots.txt") return await robots(url);
    if (p === "/sitemap.xml") return await sitemap(url);
    if (p.startsWith("/img/")) return await serveImage(p);
    if (p.startsWith("/api/")) return await api(req, url, context);
    return await page(req, url);
  } catch (e) {
    console.error(e);
    return p.startsWith("/api/") ? json({ error: "Error del servidor. Intenta de nuevo." }, 500) : new Response("Error del servidor", { status: 500 });
  }
};
