"""
BrickJewels Architecture Diagram — clean, light-background, Google-Doc-friendly.
Two clear horizontal flows stacked vertically + a Databricks Platform row at bottom.
Drawn with matplotlib for full layout control.
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch
import numpy as np

# ── canvas ───────────────────────────────────────────────────────────────────
FIG_W, FIG_H = 26, 15          # inches  →  at 200 dpi → 5200 × 3000 px
fig, ax = plt.subplots(figsize=(FIG_W, FIG_H))
ax.set_xlim(0, FIG_W)
ax.set_ylim(0, FIG_H)
ax.axis("off")
fig.patch.set_facecolor("white")
ax.set_facecolor("white")

# ── colour palette  (light, high-contrast) ────────────────────────────────────
C = dict(
    src    = ("#fce4ec", "#c62828", "#880e4f"),   # red    – data source
    data   = ("#e8f5e9", "#2e7d32", "#1b5e20"),   # green  – data stores
    ai     = ("#fff3e0", "#e65100", "#bf360c"),   # orange – AI / ML
    script = ("#f3e5f5", "#6a1b9a", "#4a148c"),   # purple – scripts/logic
    svc    = ("#e3f2fd", "#0d47a1", "#0d47a1"),   # blue   – Databricks services
    app    = ("#e8eaf6", "#283593", "#1a237e"),   # indigo – app / UI
    user   = ("#fff9c4", "#f57f17", "#e65100"),   # yellow – user query
)

# ── primitives ────────────────────────────────────────────────────────────────

def rbox(ax, cx, cy, w, h, style, fontsize=11, label="", bold=False, lw=2.2):
    """Rounded rect centred at (cx, cy)."""
    fc, ec, tc = C[style]
    patch = FancyBboxPatch(
        (cx - w/2, cy - h/2), w, h,
        boxstyle="round,pad=0.10",
        linewidth=lw, edgecolor=ec, facecolor=fc, zorder=3,
    )
    ax.add_patch(patch)
    if label:
        weight = "bold" if bold else "normal"
        ax.text(cx, cy, label,
                ha="center", va="center",
                fontsize=fontsize, color=tc,
                fontweight=weight, multialignment="center",
                linespacing=1.45, zorder=4)
    return cx, cy, w, h


def band(ax, x0, y0, bw, bh, label, fc, ec, label_fs=13):
    """Section background band."""
    patch = FancyBboxPatch(
        (x0, y0), bw, bh,
        boxstyle="round,pad=0.12",
        linewidth=2.8, edgecolor=ec, facecolor=fc, zorder=1, alpha=0.50,
    )
    ax.add_patch(patch)
    ax.text(x0 + 0.25, y0 + bh - 0.22, label,
            ha="left", va="top",
            fontsize=label_fs, color=ec, fontweight="bold", zorder=5)


def harrow(ax, x0, y, x1, label="", color="#607d8b", lw=2.0):
    """Straight horizontal arrow from x0 to x1 at height y."""
    ax.annotate("", xy=(x1, y), xytext=(x0, y),
                arrowprops=dict(arrowstyle="-|>", color=color, lw=lw,
                                connectionstyle="arc3,rad=0.0"),
                zorder=2)
    if label:
        ax.text((x0+x1)/2, y + 0.10, label,
                ha="center", va="bottom", fontsize=9, color=color,
                style="italic", zorder=5)


def curved_arrow(ax, x0, y0, x1, y1, label="", color="#90a4ae",
                 lw=1.8, rad=0.3, dashed=False):
    """Curved dashed/solid arrow."""
    ls = (0, (5, 4)) if dashed else "solid"
    ax.annotate("", xy=(x1, y1), xytext=(x0, y0),
                arrowprops=dict(
                    arrowstyle="-|>", color=color, lw=lw,
                    linestyle=ls,
                    connectionstyle=f"arc3,rad={rad}",
                ),
                zorder=2)
    if label:
        mx = (x0+x1)/2 + (0.3 if rad > 0 else -0.3)
        my = (y0+y1)/2
        ax.text(mx, my, label, ha="center", va="center",
                fontsize=8.5, color=color, style="italic", zorder=5,
                bbox=dict(boxstyle="round,pad=0.12", fc="white",
                          ec=color, lw=0.8, alpha=0.85))


# ════════════════════════════════════════════════════════════════════════════
#  LAYOUT CONSTANTS
# ════════════════════════════════════════════════════════════════════════════
MARGIN_X = 0.50
MARGIN_Y = 0.40

# Three horizontal bands (bottom → top):  Platform, Flow2, Flow1
PL_Y = MARGIN_Y;        PL_H = 3.10
F2_Y = PL_Y + PL_H + 0.40;  F2_H = 4.60
F1_Y = F2_Y + F2_H + 0.40;  F1_H = 4.60

BW = FIG_W - 2*MARGIN_X  # full band width

BH_BOX  = 1.75   # standard box height
BH_TALL = 2.10   # taller box (for scripts with more text)

# ── section bands ─────────────────────────────────────────────────────────────
band(ax, MARGIN_X, F1_Y, BW, F1_H,
     "FLOW 1 — Offline Data Pipeline",
     "#f0f7ff", "#1565c0", label_fs=13)

band(ax, MARGIN_X, F2_Y, BW, F2_H,
     "FLOW 2 — Runtime Search",
     "#fff8f0", "#e65100", label_fs=13)

band(ax, MARGIN_X, PL_Y, BW, PL_H,
     "Databricks Platform",
     "#f1f8e9", "#2e7d32", label_fs=13)

# ════════════════════════════════════════════════════════════════════════════
#  FLOW 1 — 6 boxes evenly spaced left-to-right
# ════════════════════════════════════════════════════════════════════════════
CY1 = F1_Y + F1_H/2 + 0.30     # vertical centre (slightly above mid to clear title)

n_boxes = 6
xs1 = np.linspace(MARGIN_X + 2.10, FIG_W - MARGIN_X - 2.10, n_boxes)

W_norm  = 3.10   # normal box width
W_wide  = 3.60   # wider box for script nodes

LABELS_F1 = [
    ("CaratLane\nWebsite",                          "src",    W_norm, BH_BOX,  True),
    ("Raw Data\nDelta Table\n+ UC Volumes",         "data",   W_norm, BH_BOX,  False),
    ("generate_data.py\nClaude Sonnet 4.6 Vision\nextracts: stone · color\nmetal · design style",
                                                    "script", W_wide, BH_TALL, False),
    ("Enriched Products\nTable\nllm_attributes JSON","data",  W_norm, BH_BOX,  False),
    ("setup_vector_search.py\ngte-large-en\nembeddings",
                                                    "script", W_wide, BH_TALL, False),
    ("Vector Search Index\n1024-dim\nDELTA_SYNC",  "svc",    W_norm, BH_BOX,  False),
]

for i, (lbl, sty, w, h, bold) in enumerate(LABELS_F1):
    rbox(ax, xs1[i], CY1, w, h, sty, fontsize=12, label=lbl, bold=bold)

# arrows between flow-1 boxes
ARROWLABELS_F1 = ["scrape", "read", "write", "embed", "index"]
for i in range(5):
    w_left  = LABELS_F1[i][2]
    w_right = LABELS_F1[i+1][2]
    harrow(ax,
           xs1[i] + w_left/2, CY1,
           xs1[i+1] - w_right/2, ARROWLABELS_F1[i])

# ════════════════════════════════════════════════════════════════════════════
#  FLOW 2 — user → backend → [3 parallel] → post-filter → react
# ════════════════════════════════════════════════════════════════════════════
CY2_mid = F2_Y + F2_H/2 + 0.25  # centre lane
CY2_top = F2_Y + F2_H*0.84      # upper parallel lane
CY2_bot = F2_Y + F2_H*0.18      # lower parallel lane

# X positions — hand-tuned for 26" wide canvas
x_user    =  2.4
x_backend =  6.0
x_par     = 10.2    # x centre of 3 parallel boxes
x_filter  = 14.8
x_react   = 19.2

W2_BOX  = 2.90
W2_WIDE = 3.20

# --- nodes ---
rbox(ax, x_user,    CY2_mid, W2_BOX,  BH_BOX+0.2, "user",
     fontsize=12, label="User Query\ntext / voice / image", bold=True)

rbox(ax, x_backend, CY2_mid, W2_BOX,  BH_BOX, "app",
     fontsize=12, label="FastAPI Backend\n(Databricks Apps)")

rbox(ax, x_par, CY2_top, W2_WIDE, BH_BOX, "ai",
     fontsize=11.5, label="Vector Search\ngte-large-en\nTop 30 candidates")

rbox(ax, x_par, CY2_mid, W2_WIDE, BH_BOX, "svc",
     fontsize=11.5, label="SQL Warehouse\nProduct Filtering")

rbox(ax, x_par, CY2_bot, W2_WIDE, BH_BOX, "ai",
     fontsize=11.5, label="Claude Sonnet 4.6\nAI Recommendations")

rbox(ax, x_filter, CY2_mid, W2_WIDE, BH_TALL, "script",
     fontsize=11.5, label="Attribute\nPost-Filter\nLLM attributes\nfor precision ranking")

rbox(ax, x_react,  CY2_mid, W2_BOX,  BH_BOX, "app",
     fontsize=12, label="React Frontend\nResults · Cart\nWishlist", bold=True)

# --- arrows ---
# User → Backend
harrow(ax, x_user + W2_BOX/2, CY2_mid, x_backend - W2_BOX/2, "request")

# Backend → 3 parallel (fan out with bend)
ACOL = "#607d8b"
# to vector (top)  — curve upward
ax.annotate("", xy=(x_par - W2_WIDE/2, CY2_top),
            xytext=(x_backend + W2_BOX/2, CY2_mid),
            arrowprops=dict(arrowstyle="-|>", color=ACOL, lw=1.8,
                            connectionstyle="angle,angleA=0,angleB=90,rad=8"),
            zorder=2)
ax.text((x_backend + x_par)/2, CY2_top + 0.15, "embed",
        ha="center", va="bottom", fontsize=9, color=ACOL, style="italic")

# to SQL (mid) — straight
harrow(ax, x_backend + W2_BOX/2, CY2_mid, x_par - W2_WIDE/2, "filter")

# to Claude (bot) — curve downward
ax.annotate("", xy=(x_par - W2_WIDE/2, CY2_bot),
            xytext=(x_backend + W2_BOX/2, CY2_mid),
            arrowprops=dict(arrowstyle="-|>", color=ACOL, lw=1.8,
                            connectionstyle="angle,angleA=0,angleB=-90,rad=8"),
            zorder=2)
ax.text((x_backend + x_par)/2, CY2_bot - 0.20, "recommend",
        ha="center", va="top", fontsize=9, color=ACOL, style="italic")

# 3 parallel → Post-filter  (funnel back to centre)
ax.annotate("", xy=(x_filter - W2_WIDE/2, CY2_mid),
            xytext=(x_par + W2_WIDE/2, CY2_top),
            arrowprops=dict(arrowstyle="-|>", color=ACOL, lw=1.8,
                            connectionstyle="angle,angleA=0,angleB=90,rad=8"),
            zorder=2)
harrow(ax, x_par + W2_WIDE/2, CY2_mid, x_filter - W2_WIDE/2, "merge")
ax.annotate("", xy=(x_filter - W2_WIDE/2, CY2_mid),
            xytext=(x_par + W2_WIDE/2, CY2_bot),
            arrowprops=dict(arrowstyle="-|>", color=ACOL, lw=1.8,
                            connectionstyle="angle,angleA=0,angleB=-90,rad=8"),
            zorder=2)

# Post-filter → React
harrow(ax, x_filter + W2_WIDE/2, CY2_mid, x_react - W2_BOX/2, "render")

# ════════════════════════════════════════════════════════════════════════════
#  DATABRICKS PLATFORM — 7 service boxes in one row
# ════════════════════════════════════════════════════════════════════════════
CYP = PL_Y + PL_H/2 + 0.18
n_plat = 7
xsp = np.linspace(MARGIN_X + 1.90, FIG_W - MARGIN_X - 1.90, n_plat)
WP = 3.00
HP = 1.90

PLAT_BOXES = [
    ("Unity Catalog\n(Delta Lake)",                    "svc"),
    ("UC Volumes\n(Images)",                           "svc"),
    ("Vector Search\nEndpoint",                        "svc"),
    ("Foundation Model API\ngte-large-en\nClaude Sonnet 4.6", "ai"),
    ("SQL Warehouse",                                  "svc"),
    ("Lakebase\n(PostgreSQL Orders)",                  "svc"),
    ("Databricks Apps\n(Hosting)",                     "app"),
]

for i, (lbl, sty) in enumerate(PLAT_BOXES):
    rbox(ax, xsp[i], CYP, WP, HP, sty, fontsize=11, label=lbl)

# ════════════════════════════════════════════════════════════════════════════
#  CROSS-FLOW DASHED ARROWS
#   Flow1 Vector Index → Flow2 Vector Search
#   Flow1 Enriched Table → Flow2 SQL box
# ════════════════════════════════════════════════════════════════════════════
# ── Cross-flow dashed arrows ──────────────────────────────────────────────────
# A6 → B_vector:  drop from Vector Search Index (Flow1) straight down to
#                 Vector Search box (Flow2).  Both are near the right side.
#                 Use an elbow: go right from A6 bottom, then drop to B_vector right.
DCOL = "#78909c"
DLS  = (0, (5, 4))

# Arrow from Vector Search Index (A6) down-right to Vector Search in Flow2
# A6 centre x = xs1[5], B_vec right edge = x_par + W2_WIDE/2
ax.annotate("",
            xy=(x_par + W2_WIDE/2 + 0.05, CY2_top),
            xytext=(xs1[5], CY1 - BH_BOX/2 - 0.05),
            arrowprops=dict(arrowstyle="-|>", color=DCOL, lw=1.8,
                            linestyle=DLS,
                            connectionstyle="angle,angleA=-90,angleB=0,rad=6"),
            zorder=2)
ax.text(xs1[5] + 1.4, (CY1 + CY2_top)/2,
        "runtime queries",
        ha="left", va="center", fontsize=9, color=DCOL,
        style="italic",
        bbox=dict(boxstyle="round,pad=0.12", fc="white", ec=DCOL,
                  lw=0.8, alpha=0.85))

# Arrow from Enriched Products Table (A4) down to SQL Warehouse in Flow2
# A4 centre x = xs1[3], B_sql right edge = x_par + W2_WIDE/2
ax.annotate("",
            xy=(x_par + W2_WIDE/2 + 0.05, CY2_mid),
            xytext=(xs1[3], CY1 - BH_BOX/2 - 0.05),
            arrowprops=dict(arrowstyle="-|>", color=DCOL, lw=1.8,
                            linestyle=DLS,
                            connectionstyle="angle,angleA=-90,angleB=0,rad=6"),
            zorder=2)
ax.text(xs1[3] + 1.0, (CY1 + CY2_mid)/2 + 0.15,
        "catalog queries",
        ha="left", va="center", fontsize=9, color=DCOL,
        style="italic",
        bbox=dict(boxstyle="round,pad=0.12", fc="white", ec=DCOL,
                  lw=0.8, alpha=0.85))

# ════════════════════════════════════════════════════════════════════════════
#  TITLE
# ════════════════════════════════════════════════════════════════════════════
ax.text(FIG_W/2, FIG_H - 0.28,
        "BrickJewels — System Architecture",
        ha="center", va="top",
        fontsize=19, fontweight="bold", color="#1a237e")

# ════════════════════════════════════════════════════════════════════════════
#  LEGEND
# ════════════════════════════════════════════════════════════════════════════
legend_patches = [
    mpatches.Patch(facecolor=C["src"][0],    edgecolor=C["src"][1],    label="Data Source"),
    mpatches.Patch(facecolor=C["data"][0],   edgecolor=C["data"][1],   label="Data Store"),
    mpatches.Patch(facecolor=C["ai"][0],     edgecolor=C["ai"][1],     label="AI / ML"),
    mpatches.Patch(facecolor=C["script"][0], edgecolor=C["script"][1], label="Script / Logic"),
    mpatches.Patch(facecolor=C["svc"][0],    edgecolor=C["svc"][1],    label="Databricks Service"),
    mpatches.Patch(facecolor=C["app"][0],    edgecolor=C["app"][1],    label="App / UI"),
    mpatches.Patch(facecolor=C["user"][0],   edgecolor=C["user"][1],   label="User"),
]
ax.legend(handles=legend_patches,
          loc="upper right",
          bbox_to_anchor=(0.995, 0.985),
          framealpha=0.95,
          fontsize=10,
          title="Component Types",
          title_fontsize=10.5,
          edgecolor="#cccccc",
          ncol=2)

# ════════════════════════════════════════════════════════════════════════════
#  SAVE
# ════════════════════════════════════════════════════════════════════════════
OUT = "/Users/anuj.lathi/Desktop/tanishq-demo/architecture.png"
plt.tight_layout(pad=0)
fig.savefig(OUT, dpi=200, bbox_inches="tight",
            facecolor="white", edgecolor="none")
plt.close()
print(f"Saved: {OUT}")
