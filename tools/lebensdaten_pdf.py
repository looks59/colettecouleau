#!/usr/bin/env python3
"""Erzeugt aus data/lebensdaten.yaml je ein deutsches und ein französisches PDF.

Aufruf (im Projektordner 00_HUGO):   python tools/lebensdaten_pdf.py
Ergebnis:   static/downloads/Colette_Couleau_Lebensdaten.pdf  und  ..._Biographie.pdf
Einmalig nötig:   pip install reportlab pyyaml
Die Schrift (Roboto) liegt in tools/fonts. Das Layout (Abstände, Grössen, Grautöne) steht ganz oben unter «EINSTELLUNGEN».
"""
import sys
from pathlib import Path
from xml.sax.saxutils import escape
import yaml
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table, TableStyle, KeepTogether, HRFlowable

# ----------------------------- EINSTELLUNGEN -----------------------------
RAND_LINKS_RECHTS = 22 * mm
RAND_OBEN = 20 * mm
RAND_UNTEN = 20 * mm
JAHR_SPALTE = 28 * mm          # Breite der Spalte mit den Jahreszahlen
GRUND = 10                     # Schriftgrösse Text (pt)
FARBE_TEXT = HexColor("#444444")
FARBE_TITEL = HexColor("#666666")
FARBE_GRAU = HexColor("#777777")
FARBE_LINIE = HexColor("#bababa")
DATEINAMEN = {"de": "Colette_Couleau_Lebensdaten.pdf", "fr": "Colette_Couleau_Biographie.pdf"}
# -------------------------------------------------------------------------

BASIS = Path(__file__).resolve().parent
PROJEKT = BASIS.parent
pdfmetrics.registerFont(TTFont("Roboto-Light", str(BASIS / "fonts" / "Roboto-300-normal.ttf")))
pdfmetrics.registerFont(TTFont("Roboto", str(BASIS / "fonts" / "Roboto-400-normal.ttf")))
pdfmetrics.registerFont(TTFont("Roboto-Medium", str(BASIS / "fonts" / "Roboto-500-normal.ttf")))

def stil(name, **kw):
    kw.setdefault("fontName", "Roboto"); kw.setdefault("fontSize", GRUND); kw.setdefault("leading", GRUND * 1.45)
    kw.setdefault("textColor", FARBE_TEXT)
    return ParagraphStyle(name, **kw)

S_NAME = stil("name", fontSize=26, leading=30, textColor=FARBE_TITEL)
S_KONTAKT = stil("kontakt", fontSize=8.5, leading=12, textColor=FARBE_GRAU)
S_TITEL = stil("titel", fontName="Roboto-Light", fontSize=17, leading=22, spaceBefore=14, spaceAfter=6, textColor=FARBE_TEXT)
S_KOPF = stil("kopf", fontSize=GRUND + 1, leading=(GRUND + 1) * 1.5)
S_KAT = stil("kat", fontName="Roboto-Light", fontSize=12, leading=16, textColor=FARBE_TEXT, spaceBefore=16, spaceAfter=4, keepWithNext=1)
S_JAHR = stil("jahr", fontName="Roboto-Medium", textColor=FARBE_TITEL)
S_TEXT = stil("text")
S_FUSS = stil("fuss", fontSize=7.5, leading=10, textColor=FARBE_GRAU)

def baue(daten, lang):
    k = daten["kontakt"]
    kontaktzeile = "  ·  ".join(escape(x) for x in (k["strasse"] + ", " + k["ort"], "Tel " + k["tel"], k["email"], k["web"]))
    inhalt = [Paragraph(escape(k["name"]), S_NAME), Spacer(1, 3), Paragraph(kontaktzeile, S_KONTAKT), Spacer(1, 8),
              HRFlowable(width="100%", thickness=0.6, color=FARBE_LINIE, spaceAfter=2),
              Paragraph(escape(daten["titel"][lang]), S_TITEL)]
    inhalt.append(Paragraph("<br/>".join(escape(z) for z in daten["kopf"][lang]), S_KOPF))
    breite = A4[0] - 2 * RAND_LINKS_RECHTS
    for kat in daten["kategorien"]:
        kopf = [Paragraph(escape(kat["titel"][lang]).upper(), S_KAT),
                HRFlowable(width="100%", thickness=0.5, color=FARBE_LINIE, spaceAfter=3)]
        zeilen, vorher = [], None
        for e in kat["eintraege"]:
            text = e.get(lang) or e["de"]
            jahr = "" if e["jahr"] == vorher else str(e["jahr"])   # gleiches Jahr wie davor: nicht wiederholen
            vorher = e["jahr"]
            zeilen.append([Paragraph(escape(jahr), S_JAHR), Paragraph(escape(text), S_TEXT)])
        t = Table(zeilen, colWidths=[JAHR_SPALTE, breite - JAHR_SPALTE], splitByRow=1)
        t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0),
                               ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 2.2),
                               ("BOTTOMPADDING", (0, 0), (-1, -1), 2.2)]))
        # Überschrift bleibt mit den Zeilen zusammen (kein «Waisenkind» am Seitenende); lange Kategorien dürfen umbrechen
        if len(zeilen) <= 6:
            inhalt.append(KeepTogether(kopf + [t]))
        else:
            inhalt.extend(kopf); inhalt.append(t)
    return inhalt, daten

def fuss(lang, name):
    def f(c, doc):
        c.saveState()
        c.setFont("Roboto", 7.5); c.setFillColor(FARBE_GRAU)
        c.drawString(RAND_LINKS_RECHTS, 11 * mm, name)
        seite = ("Seite %d" if lang == "de" else "Page %d") % doc.page
        c.drawRightString(A4[0] - RAND_LINKS_RECHTS, 11 * mm, seite)
        c.restoreState()
    return f

def main():
    daten = yaml.safe_load((PROJEKT / "data" / "lebensdaten.yaml").read_text(encoding="utf-8"))
    daten["kontakt"] = yaml.safe_load((PROJEKT / "data" / "kontakt.yaml").read_text(encoding="utf-8"))   # Kontaktdaten stehen zentral in data/kontakt.yaml
    ziel = PROJEKT / "static" / "downloads"; ziel.mkdir(parents=True, exist_ok=True)
    for lang in ("de", "fr"):
        pfad = ziel / DATEINAMEN[lang]
        doc = BaseDocTemplate(str(pfad), pagesize=A4, leftMargin=RAND_LINKS_RECHTS, rightMargin=RAND_LINKS_RECHTS,
                              topMargin=RAND_OBEN, bottomMargin=RAND_UNTEN,
                              title=f'{daten["kontakt"]["name"]} – {daten["titel"][lang]}', author=daten["kontakt"]["name"])
        rahmen = Frame(RAND_LINKS_RECHTS, RAND_UNTEN, A4[0] - 2 * RAND_LINKS_RECHTS, A4[1] - RAND_OBEN - RAND_UNTEN, id="f",
                       leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        doc.addPageTemplates([PageTemplate(id="p", frames=[rahmen], onPage=fuss(lang, daten["kontakt"]["name"]))])
        inhalt, _ = baue(daten, lang)
        doc.build(inhalt)
        print("fertig:", pfad)

if __name__ == "__main__":
    sys.exit(main())
