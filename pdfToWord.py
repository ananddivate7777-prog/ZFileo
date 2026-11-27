#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
pdfToWord.py  -  PDF -> editable, page-faithful Word (.docx) converter for ZFileo.

Usage (exactly):
    python pdfToWord.py input.pdf output.docx

Exit code 0 = success, non-zero = failure.
stdout on success:
    PDF_TO_WORD_SUCCESS
    Word File Size: <bytes> bytes
    Word File Size MB: <mb>
    Pages: <n>
    Editable Text Boxes: <n>
    Editable Tables: <n>
on failure:  PDF_TO_WORD_ERROR: <message>  (stdout + stderr) and a traceback on stderr.

Dependencies: PyMuPDF (>= 1.23.0 for tables, >= 1.24.2 recommended), python-docx
(lxml comes with python-docx).  No pdf2docx.

==========================================================================
WHAT BECOMES WHAT
==========================================================================
    * TEXT (not in a table)  -> editable floating Word text boxes
    * TABLES                 -> REAL Word tables (w:tbl): real rows, columns,
                                merged cells, cell borders, cell shading and
                                editable cell text.  The table's lines and fills
                                are REMOVED from the artwork pictures, so a table
                                is never a picture.
    * IMAGES / LOGOS / ART   -> pictures (PNG; JPEG only for photographic
                                content), one tight picture per object
    * everything else (vector artwork, coloured shapes, page backgrounds)
                             -> pictures behind the text

==========================================================================
ARCHITECTURE (per PDF page)
==========================================================================
    PDF page
      |-- text spans are extracted (PyMuPDF "dict": text, font, size, colour,
      |   opacity, baseline origin, writing direction); invisible OCR layers
      |   and duplicate (fake-bold) spans are dropped
      |-- a work copy of the page has ONLY its text removed by redaction
      |   (glyph areas of the extracted spans, images=NONE, graphics=NONE)
      |-- VISIBILITY TEST: original vs text-free render; spans that are not
      |   visible in the PDF (hidden/clipped/white-on-white) are not re-created
      |-- TABLES: page.find_tables() finds ruled tables.  Each one is rebuilt as a
      |   real Word table (grid from the cell rectangles, merged cells from the
      |   spans of the cells, borders/fills read from the vector drawings, text
      |   lines grouped into paragraphs).  The table's vector furniture (lines and
      |   fills) is then removed from the work page (REMOVE_IF_COVERED); vector
      |   objects in the table that are NOT furniture (icons, checkboxes ...) are
      |   redrawn so they stay in the artwork; thin lines under text (link
      |   underlines) become real Word underlines.
      |-- GRAPHIC REGIONS are found on the (now table-free, text-free) render by
      |   true pixel connectivity, grouped with the PDF's placed images
      |   (page.get_image_info) so a raster image stays ONE tight picture, and
      |   merged only where two regions really overlap.  Each region is rendered
      |   as its own cropped picture.
      '-- the remaining text is re-created as real, editable Word text boxes

    Word side: ONE WORD SECTION PER PDF PAGE.
      * Every section has its own w:pgSz (width/height/orientation), zero margins.
      * Every section ends with one tiny (1 pt, exact line height) "anchor
        paragraph".  Pictures and text boxes are FLOATING DrawingML objects
        (wp:anchor) positioned relative to the PAGE.  Tables are FLOATING tables
        (w:tblpPr, vertAnchor/horzAnchor = page) with fixed layout and exact
        column widths, each followed by a 1 pt separator paragraph (so Word
        never merges two neighbouring tables).
      * Stacking (per page): pictures (behindDoc=1, z 1..k) -> tables (text
        layer) -> text boxes (behindDoc=0, z k+1..).
      * No headers/footers are used, so nothing can leak onto another page.

==========================================================================
KNOWN LIMITS (honest list)
==========================================================================
* Only tables that are drawn with ruling lines / cell fills are detected
  (PyMuPDF find_tables, "lines" strategy).  Borderless "text-aligned tables"
  stay positioned text boxes.  Tables on rotated pages (/Rotate) are not
  rebuilt; vertical/rotated text inside a table cell stays a floating text box
  placed over the cell.
* A table cell's text is laid out by Word with its own font metrics.  Every
  line becomes its own paragraph with the PDF's exact line pitch, so wrapping
  should match when the font is installed.
* Word has only three stacking tiers (behind text / text / in front of text).
  Artwork that the PDF paints OVER text cannot be rebuilt as a front layer.
* Scanned / image-only PDFs have NO text layer; OCR_PROVIDER (optional hook)
  supplies editable text.  When OCR_PROVIDER is set, conversion runs in a
  single process.  Pages that use OCR text do not get table reconstruction.
* Right-to-left scripts are emitted in the order PyMuPDF extracts them.
* Word's maximum page size is 22 in; larger PDF pages are scaled down
  proportionally.
* Very busy vector pages are coarsened into larger picture regions.
"""

from __future__ import annotations

import bisect
import io
import math
import os
import re
import sys
import tempfile
import traceback
import zipfile
from dataclasses import dataclass, field
from typing import Callable, Dict, List, Optional, Set, Tuple

try:
    import pymupdf as fitz
except ImportError:  # older PyMuPDF releases only ship "fitz"
    import fitz

from docx import Document
from docx.oxml import parse_xml
from lxml import etree

# ----------------------------------------------------------------------------
# Tunables
# ----------------------------------------------------------------------------
BACKGROUND_DPI = float(os.environ.get("PDF_TO_WORD_DPI", "192"))     # vector artwork
MAX_IMAGE_DPI = float(os.environ.get("PDF_TO_WORD_MAX_DPI", "300"))  # raster artwork cap
MIN_RASTER_DPI = 144.0           # floor for raster-backed regions
MAX_BG_SIDE_PX = 6000            # cap on rendered picture size per side
MAX_REGION_PIXELS = 40_000_000   # cap on rendered picture pixels
JPEG_QUALITY = 92
PNG_KEEP_BYTES = 350_000         # PNG at or below this size is always kept
PNG_GRAPHIC_RATIO = 0.30         # PNG/raw below this = flat graphic -> always PNG
JPEG_WIN_RATIO = 0.60            # photographic content: JPEG only if < 60 % of the PNG size
WORD_MAX_PAGE_PT = 1583.0        # Word's limit is 22 in = 1584 pt
MIN_FONT_SIZE_PT = 0.5
FIT_TEXT_WIDTH = True            # match span width with w:spacing (Arial/Times/Courier)
TEXT_BOX_HEIGHT_FACTOR = 1.45    # box height = factor * font size (never clips)
PARALLEL_MIN_PAGES = 6           # use worker processes from this many pages on
                                 # (PDF_TO_WORD_WORKERS=1 forces single process)

# graphic-region detection
DETECT_ZOOM = 2.0                # zoom of the analysis render
DETECT_MAX_SIDE_PX = 3200        # cap on the analysis render size per side
PAPER_THRESHOLD = 253            # gray values >= this count as plain paper
H_GAP_PX = 2                     # bridge gaps up to this many px inside one object
V_GAP_PX = 2
REGION_PAD_PT = 0.75             # anti-aliasing margin around a region
MAX_PICTURES = 120               # per page; above this nearby regions are coarsened
MAX_COMPONENTS = 4000            # above this the page's artwork becomes one region
MAX_EXACT_MERGE = 600            # O(n^2) merging only up to this many rects
MAX_IMAGE_HINTS = 200
MAX_SPAN_REDACTS = 4000          # more spans than this -> page-wide text redaction
HIDDEN_DIFF_THR = 3              # gray difference that counts as "text is drawn here"

# tables
TABLES_ENABLED = os.environ.get("PDF_TO_WORD_TABLES", "1") != "0"
MAX_DRAWINGS_FOR_TABLES = 8000   # skip table detection on extremely busy vector pages
MAX_TABLE_CELLS = 6000
TABLE_MIN_SPANS = 2              # a "table" without text is just artwork
GRID_SNAP_PT = 1.2               # cell edges closer than this are the same grid line
GRID_NEAR_PT = 2.5               # "lies on a grid line" tolerance
TABLE_REGION_PAD_PT = 3.0        # graphics inside table bbox + pad are table furniture
GLYPH_DESCENT = 0.215            # descent as a fraction of font size (baseline placement)

#: Optional OCR hook.  Set to a callable(page) -> List[RawSpan] to get editable
#: text for image-only pages.  Spans it returns are drawn as editable text and
#: the corresponding area of the scan is painted white first.
OCR_PROVIDER: Optional[Callable[[object], List["RawSpan"]]] = None

EMU_PER_PT = 12700
EMU_PER_TWIP = 635

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
_NS_DECL = (
    'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
    'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
    'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" '
    'xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" '
    'xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"'
)

_PAPER_TABLE = bytes(0 if v >= PAPER_THRESHOLD else 1 for v in range(256))
_RUN_RE = re.compile(b"\x01(?:\x00{0,%d}\x01)*" % H_GAP_PX)


# ----------------------------------------------------------------------------
# Data classes
# ----------------------------------------------------------------------------
@dataclass
class RawSpan:
    """One run of identically styled text, in PDF points, top-left origin,
    in the *visual* (already page-rotated) coordinate system of page.rect."""
    text: str
    ox: float            # baseline start point
    oy: float
    dx: float            # unit writing direction (y axis points down)
    dy: float
    length: float        # advance length along the direction
    size: float          # font size, pt
    font: str            # raw PDF font name
    flags: int           # PyMuPDF font flags
    color: int           # 0xRRGGBB
    alpha: int = 255     # 0..255
    bbox: Tuple[float, float, float, float] = (0, 0, 0, 0)


@dataclass(frozen=True)
class FontChoice:
    family: str
    bold: bool
    italic: bool
    fallback: str                 # generic Word family used as altName
    metric: Optional[Tuple[str, str, str, str]]  # base-14 names (reg, bold, italic, bold-italic)


@dataclass
class _Gray:
    """A grayscale render of a page (analysis only, never written to the DOCX)."""
    w: int
    h: int
    stride: int
    ox: int              # pixel x of the pixmap's left edge (absolute, zoomed coords)
    oy: int
    zoom: float
    data: bytes


@dataclass
class TRun:
    """One styled run inside a table-cell paragraph."""
    sp: RawSpan
    pad: int = 0                       # spaces appended (gap to the next run on the line)
    underline: Optional[int] = None    # underline colour 0xRRGGBB, None = no underline


@dataclass
class TPara:
    runs: List[TRun]
    align: str = "left"                # left | center | right
    ind_left: float = 0.0              # pt, extra left indent inside the cell margin
    line_pt: float = 12.0              # exact line pitch, pt


@dataclass
class TCell:
    r: int                             # top-left grid row / column, spans in grid units
    c: int
    rs: int
    cs: int
    paras: List[TPara] = field(default_factory=list)
    fill: Optional[int] = None         # 0xRRGGBB
    borders: Dict[str, Optional[Tuple[int, int]]] = field(default_factory=dict)  # side -> (eighth-pt, colour)
    mar_top: float = 0.0
    mar_left: float = 0.0
    mar_right: float = 0.0


@dataclass
class TableData:
    """A table in absolute PDF page coordinates (pt).  Plain data (picklable)."""
    col_x: List[float]                 # grid column edges, len = columns + 1
    row_y: List[float]                 # grid row edges,    len = rows + 1
    cells: List[TCell]
    exact_rows: bool = False


@dataclass
class PageData:
    """Everything needed to build one Word section.  Plain data only, so it
    can be pickled between processes."""
    x0: float
    y0: float
    scale: float
    w_tw: int
    h_tw: int
    spans: List[RawSpan]
    pictures: List[tuple]     # (x_emu, y_emu, cx_emu, cy_emu, image_bytes), lowest z first
    degraded: bool
    tables: List[TableData] = field(default_factory=list)


# ----------------------------------------------------------------------------
# Font handling
# ----------------------------------------------------------------------------
_SUBSET_RE = re.compile(r"^[A-Z]{6}\+")
_CAMEL_RE = re.compile(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])")
_LATEX_RE = re.compile(r"^(cm|lm)(r|bx|ti|sl|ss|tt|b|sc|ex)\d*$")

_M_ARIAL = ("helv", "hebo", "heit", "hebi")
_M_TIMES = ("tiro", "tibo", "tiit", "tibi")
_M_COURIER = ("cour", "cobo", "coit", "cobi")

# key (lower-case alphanumerics) -> (Word family, metric group)
_ALIASES: Dict[str, Tuple[str, Optional[Tuple[str, str, str, str]]]] = {
    "arial": ("Arial", _M_ARIAL), "helvetica": ("Arial", _M_ARIAL),
    "helveticaneue": ("Arial", _M_ARIAL), "liberationsans": ("Arial", _M_ARIAL),
    "arimo": ("Arial", _M_ARIAL), "nimbussanl": ("Arial", _M_ARIAL),
    "nimbussans": ("Arial", _M_ARIAL), "freesans": ("Arial", _M_ARIAL),
    "times": ("Times New Roman", _M_TIMES), "timesnewroman": ("Times New Roman", _M_TIMES),
    "timesroman": ("Times New Roman", _M_TIMES), "liberationserif": ("Times New Roman", _M_TIMES),
    "tinos": ("Times New Roman", _M_TIMES), "nimbusromno9l": ("Times New Roman", _M_TIMES),
    "nimbusroman": ("Times New Roman", _M_TIMES), "freeserif": ("Times New Roman", _M_TIMES),
    "courier": ("Courier New", _M_COURIER), "couriernew": ("Courier New", _M_COURIER),
    "liberationmono": ("Courier New", _M_COURIER), "cousine": ("Courier New", _M_COURIER),
    "nimbusmonol": ("Courier New", _M_COURIER), "freemono": ("Courier New", _M_COURIER),
    "symbol": ("Symbol", None),
}

# Distance (as a fraction of the font size) from the top of a Word text line to
# the baseline, single line spacing, for common Windows fonts (winAscent plus
# half the line gap).  Unknown fonts use the default.  Tweak freely.
_BASELINE_RATIO = {
    "arial": 0.922, "arial narrow": 0.922, "arial black": 1.10,
    "times new roman": 0.912, "courier new": 0.833, "calibri": 0.952,
    "calibri light": 0.952, "cambria": 0.950, "verdana": 1.005, "tahoma": 1.0,
    "segoe ui": 1.079, "georgia": 0.917, "trebuchet ms": 0.939,
    "consolas": 0.859, "century gothic": 1.006, "comic sans ms": 1.10,
    "symbol": 1.0, "garamond": 0.86,
}
_DEFAULT_BASELINE_RATIO = 0.93


def resolve_font(raw_name: str, flags: int) -> FontChoice:
    """Map a PDF font name (possibly 'ABCDEF+Arial-BoldMT') to a Word family."""
    name = _SUBSET_RE.sub("", raw_name or "").strip() or "Arial"
    bold = bool(flags & 16)
    italic = bool(flags & 2)

    head, sep, tail = name.partition("-")
    if not sep:
        head, sep, tail = name.partition(",")
    tail_l = tail.lower()

    # "Arial Bold Italic" style names (style words separated by spaces)
    m = re.match(r"^(.*?)\s+((?:bold|italic|oblique|regular)(?:\s+(?:bold|italic|oblique|regular))*)$",
                 head, re.I)
    if m:
        head, tail_l = m.group(1), tail_l + " " + m.group(2).lower()

    extras: List[str] = []
    rem = tail_l
    for w in ("semibold", "demibold"):
        if w in rem:
            extras.append(w.capitalize())
            rem = rem.replace(w, "")
    if "bold" in rem:
        bold = True
    if "italic" in rem or "oblique" in rem or re.search(r"\bital\b", rem):
        italic = True
    for w in ("bolditalic", "boldoblique", "bold", "italic", "oblique", "regular",
              "regu", "roman", "normal", "psmt", "ital", "mt", "ps"):
        rem = rem.replace(w, "")
    rem = re.sub(r"[^a-z0-9]+", " ", rem).strip()
    if rem:
        extras += [t.capitalize() for t in rem.split()]

    head = re.sub(r"(?<=[a-z])(PSMT|MT|PS)$", "", head)
    key = re.sub(r"[^a-z0-9]", "", head.lower())

    metric = None
    if key in _ALIASES:
        family, metric = _ALIASES[key]
    elif _LATEX_RE.match(key):
        family, metric = "Times New Roman", None
    else:
        family = _CAMEL_RE.sub(" ", head.replace("_", " ")).strip() or "Arial"
    if extras:
        family = family + " " + " ".join(extras)
        metric = None
        # "Arial Black", "Segoe UI Semibold" ... are already heavy faces:
        # adding w:b would make Word synthesize extra (wider) bold.
        if any(e.lower() in ("black", "heavy", "extrabold", "ultra", "semibold", "demibold")
               for e in extras):
            bold = False

    low = (name + " " + family).lower()
    if (flags & 8) or "mono" in low or "courier" in low or "consolas" in low:
        fallback = "Courier New"
    elif (flags & 4) or any(t in low for t in ("serif", "times", "roman", "georgia", "garamond", "cambria", "palatino")):
        fallback = "Times New Roman"
    else:
        fallback = "Arial"
    if "sans" in low:
        fallback = "Arial"
    return FontChoice(family, bold, italic, fallback, metric)


# ----------------------------------------------------------------------------
# Small XML helpers
# ----------------------------------------------------------------------------
_XML_BAD_RE = re.compile("[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]")


def _clean_text(s: str) -> str:
    return _XML_BAD_RE.sub("", s).replace("\t", " ").replace("\r", " ").replace("\n", " ")


def _esc_text(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _esc_attr(s: str) -> str:
    return _esc_text(s).replace('"', "&quot;")


class _Ids:
    """Document-unique ids (wp:docPr/@id) and a per-page z-order counter."""

    def __init__(self) -> None:
        self.docpr = 0
        self.z = 0

    def next_docpr(self) -> int:
        self.docpr += 1
        return self.docpr

    def reset_z(self) -> None:
        self.z = 0

    def next_z(self) -> int:
        self.z += 1
        return self.z


def _sect_pr_xml(w_tw: int, h_tw: int) -> str:
    """Section properties: own page size, orientation, zero margins.
    Child order follows CT_SectPr: type, pgSz, pgMar, cols."""
    orient = ' w:orient="landscape"' if w_tw > h_tw else ""
    return (
        '<w:sectPr><w:type w:val="nextPage"/>'
        f'<w:pgSz w:w="{w_tw}" w:h="{h_tw}"{orient}/>'
        '<w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" '
        'w:header="0" w:footer="0" w:gutter="0"/>'
        '<w:cols w:space="720"/></w:sectPr>'
    )


def _background_xml(rid: str, x_emu: int, y_emu: int, cx: int, cy: int,
                    ids: _Ids, page_no: int, part_no: int, z: int) -> str:
    """A floating picture BEHIND text, positioned relative to the PAGE.
    It covers only the area of one graphic region (image / vector artwork),
    never more, and has its own unique z value so overlapping pictures can
    not tie.  Every text box on the page has a higher z and behindDoc=0."""
    did = ids.next_docpr()
    return (
        "<w:r><w:rPr><w:noProof/></w:rPr><w:drawing>"
        '<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" '
        f'relativeHeight="{z}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1">'
        '<wp:simplePos x="0" y="0"/>'
        f'<wp:positionH relativeFrom="page"><wp:posOffset>{x_emu}</wp:posOffset></wp:positionH>'
        f'<wp:positionV relativeFrom="page"><wp:posOffset>{y_emu}</wp:posOffset></wp:positionV>'
        f'<wp:extent cx="{cx}" cy="{cy}"/>'
        '<wp:effectExtent l="0" t="0" r="0" b="0"/>'
        "<wp:wrapNone/>"
        f'<wp:docPr id="{did}" name="PDF page {page_no} graphic {part_no}" '
        f'descr="Graphic area {part_no} of PDF page {page_no} (text removed)"/>'
        '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>'
        '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        f'<pic:pic><pic:nvPicPr><pic:cNvPr id="{did}" name="graphic{page_no}_{part_no}"/><pic:cNvPicPr/></pic:nvPicPr>'
        f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
        f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
        '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'
        "</a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>"
    )


def _textbox_xml(*, offx: float, offy: float, w: float, h: float, rot_deg: float,
                 run_props: str, text: str, ids: _Ids, vert: str = "horz") -> str:
    """One floating, borderless, no-wrap, zero-inset editable text box.

    offx/offy/w/h are in points and describe the UNROTATED frame; rotation is
    applied by DrawingML about the frame centre (a:xfrm@rot, 60000ths of a
    degree, clockwise positive), which is what Word does as well.
    """
    cx = max(1, int(round(w * EMU_PER_PT)))
    cy = max(1, int(round(h * EMU_PER_PT)))
    px = int(round(offx * EMU_PER_PT))
    py = int(round(offy * EMU_PER_PT))
    rot = int(round((rot_deg % 360.0) * 60000)) % 21600000

    # effectExtent: how far the rotated shape sticks out of the unrotated frame
    rad = math.radians(rot_deg)
    bw = abs(w * math.cos(rad)) + abs(h * math.sin(rad))
    bh = abs(w * math.sin(rad)) + abs(h * math.cos(rad))
    ex = max(0, int(round((bw - w) / 2 * EMU_PER_PT)))
    ey = max(0, int(round((bh - h) / 2 * EMU_PER_PT)))

    did = ids.next_docpr()
    z = ids.next_z()
    rot_attr = f' rot="{rot}"' if rot else ""
    return (
        "<w:r><w:rPr><w:noProof/></w:rPr><w:drawing>"
        '<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" '
        f'relativeHeight="{z}" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">'
        '<wp:simplePos x="0" y="0"/>'
        f'<wp:positionH relativeFrom="page"><wp:posOffset>{px}</wp:posOffset></wp:positionH>'
        f'<wp:positionV relativeFrom="page"><wp:posOffset>{py}</wp:posOffset></wp:positionV>'
        f'<wp:extent cx="{cx}" cy="{cy}"/>'
        f'<wp:effectExtent l="{ex}" t="{ey}" r="{ex}" b="{ey}"/>'
        "<wp:wrapNone/>"
        f'<wp:docPr id="{did}" name="Text {did}"/>'
        "<wp:cNvGraphicFramePr/>"
        '<a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape">'
        '<wps:wsp><wps:cNvSpPr txBox="1"/>'
        f'<wps:spPr><a:xfrm{rot_attr}><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
        '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr>'
        "<wps:txbx><w:txbxContent><w:p><w:pPr>"
        '<w:snapToGrid w:val="0"/>'
        '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>'
        '<w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="left"/>'
        "</w:pPr><w:r><w:rPr>" + run_props + "</w:rPr>"
        f'<w:t xml:space="preserve">{_esc_text(text)}</w:t></w:r></w:p></w:txbxContent></wps:txbx>'
        f'<wps:bodyPr rot="0" vert="{vert}" wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" '
        'anchor="t" anchorCtr="0"><a:noAutofit/></wps:bodyPr>'
        "</wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>"
    )


# ----------------------------------------------------------------------------
# PDF side: text extraction
# ----------------------------------------------------------------------------
def _extract_spans(page) -> List[RawSpan]:
    """All non-blank text spans of a page (visual coordinates)."""
    flags = getattr(fitz, "TEXT_PRESERVE_WHITESPACE", 2) | getattr(fitz, "TEXT_MEDIABOX_CLIP", 64)
    data = page.get_text("dict", flags=flags)
    prect = page.rect
    out: List[RawSpan] = []
    for block in data.get("blocks", ()):
        if block.get("type", 0) != 0:
            continue
        for line in block.get("lines", ()):
            dx, dy = line.get("dir", (1.0, 0.0))
            n = math.hypot(dx, dy) or 1.0
            dx, dy = dx / n, dy / n
            for sp in line.get("spans", ()):
                text = sp.get("text", "")
                size = float(sp.get("size", 0) or 0)
                if not text or not text.strip() or size < MIN_FONT_SIZE_PT:
                    continue
                x0, y0, x1, y1 = sp["bbox"]
                if x1 < prect.x0 or x0 > prect.x1 or y1 < prect.y0 or y0 > prect.y1:
                    continue  # completely off the page
                origin = sp.get("origin")
                if origin is None:
                    origin = (x0, y1 - 0.2 * size)
                # Advance length along the writing direction.
                if abs(dy) < 1e-3:
                    length = x1 - x0
                elif abs(dx) < 1e-3:
                    length = y1 - y0
                else:
                    c, s = abs(dx), abs(dy)
                    hs = (abs(sp.get("ascender", 0.9)) + abs(sp.get("descender", 0.2))) * size
                    det = c * c - s * s
                    if abs(det) > 0.3:
                        length = ((x1 - x0) * c - (y1 - y0) * s) / det
                    else:
                        length = math.hypot(x1 - x0, y1 - y0) - hs
                if length <= 0:
                    length = max(x1 - x0, y1 - y0)
                alpha = sp.get("alpha", 255)
                out.append(RawSpan(
                    text=text, ox=float(origin[0]), oy=float(origin[1]), dx=dx, dy=dy,
                    length=float(length), size=size, font=sp.get("font", "") or "",
                    flags=int(sp.get("flags", 0)), color=int(sp.get("color", 0)) & 0xFFFFFF,
                    alpha=int(alpha) if alpha is not None else 255,
                    bbox=(x0, y0, x1, y1)))
    return out


def _dedupe_spans(spans: List[RawSpan]) -> List[RawSpan]:
    """Drop exact duplicates (fake bold / shadow tricks draw the same text twice
    at the same place); in Word they would just double the text."""
    seen = set()
    out: List[RawSpan] = []
    for sp in spans:
        key = (sp.text, round(sp.ox * 2), round(sp.oy * 2), round(sp.size * 10), sp.color)
        if key in seen:
            continue
        seen.add(key)
        out.append(sp)
    return out


def _drop_invisible_spans(page, spans: List[RawSpan]) -> List[RawSpan]:
    """Remove spans that are only an invisible text layer (render mode 3 /
    zero opacity), typically the OCR layer of a scanned PDF.  Drawing them as
    visible Word text would print everything twice on top of the scan."""
    if not spans or page.rotation != 0:
        return spans
    try:
        trace = page.get_texttrace()
    except Exception:
        return spans
    invisible, visible = [], []
    for t in trace:
        r = fitz.Rect(t.get("bbox", (0, 0, 0, 0)))
        if t.get("type") == 3 or t.get("opacity", 1) == 0:
            invisible.append(r)
        else:
            visible.append(r)
    if not invisible:
        return spans

    def inside(pt, rects):
        return any(r.x0 <= pt[0] <= r.x1 and r.y0 <= pt[1] <= r.y1 for r in rects)

    kept = []
    for sp in spans:
        c = ((sp.bbox[0] + sp.bbox[2]) / 2, (sp.bbox[1] + sp.bbox[3]) / 2)
        if inside(c, invisible) and not inside(c, visible):
            continue
        kept.append(sp)
    return kept


# ----------------------------------------------------------------------------
# PDF side: text removal
# ----------------------------------------------------------------------------
_HAS_GRAPHICS_FLAG = hasattr(fitz, "PDF_REDACT_LINE_ART_NONE")
_HAS_TABLE_REDACT = _HAS_GRAPHICS_FLAG and hasattr(fitz, "PDF_REDACT_LINE_ART_REMOVE_IF_COVERED")


def _redact_apply(page) -> bool:
    """Apply the pending redactions of `page`, text only: images and vector
    line art are left alone.  Returns False if this PyMuPDF cannot do that."""
    img_none = getattr(fitz, "PDF_REDACT_IMAGE_NONE", 0)
    gfx_none = getattr(fitz, "PDF_REDACT_LINE_ART_NONE", 0)
    for kwargs in ({"images": img_none, "graphics": gfx_none}, {"images": img_none}):
        try:
            page.apply_redactions(**kwargs)
            return True
        except TypeError:
            continue  # this PyMuPDF has no such argument; try the older form
    return False


def _strip_text_pagewide(page) -> bool:
    """Remove ALL text from `page` (a work copy) with one redaction covering the
    union of the visual page rect and the media/crop boxes (so page /Rotate
    cannot make us miss anything), images=NONE and graphics=NONE."""
    rect = fitz.Rect(page.rect) | fitz.Rect(page.mediabox) | fitz.Rect(page.cropbox)
    rect = fitz.Rect(rect.x0 - 100, rect.y0 - 100, rect.x1 + 100, rect.y1 + 100)
    page.add_redact_annot(rect, fill=False)
    return _redact_apply(page)


def _strip_text(page, spans: List[RawSpan], pad: float = 0.5) -> Tuple[bool, bool]:
    """Remove text from the work copy `page`.  Returns (ok, pagewide).

    Normal case: one tiny redaction per extracted span (its glyph area only),
    so images and line art elsewhere are never within a redaction rectangle.
    Page-wide redaction is used for rotated pages, pages with a huge number of
    spans, and when the per-span attempt fails."""
    if spans and page.rotation == 0 and len(spans) <= MAX_SPAN_REDACTS:
        try:
            pr = fitz.Rect(page.rect)
            added = 0
            for sp in spans:
                x0, y0, x1, y1 = sp.bbox
                r = fitz.Rect(max(pr.x0, x0 - pad), max(pr.y0, y0 - pad),
                              min(pr.x1, x1 + pad), min(pr.y1, y1 + pad))
                if r.x1 - r.x0 < 0.1 or r.y1 - r.y0 < 0.1:
                    continue
                page.add_redact_annot(r, fill=False)
                added += 1
            if added and _redact_apply(page):
                return True, False
        except Exception:
            pass  # pending annotations (if any) are applied by the page-wide pass
    return _strip_text_pagewide(page), True


def _remaining_text_rects(page) -> List["fitz.Rect"]:
    try:
        return [fitz.Rect(w[:4]) for w in page.get_text("words")]
    except Exception:
        return []


def _hits_rects(sp: RawSpan, rects) -> bool:
    cx, cy = (sp.bbox[0] + sp.bbox[2]) / 2, (sp.bbox[1] + sp.bbox[3]) / 2
    return any(r.x0 <= cx <= r.x1 and r.y0 <= cy <= r.y1 for r in rects)


# ----------------------------------------------------------------------------
# PDF side: analysis renders, visibility test
# ----------------------------------------------------------------------------
def _render_gray(page, zoom: float) -> Optional[_Gray]:
    try:
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY, alpha=False)
        data = pix.samples
        if not isinstance(data, (bytes, bytearray)):
            data = bytes(data)
        return _Gray(pix.width, pix.height, getattr(pix, "stride", pix.width),
                     int(getattr(pix, "x", 0)), int(getattr(pix, "y", 0)), zoom, bytes(data))
    except Exception:
        return None


def _text_visible(sp: RawSpan, a: _Gray, b: _Gray) -> bool:
    """True if rendering with and without this span's text differs inside its
    box, i.e. the text is really drawn (not hidden/clipped/invisible)."""
    z = a.zoom
    x0 = max(0, int(math.floor(sp.bbox[0] * z)) - a.ox - 1)
    x1 = min(a.w, int(math.ceil(sp.bbox[2] * z)) - a.ox + 1)
    y0 = max(0, int(math.floor(sp.bbox[1] * z)) - a.oy - 1)
    y1 = min(a.h, int(math.ceil(sp.bbox[3] * z)) - a.oy + 1)
    if x1 <= x0 or y1 <= y0:
        return True  # cannot judge -> keep the text
    da, db, st = a.data, b.data, a.stride
    for y in range(y0, y1):
        o = y * st
        ra = da[o + x0:o + x1]
        rb = db[o + x0:o + x1]
        if ra != rb:
            for p, q in zip(ra, rb):
                if abs(p - q) >= HIDDEN_DIFF_THR:
                    return True
    return False


def _drop_hidden_spans(spans: List[RawSpan], a: Optional[_Gray], b: Optional[_Gray]) -> List[RawSpan]:
    """Drop spans that are not visible in the PDF (occluded by an opaque object,
    clipped away, same colour as the background ...).  Safeguards: if the two
    renders are identical (text removal did nothing) or nearly everything would
    be dropped, the test is not trusted and all spans are kept."""
    if a is None or b is None:
        return spans
    if (a.w, a.h, a.stride, a.ox, a.oy) != (b.w, b.h, b.stride, b.ox, b.oy):
        return spans
    if a.data == b.data:
        return spans
    kept = [sp for sp in spans if _text_visible(sp, a, b)]
    if len(spans) >= 2 and len(kept) < 0.02 * len(spans):
        return spans
    return kept


# ----------------------------------------------------------------------------
# PDF side: graphic regions (hybrid: placed images + pixel connectivity)
# ----------------------------------------------------------------------------
def _inter(a, b):
    x0, y0, x1, y1 = max(a.x0, b.x0), max(a.y0, b.y0), min(a.x1, b.x1), min(a.y1, b.y1)
    return fitz.Rect(x0, y0, x1, y1) if (x1 - x0 > 0.01 and y1 - y0 > 0.01) else None


def _image_hints(page) -> List[Tuple["fitz.Rect", float]]:
    """Placed raster images of the page as (visible rect, native zoom).  Used as
    a HINT only: to keep one raster image together as one tight picture and to
    render it at its native resolution.  Skipped on rotated pages."""
    try:
        if page.rotation != 0:
            return []
        infos = page.get_image_info()
    except Exception:
        return []
    prect = fitz.Rect(page.rect)
    out: List[Tuple["fitz.Rect", float]] = []
    for inf in infos:
        try:
            bb = fitz.Rect(inf.get("bbox", (0, 0, 0, 0)))
            r = _inter(bb, prect)
            if r is None or r.width * r.height < 16:
                continue
            bw, bh = bb.width, bb.height
            iw, ih = float(inf.get("width", 0) or 0), float(inf.get("height", 0) or 0)
            nz = math.sqrt((iw * ih) / (bw * bh)) if (bw > 0 and bh > 0 and iw > 0 and ih > 0) else 0.0
            out.append((r, nz))
        except Exception:
            continue
    out.sort(key=lambda h: h[0].width * h[0].height, reverse=True)
    return out[:MAX_IMAGE_HINTS]


def _find_components(g: _Gray, valid_w: int, valid_h: int) -> List[Tuple[int, int, int, int]]:
    """True connected components (8-connectivity, with a tiny anti-aliasing
    bridge of H_GAP_PX / V_GAP_PX) of everything that is not plain paper.
    Run-length based union-find: no per-pixel Python loop.  Returns
    (x0, x1_exclusive, y0, y1_inclusive) in pixel coordinates of `g`.

    Only the interior is measured (whole pixels, minus a 1 px ring): a page
    whose size is not a whole number of pixels has a partly covered last
    column/row with grey edge values that would otherwise make EVERY page look
    full of content.  The region padding re-adds the margin."""
    w, stride, data = g.w, g.stride, g.data
    x_lo, y_lo = 1, 1
    x_hi = min(w, valid_w) - 1
    y_hi = min(g.h, valid_h) - 1
    if x_hi - x_lo < 1 or y_hi - y_lo < 1:
        return []

    parent: List[int] = []
    box: List[List[int]] = []

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def union(a: int, b: int) -> None:
        ra, rb = find(a), find(b)
        if ra == rb:
            return
        if ra > rb:
            ra, rb = rb, ra
        parent[rb] = ra
        A, B = box[ra], box[rb]
        if B[0] < A[0]:
            A[0] = B[0]
        if B[1] > A[1]:
            A[1] = B[1]
        if B[2] < A[2]:
            A[2] = B[2]
        if B[3] > A[3]:
            A[3] = B[3]

    window: List[Tuple[int, List[Tuple[int, int, int]]]] = []   # (y, runs) of recent rows
    for y in range(y_lo, y_hi):
        base = y * stride
        mask = data[base + x_lo:base + x_hi].translate(_PAPER_TABLE)
        if b"\x01" not in mask:
            continue
        runs: List[Tuple[int, int, int]] = []
        for m in _RUN_RE.finditer(mask):
            s, e = m.start() + x_lo, m.end() + x_lo
            rid = len(parent)
            parent.append(rid)
            box.append([s, e, y, y])
            runs.append((s, e, rid))
        window = [(py, pr) for (py, pr) in window if y - py <= V_GAP_PX + 1]
        for _py, prow in window:
            j, npr = 0, len(prow)
            for s, e, rid in runs:
                while j < npr and prow[j][1] < s:
                    j += 1
                k = j
                while k < npr and prow[k][0] <= e:
                    union(rid, prow[k][2])
                    k += 1
        window.append((y, runs))

    comps = []
    for i in range(len(parent)):
        if parent[i] == i:
            b = box[i]
            comps.append((b[0], b[1], b[2], b[3]))
    return comps


def _comp_rect(c: Tuple[int, int, int, int], g: _Gray) -> "fitz.Rect":
    return fitz.Rect((g.ox + c[0]) / g.zoom, (g.oy + c[2]) / g.zoom,
                     (g.ox + c[1]) / g.zoom, (g.oy + c[3] + 1) / g.zoom)


def _group_by_images(boxes: List["fitz.Rect"], hints) -> List["fitz.Rect"]:
    """Pixel components whose centre lies inside a placed image are merged into
    ONE region: the union of their tight ink boxes (never the image's nominal
    rectangle, which may contain transparent or white margins).  Smaller images
    claim their components first, so a logo on a large background image stays
    separate from the background's own components until real overlap merges
    them.  Everything else (vector art, rules, boxes) stays one region per
    connected component."""
    if not hints or not boxes:
        return list(boxes)
    n = len(boxes)
    assigned = [False] * n
    out: List["fitz.Rect"] = []
    centres = [((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2) for b in boxes]
    for hr, _nz in sorted(hints, key=lambda h: h[0].width * h[0].height):
        hx0, hy0, hx1, hy1 = hr.x0 - 1.0, hr.y0 - 1.0, hr.x1 + 1.0, hr.y1 + 1.0
        ux0 = uy0 = float("inf")
        ux1 = uy1 = float("-inf")
        found = False
        for i in range(n):
            if assigned[i]:
                continue
            cx, cy = centres[i]
            if hx0 <= cx <= hx1 and hy0 <= cy <= hy1:
                assigned[i] = True
                found = True
                b = boxes[i]
                ux0, uy0 = min(ux0, b.x0), min(uy0, b.y0)
                ux1, uy1 = max(ux1, b.x1), max(uy1, b.y1)
        if found:
            out.append(fitz.Rect(ux0, uy0, ux1, uy1))
    out.extend(b for i, b in enumerate(boxes) if not assigned[i])
    return out


def _merge_rects(rects, gap: float = 0.0):
    """Merge rectangles that overlap or lie within `gap` points of each other,
    until the remaining ones are pairwise separate.  O(n^2): small n only."""
    rects = list(rects)
    changed = True
    while changed:
        changed = False
        out = []
        for r in rects:
            for i, o in enumerate(out):
                if r.x0 <= o.x1 + gap and o.x0 <= r.x1 + gap and r.y0 <= o.y1 + gap and o.y0 <= r.y1 + gap:
                    out[i] = fitz.Rect(min(o.x0, r.x0), min(o.y0, r.y0), max(o.x1, r.x1), max(o.y1, r.y1))
                    changed = True
                    break
            else:
                out.append(r)
        rects = out
    return rects


def _cluster_rects(rects, cell: float):
    """Approximate, near-linear merging for large rect counts: rectangles that
    touch a common grid cell are united."""
    n = len(rects)
    parent = list(range(n))

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    owner: Dict[Tuple[int, int], int] = {}
    for i, r in enumerate(rects):
        ix0, ix1 = int(r.x0 // cell), int(r.x1 // cell)
        iy0, iy1 = int(r.y0 // cell), int(r.y1 // cell)
        for ix in range(ix0, ix1 + 1):
            for iy in range(iy0, iy1 + 1):
                j = owner.get((ix, iy))
                if j is None:
                    owner[(ix, iy)] = i
                else:
                    a, b = find(i), find(j)
                    if a != b:
                        parent[max(a, b)] = min(a, b)
    groups: Dict[int, "fitz.Rect"] = {}
    for i, r in enumerate(rects):
        k = find(i)
        g = groups.get(k)
        groups[k] = fitz.Rect(r) if g is None else fitz.Rect(
            min(g.x0, r.x0), min(g.y0, r.y0), max(g.x1, r.x1), max(g.y1, r.y1))
    return list(groups.values())


def _consolidate(rects, cap: int):
    """Merge regions that really overlap (opaque pictures must not cover each
    other).  Only if there are still more than `cap` pictures are NEARBY
    regions coarsened, with a growing distance, to keep the DOCX usable."""
    rects = list(rects)
    if not rects:
        return rects
    ux0 = min(r.x0 for r in rects)
    uy0 = min(r.y0 for r in rects)
    ux1 = max(r.x1 for r in rects)
    uy1 = max(r.y1 for r in rects)
    maxdim = max(ux1 - ux0, uy1 - uy0, 1.0)
    min_cell = maxdim / 150.0

    if len(rects) <= MAX_EXACT_MERGE:
        rects = _merge_rects(rects, 0.0)
    else:
        rects = _cluster_rects(rects, max(6.0, min_cell))
        if len(rects) <= MAX_EXACT_MERGE:
            rects = _merge_rects(rects, 0.0)
    gap = 4.0
    while len(rects) > cap:
        if len(rects) <= MAX_EXACT_MERGE:
            rects = _merge_rects(rects, gap)
        else:
            rects = _cluster_rects(rects, max(gap * 2.0, min_cell))
        gap *= 2.5
        if gap > 4 * maxdim:
            rects = [fitz.Rect(ux0, uy0, ux1, uy1)]
            break
    rects.sort(key=lambda r: -(r.width * r.height))   # big (background-like) first = lowest z
    return rects


def _raster_info(r: "fitz.Rect", hints) -> Tuple[bool, float]:
    """(is raster-backed, native zoom) of a final region: placed images that
    cover a substantial part of the region decide it."""
    area = max(r.width * r.height, 1e-6)
    best, raster = 0.0, False
    for hr, nz in hints:
        i = _inter(r, hr)
        if i is not None and i.width * i.height >= 0.3 * area:
            raster = True
            best = max(best, nz)
    return raster, best


def _graphics_regions(g: Optional[_Gray], prect, hints):
    """Tight rectangles around the page's real artwork, as a list of
    (rect, raster_backed, native_zoom).

    * measured on the TEXT-FREE (and table-furniture-free) render, so text and
      table lines are not part of any region by construction;
    * objects are true pixel-connected components: objects separated by even a
      narrow gap stay separate, and a small logo stays a small logo;
    * placed raster images (PDF object info) keep their own pixels together as
      one tight picture; regions are merged only when they really overlap.

    Returns [] for a blank page and None if the measurement itself failed
    (the caller then uses the whole page)."""
    if g is None:
        return None
    try:
        comps = _find_components(g, int(prect.width * g.zoom), int(prect.height * g.zoom))
    except Exception:
        return None
    if not comps:
        return []
    boxes = [_comp_rect(c, g) for c in comps]
    if len(boxes) > MAX_COMPONENTS:      # extremely busy vector page: one artwork region
        groups = [fitz.Rect(min(b.x0 for b in boxes), min(b.y0 for b in boxes),
                            max(b.x1 for b in boxes), max(b.y1 for b in boxes))]
    else:
        groups = _group_by_images(boxes, hints)
    padded = []
    for r in groups:
        r = _inter(fitz.Rect(r.x0 - REGION_PAD_PT, r.y0 - REGION_PAD_PT,
                             r.x1 + REGION_PAD_PT, r.y1 + REGION_PAD_PT), prect)
        if r is not None:
            padded.append(r)
    final = _consolidate(padded, MAX_PICTURES)
    out = []
    for r in final:
        raster, nz = _raster_info(r, hints)
        out.append((r, raster, nz))
    return out


def _region_zoom(r: "fitz.Rect", raster: bool, native_zoom: float) -> float:
    """Render scale of one region: vector artwork at BACKGROUND_DPI, raster
    images at their native resolution (between MIN_RASTER_DPI and MAX_IMAGE_DPI),
    capped by picture size."""
    z = BACKGROUND_DPI / 72.0
    if raster and native_zoom > 0:
        z = max(min(native_zoom, MAX_IMAGE_DPI / 72.0), MIN_RASTER_DPI / 72.0)
    side = max(r.width, r.height, 1.0)
    z = min(z, MAX_BG_SIDE_PX / side)
    z = min(z, math.sqrt(MAX_REGION_PIXELS / max(r.width * r.height, 1.0)))
    return max(z, 0.25)


def _encode_picture(pix) -> Optional[bytes]:
    """PNG (default) or JPEG bytes for a rendered picture, or None if it is
    pure paper.  PNG is kept for logos, diagrams, line art, screenshots and
    anything with text (they compress well as PNG).  JPEG is only used for
    photographic content: the PNG compresses poorly AND JPEG is much smaller."""
    samples = pix.samples
    if not isinstance(samples, (bytes, bytearray)):
        samples = bytes(samples)
    if not samples.strip(b"\xfd\xfe\xff"):      # (nearly) pure white: nothing to draw
        return None
    png = pix.tobytes("png")
    if len(png) <= PNG_KEEP_BYTES or len(png) < PNG_GRAPHIC_RATIO * len(samples):
        return png
    try:
        try:
            jpg = pix.tobytes("jpeg", jpg_quality=JPEG_QUALITY)
        except TypeError:
            jpg = pix.tobytes("jpeg")
    except Exception:
        return png
    return jpg if len(jpg) < JPEG_WIN_RATIO * len(png) else png


# ----------------------------------------------------------------------------
# PDF side: TABLES  (detect -> rebuild as real Word tables -> remove furniture)
# ----------------------------------------------------------------------------
def _color_int(c) -> Optional[int]:
    """PyMuPDF colour (gray / rgb / cmyk tuple of floats 0..1) -> 0xRRGGBB."""
    if c is None:
        return None
    try:
        vals = [float(c)] if isinstance(c, (int, float)) else [float(v) for v in c]
        if len(vals) == 1:
            r = g = b = vals[0]
        elif len(vals) == 3:
            r, g, b = vals
        elif len(vals) == 4:
            cc, m, y, k = vals
            r, g, b = (1 - cc) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k)
        else:
            return None
        cl = lambda v: int(round(max(0.0, min(1.0, v)) * 255))
        return (cl(r) << 16) | (cl(g) << 8) | cl(b)
    except Exception:
        return None


def _blend_white(rgb: int, opacity: float) -> int:
    if opacity >= 0.999:
        return rgb
    o = max(0.0, min(1.0, opacity))
    ch = lambda v: int(round(v * o + 255 * (1 - o)))
    return (ch((rgb >> 16) & 255) << 16) | (ch((rgb >> 8) & 255) << 8) | ch(rgb & 255)


def _snap_edges(values, tol: float = GRID_SNAP_PT) -> List[float]:
    """Cluster nearly equal coordinates into grid lines (mean of each cluster)."""
    vals = sorted(values)
    groups: List[List[float]] = []
    for v in vals:
        if groups and v - groups[-1][-1] <= tol:
            groups[-1].append(v)
        else:
            groups.append([v])
    return [sum(g) / len(g) for g in groups]


def _edge_index(edges: List[float], v: float, tol: float = GRID_NEAR_PT) -> int:
    best = min(range(len(edges)), key=lambda i: abs(edges[i] - v))
    return best if abs(edges[best] - v) <= tol else -1


def _locate(edges: List[float], v: float) -> int:
    i = bisect.bisect_right(edges, v + 0.5) - 1
    return i if 0 <= i < len(edges) - 1 else -1


def _near(edges: List[float], v: float, tol: float = GRID_NEAR_PT) -> bool:
    return any(abs(e - v) <= tol for e in edges)


def _border_for(segs, orient: str, pos: float, a: float, b: float) -> Optional[Tuple[int, int]]:
    """Border (eighths of a point, colour) along one cell edge, from the table's
    drawn line segments; None when no line is drawn there."""
    best = None
    for (o, p, sa, sb, w, col) in segs:
        if o != orient or abs(p - pos) > max(1.5, w * 0.5 + 1.0):
            continue
        if min(b, sb) - max(a, sa) >= 0.5 * (b - a):
            if best is None or w >= best[0]:
                best = (w, col)
    if best is None:
        return None
    return (max(2, min(96, int(round(max(best[0], 0.25) * 8)))), best[1])


def _build_cell_content(cspans: List[RawSpan], crect, underline_map: Dict[int, int]):
    """Spans of one cell -> paragraphs (one per PDF text line) + cell margins.

    Alignment, left/right margins and the top margin are derived from where the
    text really sits in the cell, so Word reproduces the PDF position.  Every
    paragraph uses an EXACT line pitch (the PDF's), so the row never grows."""
    if not cspans:
        return [], 0.0, 0.0, 0.0
    lines: List[list] = []                       # [baseline, size, [spans]]
    for sp in sorted(cspans, key=lambda s: (s.oy, s.ox)):
        for ln in lines:
            if abs(sp.oy - ln[0]) <= 0.35 * max(sp.size, ln[1]):
                ln[2].append(sp)
                ln[1] = max(ln[1], sp.size)
                break
        else:
            lines.append([sp.oy, sp.size, [sp]])
    lines.sort(key=lambda l: l[0])
    cw = max(crect.x1 - crect.x0, 1.0)
    ch = max(crect.y1 - crect.y0, 1.0)

    infos = []
    for oy, size, sps in lines:
        sps.sort(key=lambda s: s.ox)
        runs: List[TRun] = []
        for i, sp in enumerate(sps):
            pad = 0
            if i + 1 < len(sps):
                gap = sps[i + 1].ox - (sp.ox + sp.length)
                if gap > 0.2 * size and not sp.text.endswith(" ") and not sps[i + 1].text.startswith(" "):
                    pad = min(8, max(1, int(round(gap / (0.28 * size)))))
            runs.append(TRun(sp, pad, underline_map.get(id(sp))))
        x0 = sps[0].ox
        x1 = max(s.ox + s.length for s in sps)
        infos.append((oy, size, runs, x0, x1))

    n = len(infos)
    pitches: List[float] = []
    for i in range(n):
        if i > 0:
            L = infos[i][0] - infos[i - 1][0]
        elif n > 1:
            L = infos[1][0] - infos[0][0]
        else:
            L = 1.2 * infos[0][1]
        size = infos[i][1]
        pitches.append(max(size * 1.0, min(L, size * 3.5)))
    if n == 1:
        pitches[0] = min(pitches[0], max(ch, infos[0][1]))

    paras: List[TPara] = []
    lefts, rights = [], []
    meta = []
    for (oy, size, runs, x0, x1) in infos:
        lg, rg = x0 - crect.x0, crect.x1 - x1
        if abs(lg - rg) <= 2.0 + 0.02 * cw and min(lg, rg) > 3.0:
            al = "center"
        elif rg < lg * 0.5 and lg > 10.0 and rg < 12.0:
            al = "right"
        else:
            al = "left"
        meta.append((al, lg, rg))
        if al == "left":
            lefts.append(lg)
        elif al == "right":
            rights.append(rg)
    mar_left = min(max(0.0, min(lefts)), cw * 0.6) if lefts else 0.0
    mar_right = min(max(0.0, min(rights)), cw * 0.6) if rights else 0.0
    for i, (oy, size, runs, x0, x1) in enumerate(infos):
        al, lg, rg = meta[i]
        ind = max(0.0, lg - mar_left) if al == "left" else 0.0
        paras.append(TPara(runs, al, ind, pitches[i]))

    top = (infos[0][0] - crect.y0) - (pitches[0] - GLYPH_DESCENT * infos[0][1])
    total = sum(pitches)
    if top + total > ch:
        top = ch - total
    return paras, max(0.0, top), mar_left, mar_right


def _build_table(tab, spans: List[RawSpan], claimed: Set[int], drs, hints, prect):
    """Build one TableData from a PyMuPDF table.  Returns
    (TableData, claimed_span_indexes, redaction_rect, drawings_to_redraw) or None."""
    raw = []
    for c in (tab.cells or []):
        if c:
            raw.append(fitz.Rect(c))
    if len(raw) < 4:
        return None
    xs = _snap_edges([r.x0 for r in raw] + [r.x1 for r in raw])
    ys = _snap_edges([r.y0 for r in raw] + [r.y1 for r in raw])
    ncol, nrow = len(xs) - 1, len(ys) - 1
    if ncol < 2 or nrow < 2 or ncol * nrow > MAX_TABLE_CELLS:
        return None

    # ---- grid of cells (merged cells span several grid positions)
    occ: List[List[Optional[TCell]]] = [[None] * ncol for _ in range(nrow)]
    cells: List[TCell] = []
    for r in raw:
        c0, c1 = _edge_index(xs, r.x0), _edge_index(xs, r.x1)
        r0, r1 = _edge_index(ys, r.y0), _edge_index(ys, r.y1)
        if min(c0, c1, r0, r1) < 0 or c1 <= c0 or r1 <= r0:
            continue
        for rr in range(r0, r1):
            for cc in range(c0, c1):
                if occ[rr][cc] is not None:
                    return None             # overlapping cells: not a clean grid
        cell = TCell(r0, c0, r1 - r0, c1 - c0)
        for rr in range(r0, r1):
            for cc in range(c0, c1):
                occ[rr][cc] = cell
        cells.append(cell)
    for rr in range(nrow):                  # holes -> empty 1x1 cells
        for cc in range(ncol):
            if occ[rr][cc] is None:
                cell = TCell(rr, cc, 1, 1)
                occ[rr][cc] = cell
                cells.append(cell)

    tbox = fitz.Rect(xs[0], ys[0], xs[-1], ys[-1])
    region = fitz.Rect(tbox.x0 - TABLE_REGION_PAD_PT, tbox.y0 - TABLE_REGION_PAD_PT,
                       tbox.x1 + TABLE_REGION_PAD_PT, tbox.y1 + TABLE_REGION_PAD_PT)

    def cell_rect(cell: TCell):
        return fitz.Rect(xs[cell.c], ys[cell.r], xs[cell.c + cell.cs], ys[cell.r + cell.rs])

    # ---- assign (horizontal) spans to cells
    cell_spans: Dict[int, List[RawSpan]] = {}
    mine: Set[int] = set()
    all_spans: List[Tuple[RawSpan, TCell]] = []
    for idx, sp in enumerate(spans):
        if idx in claimed:
            continue
        if abs(sp.dy) > 1e-3 or sp.dx <= 0:
            continue                        # rotated / vertical text stays a text box
        cx, cy = (sp.bbox[0] + sp.bbox[2]) / 2, (sp.bbox[1] + sp.bbox[3]) / 2
        if not (tbox.x0 - 0.5 <= cx <= tbox.x1 + 0.5 and tbox.y0 - 0.5 <= cy <= tbox.y1 + 0.5):
            continue
        ci, ri = _locate(xs, cx), _locate(ys, cy)
        if ci < 0 or ri < 0:
            continue
        cell = occ[ri][ci]
        cell_spans.setdefault(id(cell), []).append(sp)
        all_spans.append((sp, cell))
        mine.add(idx)
    if len(mine) < TABLE_MIN_SPANS:
        return None

    # ---- classify the vector drawings inside the table region
    segs: List[tuple] = []          # (orient, pos, a, b, width, colour) = borders
    fills: List[tuple] = []         # (rect, colour, opacity)
    ul_cands: List[tuple] = []      # (y, x0, x1, colour, drawing)   underlines
    others: List[dict] = []         # drawings that must stay artwork
    for d in drs:
        try:
            rect = fitz.Rect(d["rect"])
            if not (rect.x0 >= region.x0 and rect.y0 >= region.y0 and rect.x1 <= region.x1 and rect.y1 <= region.y1):
                continue
            stroke = _color_int(d.get("color"))
            fill = _color_int(d.get("fill"))
            width = float(d.get("width") or 0.0)
            fop = d.get("fill_opacity")
            fop = 1.0 if fop is None else float(fop)
            furniture = True
            d_segs: List[tuple] = []
            d_fills: List[tuple] = []
            d_uls: List[tuple] = []
            for it in d.get("items", []):
                k = it[0]
                if k == "l":
                    p1, p2 = it[1], it[2]
                    if stroke is None:
                        furniture = False
                        break
                    if abs(p1.y - p2.y) <= 0.5:
                        o, pos, a, b = "h", (p1.y + p2.y) / 2, min(p1.x, p2.x), max(p1.x, p2.x)
                    elif abs(p1.x - p2.x) <= 0.5:
                        o, pos, a, b = "v", (p1.x + p2.x) / 2, min(p1.y, p2.y), max(p1.y, p2.y)
                    else:
                        furniture = False
                        break
                    seg = (o, pos, a, b, width, stroke)
                    if _near(ys if o == "h" else xs, pos):
                        d_segs.append(seg)
                    elif o == "h":
                        d_uls.append(seg)
                    else:
                        furniture = False
                        break
                elif k == "re":
                    r = fitz.Rect(it[1])
                    thin = min(r.width, r.height) <= 3.0
                    aligned = (_near(xs, r.x0) and _near(xs, r.x1) and _near(ys, r.y0) and _near(ys, r.y1))
                    if not (thin or aligned):
                        furniture = False
                        break
                    if fill is not None:
                        if thin:
                            if r.width >= r.height:
                                seg = ("h", (r.y0 + r.y1) / 2, r.x0, r.x1, max(r.height, 0.25), fill)
                                (d_segs if _near(ys, seg[1]) else d_uls).append(seg)
                            else:
                                seg = ("v", (r.x0 + r.x1) / 2, r.y0, r.y1, max(r.width, 0.25), fill)
                                if _near(xs, seg[1]):
                                    d_segs.append(seg)
                                else:
                                    furniture = False
                                    break
                        else:
                            d_fills.append((r, fill, fop))
                    if stroke is not None:
                        w = max(width, 0.25)
                        d_segs.append(("h", r.y0, r.x0, r.x1, w, stroke))
                        d_segs.append(("h", r.y1, r.x0, r.x1, w, stroke))
                        d_segs.append(("v", r.x0, r.y0, r.y1, w, stroke))
                        d_segs.append(("v", r.x1, r.y0, r.y1, w, stroke))
                else:                        # curves / quads: real artwork
                    furniture = False
                    break
            if furniture and not (d_segs or d_fills or d_uls):
                furniture = False
            if not furniture:
                others.append(d)
                continue
            segs.extend(d_segs)
            fills.extend(d_fills)
            for u in d_uls:
                ul_cands.append((u[1], u[2], u[3], u[5], d))
        except Exception:
            continue

    # ---- thin lines under text become Word underlines; unmatched ones stay artwork
    underline_map: Dict[int, int] = {}
    unmatched: Dict[int, dict] = {}
    for (y, a, b, col, d) in ul_cands:
        hit = None
        for sp, _cell in all_spans:
            if not (sp.oy - 0.15 * sp.size <= y <= sp.oy + 0.4 * sp.size):
                continue
            sx0, sx1 = sp.ox, sp.ox + sp.length
            if min(b, sx1) - max(a, sx0) >= 0.5 * max(sx1 - sx0, 0.1) and (b - a) <= 1.5 * (sx1 - sx0) + 3.0:
                hit = sp
                break
        if hit is not None:
            underline_map[id(hit)] = col
        else:
            unmatched[id(d)] = d
    others.extend(unmatched.values())

    # ---- cell content, borders, fills
    table_area = max(tbox.width * tbox.height, 1.0)
    for cell in cells:
        cr = cell_rect(cell)
        paras, mt, ml, mr = _build_cell_content(cell_spans.get(id(cell), []), cr, underline_map)
        cell.paras, cell.mar_top, cell.mar_left, cell.mar_right = paras, mt, ml, mr
        cell.borders = {
            "top": _border_for(segs, "h", cr.y0, cr.x0, cr.x1),
            "bottom": _border_for(segs, "h", cr.y1, cr.x0, cr.x1),
            "left": _border_for(segs, "v", cr.x0, cr.y0, cr.y1),
            "right": _border_for(segs, "v", cr.x1, cr.y0, cr.y1),
        }
        # raster image inside the cell: the picture sits BEHIND the table, so a fill
        # would hide it -> no shading for such cells
        carea = max(cr.width * cr.height, 1e-6)
        has_img = False
        for hr, _nz in hints:
            ir = _inter(cr, hr)
            if ir is not None and ir.width * ir.height >= 0.25 * carea:
                has_img = True
                break
        if has_img:
            continue
        cx, cy = (cr.x0 + cr.x1) / 2, (cr.y0 + cr.y1) / 2
        chosen = None
        for (fr, col, op) in fills:             # later = painted on top
            if fr.x0 - 0.5 <= cx <= fr.x1 + 0.5 and fr.y0 - 0.5 <= cy <= fr.y1 + 0.5:
                big = fr.width * fr.height > 0.6 * table_area
                if big and ((col >> 16) & 255) * 0.3 + ((col >> 8) & 255) * 0.59 + (col & 255) * 0.11 < 90:
                    continue                    # dark "lattice" backdrop, not a cell colour
                chosen = _blend_white(col, op)
        cell.fill = chosen

    exact_rows = (prect.y1 - ys[-1]) < 36.0
    td = TableData(list(xs), list(ys), cells, exact_rows)
    return td, mine, region, others


def _detect_tables(page, spans: List[RawSpan], hints):
    """Find ruled tables on `page`.  Returns
    (tables, claimed span indexes, redaction rects, drawings to redraw)."""
    empty = ([], set(), [], [])
    if not TABLES_ENABLED or not _HAS_TABLE_REDACT or not hasattr(page, "find_tables"):
        return empty
    try:
        if page.rotation != 0:
            return empty
        try:
            if len(page.get_cdrawings()) > MAX_DRAWINGS_FOR_TABLES:
                return empty
        except Exception:
            pass
        found = list(page.find_tables().tables)
    except Exception:
        return empty
    if not found:
        return empty
    try:
        drs = page.get_drawings()
    except Exception:
        drs = []
    prect = fitz.Rect(page.rect)
    tables: List[TableData] = []
    claimed: Set[int] = set()
    rects: List["fitz.Rect"] = []
    redraw: List[dict] = []
    used: List["fitz.Rect"] = []
    for tab in found:
        try:
            res = _build_table(tab, spans, claimed, drs, hints, prect)
        except Exception:
            res = None
        if res is None:
            continue
        td, mine, region, others = res
        tb = fitz.Rect(td.col_x[0], td.row_y[0], td.col_x[-1], td.row_y[-1])
        clash = False
        for u in used:                       # nested / overlapping detections: keep the first
            i = _inter(tb, u)
            if i is not None and i.width * i.height > 0.2 * min(tb.width * tb.height, u.width * u.height):
                clash = True
                break
        if clash:
            continue
        used.append(tb)
        tables.append(td)
        claimed |= mine
        rects.append(region)
        redraw.extend(others)
    return tables, claimed, rects, redraw


def _remove_table_graphics(page, rects) -> bool:
    """Remove the vector lines/fills lying completely inside the table regions
    from the work page (text and images are NOT touched).  Returns False
    (nothing applied) if this PyMuPDF cannot do that."""
    img_none = getattr(fitz, "PDF_REDACT_IMAGE_NONE", 0)
    gfx = getattr(fitz, "PDF_REDACT_LINE_ART_REMOVE_IF_COVERED", 1)
    txt_none = getattr(fitz, "PDF_REDACT_TEXT_NONE", None)
    try:
        for r in rects:
            page.add_redact_annot(r, fill=False)
    except Exception:
        return False
    attempts = []
    if txt_none is not None:
        attempts.append({"images": img_none, "graphics": gfx, "text": txt_none})
    attempts.append({"images": img_none, "graphics": gfx})
    for kw in attempts:
        try:
            page.apply_redactions(**kw)
            return True
        except TypeError:
            continue
        except Exception:
            return False
    return False


def _redraw_drawings(page, drawings) -> None:
    """Draw non-furniture vector objects that the table redaction removed (icons,
    checkboxes, shapes inside cells) back onto the work page, so they stay in
    the artwork pictures."""
    for d in drawings:
        try:
            shape = page.new_shape()
            n = 0
            for it in d.get("items", []):
                k = it[0]
                if k == "l":
                    shape.draw_line(it[1], it[2])
                elif k == "re":
                    shape.draw_rect(it[1])
                elif k == "qu":
                    shape.draw_quad(it[1])
                elif k == "c":
                    shape.draw_bezier(it[1], it[2], it[3], it[4])
                else:
                    continue
                n += 1
            if not n:
                continue
            color, fill = d.get("color"), d.get("fill")
            if color is None and fill is None:
                continue
            kw = dict(fill=fill, color=color, width=float(d.get("width") or 1.0),
                      closePath=bool(d.get("closePath", False)),
                      even_odd=bool(d.get("even_odd", False)))
            try:
                shape.finish(stroke_opacity=d.get("stroke_opacity", 1) or 1,
                             fill_opacity=d.get("fill_opacity", 1) or 1, **kw)
            except TypeError:
                shape.finish(**kw)
            shape.commit()
        except Exception:
            continue


# ----------------------------------------------------------------------------
# Span -> Word run properties / text box
# ----------------------------------------------------------------------------
def _run_props(sp: RawSpan, scale: float, used_fonts: Dict[str, str],
               underline: Optional[int] = None):
    """Word run properties (XML string) for a span.  Returns (props, font, size_q)."""
    font = resolve_font(sp.font, sp.flags)
    used_fonts.setdefault(font.family, font.fallback)

    size = sp.size * scale
    half_pts = max(2, int(round(size * 2)))        # w:sz is in half points
    size_q = half_pts / 2.0
    text = _clean_text(sp.text)
    length = sp.length * scale

    # --- width fitting for metric-known fonts (handles justified/tracked text)
    spacing_tw = 0
    if FIT_TEXT_WIDTH and font.metric and length > 0 and text and all(0x20 <= ord(c) <= 0xFF for c in text):
        idx = (1 if font.bold else 0) + (2 if font.italic else 0)
        try:
            est = fitz.get_text_length(text, fontname=font.metric[idx], fontsize=size_q)
            diff = length - est
            per_char = diff / max(1, len(text))
            if abs(diff) >= 0.6 and -0.12 * size_q <= per_char <= 0.6 * size_q:
                spacing_tw = int(round(per_char * 20))
        except Exception:
            pass

    fam = _esc_attr(font.family)
    rp = [f'<w:rFonts w:ascii="{fam}" w:hAnsi="{fam}" w:eastAsia="{fam}" w:cs="{fam}"/>']
    if font.bold:
        rp.append("<w:b/><w:bCs/>")
    if font.italic:
        rp.append("<w:i/><w:iCs/>")
    rp.append("<w:noProof/>")
    rp.append(f'<w:color w:val="{sp.color:06X}"/>')
    if spacing_tw:
        rp.append(f'<w:spacing w:val="{spacing_tw}"/>')
    rp.append(f'<w:sz w:val="{half_pts}"/><w:szCs w:val="{half_pts}"/>')
    if underline is not None:
        rp.append(f'<w:u w:val="single" w:color="{underline:06X}"/>')
    if sp.alpha < 250:  # opacity < 100 %  (Word 2010+ text fill with alpha)
        pct = int(round(sp.alpha / 255 * 100000))
        rp.append(f'<w14:textFill><w14:solidFill><w14:srgbClr w14:val="{sp.color:06X}">'
                  f'<w14:alpha w14:val="{pct}"/></w14:srgbClr></w14:solidFill></w14:textFill>')
    return "".join(rp), font, size_q


def _span_to_textbox(sp: RawSpan, ox: float, oy: float, scale: float, ids: _Ids,
                     used_fonts: Dict[str, str]) -> str:
    """Convert one PDF span (PDF points) to a positioned Word text box."""
    text = _clean_text(sp.text)
    if not text.strip():
        return ""
    props, font, size_q = _run_props(sp, scale, used_fonts)
    length = sp.length * scale

    # --- geometry.  Local text frame: u = writing direction, n = "down" in the text.
    ux, uy = sp.dx, sp.dy
    nx, ny = -uy, ux
    ratio = _BASELINE_RATIO.get(font.family.lower(), _DEFAULT_BASELINE_RATIO)
    asc = ratio * size_q
    w = max(length, size_q * 0.3) * 1.05 + 0.5 * size_q + 1.0
    h = TEXT_BOX_HEIGHT_FACTOR * size_q
    bx = (sp.ox - ox) * scale
    by = (sp.oy - oy) * scale
    # top-left corner of the (unrotated) frame, expressed in page space
    tlx, tly = bx - asc * nx, by - asc * ny
    # centre of the frame; rotation happens about it
    cxp = tlx + (w / 2) * ux + (h / 2) * nx
    cyp = tly + (w / 2) * uy + (h / 2) * ny
    offx, offy = cxp - w / 2, cyp - h / 2
    rot = math.degrees(math.atan2(uy, ux)) % 360.0
    if rot < 0.01 or rot > 359.99:
        rot = 0.0
    vert = "horz"
    if abs(rot - 90) < 0.5 or abs(rot - 270) < 0.5:
        # Exactly vertical text: use an axis-aligned box with a vertical text
        # direction (bodyPr@vert) instead of shape rotation.  This is how Word's
        # own "Rotate all text 90/270" works and is the most portable form.
        vert = "vert" if abs(rot - 90) < 0.5 else "vert270"
        offx, offy, w, h = cxp - h / 2, cyp - w / 2, h, w
        rot = 0.0
    return _textbox_xml(offx=offx, offy=offy, w=w, h=h, rot_deg=rot,
                        run_props=props, text=text, ids=ids, vert=vert)


# ----------------------------------------------------------------------------
# Tables -> Word XML  (floating, fixed layout, exact grid)
# ----------------------------------------------------------------------------
_EMPTY_PARA_XML = ('<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>'
                   '<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>')


def _tw(pt: float, scale: float) -> int:
    return int(round(pt * scale * 20))


def _para_xml(p: TPara, scale: float, used_fonts: Dict[str, str]) -> Tuple[str, int]:
    runs = []
    for tr in p.runs:
        text = _clean_text(tr.sp.text) + " " * tr.pad
        if not text:
            continue
        props, _f, _s = _run_props(tr.sp, scale, used_fonts, tr.underline)
        runs.append(f'<w:r><w:rPr>{props}</w:rPr><w:t xml:space="preserve">{_esc_text(text)}</w:t></w:r>')
    if not runs:
        return _EMPTY_PARA_XML, 0
    line = max(20, _tw(p.line_pt, scale))
    ind = max(0, _tw(p.ind_left, scale))
    ppr = ('<w:pPr><w:snapToGrid w:val="0"/>'
           f'<w:spacing w:before="0" w:after="0" w:line="{line}" w:lineRule="exact"/>'
           f'<w:ind w:left="{ind}" w:right="0" w:firstLine="0"/>'
           f'<w:jc w:val="{p.align}"/></w:pPr>')
    return "<w:p>" + ppr + "".join(runs) + "</w:p>", len(runs)


def _borders_xml(cell: TCell, last_row_of_cell: bool, first_row_of_cell: bool) -> str:
    out = []
    for side in ("top", "left", "bottom", "right"):
        v = cell.borders.get(side)
        if side == "top" and not first_row_of_cell:
            v = None
        if side == "bottom" and not last_row_of_cell:
            v = None
        if v:
            out.append(f'<w:{side} w:val="single" w:sz="{v[0]}" w:space="0" w:color="{v[1]:06X}"/>')
        else:
            out.append(f'<w:{side} w:val="nil"/>')
    return "<w:tcBorders>" + "".join(out) + "</w:tcBorders>"


def _tc_xml(cell: TCell, width_tw: int, grid_span: int, continuation: bool, row: int,
            scale: float, used_fonts: Dict[str, str]) -> Tuple[str, int]:
    pr = [f'<w:tcW w:w="{width_tw}" w:type="dxa"/>']
    if grid_span > 1:
        pr.append(f'<w:gridSpan w:val="{grid_span}"/>')
    if cell.rs > 1:
        pr.append('<w:vMerge/>' if continuation else '<w:vMerge w:val="restart"/>')
    pr.append(_borders_xml(cell, row == cell.r + cell.rs - 1, row == cell.r))
    if cell.fill is not None:
        pr.append(f'<w:shd w:val="clear" w:color="auto" w:fill="{cell.fill:06X}"/>')
    mt = _tw(cell.mar_top, scale) if not continuation else 0
    pr.append('<w:tcMar>'
              f'<w:top w:w="{max(0, mt)}" w:type="dxa"/>'
              f'<w:left w:w="{max(0, _tw(cell.mar_left, scale))}" w:type="dxa"/>'
              '<w:bottom w:w="0" w:type="dxa"/>'
              f'<w:right w:w="{max(0, _tw(cell.mar_right, scale))}" w:type="dxa"/>'
              '</w:tcMar>')
    body, nruns = "", 0
    if not continuation:
        for p in cell.paras:
            x, n = _para_xml(p, scale, used_fonts)
            body += x
            nruns += n
    if not body:
        body = _EMPTY_PARA_XML
    return f'<w:tc><w:tcPr>{"".join(pr)}</w:tcPr>{body}</w:tc>', nruns


def _table_xml(t: TableData, x0: float, y0: float, scale: float,
               used_fonts: Dict[str, str], min_y_tw: int) -> Tuple[str, int]:
    """One floating table, positioned relative to the page, fixed layout, exact
    column widths, row heights from the PDF.  Returns (xml, number of text runs)."""
    xs_tw = [_tw(x - x0, scale) for x in t.col_x]
    ys_tw = [_tw(y - y0, scale) for y in t.row_y]
    ncol, nrow = len(xs_tw) - 1, len(ys_tw) - 1
    col_w = [max(1, xs_tw[i + 1] - xs_tw[i]) for i in range(ncol)]
    row_h = [max(1, ys_tw[i + 1] - ys_tw[i]) for i in range(nrow)]
    occ: List[List[Optional[TCell]]] = [[None] * ncol for _ in range(nrow)]
    for cell in t.cells:
        for rr in range(cell.r, cell.r + cell.rs):
            for cc in range(cell.c, cell.c + cell.cs):
                occ[rr][cc] = cell
    rule = "exact" if t.exact_rows else "atLeast"
    nruns = 0
    rows = []
    for r in range(nrow):
        tcs = []
        c = 0
        while c < ncol:
            cell = occ[r][c]
            if cell is None:
                tcs.append(_tc_xml(TCell(r, c, 1, 1), col_w[c], 1, False, r, scale, used_fonts)[0])
                c += 1
                continue
            adv = max(1, cell.c + cell.cs - c)
            width = sum(col_w[c:c + adv])
            x, n = _tc_xml(cell, width, adv, cell.r != r, r, scale, used_fonts)
            tcs.append(x)
            nruns += n
            c += adv
        rows.append('<w:tr><w:trPr><w:cantSplit/>'
                    f'<w:trHeight w:val="{row_h[r]}" w:hRule="{rule}"/></w:trPr>' + "".join(tcs) + "</w:tr>")
    total = sum(col_w)
    tbl_y = max(ys_tw[0], min_y_tw)
    xml = (
        f"<w:tbl {_NS_DECL}><w:tblPr>"
        '<w:tblpPr w:leftFromText="0" w:rightFromText="0" w:topFromText="0" w:bottomFromText="0" '
        f'w:vertAnchor="page" w:horzAnchor="page" w:tblpX="{max(0, xs_tw[0])}" w:tblpY="{tbl_y}"/>'
        '<w:tblOverlap w:val="overlap"/>'
        f'<w:tblW w:w="{total}" w:type="dxa"/>'
        '<w:tblLayout w:type="fixed"/>'
        '<w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/>'
        '<w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar>'
        '<w:tblLook w:val="0000" w:firstRow="0" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" '
        'w:noHBand="1" w:noVBand="1"/>'
        "</w:tblPr><w:tblGrid>" + "".join(f'<w:gridCol w:w="{w}"/>' for w in col_w) + "</w:tblGrid>"
        + "".join(rows) + "</w:tbl>"
    )
    return xml, nruns


# ----------------------------------------------------------------------------
# One page: step 1 = render/extract (CPU heavy, can run in worker processes),
#           step 2 = assemble the Word XML (cheap, always in the main process)
# ----------------------------------------------------------------------------
def _render_page(src_page, work_page) -> PageData:
    rect = src_page.rect
    pw, ph = float(rect.width), float(rect.height)
    if pw <= 0 or ph <= 0:
        pw, ph = 612.0, 792.0
    scale = min(1.0, WORD_MAX_PAGE_PT / max(pw, ph))
    w_tw = max(144, int(round(pw * scale * 20)))
    h_tw = max(144, int(round(ph * scale * 20)))

    # 1) extract editable text from the untouched document
    raw_spans = _dedupe_spans(_extract_spans(src_page))
    spans = _drop_invisible_spans(src_page, raw_spans)
    from_ocr = False
    if not spans and OCR_PROVIDER is not None:
        spans = list(OCR_PROVIDER(src_page) or [])
        from_ocr = bool(spans)

    # 2) make the work copy text-free
    degraded = False
    text_removed = False
    if spans and not from_ocr:
        ok, pagewide = _strip_text(work_page, raw_spans)   # all spans, incl. invisible ones
        if ok:
            text_removed = True
            remaining = _remaining_text_rects(work_page)
            # Text still there after the glyph-area pass: try one page-wide TEXT
            # redaction, but only where it provably leaves line art alone.
            if remaining and not pagewide and _HAS_GRAPHICS_FLAG:
                try:
                    if _strip_text_pagewide(work_page):
                        remaining = _remaining_text_rects(work_page)
                except Exception:
                    pass
            if remaining:  # text we could not remove stays in the picture -> don't duplicate it
                spans = [s for s in spans if not _hits_rects(s, remaining)]
        else:
            spans, degraded = [], True   # keep fidelity: text stays in the picture
    elif from_ocr:
        for sp in spans:  # OCR'd text is baked into the scan: paint it out first
            work_page.draw_rect(fitz.Rect(sp.bbox), color=None, fill=(1, 1, 1), overlay=True)

    # 3) analysis renders: visibility test
    dz = max(0.2, min(DETECT_ZOOM, DETECT_MAX_SIDE_PX / max(pw, ph)))
    work_gray = None if degraded else _render_gray(work_page, dz)
    hints = [] if degraded else _image_hints(src_page)
    if text_removed and spans and work_gray is not None:
        src_gray = _render_gray(src_page, dz)
        spans = _drop_hidden_spans(spans, src_gray, work_gray)
        src_gray = None

    # 4) tables: rebuild as real Word tables, remove their lines/fills from the artwork
    tables: List[TableData] = []
    if text_removed and spans and work_gray is not None and not from_ocr:
        try:
            found, claimed, trects, tredraw = _detect_tables(src_page, spans, hints)
        except Exception:
            found, claimed, trects, tredraw = [], set(), [], []
        if found:
            if _remove_table_graphics(work_page, trects):
                _redraw_drawings(work_page, tredraw)
                spans = [s for i, s in enumerate(spans) if i not in claimed]
                tables = found
                work_gray = _render_gray(work_page, dz)

    # 5) pictures: only real artwork areas, never the whole page unless that is
    #    unavoidable (failed text removal or failed measuring)
    regions = None
    if not degraded:
        regions = _graphics_regions(work_gray, rect, hints)
    work_gray = None

    pictures: List[tuple] = []
    if regions is None:
        zoom = min(BACKGROUND_DPI / 72.0, MAX_BG_SIDE_PX / max(pw, ph))
        pix = work_page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        data = _encode_picture(pix)
        pix = None
        if data is not None:
            pictures.append((0, 0, w_tw * EMU_PER_TWIP, h_tw * EMU_PER_TWIP, data))
    else:
        for reg, raster, nz in regions:
            z = _region_zoom(reg, raster, nz)
            pix = work_page.get_pixmap(matrix=fitz.Matrix(z, z), clip=reg, alpha=False)
            data = _encode_picture(pix)
            if data is not None:
                # the pixmap's own (pixel-aligned) bounds are the exact picture rectangle
                x_pt = (pix.x / z - rect.x0) * scale
                y_pt = (pix.y / z - rect.y0) * scale
                pictures.append((int(round(x_pt * EMU_PER_PT)), int(round(y_pt * EMU_PER_PT)),
                                 max(1, int(round(pix.width / z * scale * EMU_PER_PT))),
                                 max(1, int(round(pix.height / z * scale * EMU_PER_PT))), data))
            pix = None
    return PageData(float(rect.x0), float(rect.y0), scale, w_tw, h_tw, spans, pictures, degraded, tables)


def _assemble_page(doc, pd: PageData, page_no: int, is_last: bool, ids: _Ids,
                   used_fonts: Dict[str, str]):
    """Build the Word elements of one page (= one Word section):
       [table, separator paragraph]* + the anchor paragraph that carries the
       floating pictures / text boxes and the section properties.
    Stacking: pictures z = 1..k (behindDoc=1), tables = text layer, text boxes
    z = k+1.. (behindDoc=0).  Returns (elements, text boxes, tables, table runs)."""
    ids.reset_z()
    elems = []
    table_runs = 0
    min_y_tw = (len(pd.tables) + 4) * 20     # keep floating tables clear of the 1 pt anchor paragraphs
    for t in pd.tables:
        xml, n = _table_xml(t, pd.x0, pd.y0, pd.scale, used_fonts, min_y_tw)
        elems.append(parse_xml(xml))
        elems.append(parse_xml(f"<w:p {_NS_DECL}><w:pPr>"
                               '<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>'
                               '<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>'))
        table_runs += n

    parts: List[str] = []
    for k, (x_emu, y_emu, cx, cy, data) in enumerate(pd.pictures, 1):
        rid = doc.part.get_or_add_image(io.BytesIO(data))
        if isinstance(rid, tuple):
            rid = rid[0]
        parts.append(_background_xml(rid, x_emu, y_emu, cx, cy, ids, page_no, k, ids.next_z()))
    count = 0
    for sp in pd.spans:
        xml = _span_to_textbox(sp, pd.x0, pd.y0, pd.scale, ids, used_fonts)
        if xml:
            parts.append(xml)
            count += 1

    sect = "" if is_last else _sect_pr_xml(pd.w_tw, pd.h_tw)
    p_xml = (
        f"<w:p {_NS_DECL}><w:pPr>"
        '<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>'
        '<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>'
        f"{sect}</w:pPr>{''.join(parts)}</w:p>"
    )
    elems.append(parse_xml(p_xml))
    return elems, count, len(pd.tables), table_runs


# ----------------------------------------------------------------------------
# Page iteration: parallel worker processes when worthwhile, else sequential
# ----------------------------------------------------------------------------
def _quiet_mupdf() -> None:
    try:  # keep MuPDF's own diagnostics off the terminal
        fitz.TOOLS.mupdf_display_errors(False)
        fitz.TOOLS.mupdf_display_warnings(False)
    except Exception:
        pass


def _open_pair(path: str):
    src = fitz.open(path)    # text is read from this untouched copy
    work = fitz.open(path)   # text is redacted on this copy, then rendered
    if src.needs_pass:
        src.authenticate("")
    if work.needs_pass:
        work.authenticate("")
    return src, work


_W_SRC = None
_W_WORK = None


def _worker_init(path: str) -> None:
    global _W_SRC, _W_WORK
    _quiet_mupdf()
    _W_SRC, _W_WORK = _open_pair(path)


def _worker_page(i: int) -> PageData:
    try:
        return _render_page(_W_SRC.load_page(i), _W_WORK.load_page(i))
    except Exception as exc:  # re-raised in the parent with the page number
        raise RuntimeError(f"page {i + 1}: {exc}") from None


def _worker_count(page_count: int) -> int:
    if OCR_PROVIDER is not None:
        return 1   # a hook assigned at run time is not visible in spawned workers
    env = os.environ.get("PDF_TO_WORD_WORKERS")
    if env and env.strip().isdigit():
        n = int(env)
    else:
        n = min(os.cpu_count() or 1, 6)
    return n if (n > 1 and page_count >= PARALLEL_MIN_PAGES) else 1


def _iter_pages(input_pdf: str, src, page_count: int):
    """Yield PageData for every page, in order."""
    done = 0
    workers = _worker_count(page_count)
    if workers > 1:
        pool = None
        try:
            import multiprocessing as mp
            pool = mp.Pool(workers, initializer=_worker_init, initargs=(input_pdf,))
            for data in pool.imap(_worker_page, range(page_count), chunksize=2):
                yield data
                done += 1
            pool.close()
            pool.join()
            return
        except Exception:
            # pool trouble or a page error: finish the remaining pages here;
            # a genuine page error will simply be raised again below.
            if pool is not None:
                pool.terminate()
        finally:
            if pool is not None:
                pool.terminate()
    work = None
    try:
        _s, work = _open_pair(input_pdf)
        _s.close()
        for i in range(done, page_count):
            try:
                yield _render_page(src.load_page(i), work.load_page(i))
            except Exception as exc:
                raise RuntimeError(f"page {i + 1}: {exc}") from exc
    finally:
        if work is not None:
            work.close()


# ----------------------------------------------------------------------------
# Package-level helpers
# ----------------------------------------------------------------------------
def _bump_compat_mode(doc) -> None:
    """Make Word open the file in full (not 2010 compatibility) mode."""
    try:
        for el in doc.settings.element.iter("{%s}compatSetting" % W_NS):
            if el.get("{%s}name" % W_NS) == "compatibilityMode":
                el.set("{%s}val" % W_NS, "15")
    except Exception:
        pass


def _install_font_fallbacks(doc, used_fonts: Dict[str, str]) -> None:
    """Add w:font/w:altName entries so Word substitutes sensibly when a PDF
    font is not installed.  Best effort - never fails the conversion."""
    try:
        part = None
        for p in doc.part.package.iter_parts():
            if str(p.partname) == "/word/fontTable.xml":
                part = p
                break
        if part is None or hasattr(part, "_element"):
            return
        root = etree.fromstring(part.blob)
        existing = {f.get("{%s}name" % W_NS) for f in root.findall("{%s}font" % W_NS)}
        fam_attr = {"Arial": "swiss", "Times New Roman": "roman", "Courier New": "modern"}
        for name, fb in sorted(used_fonts.items()):
            if name in existing or name == fb:
                continue
            f = etree.SubElement(root, "{%s}font" % W_NS)
            f.set("{%s}name" % W_NS, name)
            alt = etree.SubElement(f, "{%s}altName" % W_NS)
            alt.set("{%s}val" % W_NS, fb)
            fam = etree.SubElement(f, "{%s}family" % W_NS)
            fam.set("{%s}val" % W_NS, fam_attr.get(fb, "auto"))
            pit = etree.SubElement(f, "{%s}pitch" % W_NS)
            pit.set("{%s}val" % W_NS, "fixed" if fb == "Courier New" else "variable")
        part._blob = etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)
    except Exception:
        pass


def validate_docx(path: str, expected_sections: int) -> None:
    """Raise ValueError unless `path` is a structurally sound DOCX."""
    if not os.path.isfile(path):
        raise ValueError("output file was not created")
    if os.path.getsize(path) <= 0:
        raise ValueError("output file is empty")
    if not zipfile.is_zipfile(path):
        raise ValueError("output is not a valid ZIP/OOXML package")
    with zipfile.ZipFile(path) as z:
        bad = z.testzip()
        if bad:
            raise ValueError(f"corrupt entry in DOCX package: {bad}")
        names = set(z.namelist())
        for req in ("[Content_Types].xml", "_rels/.rels", "word/document.xml",
                    "word/_rels/document.xml.rels"):
            if req not in names:
                raise ValueError(f"required DOCX part missing: {req}")
        ct = z.read("[Content_Types].xml").decode("utf-8", "replace")
        if "wordprocessingml.document.main+xml" not in ct:
            raise ValueError("main document content type missing")
        doc_xml = z.read("word/document.xml")
        root = etree.fromstring(doc_xml)  # raises if not well-formed
        sects = root.findall(".//{%s}sectPr" % W_NS)
        if len(sects) != expected_sections:
            raise ValueError(f"expected {expected_sections} sections, found {len(sects)}")
        docpr_ids = re.findall(rb'<wp:docPr id="(\d+)"', doc_xml)
        if len(docpr_ids) != len(set(docpr_ids)):
            raise ValueError("duplicate drawing object ids")
        # tables: every row must cover exactly the grid, every cell needs a paragraph
        for tbl in root.iter("{%s}tbl" % W_NS):
            grid = tbl.find("{%s}tblGrid" % W_NS)
            ncols = len(grid.findall("{%s}gridCol" % W_NS)) if grid is not None else 0
            if ncols == 0:
                raise ValueError("table without grid")
            for tr in tbl.findall("{%s}tr" % W_NS):
                total = 0
                for tc in tr.findall("{%s}tc" % W_NS):
                    gs = tc.find("{%s}tcPr/{%s}gridSpan" % (W_NS, W_NS))
                    total += int(gs.get("{%s}val" % W_NS)) if gs is not None else 1
                    if tc.find("{%s}p" % W_NS) is None:
                        raise ValueError("table cell without paragraph")
                if total != ncols:
                    raise ValueError(f"table row covers {total} grid columns, expected {ncols}")
        rels = etree.fromstring(z.read("word/_rels/document.xml.rels"))
        rel_ids = {r.get("Id"): r for r in rels}
        for rid in set(re.findall(rb'r:embed="([^"]+)"', doc_xml)):
            rid = rid.decode()
            rel = rel_ids.get(rid)
            if rel is None:
                raise ValueError(f"dangling image relationship {rid}")
            target = rel.get("Target", "")
            if rel.get("TargetMode") != "External":
                member = target.lstrip("/") if target.startswith("/") else "word/" + target
                if member not in names:
                    raise ValueError(f"image part missing: {member}")


# ----------------------------------------------------------------------------
# Public conversion entry point
# ----------------------------------------------------------------------------
def convert_pdf_to_docx(input_pdf: str, output_docx: str) -> Dict[str, int]:
    if not os.path.isfile(input_pdf):
        raise FileNotFoundError(f"Input PDF not found: {input_pdf}")
    if os.path.getsize(input_pdf) == 0:
        raise ValueError("Input PDF is empty")

    out_path = os.path.abspath(output_docx)
    out_dir = os.path.dirname(out_path)
    os.makedirs(out_dir, exist_ok=True)

    _quiet_mupdf()
    src = fitz.open(input_pdf)
    try:
        if src.needs_pass and not src.authenticate(""):
            raise ValueError("PDF is password protected")
        page_count = src.page_count
        if page_count == 0:
            raise ValueError("PDF has no pages")

        doc = Document()
        body = doc.element.body
        for child in list(body):          # remove template body incl. its sectPr
            body.remove(child)
        doc.core_properties.author = "ZFileo"
        doc.core_properties.comments = ""
        doc.core_properties.title = os.path.splitext(os.path.basename(input_pdf))[0]
        _bump_compat_mode(doc)

        ids = _Ids()
        used_fonts: Dict[str, str] = {}
        boxes = tables = table_runs = degraded_pages = 0
        last_size = (12240, 15840)
        for i, pd in enumerate(_iter_pages(input_pdf, src, page_count)):
            elems, n, nt, nr = _assemble_page(doc, pd, i + 1, i == page_count - 1, ids, used_fonts)
            for el in elems:
                body.append(el)
            boxes += n
            tables += nt
            table_runs += nr
            degraded_pages += 1 if pd.degraded else 0
            last_size = (pd.w_tw, pd.h_tw)

        # The LAST section's properties live in the body-level w:sectPr.
        body.append(parse_xml(_sect_pr_xml(*last_size).replace("<w:sectPr>", f"<w:sectPr {_NS_DECL}>", 1)))
        _install_font_fallbacks(doc, used_fonts)

        with tempfile.TemporaryDirectory(prefix="zfileo_pdf2word_", dir=out_dir) as tmp:
            tmp_docx = os.path.join(tmp, "out.docx")
            doc.save(tmp_docx)
            validate_docx(tmp_docx, page_count)
            os.replace(tmp_docx, out_path)

        validate_docx(out_path, page_count)
        return {"pages": page_count, "boxes": boxes, "tables": tables, "table_runs": table_runs,
                "degraded": degraded_pages, "size": os.path.getsize(out_path)}
    finally:
        src.close()


def _main(argv: List[str]) -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    if len(argv) != 3:
        print("Usage: python pdfToWord.py input.pdf output.docx", file=sys.stderr)
        return 2
    try:
        st = convert_pdf_to_docx(argv[1], argv[2])
    except BaseException as exc:  # noqa: BLE001 - the CLI must always report cleanly
        msg = f"PDF_TO_WORD_ERROR: {exc}"
        print(msg)
        print(msg, file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        return 1
    print("PDF_TO_WORD_SUCCESS")
    print(f"Word File Size: {st['size']} bytes")
    print(f"Word File Size MB: {st['size'] / (1024 * 1024):.2f}")
    print(f"Pages: {st['pages']}")
    print(f"Editable Text Boxes: {st['boxes']}")
    print(f"Editable Tables: {st['tables']}")
    if st["boxes"] == 0 and st["table_runs"] == 0:
        print("PDF_TO_WORD_NOTE: no editable text found (scanned/image-only PDF?); OCR is required for editable text")
    if st["degraded"]:
        print(f"PDF_TO_WORD_NOTE: {st['degraded']} page(s) kept as picture only (text removal unsupported by this PyMuPDF)")
    return 0


if __name__ == "__main__":
    sys.exit(_main(sys.argv))