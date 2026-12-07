# -*- coding: utf-8 -*-
"""Diagrams for the SerbisyoDesk API documentation."""

import os
import math
from PIL import Image, ImageDraw, ImageFont

S = 2
BASE = r"D:\School\Sir Clint\Assignments\API Development"
OUT = os.path.join(BASE, "build", "diagrams")
os.makedirs(OUT, exist_ok=True)

FD = r"C:\Windows\Fonts"
REG = os.path.join(FD, "segoeui.ttf")
SEMI = os.path.join(FD, "seguisb.ttf")
BOLD = os.path.join(FD, "segoeuib.ttf")
MONO = os.path.join(FD, "consola.ttf")
MONOB = os.path.join(FD, "consolab.ttf")

INK = "#0F172A"
MUTED = "#64748B"
LINE = "#CBD5E1"
SOFT = "#F8FAFC"
BLUE = "#2563EB"
VIOLET = "#7C3AED"
TEAL = "#0D9488"
AMBER = "#D97706"
RED = "#DC2626"
GREEN = "#15803D"
SLATE = "#475569"

_fc = {}


def F(path, size):
    key = (path, size)
    if key not in _fc:
        _fc[key] = ImageFont.truetype(path, int(size * S))
    return _fc[key]


class C:
    def __init__(self, w, h, bg="#FFFFFF"):
        self.w, self.h = w, h
        self.img = Image.new("RGB", (int(w * S), int(h * S)), bg)
        self.d = ImageDraw.Draw(self.img)

    def rect(self, box, fill=None, outline=None, width=1, r=0):
        b = [int(v * S) for v in box]
        w = max(1, int(width * S))
        if r:
            self.d.rounded_rectangle(b, radius=int(r * S), fill=fill, outline=outline, width=w)
        else:
            self.d.rectangle(b, fill=fill, outline=outline, width=w)

    def seg(self, x1, y1, x2, y2, fill="#000", width=1):
        self.d.line([(x1 * S, y1 * S), (x2 * S, y2 * S)], fill=fill, width=max(1, int(width * S)))

    def dashed(self, x1, y1, x2, y2, fill=LINE, width=1.2, dash=7, gap=6):
        L = math.hypot(x2 - x1, y2 - y1)
        if L == 0:
            return
        step = dash + gap
        n = int(L / step) + 1
        for i in range(n):
            t0 = (i * step) / L
            t1 = min((i * step + dash) / L, 1.0)
            if t0 >= 1:
                break
            self.seg(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0,
                     x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1, fill, width)

    def poly(self, pts, fill):
        self.d.polygon([(x * S, y * S) for x, y in pts], fill=fill)

    def text(self, xy, s, font, fill, anchor="la"):
        self.d.text((xy[0] * S, xy[1] * S), s, font=font, fill=fill, anchor=anchor)

    def tlen(self, s, font):
        return font.getlength(s) / S

    def title(self, text, sub=None):
        self.rect((0, 0, self.w, self.h), fill="#FFFFFF")
        self.rect((56, 40, 62, 62), fill=TEAL, r=3)
        self.text((78, 34), text, F(BOLD, 25), INK, "la")
        if sub:
            self.text((78, 66), sub, F(REG, 14.5), MUTED, "la")
        self.seg(56, 96, self.w - 56, 96, fill="#E2E8F0", width=1.2)

    def box(self, x, y, w, h, head, sub=None, color=TEAL, fill="#F0FDFA", size=15):
        self.rect((x, y, x + w, y + h), fill=fill, outline=color, width=1.6, r=12)
        if sub:
            self.text((x + w / 2, y + h / 2 - 12), head, F(SEMI, size), color, "mm")
            self.text((x + w / 2, y + h / 2 + 10), sub, F(REG, 12), MUTED, "mm")
        else:
            self.text((x + w / 2, y + h / 2), head, F(SEMI, size), color, "mm")

    def arrow(self, x1, x2, y, color, width=2.4, dashed=False, head=True):
        if dashed:
            self.dashed(x1, y, x2, y, fill=color, width=width, dash=9, gap=6)
        else:
            self.seg(x1, y, x2, y, fill=color, width=width)
        if head:
            d = 1 if x2 > x1 else -1
            hl, hw = 13, 6.5
            self.poly([(x2, y), (x2 - d * hl, y - hw), (x2 - d * hl, y + hw)], color)

    def varrow(self, x, y1, y2, color, width=2.2, dashed=False):
        if dashed:
            self.dashed(x, y1, x, y2, fill=color, width=width, dash=8, gap=6)
        else:
            self.seg(x, y1, x, y2, fill=color, width=width)
        d = 1 if y2 > y1 else -1
        self.poly([(x, y2), (x - 6.5, y2 - d * 13), (x + 6.5, y2 - d * 13)], color)

    def label(self, cx, y, text, color, size=13, bg="#FFFFFF"):
        f = F(SEMI, size)
        tw = self.tlen(text, f)
        self.rect((cx - tw / 2 - 7, y - 12, cx + tw / 2 + 7, y + 8), fill=bg, r=6)
        self.text((cx, y - 3), text, f, color, "mm")

    def rel(self, x1, x2, y, color, text, size=12):
        """Horizontal relationship line with a gap for its label."""
        f = F(SEMI, size)
        tw = self.tlen(text, f) / 2 + 14
        cx = (x1 + x2) / 2
        self.seg(x1, y, cx - tw, y, fill=color, width=2.0)
        self.seg(cx + tw, y, x2 - 12, y, fill=color, width=2.0)
        self.poly([(x2, y), (x2 - 13, y - 6.5), (x2 - 13, y + 6.5)], color)
        self.label(cx, y, text, color, size)

    def chip(self, x, y, text, color, fill, wpad=10, size=11):
        f = F(BOLD, size)
        w = self.tlen(text, f) + wpad * 2
        self.rect((x, y, x + w, y + 22), fill=fill, outline=color, width=1, r=5)
        self.text((x + w / 2, y + 11), text, f, color, "mm")
        return w

    def table(self, x, y, w, title, rows, accent):
        hh, rh = 44, 29
        h = hh + rh * len(rows)
        self.rect((x, y, x + w, y + h), fill="#FFFFFF", outline=accent, width=1.6, r=10)
        self.rect((x, y, x + w, y + hh), fill=accent, r=10)
        self.rect((x, y + hh - 12, x + w, y + hh), fill=accent)
        self.text((x + 15, y + hh / 2), title, F(BOLD, 14.5), "#FFFFFF", "lm")
        for i, (name, kind) in enumerate(rows):
            ry = y + hh + i * rh
            if i:
                self.seg(x, ry, x + w, ry, fill="#E8EEF4", width=1)
            self.text((x + 15, ry + rh / 2), name, F(MONO, 12), INK, "lm")
            if kind:
                tag = "PK" if kind == "pk" else "FK"
                col = AMBER if kind == "pk" else VIOLET
                bg = "#FEF3C7" if kind == "pk" else "#EDE9FE"
                tw = self.tlen(tag, F(BOLD, 9.5)) + 12
                self.rect((x + w - 12 - tw, ry + 7, x + w - 12, ry + 22), fill=bg, r=4)
                self.text((x + w - 12 - tw / 2, ry + 14.5), tag, F(BOLD, 9.5), col, "mm")
        return h

    def footnote(self, text):
        self.text((self.w / 2, self.h - 40), text, F(REG, 12.5), MUTED, "mm")

    def save(self, name):
        self.img.resize((self.w, self.h), Image.LANCZOS).save(os.path.join(OUT, name), "PNG")
        print("wrote", name)


# =====================================================================
# Figure 1 - system architecture
# =====================================================================
def fig_architecture():
    c = C(1600, 900)
    c.title("SerbisyoDesk system architecture",
            "One web client, one Express API, one SQLite database. Nothing else.")

    # --- client ---
    c.rect((90, 230, 400, 790), fill="#EFF6FF", outline="#BFDBFE", width=1.6, r=16)
    c.text((118, 256), "CLIENT", F(BOLD, 12), BLUE, "la")
    c.text((118, 276), "any program that can send HTTP", F(REG, 11.5), MUTED, "la")
    c.box(118, 320, 254, 110, "Demo web page", "public/index.html \u00b7 fetch()", BLUE, "#FFFFFF")
    c.box(118, 455, 254, 110, "Postman collection", "docs/ \u00b7 manual testing", BLUE, "#FFFFFF")
    c.box(118, 590, 254, 110, "Any HTTP client", "curl, mobile app, script", BLUE, "#FFFFFF")

    # --- api ---
    c.rect((540, 200, 1060, 790), fill="#FFFFFF", outline=TEAL, width=2.0, r=16)
    c.text((566, 226), "SERBISYODESK API", F(BOLD, 12), TEAL, "la")
    c.text((566, 246), "Node.js 26 \u00b7 Express 5", F(REG, 11.5), MUTED, "la")

    steps = [
        ("Router", "/api/v1/requests", "method + path + query"),
        ("Validation", "required fields, enums, ids", "returns 422 with every error"),
        ("Controller", "prepared SQL statements", "no string concatenation"),
        ("Response", "JSON body + status code", "201, 200, 204, or an error"),
    ]
    yy = 290
    for i, (head, mid, sub) in enumerate(steps):
        c.rect((566, yy, 1034, yy + 100), fill="#F8FAFC", outline=LINE, width=1.2, r=10)
        c.rect((566, yy, 572, yy + 100), fill=TEAL, r=2)
        c.text((592, yy + 27), f"{i + 1}", F(BOLD, 12), TEAL, "mm")
        c.text((614, yy + 18), head, F(SEMI, 14), INK, "la")
        c.text((614, yy + 44), mid, F(REG, 12), SLATE, "la")
        c.text((614, yy + 68), sub, F(REG, 11), MUTED, "la")
        yy += 118

    # --- database ---
    c.rect((1200, 230, 1510, 790), fill="#FFFBEB", outline="#FDE68A", width=1.6, r=16)
    c.text((1228, 256), "SQLITE DATABASE", F(BOLD, 12), AMBER, "la")
    c.text((1228, 276), "one file: data/serbisyodesk.db", F(REG, 11.5), MUTED, "la")
    for i, (name, note) in enumerate([
        ("categories", "6 rows seeded"),
        ("staff", "4 rows seeded"),
        ("requests", "the main table"),
    ]):
        y = 330 + i * 150
        c.rect((1228, y, 1482, y + 120), fill="#FFFFFF", outline="#FDE68A", width=1.2, r=9)
        c.text((1248, y + 38), name, F(MONOB, 13), INK, "la")
        c.text((1248, y + 68), note, F(REG, 11.5), MUTED, "la")
        c.text((1460, y + 60), f"{i + 1}", F(BOLD, 11), "#D6B36A", "rm")

    # --- arrows ---
    c.arrow(400, 530, 440, BLUE)
    c.label(470, 418, "HTTP request", BLUE, 12)

    c.arrow(540, 406, 498, BLUE, dashed=True)
    c.label(470, 474, "HTTP response", BLUE, 12)

    c.arrow(1060, 1190, 440, AMBER)
    c.label(1130, 418, "SQL", AMBER, 12)

    c.arrow(1200, 1070, 498, AMBER, dashed=True)
    c.label(1130, 520, "rows", AMBER, 12)

    c.footnote("Every request carries everything the server needs, so any instance can answer any call.")
    c.save("fig1_architecture.png")


# =====================================================================
# Figure 2 - entity relationship diagram
# =====================================================================
def fig_er():
    c = C(1600, 900)
    c.title("Database schema",
            "Three tables. Two foreign keys. One soft-delete column.")

    c.table(90, 170, 330, "categories", [
        ("id", "pk"), ("name", ""), ("slug", ""), ("description", ""), ("created_at", ""),
    ], TEAL)

    c.table(90, 500, 330, "staff", [
        ("id", "pk"), ("full_name", ""), ("role", ""), ("is_active", ""), ("created_at", ""),
    ], BLUE)

    c.table(1000, 150, 470, "requests", [
        ("id", "pk"),
        ("reference_no", ""),
        ("category_id", "fk"),
        ("assigned_staff_id", "fk"),
        ("requester_name", ""),
        ("contact_number", ""),
        ("purok", ""),
        ("description", ""),
        ("priority", ""),
        ("status", ""),
        ("created_at", ""),
        ("updated_at", ""),
        ("resolved_at", ""),
        ("deleted_at", ""),
    ], VIOLET)

    # relationships
    c.rel(420, 1000, 300, TEAL, "one category has many requests")
    c.text((432, 278), "1", F(BOLD, 12), TEAL, "la")
    c.text((1000, 278), "N", F(BOLD, 12), TEAL, "ra")

    c.rel(420, 1000, 560, BLUE, "one staff member handles many requests")
    c.text((432, 538), "1", F(BOLD, 12), BLUE, "la")
    c.text((1000, 538), "N", F(BOLD, 12), BLUE, "ra")

    # notes
    c.rect((600, 636, 985, 795), fill="#F8FAFC", outline=LINE, width=1.2, r=10)
    c.text((622, 658), "WHY THESE COLUMNS", F(BOLD, 10.5), MUTED, "la")
    notes = [
        ("reference_no", "human-readable id shown to residents"),
        ("priority", "CHECK: low, normal, high"),
        ("status", "CHECK: pending, in_progress, resolved, cancelled"),
        ("deleted_at", "soft delete keeps history intact"),
    ]
    yy = 684
    for name, text in notes:
        c.text((622, yy), name, F(MONOB, 10.5), INK, "la")
        c.text((748, yy), text, F(REG, 10.5), MUTED, "la")
        yy += 25

    c.footnote("Validation happens twice: in the API for clear messages, and in the schema as a final guard.")
    c.save("fig2_er.png")


# =====================================================================
# Figure 3 - POST lifecycle
# =====================================================================
def fig_lifecycle():
    c = C(1600, 900)
    c.title("What happens inside POST /api/v1/requests",
            "The happy path along the top, the three ways it can fail below.")

    steps = [
        (90, 170, "1. Receive", "POST /api/v1/requests"),
        (378, 170, "2. Parse", "express.json() reads the body"),
        (666, 170, "3. Validate", "required fields, enums"),
        (954, 170, "4. Check ids", "category and staff exist"),
        (1242, 170, "5. Insert", "generate reference, save row"),
    ]
    for x, y, head, sub in steps:
        c.rect((x, y, x + 250, y + 108), fill="#F0FDFA", outline=TEAL, width=1.6, r=12)
        c.text((x + 20, y + 24), head, F(SEMI, 14), INK, "la")
        c.text((x + 20, y + 52), sub, F(REG, 11.5), MUTED, "la")

    for x in (340, 628, 916, 1204):
        c.arrow(x, x + 38, 224, TEAL)

    # success
    c.rect((1242, 326, 1492, 404), fill="#ECFDF5", outline=GREEN, width=1.6, r=10)
    c.text((1262, 350), "201 Created", F(SEMI, 13.5), GREEN, "la")
    c.text((1262, 374), "Location: /api/v1/requests/5", F(MONO, 10.5), MUTED, "la")
    c.varrow(1367, 278, 326, GREEN)

    # failures
    c.rect((90, 470, 1492, 668), fill="#FEF2F2", outline="#FECACA", width=1.4, r=12)
    c.text((116, 494), "EVERY FAILURE LEAVES THROUGH THE SAME ERROR HANDLER", F(BOLD, 10.5), RED, "la")

    fails = [
        (378, "400 INVALID_JSON", "the body is not valid JSON"),
        (666, "422 VALIDATION_ERROR", "a field is missing or wrong"),
        (954, "422 / 404", "the id does not exist"),
    ]
    for x, code, sub in fails:
        c.varrow(x + 125, 278, 530, RED, dashed=True)
        c.rect((x, 548, x + 250, 638), fill="#FFFFFF", outline="#FECACA", width=1.2, r=9)
        c.text((x + 18, 570), code, F(MONOB, 12), RED, "la")
        c.text((x + 18, 598), sub, F(REG, 10.5), MUTED, "la")

    c.footnote("One predictable JSON shape means the client never has to guess how an error looks.")
    c.save("fig3_lifecycle.png")


# =====================================================================
# Figure 4 - endpoint map
# =====================================================================
def fig_endpoints():
    c = C(1600, 900)
    c.title("Endpoint map",
            "Ten routes under /api/v1. Method, path, and what each one does.")

    rows = [
        ("GET", "/api/v1/health", "service status and version", TEAL, "#F0FDFA"),
        ("GET", "/api/v1/categories", "lookup list for the create form", TEAL, "#F0FDFA"),
        ("GET", "/api/v1/staff", "lookup list for assignment", TEAL, "#F0FDFA"),
        ("GET", "/api/v1/requests", "list with filter, search, page, sort", TEAL, "#F0FDFA"),
        ("GET", "/api/v1/requests/summary", "counts by status and category", TEAL, "#F0FDFA"),
        ("GET", "/api/v1/requests/:id", "read one record", TEAL, "#F0FDFA"),
        ("POST", "/api/v1/requests", "create a new request", GREEN, "#ECFDF5"),
        ("PUT", "/api/v1/requests/:id", "replace every content field", AMBER, "#FFFBEB"),
        ("PATCH", "/api/v1/requests/:id", "change status or assignment", VIOLET, "#F5F3FF"),
        ("DELETE", "/api/v1/requests/:id", "soft delete, returns 204", RED, "#FEF2F2"),
    ]

    y = 140
    for i, (method, path, desc, color, fill) in enumerate(rows):
        if i % 2 == 0:
            c.rect((70, y - 6, 1530, y + 58), fill="#FBFCFD", r=6)
        c.chip(96, y + 8, method, color, fill, size=10.5)
        c.text((230, y + 18), path, F(MONO, 13), INK, "la")
        c.text((1520, y + 19), desc, F(REG, 12), MUTED, "ra")
        y += 66

    c.rect((70, 810, 1530, 862), fill="#F8FAFC", outline=LINE, width=1.0, r=8)
    c.text((96, 828), "/api/v1", F(MONOB, 11), TEAL, "la")
    c.text((170, 829), "version in the path  \u00b7  plural resource names  \u00b7  no verbs in the URL  \u00b7  status comes from the method",
           F(REG, 11.5), MUTED, "la")
    c.save("fig4_endpoints.png")


# =====================================================================
# Figure 5 - status machine
# =====================================================================
def fig_status():
    c = C(1600, 900)
    c.title("Request status lifecycle",
            "Four states, four allowed moves, and one rule the API refuses to break.")

    states = [
        (150, "pending", "filed, not yet assigned", AMBER, "#FFFBEB"),
        (620, "in_progress", "someone is working on it", BLUE, "#EFF6FF"),
        (1090, "resolved", "fixed and closed", GREEN, "#ECFDF5"),
    ]
    for x, name, sub, color, fill in states:
        c.rect((x, 170, x + 280, 290), fill=fill, outline=color, width=1.8, r=14)
        c.text((x + 140, 210), name, F(MONOB, 16), color, "mm")
        c.text((x + 140, 244), sub, F(REG, 11.5), MUTED, "mm")

    c.text((1230, 272), "terminal state", F(SEMI, 10), GREEN, "mm")

    c.box(620, 450, 280, 120, "cancelled", "withdrawn before completion", "#64748B", "#F1F5F9")
    c.text((760, 552), "terminal state", F(SEMI, 10), "#64748B", "mm")

    c.arrow(430, 620, 230, TEAL)
    c.label(525, 214, "start work", TEAL, 12)

    c.arrow(900, 1090, 230, TEAL)
    c.label(995, 214, "mark resolved", TEAL, 12)

    c.varrow(760, 290, 450, "#64748B")
    c.text((782, 362), "cancel", F(SEMI, 12), "#64748B", "la")

    # pending -> cancelled (right-angle path)
    c.seg(290, 290, 290, 510, fill="#64748B", width=2.2)
    c.seg(290, 510, 620, 510, fill="#64748B", width=2.2)
    c.poly([(620, 510), (608, 503.5), (608, 516.5)], "#64748B")
    c.label(455, 492, "cancel", "#64748B", 12)

    # the forbidden move, shown as a callout rather than a tangle of lines
    c.dashed(1230, 290, 1230, 350, fill=RED, width=2.0, dash=8, gap=6)
    c.poly([(1230, 350), (1223.5, 337), (1236.5, 337)], RED)
    c.rect((1010, 350, 1450, 486), fill="#FEF2F2", outline="#FECACA", width=1.4, r=10)
    c.text((1032, 374), "409 INVALID_STATUS_TRANSITION", F(BOLD, 11), RED, "la")
    c.text((1032, 402), "A resolved request cannot go back to", F(REG, 11), SLATE, "la")
    c.text((1032, 424), "pending, in_progress or cancelled.", F(REG, 11), SLATE, "la")
    c.text((1032, 452), "The API rejects the change; the record stays as it is.", F(REG, 11), MUTED, "la")

    c.rect((150, 650, 1090, 710), fill="#F8FAFC", outline=LINE, width=1.2, r=8)
    c.text((176, 670), "PATCH /api/v1/requests/:id", F(MONOB, 11.5), TEAL, "la")
    c.text((430, 671), "only these four moves are accepted; anything else returns 409",
           F(REG, 11.5), MUTED, "la")

    c.footnote("Resolving a request also stamps resolved_at, so the barangay can measure how long fixes take.")
    c.save("fig5_status.png")


if __name__ == "__main__":
    fig_architecture()
    fig_er()
    fig_lifecycle()
    fig_endpoints()
    fig_status()
