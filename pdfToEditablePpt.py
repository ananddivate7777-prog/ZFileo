import sys, os, math, tempfile, shutil, traceback, gc
import fitz
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import MSO_ANCHOR
from pptx.dml.color import RGBColor

BACKGROUND_DPI = 144
TEXT_PADDING = 0.6
MAX_FONT_SIZE = 300
DEFAULT_FONT = "Arial"
MAX_SLIDE_INCHES = 56.0

FONT_ALIASES = {
    "Helvetica":"Arial", "Helvetica-Bold":"Arial", "Helvetica-Oblique":"Arial",
    "Helvetica-BoldOblique":"Arial", "Times-Roman":"Times New Roman",
    "Times-Bold":"Times New Roman", "Times-Italic":"Times New Roman",
    "Times-BoldItalic":"Times New Roman", "Courier":"Courier New",
    "Courier-Bold":"Courier New", "Courier-Oblique":"Courier New",
    "Courier-BoldOblique":"Courier New"
}

def safe_float(v, default=0.0):
    try: return float(v)
    except Exception: return default

def clamp(v, lo, hi): return max(lo, min(hi, v))

def rect_tuple(b):
    if not b or len(b) < 4: return None
    x0,y0,x1,y1 = map(float, b[:4])
    return (min(x0,x1), min(y0,y1), max(x0,x1), max(y0,y1))

def rgb(v):
    v = int(v or 0)
    return RGBColor((v>>16)&255, (v>>8)&255, v&255)

def clean_font(name):
    name = str(name or DEFAULT_FONT).strip()
    if "+" in name:
        p, r = name.split("+",1)
        if len(p) >= 4: name = r
    return FONT_ALIASES.get(name, name)

def extract_text(page):
    try:
        data = page.get_text("dict", flags=fitz.TEXTFLAGS_DICT)
    except Exception:
        data = page.get_text("dict")
    out=[]
    for block in data.get("blocks",[]):
        if block.get("type") != 0: continue
        for line in block.get("lines",[]):
            direction = line.get("dir", (1.0,0.0))
            for s in line.get("spans",[]):
                text = str(s.get("text", ""))
                if not text: continue
                b = rect_tuple(s.get("bbox"))
                if not b: continue
                alpha = safe_float(s.get("alpha",255),255)
                if alpha <= 0: continue
                out.append({
                    "text":text, "bbox":b, "font":clean_font(s.get("font")),
                    "size":clamp(safe_float(s.get("size"),10),1,MAX_FONT_SIZE),
                    "color":rgb(s.get("color",0)), "flags":int(s.get("flags",0) or 0),
                    "direction":direction, "asc":safe_float(s.get("ascender"),.8),
                    "desc":safe_float(s.get("descender"),-.2)
                })
    return out

def padded_rect(b, page_rect):
    x0,y0,x1,y1=b
    return fitz.Rect(max(page_rect.x0,x0-TEXT_PADDING), max(page_rect.y0,y0-TEXT_PADDING),
                     min(page_rect.x1,x1+TEXT_PADDING), min(page_rect.y1,y1+TEXT_PADDING))

def make_background(src, page_no, spans):
    src_page=src[page_no]
    r=src_page.rect
    bg=fitz.open()
    p=bg.new_page(width=r.width,height=r.height)
    p.show_pdf_page(p.rect, src, page_no, keep_proportion=False, overlay=True)
    for s in spans:
        try: p.add_redact_annot(padded_rect(s["bbox"],r), fill=False, cross_out=False)
        except Exception: pass
    if spans:
        # Preserve images and vector artwork; remove text only.
        p.apply_redactions(images=0, graphics=0, text=0)
    return bg

def render_background(bg, path):
    pix=bg[0].get_pixmap(matrix=fitz.Matrix(BACKGROUND_DPI/72,BACKGROUND_DPI/72),
                         colorspace=fitz.csRGB, alpha=False)
    pix.save(path)

def ppt_rect(b, page_rect, sw, sh):
    pw,ph=page_rect.width,page_rect.height
    return ((b[0]-page_rect.x0)/pw*sw, (b[1]-page_rect.y0)/ph*sh,
            max(.001,(b[2]-b[0])/pw*sw), max(.001,(b[3]-b[1])/ph*sh))

def rotation(direction):
    try:
        dx,dy=float(direction[0]),float(direction[1])
        if abs(dx)<1e-7 and abs(dy)<1e-7: return 0
        return math.degrees(math.atan2(-dy,dx)) % 360
    except Exception: return 0

def add_text(slide, s, page_rect, sw, sh):
    x,y,w,h=ppt_rect(s["bbox"],page_rect,sw,sh)
    h=max(h, s["size"]*1.15/page_rect.height*sh)
    box=slide.shapes.add_textbox(Inches(x),Inches(y),Inches(w),Inches(h))
    box.name="ZFileo Editable PDF Text"
    tf=box.text_frame; tf.clear(); tf.word_wrap=False
    tf.margin_left=tf.margin_right=tf.margin_top=tf.margin_bottom=0
    try: tf.vertical_anchor=MSO_ANCHOR.TOP
    except Exception: pass
    p=tf.paragraphs[0]
    try: p.space_before=Pt(0); p.space_after=Pt(0); p.line_spacing=1
    except Exception: pass
    run=p.add_run(); run.text=s["text"]
    run.font.name=s["font"]; run.font.size=Pt(s["size"])
    run.font.bold=bool(s["flags"] & 16); run.font.italic=bool(s["flags"] & 2)
    run.font.color.rgb=s["color"]
    a=rotation(s["direction"])
    if abs(a)>0.1: box.rotation=a
    return box

def slide_size(doc):
    r=doc[0].rect
    w=max(1,r.width)/72; h=max(1,r.height)/72
    if w>MAX_SLIDE_INCHES or h>MAX_SLIDE_INCHES:
        k=min(MAX_SLIDE_INCHES/w,MAX_SLIDE_INCHES/h); w*=k; h*=k
    return w,h

def convert_pdf_to_ppt(input_pdf, output_pptx):
    input_pdf=os.path.abspath(input_pdf); output_pptx=os.path.abspath(output_pptx)
    if not os.path.exists(input_pdf): raise FileNotFoundError(input_pdf)
    os.makedirs(os.path.dirname(output_pptx) or ".", exist_ok=True)
    doc=fitz.open(input_pdf)
    work=tempfile.mkdtemp(prefix="ZFileo_PPT_")
    try:
        if not doc.page_count: raise ValueError("PDF contains no pages.")
        sw,sh=slide_size(doc)
        prs=Presentation(); prs.slide_width=Inches(sw); prs.slide_height=Inches(sh)
        if len(prs.slides):
            prs.part.drop_rel(prs.slides[0].part.rId); del prs.slides._sldIdLst[0]
        for i in range(doc.page_count):
            print(f"PAGE {i+1}/{doc.page_count}")
            slide=prs.slides.add_slide(prs.slide_layouts[6])
            page=doc[i]; spans=extract_text(page)
            print(f"  text spans: {len(spans)}")
            bg=None; bg_path=os.path.join(work,f"page_{i+1}.png")
            try:
                bg=make_background(doc,i,spans); render_background(bg,bg_path)
                slide.shapes.add_picture(bg_path,0,0,width=Inches(sw),height=Inches(sh)).name="ZFileo PDF Background"
                added=0
                for s in spans:
                    try: add_text(slide,s,page.rect,sw,sh); added+=1
                    except Exception as e: print("  text skipped:",e)
                print(f"  editable text: {added}")
            except Exception as e:
                print(f"  PAGE ERROR: {e}"); traceback.print_exc()
            finally:
                if bg:
                    try: bg.close()
                    except Exception: pass
                try: os.remove(bg_path)
                except Exception: pass
                gc.collect()
        print("Saving PPTX...")
        prs.save(output_pptx)
        if not os.path.exists(output_pptx) or os.path.getsize(output_pptx)==0:
            raise RuntimeError("PPTX was not created correctly.")
        print(f"SUCCESS: {output_pptx}")
        print(f"Size: {os.path.getsize(output_pptx)/(1024*1024):.2f} MB")
        print(f"Slides: {len(prs.slides)}")
    finally:
        shutil.rmtree(work,ignore_errors=True); doc.close(); gc.collect()

def main():
    if len(sys.argv)<3:
        print("Usage: python pdfToEditablePpt.py input.pdf output.pptx"); sys.exit(1)
    try: convert_pdf_to_ppt(sys.argv[1],sys.argv[2])
    except Exception as e:
        print("PDF TO PPT ERROR:",e); traceback.print_exc(); sys.exit(1)

if __name__=="__main__": main()
