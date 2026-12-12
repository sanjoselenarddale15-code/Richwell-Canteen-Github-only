(function () {
  "use strict";

  const LIMITS = { student: 30, guest: 10 };
  const PREFIX = "richwellCanteen.db.";
  const SESSION_KEY = PREFIX + "staffSession";

  const DEFAULT_MENU = [
    { id: "egg-rice",       name: "Egg & Rice",        category: "meals",         price: 45, stock: 30, image: "egg-rice.jpg" },
    { id: "siomai-rice",    name: "Siomai Rice",       category: "meals",         price: 50, stock: 30, image: "siomai-rice.jpg" },
    { id: "skyflakes",      name: "Skyflakes",         category: "biscuits",      price: 8,  stock: 50, image: "skyflakes.jpg" },
    { id: "fita",           name: "Fita",              category: "biscuits",      price: 8,  stock: 50, image: "fita.jpg" },
    { id: "pepsi",          name: "Pepsi",             category: "drinks",        price: 25, stock: 40, image: "pepsi.jpg" },
    { id: "mountain-dew",   name: "Mountain Dew",      category: "drinks",        price: 25, stock: 40, image: "mountain-dew.jpg" },
    { id: "bottled-water",  name: "Bottled Water",     category: "drinks",        price: 15, stock: 60, image: "bottled-water.jpg" },
    { id: "chippy",         name: "Chippy",            category: "chips",         price: 10, stock: 50, image: "chippy.jpg" },
    { id: "chicharon",      name: "Chicharon",         category: "chips",         price: 15, stock: 40, image: "chicharon.jpg" },
    { id: "ice-cream-cups", name: "Ice Cream Cup",     category: "ice-cream",     price: 15, stock: 30, image: "ice-cream-cups.jpg" },
    { id: "popsicles",      name: "Popsicle",          category: "ice-cream",     price: 10, stock: 30, image: "popsicles.jpg" },
    { id: "notebook",       name: "Notebook",          category: "school-supply", price: 25, stock: 30, image: "notebook.jpg" },
    { id: "ballpen",        name: "Ballpen",           category: "school-supply", price: 10, stock: 50, image: "ballpen.jpg" },
    { id: "pandesal",       name: "Pandesal (3 pcs)",  category: "bread",         price: 10, stock: 40, image: "pandesal.jpg" },
    { id: "ensaymada",      name: "Ensaymada",         category: "bread",         price: 20, stock: 30, image: "ensaymada.jpg" }
  ].map(m => Object.assign({ description: "", emoji: "", available: true }, m));

  const DEFAULT_STUDENTS = Array.isArray(window.RICHWELL_STUDENTS) ? window.RICHWELL_STUDENTS : [];
  const sameId = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

  const read = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(PREFIX + k)); return v == null ? fb : v; } catch { return fb; } };
  const write = (k, v) => { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch {} };
  const clone = x => JSON.parse(JSON.stringify(x));

  function getMenu()      { let m = read("menu", null);      if (!Array.isArray(m)) { m = clone(DEFAULT_MENU); write("menu", m); } return m; }
  function getStudents()  {
    let s = read("students", null);
    if (!Array.isArray(s)) { s = clone(DEFAULT_STUDENTS); write("students", s); return s; }
    let added = false;
    DEFAULT_STUDENTS.forEach(d => { if (!s.some(x => sameId(x.studentId, d.studentId))) { s.push(clone(d)); added = true; } });
    if (added) write("students", s);
    return s;
  }
  function getInventory() {
    let inv = read("inventory", null);
    if (!inv || typeof inv !== "object") { inv = {}; getMenu().forEach(m => { inv[m.id] = m.stock; }); write("inventory", inv); }
    getMenu().forEach(m => { if (!(m.id in inv)) inv[m.id] = 0; });
    return inv;
  }
  const getOrders = () => { const o = read("orders", []); return Array.isArray(o) ? o : []; };

  const reply = (status, data) => ({ ok: status >= 200 && status < 300, status, data: data || {} });
  const err = (status, error, code) => reply(status, code ? { error, code } : { error });
  const WN = "rcSession:";
  function sessRead() {
    for (const st of ["localStorage", "sessionStorage"]) {
      try { const v = window[st].getItem(SESSION_KEY); if (v) return JSON.parse(v); } catch {}
    }
    try { if ((window.name || "").indexOf(WN) === 0) return JSON.parse(window.name.slice(WN.length)); } catch {}
    return null;
  }
  const sessionUser = () => {
    const s = sessRead();
    if (!s || Date.now() > s.until) return null;
    return s.user;
  };
  const isEnrolled = s => !!s && String(s.enrollmentStatus || "").trim().toLowerCase() === "enrolled";

  function returnStock(order) {
    if (order.stockReturned) return;
    const inv = getInventory();
    (order.items || []).forEach(it => { inv[it.id] = (Number(inv[it.id]) || 0) + Number(it.qty); });
    write("inventory", inv);
    order.stockReturned = true;
  }
  function takeStock(order) {
    const inv = getInventory();
    (order.items || []).forEach(it => { inv[it.id] = Math.max(0, (Number(inv[it.id]) || 0) - Number(it.qty)); });
    write("inventory", inv);
    order.stockReturned = false;
  }

  function sweepExpired() {
    const orders = getOrders();
    let changed = false;
    const now = Date.now();
    orders.forEach(o => {
      if (o.status !== "awaiting-payment") return;
      const mins = o.studentId === "guest" ? LIMITS.guest : LIMITS.student;
      if (now > new Date(o.unpaidSince || o.createdAt).getTime() + mins * 60e3) {
        o.status = "cancelled"; returnStock(o); changed = true;
      }
    });
    if (changed) write("orders", orders);
    return orders;
  }

  const requireStaff = (managerOnly) => {
    const u = sessionUser();
    if (!u) return err(401, "Please sign in.");
    if (managerOnly && u.role !== "manager") return err(403, "Manager access only.");
    return null;
  };

  function handle(method, path, body) {
    method = (method || "GET").toUpperCase();
    body = body || {};
    let m;

    if (path === "verify-student" && method === "POST") {
      const id = String(body.studentId || "").trim();
      const s = getStudents().find(x => sameId(x.studentId, id));
      if (!s) return reply(200, { status: "not-found" });
      if (!isEnrolled(s)) return reply(200, { status: "not-enrolled", student: s });
      return reply(200, { status: "ok", student: s });
    }

    if (path === "menu" && method === "GET") {
      const inv = getInventory();
      return reply(200, { items: getMenu().filter(i => !i.deleted).map(i => Object.assign({}, i, { stock: Number(inv[i.id]) || 0 })) });
    }

    if (path === "orders" && method === "POST") {
      const guest = body.guest === true || body.studentId === "guest";
      if (!guest) {
        const s = getStudents().find(x => sameId(x.studentId, body.studentId));
        if (!s) return err(400, "Student ID not found in the school records.", "not-found");
        if (!isEnrolled(s)) return err(400, "This Student ID is not currently enrolled.", "not-enrolled");
      }
      const menu = getMenu(), inv = getInventory();
      const items = [];
      let total = 0;
      for (const line of (Array.isArray(body.items) ? body.items : [])) {
        const p = menu.find(x => String(x.id) === String(line.id));
        const qty = Math.floor(Number(line.qty));
        if (!p || p.deleted || p.available === false || !(qty > 0)) return err(400, "An item in your cart is no longer available.", "unavailable");
        if ((Number(inv[p.id]) || 0) < qty) return err(409, `Not enough stock for ${p.name}.`, "stock");
        items.push({ id: p.id, name: p.name, price: Number(p.price), qty });
        total += Number(p.price) * qty;
      }
      if (!items.length) return err(400, "Your cart is empty.");
      const seq = (Number(read("orderSeq", 0)) || 0) + 1;
      write("orderSeq", seq);
      const nowIso = new Date().toISOString();
      const order = {
        id: String(seq), studentId: guest ? "guest" : String(body.studentId),
        name: guest ? String(body.name || "Guest") : (getStudents().find(x => sameId(x.studentId, body.studentId)) || {}).name || String(body.name || ""),
        orderType: body.orderType === "dine-in" ? "dine-in" : "take-out",
        payment: String(body.payment || ""), notes: String(body.notes || "").slice(0, 300),
        items, total, status: "awaiting-payment", rush: false,
        createdAt: nowIso, date: nowIso, unpaidSince: nowIso, stockReturned: false
      };
      takeStock(order);
      const orders = getOrders(); orders.push(order); write("orders", orders);
      return reply(201, { order });
    }

    if (path === "display" && method === "GET") {
      const orders = sweepExpired();
      const ids = st => orders.filter(o => o.status === st).map(o => o.id);
      return reply(200, { ready: ids("ready"), preparing: ids("preparing") });
    }

    if (!path.startsWith("staff/")) return err(404, "Not found.");
    let denied = requireStaff(false);
    if (denied) return denied;

    if (path === "staff/orders" && method === "GET") return reply(200, { orders: sweepExpired(), limits: LIMITS, now: Date.now() });

    if (path === "staff/dispatch" && method === "GET") {
      const orders = sweepExpired();
      const preparing = orders.filter(o => o.status === "preparing")
        .sort((a, b) => (b.rush ? 1 : 0) - (a.rush ? 1 : 0) || new Date(a.paidAt || a.createdAt) - new Date(b.paidAt || b.createdAt));
      return reply(200, { preparing, counts: { rush: preparing.filter(o => o.rush).length, awaitingPayment: orders.filter(o => o.status === "awaiting-payment").length } });
    }

    if ((m = path.match(/^staff\/orders\/([^/]+)\/(status|rush|resolve)$/)) && method === "POST") {
      const id = decodeURIComponent(m[1]), kind = m[2];
      const orders = sweepExpired();
      const o = orders.find(x => String(x.id) === id);
      if (!o) return err(404, "Order not found.");
      if (kind === "status") {
        const st = String(body.status || "");
        if (!["awaiting-payment", "preparing", "ready", "completed", "cancelled", "denied", "no-show"].includes(st)) return err(400, "Invalid status.");
        if (["denied", "cancelled", "no-show"].includes(st)) returnStock(o);
        if (st === "preparing" && !o.paidAt) o.paidAt = new Date().toISOString();
        o.status = st;
      } else if (kind === "rush") {
        o.rush = body.rush === true;
      } else {
        denied = requireStaff(true); if (denied) return denied;
        if (o.status !== "no-show") return err(400, "Only no-show orders can be resolved.");
        if (body.action === "refund") o.status = "refunded";
        else if (body.action === "reorder") { takeStock(o); o.status = "preparing"; }
        else return err(400, "Invalid action.");
      }
      write("orders", orders);
      return reply(200, { order: o });
    }

    if (path === "staff/menu" && method === "GET") return reply(200, { items: getMenu() });
    if (path === "staff/menu" && method === "PUT") {
      denied = requireStaff(true); if (denied) return denied;
      if (!Array.isArray(body.items)) return err(400, "Invalid menu.");
      const items = body.items.map(i => Object.assign({}, i, { price: Number(i.price) || 0 }));
      write("menu", items);
      const inv = getInventory();
      items.forEach(i => { if (!(i.id in inv)) inv[i.id] = Number(i.stock) || 0; });
      write("inventory", inv);
      return reply(200, { items });
    }

    if (path === "staff/inventory" && method === "GET") return reply(200, { inventory: getInventory() });
    if (path === "staff/inventory" && method === "PUT") {
      const inv = getInventory();
      Object.keys(body.changes || {}).forEach(id => { if (id in inv) inv[id] = Math.max(0, parseInt(body.changes[id], 10) || 0); });
      write("inventory", inv);
      return reply(200, { inventory: inv });
    }

    if (path === "staff/students" && method === "GET") return reply(200, { students: getStudents() });
    if (path === "staff/students" && method === "PUT") {
      denied = requireStaff(true); if (denied) return denied;
      if (!Array.isArray(body.students)) return err(400, "Invalid student list.");
      write("students", body.students);
      return reply(200, { students: body.students });
    }
    if (path === "staff/students/reset" && method === "POST") {
      denied = requireStaff(true); if (denied) return denied;
      write("students", clone(DEFAULT_STUDENTS));
      return reply(200, {});
    }

    return err(404, "Not found.");
  }

  window.RichwellLocalApi = { handle };
})();
